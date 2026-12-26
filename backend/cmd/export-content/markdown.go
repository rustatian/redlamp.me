package main

import (
	"bytes"
	"fmt"
	"strconv"
	"strings"

	"golang.org/x/net/html"
	"golang.org/x/net/html/atom"
)

// inlineExercise holds one interactive lesson exercise migrated from complexity chapter HTML.
type inlineExercise struct {
	ID          string `json:"id"`
	Question    string `json:"question"`
	Answer      string `json:"answer"`
	Hint        string `json:"hint"`
	Explanation string `json:"explanation"`
}

// convertedDoc holds the lossless Markdown output plus extracted metadata.
type convertedDoc struct {
	Markdown        string
	EditorialCredit string
	Exercises       []inlineExercise
}

// parseHTMLFragment parses an HTML fragment in a synthetic <div> context using golang.org/x/net/html.
func parseHTMLFragment(src string) ([]*html.Node, error) {
	ctx := &html.Node{
		Type:     html.ElementNode,
		DataAtom: atom.Div,
		Data:     "div",
	}
	return html.ParseFragment(strings.NewReader(src), ctx)
}

func nodeAttr(n *html.Node, name string) string {
	for _, a := range n.Attr {
		if a.Key == name {
			return a.Val
		}
	}
	return ""
}

func hasElementChild(n *html.Node) bool {
	for c := n.FirstChild; c != nil; c = c.NextSibling {
		if c.Type == html.ElementNode {
			return true
		}
	}
	return false
}

func nodeRawText(n *html.Node) string {
	var out strings.Builder
	var walk func(*html.Node)
	walk = func(cur *html.Node) {
		if cur.Type == html.TextNode {
			out.WriteString(cur.Data)
			return
		}
		for c := cur.FirstChild; c != nil; c = c.NextSibling {
			walk(c)
		}
	}
	walk(n)
	return out.String()
}

func needsScriptParens(s string) bool {
	return strings.ContainsAny(s, " \t\n+-−*·/^_,=")
}

// nodePlainText renders DOM text while preserving <sup> as ^ and <sub> as _ so exponents
// and subscripts never collapse into wrong digits (for example 10<sup>9</sup> -> 10^9).
func nodePlainText(n *html.Node) string {
	var out strings.Builder
	var walk func(*html.Node)
	walk = func(cur *html.Node) {
		switch cur.Type {
		case html.TextNode:
			out.WriteString(cur.Data)
		case html.ElementNode:
			switch cur.Data {
			case "sup":
				var inner strings.Builder
				for c := cur.FirstChild; c != nil; c = c.NextSibling {
					inner.WriteString(nodePlainText(c))
				}
				val := strings.TrimSpace(inner.String())
				if val != "" {
					if needsScriptParens(val) {
						out.WriteString("^(" + val + ")")
					} else {
						out.WriteString("^" + val)
					}
				}
				return
			case "sub":
				var inner strings.Builder
				for c := cur.FirstChild; c != nil; c = c.NextSibling {
					inner.WriteString(nodePlainText(c))
				}
				val := strings.TrimSpace(inner.String())
				if val != "" {
					if needsScriptParens(val) {
						out.WriteString("_(" + val + ")")
					} else {
						out.WriteString("_" + val)
					}
				}
				return
			}
			for c := cur.FirstChild; c != nil; c = c.NextSibling {
				walk(c)
			}
		}
	}
	walk(n)
	return out.String()
}

func renderHTMLNode(n *html.Node) (string, error) {
	var buf bytes.Buffer
	if err := html.Render(&buf, n); err != nil {
		return "", err
	}
	return buf.String(), nil
}

// htmlToMarkdown converts a validated redlamp.me HTML fragment into lossless Markdown using HTML DOM nodes.
func htmlToMarkdown(src string, extractCredit bool) (convertedDoc, error) {
	nodes, err := parseHTMLFragment(strings.TrimSpace(src))
	if err != nil {
		return convertedDoc{}, err
	}
	var result convertedDoc
	blocks, err := renderBlockNodes(nodes, extractCredit, &result)
	if err != nil {
		return convertedDoc{}, err
	}
	result.Markdown = strings.Join(blocks, "\n\n") + "\n"
	return result, nil
}

