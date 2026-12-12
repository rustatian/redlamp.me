package notebook

import (
	"encoding/json"
	"fmt"
	"maps"
	"net/url"
	"regexp"
	"slices"
	"strings"
	"testing"
	"unicode/utf16"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
	"github.com/rustatian/redlamp.me/backend/internal/sets/content"
)

// The content checks of the learning sets.

// checkNone fails the test when the list of bad items is not empty.
func checkNone(t *testing.T, what string, bad []string) {
	t.Helper()
	if len(bad) > 0 {
		t.Errorf("%s: %q", what, bad)
	}
}

// checkRepeated returns each ID that an earlier item of the list already has.
func checkRepeated(ids []string) []string {
	var repeated []string
	seen := map[string]bool{}
	for _, id := range ids {
		if seen[id] {
			repeated = append(repeated, id)
		}
		seen[id] = true
	}
	return repeated
}

// checkSpace is the class of the JavaScript \s. The Go \s has only the ASCII spaces.
const checkSpace = `\t\n\v\f\r\p{Z}\x{FEFF}`

var (
	checkSlug         = regexp.MustCompile(`^[a-z0-9]+(?:-[a-z0-9]+)*$`)
	checkMethod       = regexp.MustCompile(`^[a-z][A-Za-z0-9]*$`)
	checkFragmentTag  = regexp.MustCompile(`^(?:h2|h3|p|ul|ol|li|table|caption|thead|tbody|tr|th|td|pre|code|strong|em|sup|sub|blockquote|details|summary|a|br|div|figure)$`)
	checkStatementTag = regexp.MustCompile(`^(?:h3|p|ul|ol|li|table|thead|tbody|tr|th|td|pre|code|strong|em|sup|sub)$`)
	checkTag          = regexp.MustCompile(`<([^` + checkSpace + `/>]+)([^>]*)>`)
	// The JavaScript pattern is /<([a-z][a-z0-9]*)/gi.
	checkLessonTag = regexp.MustCompile(`<([a-zA-Z][a-zA-Z0-9]*)`)
	checkAttribute = regexp.MustCompile(`(?i)[` + checkSpace + `](?:style|on[a-z]+)=`)
	// The JavaScript pattern is /<div(?! class="rule"(?:>| data-exercise=))/i. Go has no lookahead, so a match without group 1 is a bad div.
	checkDiv         = regexp.MustCompile(`(?i)<div( class="rule"(?:>| data-exercise=))?`)
	checkFigure      = regexp.MustCompile(`<figure\b`)
	checkPlaceholder = regexp.MustCompile(`(?m)^<figure data-figure="[a-z0-9-]+"></figure>$`)
	checkFigureID    = regexp.MustCompile(`data-figure="([^"]+)"`)
	checkPythonToken = regexp.MustCompile(`"(?:[^"\\]|\\.)*"|\b(?:True|False|true|false|null)\b`)
	checkCyrillic    = regexp.MustCompile(`[а-яёА-ЯЁ]`)
	checkInteger     = regexp.MustCompile(`^-?\d+$`)
	// The JavaScript pattern has (?<!\p{L}) before the names and (?!\p{L}) after them.
	// Go has no lookaround, so the match takes the letter boundaries, and group 1 is the name.
	checkRussianName = regexp.MustCompile(`(?:^|\P{L})((?i:` +
		`куч(?:а|и|е|у|ей|ею|ам|ами|ах)?|дек(?:а|е|у|ом|и|ов|ам|ами|ах)?|стек(?:а|е|у|ом|и|ов|ам|ами|ах)?|массив\p{L}*|х[еэ]ш[- ]?таблиц\p{L}*|` +
		`(?:двоичн|бинарн)\p{L}*[` + checkSpace + `]+поиск\p{L}*|(?:два|двух|двумя)[` + checkSpace + `]+указател\p{L}*|скользящ\p{L}*[` + checkSpace + `]+окн\p{L}*|` +
		`динамическ\p{L}*[` + checkSpace + `]+программирован\p{L}*|сортировк\p{L}*|перестановк\p{L}*|подмножеств\p{L}*|подмассив\p{L}*|подпоследовательност\p{L}*|факториал\p{L}*` +
		`))(?:\P{L}|$)`)
)

// checkPython parses a Python literal of a test case, as pythonLiteral of test/sets.test.ts.
// The set files write Python literals in the JSON form with True and False. JSON true, false and null fail the parse.
func checkPython(text string) (any, error) {
	text = checkPythonToken.ReplaceAllStringFunc(text, func(token string) string {
		switch {
		case strings.HasPrefix(token, `"`):
			return token
		case token == "True":
			return "true"
		case token == "False":
			return "false"
		}
		return "?"
	})
	var value any
	err := json.Unmarshal([]byte(text), &value)
	return value, err
}

