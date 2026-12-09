package notebook

import (
	"cmp"
	"context"
	"encoding/json/v2"
	"errors"
	"fmt"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

// timeLayout is the form of a stored time, for example 2026-10-07T12:34:56.789Z.
const timeLayout = "2006-01-02T15:04:05.000Z"

// deck is the quiz deck of one chapter: its cards and its names.
type deck struct {
	slug    string
	title   string
	chapter chapterRef
	cards   []sets.Card
}

// quizDeck is a quiz deck in the form of the API. Best and BestTotal are the result of the best passed attempt.
// NextAt is the end of the one-hour pause after the last attempt, or null.
type quizDeck struct {
	Slug      string     `json:"slug"`
	Title     string     `json:"title"`
	Chapter   chapterRef `json:"chapter"`
	CardCount int        `json:"cardCount"`
	Best      *int64     `json:"best"`
	BestTotal *int64     `json:"bestTotal"`
	NextAt    *string    `json:"nextAt"`
}

// quizCard is a card without its answer, explanation, or wrong-option catches.
type quizCard struct {
	ID       string   `json:"id"`
	Type     string   `json:"type"`
	Prompt   string   `json:"prompt"`
	Language string   `json:"language,omitempty"`
	Code     string   `json:"code,omitempty"`
	Options  []string `json:"options,omitempty"`
}

type quizCardResult struct {
	CardID  string `json:"cardId"`
	Given   any    `json:"given"`
	Correct bool   `json:"correct"`
	Answer  string `json:"answer"`
	Explain string `json:"explain"`
	Mistake string `json:"mistake,omitempty"`
}

type quizAttempt struct {
	Correct int              `json:"correct"`
	Total   int              `json:"total"`
	Passed  bool             `json:"passed"`
	NextAt  string           `json:"nextAt"`
	Results []quizCardResult `json:"results"`
}

// decksOf makes one deck for each chapter of the learning sets.
func decksOf(content []sets.LearningSet) []deck {
	var decks []deck
	for _, set := range content {
		for i, chapter := range set.Chapters {
			decks = append(decks, deck{
				slug:    fmt.Sprintf("%s-%d", set.Slug, i+1),
				title:   fmt.Sprintf("%s, глава %d", set.Title, i+1),
				chapter: chapterRef{Set: set.Slug, SetTitle: set.Title, Number: int64(i + 1), Title: chapter.Title},
				cards:   chapter.Cards,
			})
		}
	}
	return decks
}

// quizDecks returns each deck with the best passed attempt and the end of the pause.
func (s *Server) quizDecks(ctx context.Context, q querier) ([]quizDeck, error) {
	type state struct {
		last            time.Time
		best, bestTotal *int64
	}
	states := map[string]state{}
	rows, err := q.Query(ctx, "SELECT deck,max(created_at),max(CASE WHEN passed THEN correct END),max(CASE WHEN passed THEN total END) FROM quiz_attempts GROUP BY deck")
	if err != nil {
		return nil, err
	}
	var slug string
	var row state
	if _, err := pgx.ForEachRow(rows, []any{&slug, &row.last, &row.best, &row.bestTotal}, func() error {
		states[slug] = row
		return nil
	}); err != nil {
		return nil, err
	}
	now := s.now()
	decks := []quizDeck{}
	for _, d := range s.decks {
		item := quizDeck{Slug: d.slug, Title: d.title, Chapter: d.chapter, CardCount: len(d.cards)}
		if row, ok := states[d.slug]; ok {
			item.Best, item.BestTotal = row.best, row.bestTotal
			if end := row.last.Add(time.Hour); end.After(now) {
				item.NextAt = new(formatTS(end))
			}
		}
		decks = append(decks, item)
	}
	return decks, nil
}

// normalize is the form of a short answer for the comparison: lower case, with one space between the words.
func normalize(value string) string {
	return strings.Join(strings.Fields(strings.ToLower(value)), " ")
}

// gradeCard validates and grades one answer for card, returning its step-by-step explanation and wrong-option catch.
func gradeCard(card *sets.Card, raw any) (quizCardResult, error) {
	if card.Type == "short" {
		given, err := text(raw, 200, true)
		if err != nil {
			return quizCardResult{}, err
		}
		right, _ := card.Answer.(string)
		norm := normalize(given)
		correct := norm == normalize(right)
		mistake := ""
		if !correct {
			mistake = cmp.Or(card.CommonMistakes[norm], card.WrongHint)
		}
		return quizCardResult{
			CardID:  card.ID,
			Given:   strings.TrimSpace(given),
			Correct: correct,
			Answer:  right,
			Explain: card.Explain,
			Mistake: mistake,
		}, nil
	}
	given, err := integer(raw, 0, int64(len(card.Options)-1))
	if err != nil {
		return quizCardResult{}, err
	}
	right, _ := card.Answer.(int)
	correct := given == int64(right)
	mistake := ""
	if !correct && int(given) < len(card.OptionExplains) {
		mistake = card.OptionExplains[given]
	}
	return quizCardResult{
		CardID:  card.ID,
		Given:   int(given),
		Correct: correct,
		Answer:  card.Options[right],
		Explain: card.Explain,
		Mistake: mistake,
	}, nil
}

// roundResults grades stored answers in card order and drops any stale entries that no longer match the deck.
func roundResults(cards []sets.Card, stored map[string]any) ([]quizCardResult, map[string]any) {
	results := []quizCardResult{}
	cleaned := map[string]any{}
	for i := range cards {
		card := &cards[i]
		raw, ok := stored[card.ID]
		if !ok {
			continue
		}
		res, err := gradeCard(card, raw)
		if err != nil {
			continue
		}
		results = append(results, res)
		cleaned[card.ID] = res.Given
	}
	return results, cleaned
}

// loadRound reads the active quiz_rounds row for d and resets stale rounds that already cover all cards.
func loadRound(ctx context.Context, q querier, d *deck) ([]quizCardResult, map[string]any, error) {
	var rawAnswers []byte
	err := q.QueryRow(ctx, "SELECT answers FROM quiz_rounds WHERE deck=$1", d.slug).Scan(&rawAnswers)
	if errors.Is(err, pgx.ErrNoRows) {
		return []quizCardResult{}, map[string]any{}, nil
	}
	if err != nil {
		return nil, nil, err
	}
	var stored map[string]any
	if err := json.Unmarshal(rawAnswers, &stored); err != nil {
		return nil, nil, err
	}
	results, cleaned := roundResults(d.cards, stored)
	if len(results) >= len(d.cards) {
		return []quizCardResult{}, map[string]any{}, nil
	}
	return results, cleaned, nil
}

var quizPath = regexp.MustCompile(`^/leetcode/api/quiz(?:/([^/]+)(?:/(cards|answer))?)?$`)

func (s *Server) handleQuiz(w http.ResponseWriter, r *http.Request, user *SessionUser) (bool, error) {
	match := quizPath.FindStringSubmatch(r.URL.Path)
	if match == nil {
		return false, nil
	}
	return true, s.quiz(w, r, user, match[1], match[2])
}

func (s *Server) quiz(w http.ResponseWriter, r *http.Request, user *SessionUser, slug, action string) error {
	ctx := r.Context()
	var d *deck
	for i := range s.decks {
		if s.decks[i].slug == slug {
			d = &s.decks[i]
		}
	}
	if slug != "" && d == nil {
		return &HTTPError{Status: http.StatusNotFound, Code: "not_found", Message: "Такой колоды нет."}
	}
	switch action {
	case "cards":
		if err := methods(r, http.MethodGet); err != nil {
			return err
		}
		if err := requireRole(user, "parent"); err != nil {
			return err
		}
		return writeJSON(w, r, http.StatusOK, d.cards)
	case "answer":
		if err := methods(r, http.MethodPost); err != nil {
			return err
		}
		if err := requireRole(user, "student"); err != nil {
			return err
		}
		return s.quizAnswer(w, r, d)
	}
	if err := methods(r, http.MethodGet); err != nil {
		return err
	}
	summaries, err := s.quizDecks(ctx, s.db)
	if err != nil {
		return err
	}
	if d == nil {
		return writeJSON(w, r, http.StatusOK, summaries)
	}
	round := struct {
		Title   string           `json:"title"`
		Chapter chapterRef       `json:"chapter"`
		Cards   []quizCard       `json:"cards"`
		NextAt  *string          `json:"nextAt"`
		Results []quizCardResult `json:"results"`
	}{Title: d.title, Chapter: d.chapter, Cards: []quizCard{}, Results: []quizCardResult{}}
	for _, card := range d.cards {
		round.Cards = append(round.Cards, quizCard{ID: card.ID, Type: card.Type, Prompt: card.Prompt, Language: card.Language, Code: card.Code, Options: card.Options})
	}
	for _, summary := range summaries {
		if summary.Slug == d.slug {
			round.NextAt = summary.NextAt
		}
	}
	if user.Role == "student" && round.NextAt == nil {
		results, _, err := loadRound(ctx, s.db, d)
		if err != nil {
			return err
		}
		round.Results = results
	}
	return writeJSON(w, r, http.StatusOK, round)
}

// quizAnswer grades and saves one card answer in quiz_rounds. When the last card is answered, it records the attempt,
// enforces the 80 percent pass threshold, completes active quiz homework tasks on pass, clears quiz_rounds, and starts the one-hour pause.
func (s *Server) quizAnswer(w http.ResponseWriter, r *http.Request, d *deck) error {
	ctx := r.Context()
	data, err := readObject(r, "cardId", "answer")
	if err != nil {
		return err
	}
	cardID, err := text(data["cardId"], 200, true)
	if err != nil {
		return err
	}
	idx := slices.IndexFunc(d.cards, func(c sets.Card) bool { return c.ID == cardID })
	if idx < 0 {
		return invalid("Такой карточки нет в колоде.")
	}
	res, err := gradeCard(&d.cards[idx], data["answer"])
	if err != nil {
		return err
	}
	now := s.now().UTC().Truncate(time.Millisecond)
	status := http.StatusOK
	var attempt *quizAttempt
	err = s.tx(ctx, func(tx pgx.Tx) error {
		// Serialize active round updates and attempt completion per deck within this schema.
		if _, err := tx.Exec(ctx, "SELECT pg_advisory_xact_lock(hashtextextended(current_schema() || ':quiz:' || $1::text, 0))", d.slug); err != nil {
			return err
		}
		var last *time.Time
		if err := tx.QueryRow(ctx, "SELECT max(created_at) FROM quiz_attempts WHERE deck=$1", d.slug).Scan(&last); err != nil {
			return err
		}
		if last != nil {
			if end := last.Add(time.Hour); end.After(now) {
				return &HTTPError{Status: http.StatusTooManyRequests, Code: "quiz_paused", Message: "После попытки квиз закрыт на час.", Fields: map[string]string{"nextAt": formatTS(end)}}
			}
		}
		prevResults, cleaned, err := loadRound(ctx, tx, d)
		if err != nil {
			return err
		}
		if _, exists := cleaned[res.CardID]; exists {
			return &HTTPError{Status: http.StatusConflict, Code: "conflict", Message: "На эту карточку уже есть ответ."}
		}
		cleaned[res.CardID] = res.Given
		if len(cleaned) < len(d.cards) {
			encoded, err := json.Marshal(cleaned)
			if err != nil {
				return err
			}
			if _, err := tx.Exec(ctx, "INSERT INTO quiz_rounds (deck, answers, created_at, updated_at) VALUES ($1,$2,$3,$3) ON CONFLICT (deck) DO UPDATE SET answers = EXCLUDED.answers, updated_at = EXCLUDED.updated_at", d.slug, encoded, now); err != nil {
				return err
			}
			status = http.StatusOK
			return nil
		}
		prevByID := make(map[string]quizCardResult, len(prevResults))
		for _, item := range prevResults {
			prevByID[item.CardID] = item
		}
		allResults := make([]quizCardResult, 0, len(d.cards))
		for i := range d.cards {
			id := d.cards[i].ID
			if id == res.CardID {
				allResults = append(allResults, res)
			} else if item, ok := prevByID[id]; ok {
				allResults = append(allResults, item)
			}
		}
		correct := 0
		for _, item := range allResults {
			if item.Correct {
				correct++
			}
		}
		total := len(d.cards)
		passed := correct*5 >= total*4
		if _, err := tx.Exec(ctx, "INSERT INTO quiz_attempts (id, deck, correct, total, passed, created_at) VALUES ($1,$2,$3,$4,$5,$6)", newID(), d.slug, correct, total, passed, now); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, "DELETE FROM quiz_rounds WHERE deck=$1", d.slug); err != nil {
			return err
		}
		if passed {
			if _, err := tx.Exec(ctx, "UPDATE homework_tasks SET state='completed',completed_at=$1,updated_at=$1,version=version+1 WHERE kind='quiz' AND set_slug=$2 AND chapter=$3 AND state IN ('assigned','in_progress')", now, d.chapter.Set, d.chapter.Number); err != nil {
				return err
			}
		}
		status = http.StatusCreated
		attempt = &quizAttempt{
			Correct: correct,
			Total:   total,
			Passed:  passed,
			NextAt:  formatTS(now.Add(time.Hour)),
			Results: allResults,
		}
		return nil
	})
	if err != nil {
		return err
	}
	return writeJSON(w, r, status, struct {
		Result  quizCardResult `json:"result"`
		Attempt *quizAttempt   `json:"attempt"`
	}{res, attempt})
}
