package notebook

import (
	"fmt"
	"maps"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

const (
	quizSlug = "permutations-and-combinations-1"
	// quizTime is the format of Date.toISOString.
	quizTime = "2006-01-02T15:04:05.000Z"
)

// quizSetup returns an empty database, a server with the whole content and the cookie of the student.
func quizSetup(t *testing.T) (*pgxpool.Pool, *Server, string) {
	t.Helper()
	pool := database(t)
	s := newServerWithSets(t, pool, goldenSets(t))
	return pool, s, loginAs(t, s, "student")
}

// quizChapters returns the chapters of the set permutations-and-combinations.
func quizChapters(t *testing.T) []sets.Chapter {
	t.Helper()
	for _, item := range goldenSets(t) {
		if item.Slug == "permutations-and-combinations" {
			return item.Chapters
		}
	}
	t.Fatal("the content has no set permutations-and-combinations")
	return nil
}

// quizAgo returns the time the given minutes before now.
func quizAgo(minutes int) string {
	return time.Now().UTC().Add(-time.Duration(minutes) * time.Minute).Format(quizTime)
}

// quizHourAfter returns the time one hour after value.
func quizHourAfter(t *testing.T, value string) string {
	t.Helper()
	moment, err := time.Parse(time.RFC3339, value)
	if err != nil {
		t.Fatal(err)
	}
	return moment.Add(time.Hour).UTC().Format(quizTime)
}

// quizWrong returns a wrong answer to the card.
func quizWrong(card sets.Card) any {
	if card.Type == "short" {
		return "999999"
	}
	return (card.Answer.(int) + 1) % len(card.Options)
}

// quizAnswers gives the right answer to the first right cards of the chapter and a wrong answer to the other cards.
func quizAnswers(chapters []sets.Chapter, chapter, right int) map[string]any {
	answers := map[string]any{}
	for i, card := range chapters[chapter-1].Cards {
		if i < right {
			answers[card.ID] = card.Answer
		} else {
			answers[card.ID] = quizWrong(card)
		}
	}
	return answers
}

// quizWith returns a copy of the answers with the answer value to the card id.
func quizWith(answers map[string]any, id string, value any) map[string]any {
	changed := maps.Clone(answers)
	changed[id] = value
	return changed
}

// quizPost sends one card answer to a quiz deck.
func quizPost(t *testing.T, s *Server, deck string, body any, cookie string) *httptest.ResponseRecorder {
	t.Helper()
	return request(t, s, "/quiz/"+deck+"/answer", http.MethodPost, body, cookie)
}

// quizSubmitDeck submits answers one card at a time to a chapter of permutations-and-combinations, returning the final response.
func quizSubmitDeck(t *testing.T, s *Server, chapter int, cards []sets.Card, answers map[string]any, cookie string) *httptest.ResponseRecorder {
	t.Helper()
	deck := fmt.Sprintf("permutations-and-combinations-%d", chapter)
	var last *httptest.ResponseRecorder
	for i, card := range cards {
		w := quizPost(t, s, deck, map[string]any{"cardId": card.ID, "answer": answers[card.ID]}, cookie)
		last = w
		if i < len(cards)-1 {
			if w.Code != http.StatusOK {
				return w
			}
			body := decode[map[string]any](t, w)
			if body["attempt"] != nil {
				t.Fatalf("card %d/%d returned non-nil attempt: %v", i+1, len(cards), body["attempt"])
			}
		}
	}
	return last
}

// quizRows returns the stored attempts in the order of their time.
func quizRows(t *testing.T, pool *pgxpool.Pool) []map[string]any {
	t.Helper()
	return problemsTableRows(t, pool, "SELECT deck,correct,total,passed FROM quiz_attempts ORDER BY created_at")
}

// quizRoundCount returns the number of active rows in quiz_rounds for deck.
func quizRoundCount(t *testing.T, pool *pgxpool.Pool, deck string) int64 {
	t.Helper()
	return queryValue[int64](t, pool, "SELECT count(*) FROM quiz_rounds WHERE deck=$1", deck)
}

func TestQuizPassRule(t *testing.T) {
	tests := []struct {
		name    string
		chapter int
		right   int
		total   int
		passed  bool
	}{
		{name: "8 of 8 passes", chapter: 1, right: 8, total: 8, passed: true},
		{name: "7 of 8 passes", chapter: 1, right: 7, total: 8, passed: true},
		{name: "6 of 8 fails", chapter: 1, right: 6, total: 8, passed: false},
		{name: "6 of 7 passes", chapter: 3, right: 6, total: 7, passed: true},
		{name: "5 of 7 fails", chapter: 3, right: 5, total: 7, passed: false},
		{name: "5 of 6 passes", chapter: 4, right: 5, total: 6, passed: true},
		{name: "4 of 6 fails", chapter: 4, right: 4, total: 6, passed: false},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool, s, student := quizSetup(t)
			chapters := quizChapters(t)
			cards := chapters[tt.chapter-1].Cards
			deck := fmt.Sprintf("permutations-and-combinations-%d", tt.chapter)
			answers := quizAnswers(chapters, tt.chapter, tt.right)

			for i, card := range cards {
				w := quizPost(t, s, deck, map[string]any{"cardId": card.ID, "answer": answers[card.ID]}, student)
				if i < len(cards)-1 {
					if w.Code != http.StatusOK {
						t.Fatalf("card %d status = %d, want 200; body %s", i+1, w.Code, w.Body.String())
					}
					if count := quizRoundCount(t, pool, deck); count != 1 {
						t.Fatalf("quiz_rounds count = %d, want 1", count)
					}
					continue
				}
				if w.Code != http.StatusCreated {
					t.Errorf("final card status = %d, want 201; body %s", w.Code, w.Body.String())
				}
				body := decode[map[string]any](t, w)
				problemsMatchBody(t, body["attempt"], map[string]any{"correct": tt.right, "total": tt.total, "passed": tt.passed})
			}
			if count := quizRoundCount(t, pool, deck); count != 0 {
				t.Errorf("quiz_rounds count after completion = %d, want 0", count)
			}
			equalJSON(t, quizRows(t, pool), []map[string]any{{"deck": deck, "correct": tt.right, "total": tt.total, "passed": tt.passed}})
		})
	}
}