// checkBadTests reports a task without tests, with a wrong number of cases, an invalid mode/check/order,
// cross-mode fields, or a wrong method name.
func checkBadTests(task sets.Task) bool {
	tests := task.Tests
	if tests == nil || len(tests.Cases) < 4 || len(tests.Cases) > 6 {
		return true
	}
	switch tests.Check {
	case "", "return", "arg0", "prefix":
	default:
		return true
	}
	switch tests.Order {
	case "", "exact", "any", "any-nested":
	default:
		return true
	}
	isCF := strings.HasPrefix(task.Slug(), "cf-")
	switch tests.Mode {
	case "stdio":
		return !isCF || tests.Method != "" || tests.Check != "" || tests.Order != ""
	case "call":
		return isCF || !checkMethod.MatchString(tests.Method) || tests.IgnoreCase
	default:
		return true
	}
}

// checkBadCase reports a case without an expected answer, or with an input or an answer that the runner cannot read.
func checkBadCase(mode string, c sets.TestCase) bool {
	if c.Expected == nil {
		return true
	}
	if mode == "call" {
		input, err := checkPython(c.Input)
		if _, list := input.([]any); err != nil || !list {
			return true
		}
		_, err = checkPython(*c.Expected)
		return err != nil
	}
	return !strings.HasSuffix(c.Input, "\n") || strings.TrimSpace(*c.Expected) == ""
}

// checkBadStatement reports a statement without its example and constraints headings.
// The work window renders the statement as HTML, so a tag outside the list or any attribute fails.
func checkBadStatement(statement string) bool {
	if !strings.Contains(statement, "<h3>Пример 1</h3>") || !strings.Contains(statement, "<h3>Ограничения</h3>") {
		return true
	}
	return slices.ContainsFunc(checkTag.FindAllStringSubmatch(statement, -1), func(m []string) bool {
		return !checkStatementTag.MatchString(m[1]) || m[2] != ""
	})
}

// checkBadFragment reports HTML with a style or event attribute, or with a div that is not a rule.
func checkBadFragment(html string) bool {
	return checkAttribute.MatchString(html) || slices.ContainsFunc(checkDiv.FindAllStringSubmatchIndex(html, -1), func(m []int) bool { return m[2] < 0 })
}

// checkBadLesson reports a lesson without the lead paragraph first, with a style or event attribute, or with a div that is not a rule.
func checkBadLesson(lesson string) bool {
	return !strings.HasPrefix(lesson, `<p class="lead">`) || checkBadFragment(lesson)
}

// checkBadRow reports a row without cells, a tree row with pointers or a window, a reversed window, or an index outside the cells.
func checkBadRow(row sets.FigureRow) bool {
	if len(row.Cells) == 0 || row.Tree && (row.Pointers != nil || row.Window != nil) || row.Window != nil && row.Window[0] > row.Window[1] {
		return true
	}
	indexes := slices.Concat(row.Marked, row.Dimmed)
	if row.Pointers != nil {
		for _, pointer := range *row.Pointers {
			indexes = append(indexes, pointer.Cell)
		}
	}
	if row.Window != nil {
		indexes = append(indexes, row.Window[:]...)
	}
	return slices.ContainsFunc(indexes, func(index int) bool { return index < 0 || index >= len(row.Cells) })
}

// checkBadFigure reports a figure with a wrong ID, an empty title, no frames, or a frame without a caption or rows or with a bad row.
func checkBadFigure(figure sets.Figure) bool {
	if !checkSlug.MatchString(figure.ID) || strings.TrimSpace(figure.Title) == "" || len(figure.Frames) == 0 {
		return true
	}
	return slices.ContainsFunc(figure.Frames, func(frame sets.FigureFrame) bool {
		return strings.TrimSpace(frame.Caption) == "" || len(frame.Rows) == 0 || slices.ContainsFunc(frame.Rows, checkBadRow)
	})
}

// checkFigures returns the figure problems of an HTML text: a figure that is not an empty placeholder on its own line,
// placeholder IDs that are not the figure IDs in order, and bad figures.
func checkFigures(html string, figures []sets.Figure) []string {
	var problems []string
	if len(checkFigure.FindAllString(html, -1)) != len(checkPlaceholder.FindAllString(html, -1)) {
		problems = append(problems, "a figure that is not a placeholder")
	}
	got, want := []string{}, []string{}
	for _, m := range checkFigureID.FindAllStringSubmatch(html, -1) {
		got = append(got, m[1])
	}
	for _, figure := range figures {
		want = append(want, figure.ID)
		if checkBadFigure(figure) {
			problems = append(problems, "bad figure "+figure.ID)
		}
	}
	if !slices.Equal(got, want) {
		problems = append(problems, fmt.Sprintf("figure placeholders %q, want %q", got, want))
	}
	return problems
}