func isBlockElement(tag string) bool {
	switch tag {
	case "h2", "h3", "p", "figure", "div", "pre", "ul", "ol", "table", "details":
		return true
	}
	return false
}

func renderBlockNodes(nodes []*html.Node, extractCredit bool, doc *convertedDoc) ([]string, error) {
	var out []string
	var inlineBuf strings.Builder

	flushInline := func() {
		text := strings.TrimSpace(inlineBuf.String())
		inlineBuf.Reset()
		if text != "" {
			out = append(out, text)
		}
	}

	for _, n := range nodes {
		switch n.Type {
		case html.TextNode:
			if strings.TrimSpace(n.Data) == "" && inlineBuf.Len() == 0 {
				continue
			}
			inlineBuf.WriteString(escapeMathAnglesInText(n.Data))
		case html.CommentNode:
			flushInline()
			out = append(out, "<!--"+n.Data+"-->")
		case html.ElementNode:
			if !isBlockElement(n.Data) {
				if isInlineElement(n.Data) {
					rendered, err := renderInlineNode(n)
					if err != nil {
						return nil, err
					}
					inlineBuf.WriteString(rendered)
					continue
				}
				return nil, fmt.Errorf("unexpected top-level tag <%s>", n.Data)
			}
			flushInline()
			block, skip, err := renderOneBlock(n, extractCredit, doc)
			if err != nil {
				return nil, err
			}
			if !skip {
				out = append(out, block)
			}
		}
	}
	flushInline()
	return out, nil
}

func childSlice(parent *html.Node) []*html.Node {
	var items []*html.Node
	for c := parent.FirstChild; c != nil; c = c.NextSibling {
		items = append(items, c)
	}
	return items
}

func renderOneBlock(n *html.Node, extractCredit bool, doc *convertedDoc) (string, bool, error) {
	switch n.Data {
	case "h2":
		text, err := renderInlineChildren(n)
		if err != nil {
			return "", false, err
		}
		text = strings.TrimSpace(text)
		if id := nodeAttr(n, "id"); id != "" {
			return fmt.Sprintf("## %s {#%s}", text, id), false, nil
		}
		return "## " + text, false, nil

	case "h3":
		text, err := renderInlineChildren(n)
		if err != nil {
			return "", false, err
		}
		return "### " + strings.TrimSpace(text), false, nil

	case "p":
		cls := nodeAttr(n, "class")
		if extractCredit && cls == "small" {
			doc.EditorialCredit = strings.TrimSpace(nodeRawText(n))
			return "", true, nil
		}
		body, err := renderInlineChildren(n)
		if err != nil {
			return "", false, err
		}
		body = strings.TrimSpace(body)
		if cls == "lead" {
			return ":::lead\n" + body + "\n:::", false, nil
		}
		return body, false, nil

	case "figure":
		id := nodeAttr(n, "data-figure")
		if id == "" {
			return "", false, fmt.Errorf("figure without data-figure attribute")
		}
		return fmt.Sprintf("::figure{id=%q}", id), false, nil

	case "div":
		if exID := nodeAttr(n, "data-exercise"); exID != "" {
			doc.Exercises = append(doc.Exercises, inlineExercise{
				ID:          exID,
				Question:    nodeAttr(n, "data-question"),
				Answer:      nodeAttr(n, "data-answer"),
				Hint:        nodeAttr(n, "data-hint"),
				Explanation: nodeAttr(n, "data-explanation"),
			})
			return fmt.Sprintf("::exercise{id=%q}", exID), false, nil
		}
		if nodeAttr(n, "class") == "rule" {
			sub, err := renderBlockNodes(childSlice(n), false, doc)
			if err != nil {
				return "", false, err
			}
			return ":::rule\n" + strings.Join(sub, "\n\n") + "\n:::", false, nil
		}
		return "", false, fmt.Errorf("unexpected div with class %q", nodeAttr(n, "class"))

	case "pre":
		return renderPreNode(n), false, nil

	case "ul":
		listMD, err := renderListNode(n, false, 1, 0)
		return listMD, false, err

	case "ol":
		start := 1
		if rawStart := nodeAttr(n, "start"); rawStart != "" {
			num, err := strconv.Atoi(rawStart)
			if err != nil {
				return "", false, fmt.Errorf("invalid ol start %q: %w", rawStart, err)
			}
			start = num
		}
		listMD, err := renderListNode(n, true, start, 0)
		return listMD, false, err

	case "table":
		raw, err := renderHTMLNode(n)
		if err != nil {
			return "", false, err
		}
		return strings.TrimSpace(raw), false, nil

	case "details":
		detMD, err := renderDetailsNode(n, doc)
		return detMD, false, err

	default:
		return "", false, fmt.Errorf("unexpected top-level tag <%s>", n.Data)
	}
}