func TestQuizImmediateFeedbackAndMistakes(t *testing.T) {
	deckSet := []sets.LearningSet{{
		Slug:  "feedback-set",
		Title: "Feedback set",
		Chapters: []sets.Chapter{{
			Title: "Chapter 1",
			Cards: []sets.Card{
				{
					ID: "fb-choice", Type: "choice", Prompt: "Pick 20", Options: []string{"10", "20", "30"}, Answer: 1,
					Explain: "Step by step to 20.", OptionExplains: []string{"10 is half.", "", "30 is too high."},
				},
				{
					ID: "fb-code", Type: "code", Prompt: "Fill blank", Language: "python", Code: "x = ___", Options: []string{"1", "2"}, Answer: 0,
					Explain: "Step by step to 1.", OptionExplains: []string{"", "2 overflows."},
				},
				{
					ID: "fb-short", Type: "short", Prompt: "Count items", Answer: "42",
					Explain: "Step by step to 42.", CommonMistakes: map[string]string{"41": "Forgot +1."}, WrongHint: "Recount all items.",
				},
			},
		}},
	}}

	t.Run("wrong answers return specific catches and failed attempt keeps full breakdown", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, deckSet)
		student := loginAs(t, s, "student")

		w1 := quizPost(t, s, "feedback-set-1", map[string]any{"cardId": "fb-choice", "answer": 0}, student)
		if w1.Code != http.StatusOK {
			t.Fatalf("status = %d, want 200; body %s", w1.Code, w1.Body.String())
		}
		equalJSON(t, decode[any](t, w1), map[string]any{
			"result": map[string]any{
				"cardId": "fb-choice", "given": 0, "correct": false,
				"answer": "20", "explain": "Step by step to 20.", "mistake": "10 is half.",
			},
			"attempt": nil,
		})

		w2 := quizPost(t, s, "feedback-set-1", map[string]any{"cardId": "fb-code", "answer": 1}, student)
		if w2.Code != http.StatusOK {
			t.Fatalf("status = %d, want 200; body %s", w2.Code, w2.Body.String())
		}
		equalJSON(t, decode[any](t, w2), map[string]any{
			"result": map[string]any{
				"cardId": "fb-code", "given": 1, "correct": false,
				"answer": "1", "explain": "Step by step to 1.", "mistake": "2 overflows.",
			},
			"attempt": nil,
		})

		w3 := quizPost(t, s, "feedback-set-1", map[string]any{"cardId": "fb-short", "answer": " 41 "}, student)
		if w3.Code != http.StatusCreated {
			t.Fatalf("status = %d, want 201; body %s", w3.Code, w3.Body.String())
		}
		created := queryValue[time.Time](t, pool, "SELECT created_at FROM quiz_attempts")
		expectedResults := []any{
			map[string]any{"cardId": "fb-choice", "given": 0, "correct": false, "answer": "20", "explain": "Step by step to 20.", "mistake": "10 is half."},
			map[string]any{"cardId": "fb-code", "given": 1, "correct": false, "answer": "1", "explain": "Step by step to 1.", "mistake": "2 overflows."},
			map[string]any{"cardId": "fb-short", "given": "41", "correct": false, "answer": "42", "explain": "Step by step to 42.", "mistake": "Forgot +1."},
		}
		equalJSON(t, decode[any](t, w3), map[string]any{
			"result": expectedResults[2],
			"attempt": map[string]any{
				"correct": 0, "total": 3, "passed": false,
				"nextAt": formatTS(created.Add(time.Hour)), "results": expectedResults,
			},
		})

	})

	t.Run("right answers omit mistake and unpredictable short answer falls back to wrongHint", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, deckSet)
		student := loginAs(t, s, "student")

		w1 := quizPost(t, s, "feedback-set-1", map[string]any{"cardId": "fb-choice", "answer": 1}, student)
		if w1.Code != http.StatusOK {
			t.Fatalf("status = %d, want 200; body %s", w1.Code, w1.Body.String())
		}
		b1 := decode[map[string]any](t, w1)
		r1 := b1["result"].(map[string]any)
		if _, hasMistake := r1["mistake"]; hasMistake {
			t.Errorf("right answer unexpectedly returned mistake: %v", r1)
		}
		equalJSON(t, r1, map[string]any{
			"cardId": "fb-choice", "given": 1, "correct": true, "answer": "20", "explain": "Step by step to 20.",
		})

		w2 := quizPost(t, s, "feedback-set-1", map[string]any{"cardId": "fb-code", "answer": 0}, student)
		if w2.Code != http.StatusOK {
			t.Fatalf("status = %d, want 200; body %s", w2.Code, w2.Body.String())
		}

		w3 := quizPost(t, s, "feedback-set-1", map[string]any{"cardId": "fb-short", "answer": "99"}, student)
		if w3.Code != http.StatusCreated {
			t.Fatalf("status = %d, want 201; body %s", w3.Code, w3.Body.String())
		}
		b3 := decode[map[string]any](t, w3)
		equalJSON(t, b3["result"], map[string]any{
			"cardId": "fb-short", "given": "99", "correct": false,
			"answer": "42", "explain": "Step by step to 42.", "mistake": "Recount all items.",
		})

		parent := loginAs(t, s, "parent")
		wCards := request(t, s, "/quiz/feedback-set-1/cards", http.MethodGet, nil, parent)
		if wCards.Code != http.StatusOK {
			t.Fatalf("parent cards status = %d, want 200; body %s", wCards.Code, wCards.Body.String())
		}
		equalJSON(t, decode[any](t, wCards), deckSet[0].Chapters[0].Cards)
	})
}