// checkSetContent is the check "$name content". all is the learning sets of the source of the set.
func checkSetContent(t *testing.T, all []sets.LearningSet, set sets.LearningSet) {
	t.Helper()
	same := 0
	for _, other := range all {
		if other.Slug == set.Slug {
			same++
		}
	}
	if same != 1 {
		t.Errorf("%d learning sets have the slug %q, want 1", same, set.Slug)
	}
	if !checkSlug.MatchString(set.Slug) {
		t.Errorf("slug %q has a wrong format", set.Slug)
	}
	if want := normalizeTopics(set.Topics, ""); !slices.Equal(set.Topics, want) {
		t.Errorf("topics = %q, want %q", set.Topics, want)
	}
	var slugs, topics, badSlugs, badTitles, badDifficulties, specs, cases, statements []string
	for _, task := range set.Tasks() {
		slug := task.Slug()
		slugs = append(slugs, slug)
		if !slices.Equal(task.Topics, normalizeTopics(task.Topics, slug)) {
			topics = append(topics, slug)
		}
		if !checkSlug.MatchString(slug) {
			badSlugs = append(badSlugs, slug)
		}
		if strings.TrimSpace(task.Title) == "" {
			badTitles = append(badTitles, slug)
		}
		switch task.Difficulty {
		case "easy", "medium", "hard":
		default:
			badDifficulties = append(badDifficulties, fmt.Sprintf("%s (%q)", slug, task.Difficulty))
		}
		if checkBadTests(task) {
			specs = append(specs, slug)
		}
		if task.Tests != nil {
			for _, c := range task.Tests.Cases {
				if checkBadCase(task.Tests.Mode, c) {
					cases = append(cases, slug+": "+c.Input)
				}
			}
		}
		if checkBadStatement(task.Statement) {
			statements = append(statements, slug)
		}
	}
	checkNone(t, "tasks with topics that are not normalized", topics)
	checkNone(t, "task slugs with a wrong format", badSlugs)
	checkNone(t, "tasks without a title", badTitles)
	checkNone(t, "tasks with an invalid difficulty", badDifficulties)
	checkNone(t, "repeated tasks", checkRepeated(slugs))
	checkNone(t, "tasks with wrong tests", specs)
	checkNone(t, "test cases with a wrong input or answer", cases)
	checkNone(t, "tasks with a wrong statement", statements)
	var blank, sizes, linkCounts, links, insecure, badLinks, long, tags, lessons, figures []string
	for i, chapter := range set.Chapters {
		number := fmt.Sprint(i + 1)
		if strings.TrimSpace(chapter.Title) == "" || strings.TrimSpace(chapter.Summary) == "" {
			blank = append(blank, chapter.Title)
		}
		least := 3
		if strings.Contains(chapter.Lesson, "data-exercise=") {
			least = 0
		}
		if len(chapter.Tasks) < least || len(chapter.Tasks) > 5 || len(chapter.Cards) < 6 || len(chapter.Cards) > 8 {
			sizes = append(sizes, chapter.Title)
		}
		if len(chapter.Links) < 3 || len(chapter.Links) > 5 {
			linkCounts = append(linkCounts, chapter.Title)
		}
		for _, link := range chapter.Links {
			links = append(links, link.URL)
			if u, err := url.Parse(link.URL); err != nil || u.Scheme != "https" || u.Host == "" {
				insecure = append(insecure, link.URL)
			}
			if strings.TrimSpace(link.Title) == "" || strings.TrimSpace(link.Source) == "" {
				badLinks = append(badLinks, link.URL)
			}
		}
		// The length of a JavaScript string is its count of UTF-16 code units.
		if length := len(utf16.Encode([]rune(htmlText(chapter.Lesson)))); length >= 24000 {
			long = append(long, fmt.Sprintf("chapter %d: %d", i+1, length))
		}
		for _, m := range checkLessonTag.FindAllStringSubmatch(chapter.Lesson, -1) {
			if !checkFragmentTag.MatchString(m[1]) {
				tags = append(tags, m[1])
			}
		}
		if checkBadLesson(chapter.Lesson) {
			lessons = append(lessons, number)
		}
		for _, problem := range checkFigures(chapter.Lesson, chapter.Figures) {
			figures = append(figures, "chapter "+number+": "+problem)
		}
	}
	checkNone(t, "chapters without a title or a summary", blank)
	checkNone(t, "chapters with a wrong number of tasks or cards", sizes)
	checkNone(t, "chapters with a wrong number of links", linkCounts)
	checkNone(t, "links that are not https with a host", insecure)
	checkNone(t, "links without a title or a source", badLinks)
	checkNone(t, "repeated links", checkRepeated(links))
	checkNone(t, "lessons with 24000 or more characters of text", long)
	checkNone(t, "lesson tags outside the list", tags)
	checkNone(t, "chapters with a wrong lesson start, attribute or div", lessons)
	checkNone(t, "chapter figures", figures)
}