func renderPreNode(n *html.Node) string {
	var codeNode *html.Node
	for c := n.FirstChild; c != nil; c = c.NextSibling {
		if c.Type == html.ElementNode && c.Data == "code" {
			codeNode = c
			break
		}
	}
	if codeNode != nil {
		lang := strings.TrimPrefix(nodeAttr(codeNode, "class"), "language-")
		info := lang
		if nodeAttr(n, "class") == "no-run" {
			if info != "" {
				info += " no-run"
			} else {
				info = "no-run"
			}
		}
		text := strings.TrimSuffix(nodeRawText(codeNode), "\n")
		return "```" + info + "\n" + text + "\n```"
	}
	text := strings.TrimSuffix(nodePlainText(n), "\n")
	return "```text\n" + text + "\n```"
}

func renderDetailsNode(n *html.Node, doc *convertedDoc) (string, error) {
	children := childSlice(n)
	var summaryNode *html.Node
	var rest []*html.Node
	for _, c := range children {
		if summaryNode == nil {
			if c.Type == html.TextNode && strings.TrimSpace(c.Data) == "" {
				continue
			}
			if c.Type == html.ElementNode && c.Data == "summary" {
				summaryNode = c
				continue
			}
			return "", fmt.Errorf("details missing leading <summary>")
		}
		rest = append(rest, c)
	}
	if summaryNode == nil {
		return "", fmt.Errorf("details missing <summary>")
	}
	var summaryBuf strings.Builder
	for c := summaryNode.FirstChild; c != nil; c = c.NextSibling {
		raw, err := renderHTMLNode(c)
		if err != nil {
			return "", err
		}
		summaryBuf.WriteString(raw)
	}
	summary := strings.TrimSpace(summaryBuf.String())
	bodyBlocks, err := renderBlockNodes(rest, false, doc)
	if err != nil {
		return "", err
	}
	return "<details>\n<summary>" + summary + "</summary>\n\n" + strings.Join(bodyBlocks, "\n\n") + "\n\n</details>", nil
}

func renderListNode(n *html.Node, ordered bool, start int, depth int) (string, error) {
	var lines []string
	index := start
	pad := strings.Repeat("  ", depth)
	for c := n.FirstChild; c != nil; c = c.NextSibling {
		if c.Type == html.TextNode && strings.TrimSpace(c.Data) == "" {
			continue
		}
		if c.Type != html.ElementNode || c.Data != "li" {
			return "", fmt.Errorf("expected <li> inside <%s>, got %q", n.Data, c.Data)
		}
		bullet := "- "
		if ordered {
			bullet = strconv.Itoa(index) + ". "
			index++
		}
		rendered, err := renderListItemNode(c, depth)
		if err != nil {
			return "", err
		}
		lines = append(lines, pad+bullet+rendered)
	}
	return strings.Join(lines, "\n"), nil
}