func TestQuizResumeRound(t *testing.T) {
	pool, s, student := quizSetup(t)
	chapters := quizChapters(t)
	cards := chapters[0].Cards
	answers := quizWith(quizAnswers(chapters, 1, 7), "pc1-medals", "  126 ")

	for i := range 2 {
		w := quizPost(t, s, quizSlug, map[string]any{"cardId": cards[i].ID, "answer": answers[cards[i].ID]}, student)
		if w.Code != http.StatusOK {
			t.Fatalf("card %d status = %d, want 200; body %s", i+1, w.Code, w.Body.String())
		}
	}

	// Simulate a deploy that left a stale card ID and an out-of-range option on an unanswered card.
	exec(t, pool, `UPDATE quiz_rounds SET answers = answers || '{"stale-card":0,"pc1-factorial":99}'::jsonb WHERE deck=$1`, quizSlug)

	round := decode[map[string]any](t, request(t, s, "/quiz/"+quizSlug, http.MethodGet, nil, student))
	gotResults, _ := round["results"].([]any)
	if len(gotResults) != 2 {
		t.Fatalf("results len = %d, want 2; results = %v", len(gotResults), gotResults)
	}
	for i := range 2 {
		item := gotResults[i].(map[string]any)
		if item["cardId"] != cards[i].ID {
			t.Errorf("results[%d].cardId = %v, want %s", i, item["cardId"], cards[i].ID)
		}
	}

	for i := 2; i < len(cards); i++ {
		w := quizPost(t, s, quizSlug, map[string]any{"cardId": cards[i].ID, "answer": answers[cards[i].ID]}, student)
		want := http.StatusOK
		if i == len(cards)-1 {
			want = http.StatusCreated
		}
		if w.Code != want {
			t.Fatalf("card %d status = %d, want %d; body %s", i+1, w.Code, want, w.Body.String())
		}
		if i == len(cards)-1 {
			body := decode[map[string]any](t, w)
			problemsMatchBody(t, body["attempt"], map[string]any{"correct": 7, "total": 8, "passed": true})
		}
	}
	if count := quizRoundCount(t, pool, quizSlug); count != 0 {
		t.Errorf("quiz_rounds count after completion = %d, want 0", count)
	}
}