// checkChapterCosts is the check "$name states problem costs with English topics".
func checkChapterCosts(t *testing.T, chapter sets.Chapter) {
	t.Helper()
	var costs, topics []string
	for _, task := range chapter.Tasks {
		if !strings.Contains(task.Note, "Время:") || !strings.Contains(task.Note, "Память:") || !strings.Contains(task.Note, "O(") {
			costs = append(costs, task.Slug())
		}
		if slices.ContainsFunc(task.Topics, checkCyrillic.MatchString) || len(checkRepeated(task.Topics)) > 0 {
			topics = append(topics, task.Slug())
		}
	}
	checkNone(t, "tasks without the time and memory costs", costs)
	checkNone(t, "tasks with Russian or repeated topics", topics)
	if !strings.Contains(chapter.Lesson, "Дополнительная память") {
		t.Error("the lesson does not contain Дополнительная память")
	}
}

// checkStrings returns every string of a decoded JSON value, except the values of the url keys.
func checkStrings(value any) []string {
	var texts []string
	switch value := value.(type) {
	case string:
		texts = append(texts, value)
	case []any:
		for _, item := range value {
			texts = append(texts, checkStrings(item)...)
		}
	case map[string]any:
		for _, key := range slices.Sorted(maps.Keys(value)) {
			if key != "url" {
				texts = append(texts, checkStrings(value[key])...)
			}
		}
	}
	return texts
}

// checkRussianNames returns each match of checkRussianName in the text, as text.match of JavaScript with the g flag.
// The next search starts at the end of the name, so the letter boundary after a name can be the boundary before the next name.
func checkRussianNames(text string) []string {
	var names []string
	for start := 0; ; {
		m := checkRussianName.FindStringSubmatchIndex(text[start:])
		if m == nil {
			return names
		}
		names = append(names, text[start+m[2]:start+m[3]])
		start += m[3]
	}
}

// checkEnglishNames is the check "$name names the data structures in English". It checks each string of the JSON of the value.
// Technical names stay English. Ordinary Russian words such as a table row or a line of people remain valid.
func checkEnglishNames(t *testing.T, value any) {
	t.Helper()
	data, err := json.Marshal(value)
	if err != nil {
		t.Fatal(err)
	}
	var decoded any
	if err := json.Unmarshal(data, &decoded); err != nil {
		t.Fatal(err)
	}
	var names []string
	for _, text := range checkStrings(decoded) {
		names = append(names, checkRussianNames(text)...)
	}
	checkNone(t, "Russian names of data structures", names)
}