func renderListItemNode(li *html.Node, depth int) (string, error) {
	var headParts strings.Builder
	var tailParts strings.Builder
	var nestedLines []string
	sawNested := false

	for c := li.FirstChild; c != nil; c = c.NextSibling {
		if c.Type == html.ElementNode && (c.Data == "ul" || c.Data == "ol") {
			sawNested = true
			start := 1
			if raw := nodeAttr(c, "start"); raw != "" {
				num, err := strconv.Atoi(raw)
				if err != nil {
					return "", fmt.Errorf("invalid nested ol start %q: %w", raw, err)
				}
				start = num
			}
			nested, err := renderListNode(c, c.Data == "ol", start, depth+1)
			if err != nil {
				return "", err
			}
			nestedLines = append(nestedLines, nested)
			continue
		}
		rendered, err := renderInlineNode(c)
		if err != nil {
			return "", err
		}
		if sawNested {
			tailParts.WriteString(rendered)
		} else {
			headParts.WriteString(rendered)
		}
	}

	head := normalizeSingleLine(headParts.String())
	if len(nestedLines) == 0 {
		return head, nil
	}
	out := head + "\n" + strings.Join(nestedLines, "\n")
	if after := normalizeSingleLine(tailParts.String()); after != "" {
		out += "\n" + strings.Repeat("  ", depth+1) + after
	}
	return out, nil
}

func isInlineElement(tag string) bool {
	switch tag {
	case "code", "strong", "em", "sup", "sub", "br", "a", "span", "var", "kbd", "b", "i", "s", "del":
		return true
	}
	return false
}

func renderInlineChildren(parent *html.Node) (string, error) {
	var out strings.Builder
	for c := parent.FirstChild; c != nil; c = c.NextSibling {
		part, err := renderInlineNode(c)
		if err != nil {
			return "", err
		}
		out.WriteString(part)
	}
	return out.String(), nil
}

func renderInlineNode(n *html.Node) (string, error) {
	switch n.Type {
	case html.TextNode:
		return escapeMathAnglesInText(n.Data), nil
	case html.CommentNode:
		return "<!--" + n.Data + "-->", nil
	case html.ElementNode:
		switch n.Data {
		case "br":
			return "<br>", nil
		case "code":
			text := nodeRawText(n)
			if hasElementChild(n) || strings.ContainsRune(text, '`') {
				return renderHTMLNode(n)
			}
			return "`" + text + "`", nil
		case "strong":
			rendered, err := renderInlineChildren(n)
			if err != nil {
				return "", err
			}
			if rendered == "" || rendered != strings.TrimSpace(rendered) || strings.ContainsRune(rendered, '*') {
				return "<strong>" + rendered + "</strong>", nil
			}
			return "**" + rendered + "**", nil
		case "em":
			rendered, err := renderInlineChildren(n)
			if err != nil {
				return "", err
			}
			if rendered == "" || rendered != strings.TrimSpace(rendered) || strings.ContainsRune(rendered, '*') {
				return "<em>" + rendered + "</em>", nil
			}
			return "*" + rendered + "*", nil
		case "sup", "sub":
			rendered, err := renderInlineChildren(n)
			if err != nil {
				return "", err
			}
			return "<" + n.Data + ">" + rendered + "</" + n.Data + ">", nil
		default:
			return renderHTMLNode(n)
		}
	default:
		return "", nil
	}
}

func normalizeSingleLine(s string) string {
	s = strings.ReplaceAll(s, "\r\n", " ")
	s = strings.ReplaceAll(s, "\n", " ")
	return strings.TrimSpace(s)
}

// escapeMathAnglesInText converts raw `<` and `>` inside KaTeX `\(...\)` and `\[...\]`
// spans into `\lt` and `\gt` without regular expressions so HTML/Markdown parsers never
// confuse math inequalities with tags.
func escapeMathAnglesInText(s string) string {
	if !strings.Contains(s, `\(`) && !strings.Contains(s, `\[`) {
		return s
	}
	var out strings.Builder
	i := 0
	for i < len(s) {
		if s[i] == '\\' && i+1 < len(s) && (s[i+1] == '(' || s[i+1] == '[') {
			closeChar := byte(')')
			if s[i+1] == '[' {
				closeChar = ']'
			}
			j := i + 2
			closed := false
			for j < len(s) {
				if s[j] == '\\' && j+1 < len(s) {
					if s[j+1] == closeChar {
						out.WriteString(s[i : i+2])
						writeEscapedMathBody(&out, s[i+2:j])
						out.WriteString(s[j : j+2])
						i = j + 2
						closed = true
						break
					}
					j += 2
					continue
				}
				j++
			}
			if !closed {
				out.WriteString(s[i:])
				break
			}
			continue
		}
		out.WriteByte(s[i])
		i++
	}
	return out.String()
}