func TestQuizRefusesAnswers(t *testing.T) {
	cards := quizChapters(t)[0].Cards
	tests := []struct {
		name      string
		preAnswer bool
		body      any
		status    int
	}{
		{name: "empty card id", body: map[string]any{"cardId": " ", "answer": 0}, status: http.StatusBadRequest},
		{name: "unknown card id", body: map[string]any{"cardId": "pc-missing", "answer": 1}, status: http.StatusBadRequest},
		{name: "card from another deck", body: map[string]any{"cardId": "pc2-no-pop", "answer": 1}, status: http.StatusBadRequest},
		{name: "already answered card", preAnswer: true, body: map[string]any{"cardId": cards[0].ID, "answer": 0}, status: http.StatusConflict},
		{name: "option index as text", body: map[string]any{"cardId": "pc1-product-rule", "answer": "0"}, status: http.StatusBadRequest},
		{name: "option index out of range", body: map[string]any{"cardId": "pc1-product-rule", "answer": 4}, status: http.StatusBadRequest},
		{name: "empty short answer", body: map[string]any{"cardId": "pc1-factorial", "answer": " "}, status: http.StatusBadRequest},
		{name: "missing answer", body: map[string]any{"cardId": "pc1-product-rule"}, status: http.StatusBadRequest},
		{name: "unknown field", body: map[string]any{"cardId": "pc1-product-rule", "answer": 0, "answeredOn": "2026-10-11"}, status: http.StatusBadRequest},
		{name: "body not an object", body: []int{0, 1}, status: http.StatusBadRequest},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool, s, student := quizSetup(t)
			if tt.preAnswer {
				if w := quizPost(t, s, quizSlug, map[string]any{"cardId": cards[0].ID, "answer": cards[0].Answer}, student); w.Code != http.StatusOK {
					t.Fatalf("preAnswer status = %d, want 200", w.Code)
				}
			}
			if w := quizPost(t, s, quizSlug, tt.body, student); w.Code != tt.status {
				t.Errorf("status = %d, want %d; body %s", w.Code, tt.status, w.Body.String())
			}
			if rows := quizRows(t, pool); len(rows) != 0 {
				t.Errorf("quiz_attempts rows = %v, want none", rows)
			}
		})
	}
}

func TestQuizCooldown(t *testing.T) {
	tests := []struct {
		name    string
		deck    string
		minutes int
		correct int
		passed  bool
		status  int
	}{
		{name: "failed attempt 59 min ago", deck: quizSlug, minutes: 59, correct: 5, passed: false, status: 429},
		{name: "a passed attempt also starts the cooldown", deck: quizSlug, minutes: 59, correct: 7, passed: true, status: 429},
		{name: "attempt 61 min ago", deck: quizSlug, minutes: 61, correct: 5, passed: false, status: 201},
		{name: "attempt 1 min ago on another deck", deck: "permutations-and-combinations-2", minutes: 1, correct: 5, passed: false, status: 201},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool, s, student := quizSetup(t)
			chapters := quizChapters(t)
			createdAt := quizAgo(tt.minutes)
			exec(t, pool, gameInsertQuiz, newID(), tt.deck, tt.correct, 8, tt.passed, createdAt)
			w := quizSubmitDeck(t, s, 1, chapters[0].Cards, quizAnswers(chapters, 1, 8), student)
			if w.Code != tt.status {
				t.Errorf("status = %d, want %d; body %s", w.Code, tt.status, w.Body.String())
			}
			want := 1
			if tt.status == http.StatusCreated {
				want = 2
			}
			if rows := quizRows(t, pool); len(rows) != want {
				t.Errorf("rows = %v, want %d rows", rows, want)
			}
			if tt.status == http.StatusTooManyRequests {
				body := decode[struct {
					Error struct {
						Fields any `json:"fields"`
					} `json:"error"`
				}](t, w)
				equalJSON(t, body.Error.Fields, map[string]any{"nextAt": quizHourAfter(t, createdAt)})
			}
		})
	}
}

func TestQuizTwoQuickSubmits(t *testing.T) {
	pool, s, student := quizSetup(t)
	cards := quizChapters(t)[0].Cards
	body := fmt.Sprintf(`{"cardId":%q,"answer":%v}`, cards[0].ID, cards[0].Answer)
	send := func() *httptest.ResponseRecorder {
		return call(s, http.MethodPost, "/leetcode/api/quiz/"+quizSlug+"/answer", body, student)
	}
	results := race(t, pool, "SELECT pg_advisory_xact_lock(hashtextextended(current_schema() || ':quiz:' || $1::text, 0))", []any{quizSlug}, send, send)
	statuses := []int{results[0].Code, results[1].Code}
	slices.Sort(statuses)
	if want := []int{200, 409}; !slices.Equal(statuses, want) {
		t.Errorf("statuses = %v, want %v", statuses, want)
	}
	if count := quizRoundCount(t, pool, quizSlug); count != 1 {
		t.Errorf("quiz_rounds count = %d, want 1", count)
	}
}