// checkDeckProblems returns consistency and per-card feedback problems for a chapter deck.
func checkDeckProblems(cards []sets.Card) []string {
	var problems []string
	if len(cards) == 0 {
		return []string{"the deck has no cards"}
	}
	for _, card := range cards {
		if strings.TrimSpace(card.Prompt) == "" {
			problems = append(problems, card.ID+": missing prompt")
		}
		if strings.TrimSpace(card.Explain) == "" {
			problems = append(problems, card.ID+": missing explain")
		}
		switch card.Type {
		case "choice", "code":
			if len(card.Options) < 2 {
				problems = append(problems, card.ID+": fewer than 2 options")
			}
			if len(checkRepeated(card.Options)) > 0 {
				problems = append(problems, card.ID+": duplicate options")
			}
			index, ok := card.Answer.(int)
			if !ok || index < 0 || index >= len(card.Options) {
				problems = append(problems, card.ID+": answer outside options")
			}
			if card.Type == "code" {
				if strings.TrimSpace(card.Code) == "" || strings.TrimSpace(card.Language) == "" {
					problems = append(problems, card.ID+": missing code or language")
				}
				// A code card shows code to read, or code with one blank to fill.
				if strings.Count(card.Code, "___") > 1 {
					problems = append(problems, card.ID+": more than one blank")
				}
			} else if card.Code != "" || card.Language != "" {
				problems = append(problems, card.ID+": code or language on non-code card")
			}
			if len(card.CommonMistakes) > 0 || card.WrongHint != "" {
				problems = append(problems, card.ID+": short feedback fields on non-short card")
			}
			if len(card.OptionExplains) > 0 {
				if len(card.OptionExplains) != len(card.Options) {
					problems = append(problems, card.ID+": optionExplains length mismatch")
				} else if ok && index >= 0 && index < len(card.Options) {
					if strings.TrimSpace(card.OptionExplains[index]) != "" {
						problems = append(problems, card.ID+": right option must have empty optionExplain")
					}
					for i, item := range card.OptionExplains {
						if i != index && strings.TrimSpace(item) == "" {
							problems = append(problems, fmt.Sprintf("%s: optionExplains[%d] is empty", card.ID, i))
						}
					}
				}
			} else {
				problems = append(problems, card.ID+": missing optionExplains")
			}
		case "short":
			if card.Code != "" || card.Language != "" {
				problems = append(problems, card.ID+": code or language on non-code card")
			}
			if len(card.Options) > 0 {
				problems = append(problems, card.ID+": options on short card")
			}
			// The grader compares the whole answer string, so a short answer is one integer: "3, 1, 4" typed as "3,1,4" would be wrong.
			answer, ok := card.Answer.(string)
			if !ok || !checkInteger.MatchString(answer) {
				problems = append(problems, card.ID+": short answer is not one integer")
			}
			if len(card.OptionExplains) > 0 {
				problems = append(problems, card.ID+": optionExplains on short card")
			}
			for _, key := range slices.Sorted(maps.Keys(card.CommonMistakes)) {
				if !checkInteger.MatchString(key) {
					problems = append(problems, fmt.Sprintf("%s: commonMistakes key %q is not one integer", card.ID, key))
				}
				if ok && key == answer {
					problems = append(problems, fmt.Sprintf("%s: commonMistakes key %q equals answer", card.ID, key))
				}
				if strings.TrimSpace(card.CommonMistakes[key]) == "" {
					problems = append(problems, fmt.Sprintf("%s: commonMistakes[%q] is empty", card.ID, key))
				}
			}
			if strings.TrimSpace(card.WrongHint) == "" {
				problems = append(problems, card.ID+": missing wrongHint")
			}
		default:
			problems = append(problems, fmt.Sprintf("%s: unknown card type %q", card.ID, card.Type))
		}
	}
	return problems
}

// checkDeck is the check "$name has consistent cards".
func checkDeck(t *testing.T, cards []sets.Card) {
	t.Helper()
	checkNone(t, "card problems", checkDeckProblems(cards))
}

func TestSetChapterStatesCostsWithEnglishTopics(t *testing.T) {
	for _, set := range content.Sets {
		for i, chapter := range set.Chapters {
			t.Run(fmt.Sprintf("%s/%d", set.Slug, i+1), func(t *testing.T) {
				checkChapterCosts(t, chapter)
			})
		}
	}
}

func TestSetContent(t *testing.T) {
	for _, set := range content.Sets {
		t.Run(set.Slug, func(t *testing.T) { checkSetContent(t, content.Sets, set) })
	}
}

func TestSetNamesDataStructuresInEnglish(t *testing.T) {
	for _, set := range content.Sets {
		t.Run(set.Slug, func(t *testing.T) { checkEnglishNames(t, set) })
	}
}

func TestSetDeckHasConsistentCards(t *testing.T) {
	for _, set := range content.Sets {
		for i, chapter := range set.Chapters {
			t.Run(fmt.Sprintf("%s-%d deck", set.Slug, i+1), func(t *testing.T) {
				checkDeck(t, chapter.Cards)
			})
		}
	}
}