func writeEscapedMathBody(out *strings.Builder, body string) {
	for i := 0; i < len(body); i++ {
		ch := body[i]
		escaped := i > 0 && body[i-1] == '\\'
		if !escaped && (ch == '<' || ch == '>') {
			if ch == '<' {
				out.WriteString(`\lt`)
			} else {
				out.WriteString(`\gt`)
			}
			if i+1 < len(body) && isASCIILetterByte(body[i+1]) {
				out.WriteByte(' ')
			}
			continue
		}
		out.WriteByte(ch)
	}
}

func isASCIILetterByte(b byte) bool {
	return (b >= 'a' && b <= 'z') || (b >= 'A' && b <= 'Z')
}

// stripMathSpans replaces `\(...\)` and `\[...\]` spans with a space without regexes.
func stripMathSpans(s string) string {
	if !strings.Contains(s, `\(`) && !strings.Contains(s, `\[`) {
		return s
	}
	var out strings.Builder
	i := 0
	for i < len(s) {
		if s[i] == '\\' && i+1 < len(s) && (s[i+1] == '(' || s[i+1] == '[') {
			closeChar := byte(')')
			if s[i+1] == '[' {
				closeChar = ']'
			}
			j := i + 2
			closed := false
			for j < len(s) {
				if s[j] == '\\' && j+1 < len(s) {
					if s[j+1] == closeChar {
						out.WriteByte(' ')
						i = j + 2
						closed = true
						break
					}
					j += 2
					continue
				}
				j++
			}
			if !closed {
				out.WriteString(s[i:])
				break
			}
			continue
		}
		out.WriteByte(s[i])
		i++
	}
	return out.String()
}

// plainTextFromHTML parses HTML via golang.org/x/net/html, preserves sup/sub notation,
// removes KaTeX math spans, and collapses spaces.
func plainTextFromHTML(src string) string {
	nodes, err := parseHTMLFragment(src)
	if err != nil {
		return strings.Join(strings.Fields(src), " ")
	}
	var raw strings.Builder
	for _, n := range nodes {
		raw.WriteString(nodePlainText(n))
		raw.WriteByte(' ')
	}
	return strings.Join(strings.Fields(stripMathSpans(raw.String())), " ")
}

// extractFinalEditorialPython walks HTML DOM nodes to find the last `<pre class="no-run"><code class="language-python">`.
func extractFinalEditorialPython(slug, editorialHTML string) (string, error) {
	nodes, err := parseHTMLFragment(editorialHTML)
	if err != nil {
		return "", fmt.Errorf("parse editorial %q: %w", slug, err)
	}
	var lastCode string
	found := false
	var walk func(*html.Node)
	walk = func(n *html.Node) {
		if n.Type == html.ElementNode && n.Data == "pre" && nodeAttr(n, "class") == "no-run" {
			for c := n.FirstChild; c != nil; c = c.NextSibling {
				if c.Type == html.ElementNode && c.Data == "code" && nodeAttr(c, "class") == "language-python" {
					lastCode = nodeRawText(c)
					found = true
				}
			}
		}
		for c := n.FirstChild; c != nil; c = c.NextSibling {
			walk(c)
		}
	}
	for _, n := range nodes {
		walk(n)
	}
	if !found {
		return "", fmt.Errorf("editorial %q has no Python solution block", slug)
	}
	return lastCode, nil
}

// countExampleHeadings counts `<h3>Пример N</h3>` headings via HTML DOM traversal.
func countExampleHeadings(statementHTML string) int {
	nodes, err := parseHTMLFragment(statementHTML)
	if err != nil {
		return 0
	}
	count := 0
	var walk func(*html.Node)
	walk = func(n *html.Node) {
		if n.Type == html.ElementNode && n.Data == "h3" {
			text := strings.TrimSpace(nodeRawText(n))
			if rest, ok := strings.CutPrefix(text, "Пример "); ok && isAllASCIIDigits(rest) {
				count++
			}
		}
		for c := n.FirstChild; c != nil; c = c.NextSibling {
			walk(c)
		}
	}
	for _, n := range nodes {
		walk(n)
	}
	return count
}