// minutes is nil for no attempt.
func TestQuizRound(t *testing.T) {
	tests := []struct {
		name    string
		minutes *int
	}{
		{name: "no attempt", minutes: nil},
		{name: "attempt 30 min ago", minutes: new(30)},
		{name: "attempt 61 min ago", minutes: new(61)},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool, s, student := quizSetup(t)
			var nextAt any
			if tt.minutes != nil {
				createdAt := quizAgo(*tt.minutes)
				exec(t, pool, gameInsertQuiz, newID(), quizSlug, 5, 8, false, createdAt)
				if *tt.minutes == 30 {
					nextAt = quizHourAfter(t, createdAt)
				}
			}
			round := decode[map[string]any](t, request(t, s, "/quiz/"+quizSlug, http.MethodGet, nil, student))
			if want := "Permutations и Combinations, глава 1"; round["title"] != want {
				t.Errorf("title = %v, want %s", round["title"], want)
			}
			equalJSON(t, round["chapter"], map[string]any{"set": "permutations-and-combinations", "setTitle": "Permutations и Combinations", "number": 1, "title": "Считаем варианты"})
			cards, _ := round["cards"].([]any)
			ids := []string{}
			for _, item := range cards {
				card, _ := item.(map[string]any)
				id, _ := card["id"].(string)
				ids = append(ids, id)
				for _, secret := range []string{"answer", "explain", "optionExplains", "commonMistakes", "wrongHint"} {
					if _, present := card[secret]; present {
						t.Errorf("card %s leaked %s", id, secret)
					}
				}
			}
			want := []string{}
			for _, card := range quizChapters(t)[0].Cards {
				want = append(want, card.ID)
			}
			if !slices.Equal(ids, want) {
				t.Errorf("card ids = %q, want %q", ids, want)
			}
			if got, ok := round["nextAt"]; !ok || got != nextAt {
				t.Errorf("nextAt = %v, want %v", got, nextAt)
			}
			equalJSON(t, round["results"], []any{})
		})
	}
}

// The body of a case is nil for a request without a body.
func TestQuizAccess(t *testing.T) {
	firstCard := quizChapters(t)[0].Cards[0]
	oneAnswer := map[string]any{"cardId": firstCard.ID, "answer": firstCard.Answer}
	tests := []struct {
		name   string
		role   string
		path   string
		method string
		body   any
		status int
	}{
		{name: "parent cannot submit", role: "parent", path: "/quiz/" + quizSlug + "/answer", method: http.MethodPost, body: oneAnswer, status: 403},
		{name: "parent reads the cards", role: "parent", path: "/quiz/" + quizSlug + "/cards", method: http.MethodGet, status: 200},
		{name: "student cannot read the cards", role: "student", path: "/quiz/" + quizSlug + "/cards", method: http.MethodGet, status: 403},
		{name: "unknown deck", role: "student", path: "/quiz/two-sum", method: http.MethodGet, status: 404},
		{name: "answer of an unknown deck", role: "student", path: "/quiz/two-sum/answer", method: http.MethodPost, body: oneAnswer, status: 404},
		{name: "removed batch attempts endpoint", role: "student", path: "/quiz/" + quizSlug + "/attempts", method: http.MethodPost, body: map[string]any{"answers": map[string]any{}}, status: 404},
		{name: "set slug without a chapter number is not a deck", role: "student", path: "/quiz/permutations-and-combinations", method: http.MethodGet, status: 404},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			_, s, student := quizSetup(t)
			cookie := student
			if tt.role == "parent" {
				cookie = loginAs(t, s, "parent")
			}
			w := request(t, s, tt.path, tt.method, tt.body, cookie)
			if w.Code != tt.status {
				t.Errorf("status = %d, want %d; body %s", w.Code, tt.status, w.Body.String())
			}
			if strings.HasSuffix(tt.path, "/cards") && tt.status == http.StatusOK {
				equalJSON(t, decode[any](t, w), quizChapters(t)[0].Cards)
			}
		})
	}
}