func TestCheckDeckFeedback(t *testing.T) {
	validChoice := sets.Card{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"a", "b"}, Answer: 1, Explain: "Because b.", OptionExplains: []string{"Trap a.", ""}}
	validCode := sets.Card{ID: "c2", Type: "code", Prompt: "?", Language: "python", Code: "x = ___", Options: []string{"1", "2"}, Answer: 0, Explain: "Because 1.", OptionExplains: []string{"", "Trap 2."}}
	validShort := sets.Card{ID: "c3", Type: "short", Prompt: "?", Answer: "5", Explain: "Because 5.", CommonMistakes: map[string]string{"6": "Off by one."}, WrongHint: "Recount."}
	tests := []struct {
		name  string
		cards []sets.Card
		want  []string
	}{
		{name: "accepts valid feedback cards", cards: []sets.Card{validChoice, validCode, validShort}},
		{name: "rejects choice missing optionExplains", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"a", "b"}, Answer: 0, Explain: "ok"},
		}, want: []string{"c1: missing optionExplains"}},
		{name: "rejects code missing optionExplains", cards: []sets.Card{
			{ID: "c2", Type: "code", Prompt: "?", Language: "python", Code: "x = ___", Options: []string{"1", "2"}, Answer: 0, Explain: "ok"},
		}, want: []string{"c2: missing optionExplains"}},
		{name: "rejects short missing wrongHint", cards: []sets.Card{
			{ID: "c3", Type: "short", Prompt: "?", Answer: "5", Explain: "ok"},
		}, want: []string{"c3: missing wrongHint"}},
		{name: "rejects optionExplains length mismatch", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"a", "b"}, Answer: 0, Explain: "ok", OptionExplains: []string{""}},
		}, want: []string{"c1: optionExplains length mismatch"}},
		{name: "rejects non-empty optionExplain on right option", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"a", "b"}, Answer: 0, Explain: "ok", OptionExplains: []string{"No", "Trap"}},
		}, want: []string{"c1: right option must have empty optionExplain"}},
		{name: "rejects blank optionExplain on wrong option", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"a", "b"}, Answer: 0, Explain: "ok", OptionExplains: []string{"", "  "}},
		}, want: []string{"c1: optionExplains[1] is empty"}},
		{name: "rejects short fields on choice card", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"a", "b"}, Answer: 0, Explain: "ok", OptionExplains: []string{"", "Trap"}, CommonMistakes: map[string]string{"1": "x"}, WrongHint: "y"},
		}, want: []string{"c1: short feedback fields on non-short card"}},
		{name: "rejects optionExplains on short card", cards: []sets.Card{
			{ID: "c3", Type: "short", Prompt: "?", Answer: "5", Explain: "ok", OptionExplains: []string{"x"}, WrongHint: "Hint."},
		}, want: []string{"c3: optionExplains on short card"}},
		{name: "rejects choice missing prompt", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: " ", Options: []string{"a", "b"}, Answer: 0, Explain: "ok", OptionExplains: []string{"", "Trap"}},
		}, want: []string{"c1: missing prompt"}},
		{name: "rejects choice with fewer than 2 options", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"a"}, Answer: 0, Explain: "ok", OptionExplains: []string{""}},
		}, want: []string{"c1: fewer than 2 options"}},
		{name: "rejects choice with duplicate options", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"a", "a"}, Answer: 0, Explain: "ok", OptionExplains: []string{"", "Trap"}},
		}, want: []string{"c1: duplicate options"}},
		{name: "rejects choice with code or language", cards: []sets.Card{
			{ID: "c1", Type: "choice", Prompt: "?", Language: "python", Code: "x = 1", Options: []string{"a", "b"}, Answer: 0, Explain: "ok", OptionExplains: []string{"", "Trap"}},
		}, want: []string{"c1: code or language on non-code card"}},
		{name: "rejects code missing code or language", cards: []sets.Card{
			{ID: "c2", Type: "code", Prompt: "?", Options: []string{"1", "2"}, Answer: 0, Explain: "ok", OptionExplains: []string{"", "Trap"}},
		}, want: []string{"c2: missing code or language"}},
		{name: "rejects short with code or options", cards: []sets.Card{
			{ID: "c3", Type: "short", Prompt: "?", Language: "python", Options: []string{"5"}, Answer: "5", Explain: "ok", WrongHint: "Hint."},
		}, want: []string{"c3: code or language on non-code card", "c3: options on short card"}},
		{name: "rejects invalid short commonMistakes entries", cards: []sets.Card{
			{ID: "c3", Type: "short", Prompt: "?", Answer: "5", Explain: "ok", CommonMistakes: map[string]string{"5": "same", "abc": "bad", "6": " "}, WrongHint: "Hint."},
		}, want: []string{
			`c3: commonMistakes key "5" equals answer`,
			`c3: commonMistakes["6"] is empty`,
			`c3: commonMistakes key "abc" is not one integer`,
		}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := checkDeckProblems(tt.cards); !slices.Equal(got, tt.want) {
				t.Errorf("checkDeckProblems() = %q, want %q", got, tt.want)
			}
		})
	}
}