func isAllASCIIDigits(s string) bool {
	if s == "" {
		return false
	}
	for i := range len(s) {
		if s[i] < '0' || s[i] > '9' {
			return false
		}
	}
	return true
}

// firstParagraphPlainText returns the math-stripped plain text of the first `<p>` element in HTML.
func firstParagraphPlainText(statementHTML string) string {
	nodes, err := parseHTMLFragment(statementHTML)
	if err != nil {
		return plainTextFromHTML(statementHTML)
	}
	var found string
	var walk func(*html.Node) bool
	walk = func(n *html.Node) bool {
		if n.Type == html.ElementNode && n.Data == "p" {
			found = strings.Join(strings.Fields(stripMathSpans(nodePlainText(n))), " ")
			return true
		}
		for c := n.FirstChild; c != nil; c = c.NextSibling {
			if walk(c) {
				return true
			}
		}
		return false
	}
	for _, n := range nodes {
		if walk(n) {
			return found
		}
	}
	return plainTextFromHTML(statementHTML)
}

func hasStrongLabel(block *html.Node, label string) bool {
	found := false
	var walk func(*html.Node)
	walk = func(cur *html.Node) {
		if found {
			return
		}
		if cur.Type == html.ElementNode && cur.Data == "strong" {
			if strings.HasPrefix(strings.TrimSpace(nodeRawText(cur)), label) {
				found = true
				return
			}
		}
		for c := cur.FirstChild; c != nil; c = c.NextSibling {
			walk(c)
		}
	}
	walk(block)
	return found
}

func cleanComplexityClause(raw string) string {
	s := strings.Join(strings.Fields(raw), " ")
	return strings.TrimSpace(strings.TrimSuffix(s, "."))
}

// complexityFromEditorial locates the last <strong>Время:</strong> and
// <strong>Дополнительная память:</strong> across <p> and <li> DOM nodes, preserving KaTeX math
// and sup/sub notation consistently in both complexityNote and structured complexity.
func complexityFromEditorial(editorialHTML string) (note string, structured *exportComplexity) {
	nodes, err := parseHTMLFragment(editorialHTML)
	if err != nil {
		return "", nil
	}
	var lastTime string
	var lastMemory string
	var walk func(*html.Node)
	walk = func(n *html.Node) {
		if n.Type == html.ElementNode && (n.Data == "p" || n.Data == "li") {
			hasTime := hasStrongLabel(n, "Время:")
			hasMem := hasStrongLabel(n, "Дополнительная память:")
			if hasTime || hasMem {
				text := strings.Join(strings.Fields(nodePlainText(n)), " ")
				if hasTime {
					if idx := strings.LastIndex(text, "Время:"); idx >= 0 {
						afterTime := text[idx+len("Время:"):]
						if timePart, memPart, okMem := strings.Cut(afterTime, "Дополнительная память:"); okMem {
							if cleaned := cleanComplexityClause(timePart); cleaned != "" {
								lastTime = cleaned
							}
							if cleaned := cleanComplexityClause(memPart); cleaned != "" {
								lastMemory = cleaned
							}
						} else if cleaned := cleanComplexityClause(afterTime); cleaned != "" {
							lastTime = cleaned
						}
					}
				} else if hasMem {
					if idx := strings.LastIndex(text, "Дополнительная память:"); idx >= 0 {
						if cleaned := cleanComplexityClause(text[idx+len("Дополнительная память:"):]); cleaned != "" {
							lastMemory = cleaned
						}
					}
				}
			}
		}
		for c := n.FirstChild; c != nil; c = c.NextSibling {
			walk(c)
		}
	}
	for _, n := range nodes {
		walk(n)
	}
	if lastTime != "" && lastMemory != "" {
		structured = &exportComplexity{Time: lastTime, Memory: lastMemory}
		note = fmt.Sprintf("Время: %s. Дополнительная память: %s.", lastTime, lastMemory)
		return note, structured
	}
	if lastTime != "" {
		return fmt.Sprintf("Время: %s.", lastTime), nil
	}
	if lastMemory != "" {
		return fmt.Sprintf("Дополнительная память: %s.", lastMemory), nil
	}
	return "", nil
}