func TestQuizDecks(t *testing.T) {
	pool, s, student := quizSetup(t)
	failedAt := quizAgo(30)
	exec(t, pool, gameInsertQuiz, newID(), quizSlug, 7, 8, true, quizAgo(180))
	exec(t, pool, gameInsertQuiz, newID(), quizSlug, 5, 8, false, failedAt)
	exec(t, pool, gameInsertQuiz, newID(), "permutations-and-combinations-2", 8, 8, true, quizAgo(120))
	exec(t, pool, gameInsertQuiz, newID(), "permutations-and-combinations-2", 7, 8, true, quizAgo(90))
	// The deck had 8 cards at this pass and has 7 now.
	exec(t, pool, gameInsertQuiz, newID(), "permutations-and-combinations-3", 8, 8, true, quizAgo(240))
	exec(t, pool, gameInsertQuiz, newID(), "permutations-and-combinations-4", 4, 6, false, quizAgo(120))
	exec(t, pool, gameInsertQuiz, newID(), "two-pointers-2", 8, 8, true, quizAgo(240))
	exec(t, pool, gameInsertQuiz, newID(), "heaps-and-queues-1", 7, 8, true, quizAgo(240))
	want := []any{
		map[string]any{"slug": "complexity-1", "title": "Как понять O(n): время и память, глава 1", "chapter": map[string]any{"set": "complexity", "setTitle": "Как понять O(n): время и память", "number": 1, "title": "Как понять O(n): время и память"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "complexity-2", "title": "Как понять O(n): время и память, глава 2", "chapter": map[string]any{"set": "complexity", "setTitle": "Как понять O(n): время и память", "number": 2, "title": "Формулы, которые нужны дальше"}, "cardCount": 7, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": quizSlug, "title": "Permutations и Combinations, глава 1", "chapter": map[string]any{"set": "permutations-and-combinations", "setTitle": "Permutations и Combinations", "number": 1, "title": "Считаем варианты"}, "cardCount": 8, "best": 7, "bestTotal": 8, "nextAt": quizHourAfter(t, failedAt)},
		map[string]any{"slug": "permutations-and-combinations-2", "title": "Permutations и Combinations, глава 2", "chapter": map[string]any{"set": "permutations-and-combinations", "setTitle": "Permutations и Combinations", "number": 2, "title": "Backtracking: Subsets, Permutations, Combinations"}, "cardCount": 8, "best": 8, "bestTotal": 8, "nextAt": nil},
		map[string]any{"slug": "permutations-and-combinations-3", "title": "Permutations и Combinations, глава 3", "chapter": map[string]any{"set": "permutations-and-combinations", "setTitle": "Permutations и Combinations", "number": 3, "title": "Повторы и Pruning"}, "cardCount": 7, "best": 8, "bestTotal": 8, "nextAt": nil},
		map[string]any{"slug": "permutations-and-combinations-4", "title": "Permutations и Combinations, глава 4", "chapter": map[string]any{"set": "permutations-and-combinations", "setTitle": "Permutations и Combinations", "number": 4, "title": "Порядок и номер"}, "cardCount": 6, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "bitmasks-1", "title": "Bitmasks, глава 1", "chapter": map[string]any{"set": "bitmasks", "setTitle": "Bitmasks", "number": 1, "title": "Биты, сдвиги и флаги"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "bitmasks-2", "title": "Bitmasks, глава 2", "chapter": map[string]any{"set": "bitmasks", "setTitle": "Bitmasks", "number": 2, "title": "Единичные биты и XOR"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "bitmasks-3", "title": "Bitmasks, глава 3", "chapter": map[string]any{"set": "bitmasks", "setTitle": "Bitmasks", "number": 3, "title": "Наборы и перебор масок"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "bitmasks-4", "title": "Bitmasks, глава 4", "chapter": map[string]any{"set": "bitmasks", "setTitle": "Bitmasks", "number": 4, "title": "Meet-in-the-Middle и XOR Basis"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "two-pointers-1", "title": "Two Pointers, глава 1", "chapter": map[string]any{"set": "two-pointers", "setTitle": "Two Pointers", "number": 1, "title": "Навстречу"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "two-pointers-2", "title": "Two Pointers, глава 2", "chapter": map[string]any{"set": "two-pointers", "setTitle": "Two Pointers", "number": 2, "title": "Читатель и писатель"}, "cardCount": 7, "best": 8, "bestTotal": 8, "nextAt": nil},
		map[string]any{"slug": "two-pointers-3", "title": "Two Pointers, глава 3", "chapter": map[string]any{"set": "two-pointers", "setTitle": "Two Pointers", "number": 3, "title": "Две последовательности"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "two-pointers-4", "title": "Two Pointers, глава 4", "chapter": map[string]any{"set": "two-pointers", "setTitle": "Two Pointers", "number": 4, "title": "Карта Two Pointers"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "prefix-sums-1", "title": "Prefix Sum и Difference Array, глава 1", "chapter": map[string]any{"set": "prefix-sums", "setTitle": "Prefix Sum и Difference Array", "number": 1, "title": "Prefix Sum на Array"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "prefix-sums-2", "title": "Prefix Sum и Difference Array, глава 2", "chapter": map[string]any{"set": "prefix-sums", "setTitle": "Prefix Sum и Difference Array", "number": 2, "title": "Prefix Sum и Hash Table"}, "cardCount": 7, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "prefix-sums-3", "title": "Prefix Sum и Difference Array, глава 3", "chapter": map[string]any{"set": "prefix-sums", "setTitle": "Prefix Sum и Difference Array", "number": 3, "title": "Difference Array"}, "cardCount": 7, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "prefix-sums-4", "title": "Prefix Sum и Difference Array, глава 4", "chapter": map[string]any{"set": "prefix-sums", "setTitle": "Prefix Sum и Difference Array", "number": 4, "title": "Prefix Sum на Matrix"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "binary-search-1", "title": "Binary Search, глава 1", "chapter": map[string]any{"set": "binary-search", "setTitle": "Binary Search", "number": 1, "title": "Binary Search в упорядоченном Array"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "binary-search-2", "title": "Binary Search, глава 2", "chapter": map[string]any{"set": "binary-search", "setTitle": "Binary Search", "number": 2, "title": "Lower Bound, Upper Bound и bisect"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "binary-search-3", "title": "Binary Search, глава 3", "chapter": map[string]any{"set": "binary-search", "setTitle": "Binary Search", "number": 3, "title": "Binary Search по ответу"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "binary-search-4", "title": "Binary Search, глава 4", "chapter": map[string]any{"set": "binary-search", "setTitle": "Binary Search", "number": 4, "title": "Необычный порядок: гора, повёрнутый Array, Matrix"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "binary-search-5", "title": "Binary Search, глава 5", "chapter": map[string]any{"set": "binary-search", "setTitle": "Binary Search", "number": 5, "title": "L1-медиана и Binary Search на выпуклых функциях"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "sliding-window-1", "title": "Sliding Window, глава 1", "chapter": map[string]any{"set": "sliding-window", "setTitle": "Sliding Window", "number": 1, "title": "Sliding Window фиксированной длины"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "sliding-window-2", "title": "Sliding Window, глава 2", "chapter": map[string]any{"set": "sliding-window", "setTitle": "Sliding Window", "number": 2, "title": "Sliding Window переменной длины"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "sliding-window-3", "title": "Sliding Window, глава 3", "chapter": map[string]any{"set": "sliding-window", "setTitle": "Sliding Window", "number": 3, "title": "Подсчёт окон"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "heaps-and-queues-1", "title": "Heap (Priority Queue), Queue и Deque, глава 1", "chapter": map[string]any{"set": "heaps-and-queues", "setTitle": "Heap (Priority Queue), Queue и Deque", "number": 1, "title": "Queue и Deque"}, "cardCount": 8, "best": 7, "bestTotal": 8, "nextAt": nil},
		map[string]any{"slug": "heaps-and-queues-2", "title": "Heap (Priority Queue), Queue и Deque, глава 2", "chapter": map[string]any{"set": "heaps-and-queues", "setTitle": "Heap (Priority Queue), Queue и Deque", "number": 2, "title": "Binary Heap: приоритет и стоимость"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "heaps-and-queues-3", "title": "Heap (Priority Queue), Queue и Deque, глава 3", "chapter": map[string]any{"set": "heaps-and-queues", "setTitle": "Heap (Priority Queue), Queue и Deque", "number": 3, "title": "Sliding Window и Monotonic Queue"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "heaps-and-queues-4", "title": "Heap (Priority Queue), Queue и Deque, глава 4", "chapter": map[string]any{"set": "heaps-and-queues", "setTitle": "Heap (Priority Queue), Queue и Deque", "number": 4, "title": "Heap и Greedy"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "heaps-and-queues-5", "title": "Heap (Priority Queue), Queue и Deque, глава 5", "chapter": map[string]any{"set": "heaps-and-queues", "setTitle": "Heap (Priority Queue), Queue и Deque", "number": 5, "title": "Monotonic Deque: Prefix Sum, Dynamic Programming и круг"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "modular-arithmetic-1", "title": "Modular Arithmetic, глава 1", "chapter": map[string]any{"set": "modular-arithmetic", "setTitle": "Modular Arithmetic", "number": 1, "title": "Остатки и классы остатков"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "modular-arithmetic-2", "title": "Modular Arithmetic, глава 2", "chapter": map[string]any{"set": "modular-arithmetic", "setTitle": "Modular Arithmetic", "number": 2, "title": "Binary Exponentiation"}, "cardCount": 7, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "modular-arithmetic-3", "title": "Modular Arithmetic, глава 3", "chapter": map[string]any{"set": "modular-arithmetic", "setTitle": "Modular Arithmetic", "number": 3, "title": "Деление по модулю"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "modular-arithmetic-4", "title": "Modular Arithmetic, глава 4", "chapter": map[string]any{"set": "modular-arithmetic", "setTitle": "Modular Arithmetic", "number": 4, "title": "Combinations по модулю"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "greedy-1", "title": "Greedy, глава 1", "chapter": map[string]any{"set": "greedy", "setTitle": "Greedy", "number": 1, "title": "Greedy выбор и доказательство заменой"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "greedy-2", "title": "Greedy, глава 2", "chapter": map[string]any{"set": "greedy", "setTitle": "Greedy", "number": 2, "title": "Отрезки, границы и доказательство «не хуже»"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "dynamic-programming-1", "title": "Dynamic Programming, глава 1", "chapter": map[string]any{"set": "dynamic-programming", "setTitle": "Dynamic Programming", "number": 1, "title": "Одномерное Dynamic Programming: состояния и переходы"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "dynamic-programming-2", "title": "Dynamic Programming, глава 2", "chapter": map[string]any{"set": "dynamic-programming", "setTitle": "Dynamic Programming", "number": 2, "title": "Dynamic Programming с Prefix Sum и Two Pointers"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "dynamic-programming-3", "title": "Dynamic Programming, глава 3", "chapter": map[string]any{"set": "dynamic-programming", "setTitle": "Dynamic Programming", "number": 3, "title": "0/1 Knapsack и суммы поднаборов"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "trees-1", "title": "Tree и Dynamic Programming, глава 1", "chapter": map[string]any{"set": "trees", "setTitle": "Tree и Dynamic Programming", "number": 1, "title": "Tree: вершины, рёбра и обход"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "trees-2", "title": "Tree и Dynamic Programming, глава 2", "chapter": map[string]any{"set": "trees", "setTitle": "Tree и Dynamic Programming", "number": 2, "title": "Поддеревья: дети раньше родителя"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "trees-3", "title": "Tree и Dynamic Programming, глава 3", "chapter": map[string]any{"set": "trees", "setTitle": "Tree и Dynamic Programming", "number": 3, "title": "Dynamic Programming на поддеревьях"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "trees-4", "title": "Tree и Dynamic Programming, глава 4", "chapter": map[string]any{"set": "trees", "setTitle": "Tree и Dynamic Programming", "number": 4, "title": "Пути, диаметр и центр"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "trees-5", "title": "Tree и Dynamic Programming, глава 5", "chapter": map[string]any{"set": "trees", "setTitle": "Tree и Dynamic Programming", "number": 5, "title": "Tree Knapsack: Dynamic Programming по размеру поддерева"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "range-queries-1", "title": "Square Root Decomposition и Segment Tree, глава 1", "chapter": map[string]any{"set": "range-queries", "setTitle": "Square Root Decomposition и Segment Tree", "number": 1, "title": "Square Root Decomposition: блоки длины √n"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "range-queries-2", "title": "Square Root Decomposition и Segment Tree, глава 2", "chapter": map[string]any{"set": "range-queries", "setTitle": "Square Root Decomposition и Segment Tree", "number": 2, "title": "Итеративное Segment Tree: запросы и обновления за O(log n)"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
		map[string]any{"slug": "range-queries-3", "title": "Square Root Decomposition и Segment Tree, глава 3", "chapter": map[string]any{"set": "range-queries", "setTitle": "Square Root Decomposition и Segment Tree", "number": 3, "title": "Lazy Propagation: массовые обновления на отрезке за O(log n)"}, "cardCount": 8, "best": nil, "bestTotal": nil, "nextAt": nil},
	}
	equalJSON(t, decode[any](t, request(t, s, "/quiz", http.MethodGet, nil, student)), want)
}

func TestQuizDecksBestAttempt(t *testing.T) {
	type attemptSeed struct {
		correct int
		total   int
		passed  bool
		agoMin  int
	}
	tests := []struct {
		name      string
		attempts  []attemptSeed
		wantBest  int64
		wantTotal int64
	}{
		{
			name: "equal correct picks higher percentage instead of mixing larger old total",
			attempts: []attemptSeed{
				{correct: 7, total: 8, passed: true, agoMin: 180},
				{correct: 7, total: 7, passed: true, agoMin: 90},
			},
			wantBest:  7,
			wantTotal: 7,
		},
		{
			name: "higher correct keeps its own smaller total",
			attempts: []attemptSeed{
				{correct: 7, total: 9, passed: true, agoMin: 180},
				{correct: 8, total: 8, passed: true, agoMin: 90},
			},
			wantBest:  8,
			wantTotal: 8,
		},
		{
			name: "failed newer attempt with larger total does not affect passed total",
			attempts: []attemptSeed{
				{correct: 6, total: 7, passed: true, agoMin: 180},
				{correct: 5, total: 8, passed: false, agoMin: 90},
			},
			wantBest:  6,
			wantTotal: 7,
		},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool, s, student := quizSetup(t)
			for _, a := range tt.attempts {
				exec(t, pool, gameInsertQuiz, newID(), quizSlug, a.correct, a.total, a.passed, quizAgo(a.agoMin))
			}
			decks := decode[[]struct {
				Slug      string `json:"slug"`
				Best      *int64 `json:"best"`
				BestTotal *int64 `json:"bestTotal"`
			}](t, request(t, s, "/quiz", http.MethodGet, nil, student))
			for _, d := range decks {
				if d.Slug != quizSlug {
					continue
				}
				if d.Best == nil || d.BestTotal == nil || *d.Best != tt.wantBest || *d.BestTotal != tt.wantTotal {
					t.Fatalf("deck %s best = (%v, %v), want (%d, %d)", quizSlug, d.Best, d.BestTotal, tt.wantBest, tt.wantTotal)
				}
				return
			}
			t.Fatalf("deck %s not found in /quiz response", quizSlug)
		})
	}
}