func TestCheckBadTests(t *testing.T) {
	validCases := make([]sets.TestCase, 4)
	for i := range validCases {
		validCases[i] = sets.TestCase{Input: "[1]", Expected: new("1")}
	}
	tests := []struct {
		name string
		task sets.Task
		want bool
	}{
		{
			name: "valid call spec",
			task: sets.Task{URL: "https://leetcode.com/problems/two-sum/", Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "twoSum", Check: "return", Order: "any"}, Cases: validCases}},
			want: false,
		},
		{
			name: "valid stdio spec",
			task: sets.Task{URL: "https://codeforces.com/problemset/problem/1/A", Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio", IgnoreCase: true}, Cases: validCases}},
			want: false,
		},
		{
			name: "invalid check value",
			task: sets.Task{URL: "https://leetcode.com/problems/two-sum/", Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "twoSum", Check: "stdout"}, Cases: validCases}},
			want: true,
		},
		{
			name: "invalid order value",
			task: sets.Task{URL: "https://leetcode.com/problems/two-sum/", Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "twoSum", Order: "sorted"}, Cases: validCases}},
			want: true,
		},
		{
			name: "stdio with call fields",
			task: sets.Task{URL: "https://codeforces.com/problemset/problem/1/A", Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio", Method: "solve"}, Cases: validCases}},
			want: true,
		},
		{
			name: "stdio with order",
			task: sets.Task{URL: "https://codeforces.com/problemset/problem/1/A", Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "stdio", Order: "any"}, Cases: validCases}},
			want: true,
		},
		{
			name: "call with ignoreCase",
			task: sets.Task{URL: "https://leetcode.com/problems/two-sum/", Tests: &sets.TaskTests{TestSpec: sets.TestSpec{Mode: "call", Method: "twoSum", IgnoreCase: true}, Cases: validCases}},
			want: true,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := checkBadTests(tt.task); got != tt.want {
				t.Errorf("checkBadTests() = %v, want %v", got, tt.want)
			}
		})
	}
}

func TestSetsUseEachProblemInOnlyOneChapter(t *testing.T) {
	chapters := map[string]string{}
	var repeated []string
	for _, set := range content.Sets {
		for i, chapter := range set.Chapters {
			place := fmt.Sprintf("%s/%d", set.Slug, i+1)
			for _, task := range chapter.Tasks {
				if first, ok := chapters[task.Slug()]; ok {
					repeated = append(repeated, fmt.Sprintf("%s in %s and %s", task.Slug(), first, place))
					continue
				}
				chapters[task.Slug()] = place
			}
		}
	}
	checkNone(t, "problems in more than one chapter", repeated)
}

// checkPrerequisites returns each prerequisite that is not an earlier chapter, names the previous chapter of the same set, or repeats an earlier prerequisite of the same chapter.
func checkPrerequisites(all []sets.LearningSet) []string {
	var bad []string
	earlier := map[sets.Prerequisite]bool{}
	for _, set := range all {
		for i, chapter := range set.Chapters {
			seen := map[sets.Prerequisite]bool{}
			for _, need := range chapter.Prerequisites {
				if !earlier[need] || need.Set == set.Slug && need.Chapter == int64(i) || seen[need] {
					bad = append(bad, fmt.Sprintf("%s/%d needs %s/%d", set.Slug, i+1, need.Set, need.Chapter))
				}
				seen[need] = true
			}
			earlier[sets.Prerequisite{Set: set.Slug, Chapter: int64(i + 1)}] = true
		}
	}
	return bad
}

// The fixture has learning sets a (2 chapters) and b (3 chapters) in this order. Each case gives one chapter a list of prerequisites.
func TestCheckPrerequisites(t *testing.T) {
	tests := []struct {
		name    string
		set     string
		chapter int
		needs   []sets.Prerequisite
		bad     []string
	}{
		{name: "chapter of an earlier set", set: "b", chapter: 1, needs: []sets.Prerequisite{{Set: "a", Chapter: 2}}, bad: nil},
		{name: "earlier chapter of the same set", set: "b", chapter: 3, needs: []sets.Prerequisite{{Set: "b", Chapter: 1}}, bad: nil},
		{name: "previous chapter of the same set", set: "b", chapter: 2, needs: []sets.Prerequisite{{Set: "b", Chapter: 1}}, bad: []string{"b/2 needs b/1"}},
		{name: "duplicate prerequisite", set: "b", chapter: 1, needs: []sets.Prerequisite{{Set: "a", Chapter: 1}, {Set: "a", Chapter: 1}}, bad: []string{"b/1 needs a/1"}},
		{name: "unknown set", set: "b", chapter: 1, needs: []sets.Prerequisite{{Set: "c", Chapter: 1}}, bad: []string{"b/1 needs c/1"}},
		{name: "chapter 0", set: "b", chapter: 1, needs: []sets.Prerequisite{{Set: "a", Chapter: 0}}, bad: []string{"b/1 needs a/0"}},
		{name: "chapter after the last chapter", set: "b", chapter: 1, needs: []sets.Prerequisite{{Set: "a", Chapter: 3}}, bad: []string{"b/1 needs a/3"}},
		{name: "own chapter", set: "b", chapter: 2, needs: []sets.Prerequisite{{Set: "b", Chapter: 2}}, bad: []string{"b/2 needs b/2"}},
		{name: "later chapter of the same set", set: "a", chapter: 1, needs: []sets.Prerequisite{{Set: "a", Chapter: 2}}, bad: []string{"a/1 needs a/2"}},
		{name: "chapter of a later set", set: "a", chapter: 2, needs: []sets.Prerequisite{{Set: "b", Chapter: 1}}, bad: []string{"a/2 needs b/1"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			all := []sets.LearningSet{{Slug: "a", Chapters: make([]sets.Chapter, 2)}, {Slug: "b", Chapters: make([]sets.Chapter, 3)}}
			for i := range all {
				if all[i].Slug == tt.set {
					all[i].Chapters[tt.chapter-1].Prerequisites = tt.needs
				}
			}
			if got := checkPrerequisites(all); !slices.Equal(got, tt.bad) {
				t.Errorf("bad prerequisites = %q, want %q", got, tt.bad)
			}
		})
	}
}

func TestSetsNamePrerequisitesBeforeTheChapter(t *testing.T) {
	checkNone(t, "prerequisites that are not an earlier chapter", checkPrerequisites(content.Sets))
}

// checkSetGroups returns each learning set with an empty group or with a group that repeats after another group.
func checkSetGroups(all []sets.LearningSet) []string {
	var bad []string
	seen := map[string]bool{}
	prev := ""
	for _, set := range all {
		group := strings.TrimSpace(set.Group)
		if group == "" {
			bad = append(bad, fmt.Sprintf("%s has an empty group", set.Slug))
			prev = ""
			continue
		}
		if group != prev && seen[group] {
			bad = append(bad, fmt.Sprintf("%s repeats group %q", set.Slug, group))
		}
		seen[group] = true
		prev = group
	}
	return bad
}

func TestCheckSetGroups(t *testing.T) {
	tests := []struct {
		name string
		all  []sets.LearningSet
		bad  []string
	}{
		{
			name: "contiguous groups",
			all: []sets.LearningSet{
				{Slug: "a", Group: "Основа"},
				{Slug: "b", Group: "Комбинаторика"},
				{Slug: "c", Group: "Комбинаторика"},
			},
			bad: nil,
		},
		{
			name: "empty group",
			all:  []sets.LearningSet{{Slug: "a", Group: ""}},
			bad:  []string{"a has an empty group"},
		},
		{
			name: "whitespace-only group",
			all:  []sets.LearningSet{{Slug: "a", Group: "   \t"}},
			bad:  []string{"a has an empty group"},
		},
		{
			name: "non-contiguous repeated group",
			all: []sets.LearningSet{
				{Slug: "a", Group: "Основа"},
				{Slug: "b", Group: "Комбинаторика"},
				{Slug: "c", Group: "Основа"},
			},
			bad: []string{`c repeats group "Основа"`},
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if got := checkSetGroups(tt.all); !slices.Equal(got, tt.bad) {
				t.Errorf("bad set groups = %q, want %q", got, tt.bad)
			}
		})
	}
}

func TestSetsHaveContiguousGroups(t *testing.T) {
	checkNone(t, "learning sets with wrong groups", checkSetGroups(content.Sets))
}

func TestSetsHaveUniqueCardIDs(t *testing.T) {
	var ids []string
	for _, set := range content.Sets {
		for _, chapter := range set.Chapters {
			for _, card := range chapter.Cards {
				ids = append(ids, card.ID)
			}
		}
	}
	checkNone(t, "repeated card IDs", checkRepeated(ids))
}

func TestSetsHaveUniqueFigureIDs(t *testing.T) {
	var ids []string
	for _, set := range content.Sets {
		for _, chapter := range set.Chapters {
			for _, figure := range chapter.Figures {
				ids = append(ids, figure.ID)
			}
		}
	}
	checkNone(t, "repeated figure IDs", checkRepeated(ids))
}

// The cases of taskSlug and taskLabel of test/sets.test.ts. number is nil for a task without a number.
func TestTaskSlugAndLabel(t *testing.T) {
	tests := []struct {
		name   string
		url    string
		number *int64
		slug   string
		label  string
	}{
		{name: "LeetCode task with a number", url: "https://leetcode.com/problems/subsets/", number: new(int64(78)), slug: "subsets", label: "LeetCode 78"},
		{name: "LeetCode task without a number", url: "https://leetcode.com/problems/subsets/", number: nil, slug: "subsets", label: "LeetCode"},
		{name: "Codeforces task", url: "https://codeforces.com/contest/1234/problem/B1", number: nil, slug: "cf-1234-b1", label: "Codeforces 1234B1"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			task := sets.Task{URL: tt.url, Number: tt.number, Title: "Task", Difficulty: "easy", Topics: []string{}}
			if got := task.Slug(); got != tt.slug {
				t.Errorf("slug = %q, want %q", got, tt.slug)
			}
			if got := task.Label(); got != tt.label {
				t.Errorf("label = %q, want %q", got, tt.label)
			}
		})
	}
}
