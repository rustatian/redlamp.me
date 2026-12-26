package notebook

import (
	"cmp"
	"encoding/json"
	"fmt"
	"net/http"
	"net/http/httptest"
	"slices"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"

	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

// The cases of test/game.test.ts.

// The prepared statements of test/game.test.ts.
const (
	gameInsertProblem = "INSERT INTO problems (id,slug,title,difficulty,topics,summary,search_text,archived_at,created_at,updated_at) VALUES ($1,$2,'Problem',$3,'{}','','',$4,'now','now')"
	gameInsertAttempt = "INSERT INTO attempts (id,problem_id,state,document,search_text,acceptance,understanding,saved_at,created_at,updated_at) VALUES ($1,$2,$3,'{}','',$4,$5,$6,'now','now')"
	gameInsertReview  = "INSERT INTO reviews (id,problem_id,result,note,reviewed_on,created_at) VALUES ($1,$2,$3,'',$4,'now')"
	gameInsertCard    = "INSERT INTO card_answers (id,card_id,correct,interval_days,answered_on,next_date,created_at) VALUES ($1,'pc1-factorial',$2,3,$3,$4,'now')"
	gameInsertQuiz    = "INSERT INTO quiz_attempts (id,deck,correct,total,passed,created_at) VALUES ($1,$2,$3,$4,$5,$6)"
	gameInsertRun     = "INSERT INTO test_runs (id,problem_id,attempt_id,approach_id,code_hash,passed,total,run_on,created_at) VALUES ($1,$2,$3,'00000000-0000-4000-8000-000000000001','hash',$4,$5,$6,$7)"
	gameInsertVisit   = "INSERT INTO visits (day) VALUES ($1)"
)

// gameOrder is the badge order of a Game.
var gameOrder = []string{"first-accept", "three-day-streak", "first-hard", "ten-accepted", "independent-five", "set-cleared", "week-no-miss", "month-no-miss", "twenty-five-accepted", "fifty-accepted", "fifty-cards", "ten-recalls", "first-codeforces", "first-try", "two-sets", "level-five"}

// gameAttempt is an attempt of a Spec. An empty state is "saved", an empty understanding is "with_help", an empty savedAt is NULL.
type gameAttempt struct{ state, acceptance, understanding, savedAt string }

type gameReview struct{ result, on string }

type gameRun struct {
	passed, total int
	on            string
}

// gameSpec is Spec of the TypeScript test: one problem and its rows. An empty slug is the problem ID.
type gameSpec struct {
	difficulty, slug string
	archived         bool
	attempts         []gameAttempt
	reviews          []gameReview
	runs             []gameRun
}

type gameCard struct {
	correct bool
	on      string
}

type gameQuizAttempt struct {
	deck           string
	correct, total int
	passed         bool
}

// gameBadge is one badge of a Game.
type gameBadge struct {
	ID     string `json:"id"`
	Earned bool   `json:"earned"`
}

// gameView is the part of a Game that the tests read.
type gameView struct {
	Level  int         `json:"level"`
	Badges []gameBadge `json:"badges"`
}

// gameNull returns nil for "", so the column gets NULL.
func gameNull(value string) any {
	if value == "" {
		return nil
	}
	return value
}

// gameAccepted is the attempts of accepted(): one saved accepted attempt.
func gameAccepted(understanding string) []gameAttempt {
	return []gameAttempt{{acceptance: "accepted", understanding: understanding}}
}

// gameRunOf is run(): a test run with 5 tests.
func gameRunOf(passed int, on string) gameRun { return gameRun{passed: passed, total: 5, on: on} }

// gameQuiz is quiz(): an attempt of the deck of a chapter of permutations-and-combinations.
func gameQuiz(chapter, correct, total int, passed bool) gameQuizAttempt {
	return gameQuizAttempt{deck: fmt.Sprintf("permutations-and-combinations-%d", chapter), correct: correct, total: total, passed: passed}
}

// gameDay is day(): the UTC date offset days from today.
func gameDay(offset int) string {
	return time.Now().UTC().AddDate(0, 0, offset).Format(time.DateOnly)
}

// gameDays is days(): the day offsets from from to to.
func gameDays(from, to int) []int {
	var offsets []int
	for offset := from; offset <= to; offset++ {
		offsets = append(offsets, offset)
	}
	return offsets
}

// gameCardDays is cardDays(): count correct answers on consecutive days from 2026-01-01.
func gameCardDays(count int) []gameCard {
	cards := make([]gameCard, count)
	for i := range cards {
		cards[i] = gameCard{correct: true, on: time.Date(2026, 1, 1+i, 0, 0, 0, 0, time.UTC).Format(time.DateOnly)}
	}
	return cards
}

// gameRecalls is recalls(): count "with_help" recalls from 2026-09-01.
func gameRecalls(count int) []gameReview {
	reviews := make([]gameReview, count)
	for i := range reviews {
		reviews[i] = gameReview{result: "with_help", on: fmt.Sprintf("2026-09-%02d", i+1)}
	}
	return reviews
}

// gameSetProblems is an accepted problem for each task of the named sets, in the order of sets, without the task with the slug skip.
func gameSetProblems(content []sets.LearningSet, skip string, slugs ...string) []gameSpec {
	var specs []gameSpec
	for _, set := range content {
		if !slices.Contains(slugs, set.Slug) {
			continue
		}
		for _, chapter := range set.Chapters {
			for _, task := range chapter.Tasks {
				if slug := task.Slug(); slug != skip {
					specs = append(specs, gameSpec{difficulty: task.Difficulty, slug: slug, attempts: gameAccepted("with_help")})
				}
			}
		}
	}
	return specs
}

// gameSeed inserts the rows of one Spec in the order of the TypeScript batch.
func gameSeed(t *testing.T, pool *pgxpool.Pool, spec gameSpec) {
	t.Helper()
	id, attemptID := newID(), newID()
	var archived any
	if spec.archived {
		archived = "now"
	}
	exec(t, pool, gameInsertProblem, id, cmp.Or(spec.slug, id), spec.difficulty, archived)
	for _, attempt := range spec.attempts {
		exec(t, pool, gameInsertAttempt, newID(), id, cmp.Or(attempt.state, "saved"), attempt.acceptance, cmp.Or(attempt.understanding, "with_help"), gameNull(attempt.savedAt))
	}
	for _, review := range spec.reviews {
		exec(t, pool, gameInsertReview, newID(), id, review.result, review.on)
	}
	if len(spec.runs) > 0 {
		exec(t, pool, gameInsertAttempt, attemptID, id, "draft", "not_submitted", "needs_practice", nil)
	}
	// The list order is the time order of the runs.
	for i, run := range spec.runs {
		exec(t, pool, gameInsertRun, newID(), id, attemptID, run.passed, run.total, run.on, fmt.Sprintf("%sT12:00:00.%03dZ", run.on, i))
	}
}

func TestGameXPLevelAndBadges(t *testing.T) {
	content := goldenSets(t)
	tests := []struct {
		name                        string
		role                        string
		problems                    []gameSpec
		cards                       []gameCard
		quizzes                     []gameQuizAttempt
		visits                      []int
		xp                          int
		level, levelXp, nextLevelXp int
		earned                      []string
	}{
		{name: "empty notebook", problems: nil, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "accepted easy", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help")}}, xp: 10, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "two accepted attempts count once", problems: []gameSpec{{difficulty: "easy", attempts: []gameAttempt{{acceptance: "accepted"}, {acceptance: "accepted"}}}}, xp: 10, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "parent reads the same game", role: "parent", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help")}}, xp: 10, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "accepted hard", problems: []gameSpec{{difficulty: "hard", attempts: gameAccepted("with_help")}}, xp: 40, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept", "first-hard"}},
		{name: "saved but not accepted", problems: []gameSpec{{difficulty: "medium", attempts: []gameAttempt{{acceptance: "not_accepted"}}}}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "accepted draft", problems: []gameSpec{{difficulty: "medium", attempts: []gameAttempt{{state: "draft", acceptance: "accepted"}}}}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "independent attempt", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("independent")}}, xp: 20, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "independent recall after help", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help"), reviews: []gameReview{{result: "independent", on: "2026-10-01"}}}}, xp: 25, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "later needs-practice recall keeps bonus", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("independent"), reviews: []gameReview{{result: "needs_practice", on: "2026-10-02"}}}}, xp: 25, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "independent attempt and independent recall count once", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("independent"), reviews: []gameReview{{result: "independent", on: "2026-10-01"}}}}, xp: 25, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "two recalls on one day", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help"), reviews: []gameReview{{result: "with_help", on: "2026-10-01"}, {result: "needs_practice", on: "2026-10-01"}}}}, xp: 15, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "recalls of two problems on one day", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help"), reviews: []gameReview{{result: "with_help", on: "2026-10-01"}}}, {difficulty: "easy", attempts: gameAccepted("with_help"), reviews: []gameReview{{result: "with_help", on: "2026-10-01"}}}}, xp: 30, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "archived accepted problem", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help"), archived: true}}, xp: 10, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "95 XP stays level 1", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help")}, {difficulty: "medium", attempts: gameAccepted("with_help")}, {difficulty: "medium", attempts: gameAccepted("with_help")}, {difficulty: "medium", attempts: gameAccepted("with_help"), reviews: []gameReview{{result: "with_help", on: "2026-10-01"}, {result: "with_help", on: "2026-10-02"}, {result: "needs_practice", on: "2026-10-03"}}}}, xp: 95, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "exactly 100 XP is level 2", problems: slices.Repeat([]gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help")}}, 5), xp: 100, level: 2, levelXp: 100, nextLevelXp: 300, earned: []string{"first-accept"}},
		{name: "ten accepted", problems: slices.Repeat([]gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help")}}, 10), xp: 100, level: 2, levelXp: 100, nextLevelXp: 300, earned: []string{"first-accept", "ten-accepted"}},
		{name: "five independent", problems: slices.Repeat([]gameSpec{{difficulty: "easy", attempts: gameAccepted("independent")}}, 5), xp: 100, level: 2, levelXp: 100, nextLevelXp: 300, earned: []string{"first-accept", "independent-five"}},
		{name: "three save days in a row", problems: []gameSpec{{difficulty: "medium", attempts: []gameAttempt{{acceptance: "not_accepted", savedAt: "2026-10-01T23:59:00.000Z"}, {acceptance: "not_accepted", savedAt: "2026-10-02T00:01:00.000Z"}, {acceptance: "not_accepted", savedAt: "2026-10-03T12:00:00.000Z"}}}}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"three-day-streak"}},
		{name: "gap day", problems: []gameSpec{{difficulty: "medium", attempts: []gameAttempt{{acceptance: "not_accepted", savedAt: "2026-10-01T12:00:00.000Z"}, {acceptance: "not_accepted", savedAt: "2026-10-02T12:00:00.000Z"}, {acceptance: "not_accepted", savedAt: "2026-10-04T12:00:00.000Z"}}}}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "set cleared", problems: gameSetProblems(content, "", "permutations-and-combinations"), xp: 370, level: 3, levelXp: 300, nextLevelXp: 600, earned: []string{"first-accept", "first-hard", "ten-accepted", "set-cleared", "first-codeforces"}},
		{name: "set one short", problems: gameSetProblems(content, "next-permutation", "permutations-and-combinations"), xp: 350, level: 3, levelXp: 300, nextLevelXp: 600, earned: []string{"first-accept", "first-hard", "ten-accepted", "first-codeforces"}},
		{name: "correct card", cards: []gameCard{{correct: true, on: "2026-10-01"}}, xp: 2, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "wrong card", cards: []gameCard{{correct: false, on: "2026-10-01"}}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "same card on two days", cards: []gameCard{{correct: true, on: "2026-10-01"}, {correct: true, on: "2026-10-02"}}, xp: 4, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "first test pass", problems: []gameSpec{{difficulty: "easy", runs: []gameRun{gameRunOf(5, "2026-10-01")}}}, xp: 10, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-try"}},
		{name: "second test pass on the same problem", problems: []gameSpec{{difficulty: "easy", runs: []gameRun{gameRunOf(5, "2026-10-01"), gameRunOf(5, "2026-10-02")}}}, xp: 10, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-try"}},
		{name: "test pass after a failed first run", problems: []gameSpec{{difficulty: "easy", runs: []gameRun{gameRunOf(4, "2026-10-01"), gameRunOf(5, "2026-10-02")}}}, xp: 8, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "test pass after a failed run on the same day", problems: []gameSpec{{difficulty: "easy", runs: []gameRun{gameRunOf(4, "2026-10-01"), gameRunOf(5, "2026-10-01")}}}, xp: 8, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "test run without a check", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help"), runs: []gameRun{{passed: 0, total: 0, on: "2026-10-01"}}}}, xp: 20, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "three failed runs on one day", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help"), runs: slices.Repeat([]gameRun{gameRunOf(4, "2026-10-01")}, 3)}}, xp: 14, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "four failed runs on one day", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help"), runs: slices.Repeat([]gameRun{gameRunOf(4, "2026-10-01")}, 4)}}, xp: 14, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "failed runs on two days", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help"), runs: slices.Concat(slices.Repeat([]gameRun{gameRunOf(4, "2026-10-01")}, 3), slices.Repeat([]gameRun{gameRunOf(4, "2026-10-02")}, 3))}}, xp: 8, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "failed runs of two problems on one day", problems: slices.Repeat([]gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help"), runs: slices.Repeat([]gameRun{gameRunOf(4, "2026-10-01")}, 3)}}, 2), xp: 28, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "visit only today", visits: []int{0}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "two missed days incur no XP penalty", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help")}}, visits: []int{-3, 0}, xp: 20, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "yesterday missed before today incurs no XP penalty", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help")}}, visits: []int{-2}, xp: 20, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "many missed days incur no XP penalty", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help")}}, visits: []int{-10, 0}, xp: 10, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "six visit days in a row", visits: gameDays(-5, 0), xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "seven visit days in a row", visits: gameDays(-6, 0), xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"week-no-miss"}},
		{name: "seven visit days with a gap", visits: slices.Concat(gameDays(-7, -4), gameDays(-2, 0)), xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "seven visit days that ended before", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help")}}, visits: append(gameDays(-9, -3), 0), xp: 20, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept", "week-no-miss"}},
		{name: "twenty-nine visit days in a row", visits: gameDays(-28, 0), xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"week-no-miss"}},
		{name: "thirty visit days in a row", visits: gameDays(-29, 0), xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"week-no-miss", "month-no-miss"}},
		{name: "24 accepted", problems: slices.Repeat([]gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help")}}, 24), xp: 240, level: 2, levelXp: 100, nextLevelXp: 300, earned: []string{"first-accept", "ten-accepted"}},
		{name: "25 accepted", problems: slices.Repeat([]gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help")}}, 25), xp: 250, level: 2, levelXp: 100, nextLevelXp: 300, earned: []string{"first-accept", "ten-accepted", "twenty-five-accepted"}},
		{name: "49 accepted", problems: slices.Repeat([]gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help")}}, 49), xp: 490, level: 3, levelXp: 300, nextLevelXp: 600, earned: []string{"first-accept", "ten-accepted", "twenty-five-accepted"}},
		{name: "50 accepted", problems: slices.Repeat([]gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help")}}, 50), xp: 500, level: 3, levelXp: 300, nextLevelXp: 600, earned: []string{"first-accept", "ten-accepted", "twenty-five-accepted", "fifty-accepted"}},
		{name: "49 correct cards", cards: gameCardDays(49), xp: 98, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "50 correct cards", cards: gameCardDays(50), xp: 100, level: 2, levelXp: 100, nextLevelXp: 300, earned: []string{"fifty-cards"}},
		{name: "50 cards with one wrong", cards: append(gameCardDays(49), gameCard{correct: false, on: "2026-06-01"}), xp: 98, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "failed quiz attempt gives no XP", quizzes: []gameQuizAttempt{gameQuiz(1, 6, 8, false)}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "passed quiz attempt gives 2 XP for each correct answer", quizzes: []gameQuizAttempt{gameQuiz(1, 7, 8, true)}, xp: 14, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "two passed attempts of one deck count the best", quizzes: []gameQuizAttempt{gameQuiz(1, 7, 8, true), gameQuiz(1, 8, 8, true)}, xp: 16, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "a worse second pass keeps the best", quizzes: []gameQuizAttempt{gameQuiz(1, 8, 8, true), gameQuiz(1, 7, 8, true)}, xp: 16, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "passed attempts of two decks add up", quizzes: []gameQuizAttempt{gameQuiz(1, 8, 8, true), gameQuiz(3, 7, 7, true)}, xp: 30, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "49 from passed attempts and old answers", cards: gameCardDays(26), quizzes: []gameQuizAttempt{gameQuiz(1, 8, 8, true), gameQuiz(2, 8, 8, true), gameQuiz(3, 7, 7, true)}, xp: 98, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "50 from passed attempts and old answers", cards: gameCardDays(27), quizzes: []gameQuizAttempt{gameQuiz(1, 8, 8, true), gameQuiz(2, 8, 8, true), gameQuiz(3, 7, 7, true)}, xp: 100, level: 2, levelXp: 100, nextLevelXp: 300, earned: []string{"fifty-cards"}},
		{name: "failed attempt does not count for 50 cards", cards: gameCardDays(49), quizzes: []gameQuizAttempt{gameQuiz(1, 6, 8, false)}, xp: 98, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "nine recalls", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help"), reviews: gameRecalls(9)}}, xp: 55, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
		{name: "ten recalls", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help"), reviews: gameRecalls(10)}}, xp: 60, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept", "ten-recalls"}},
		{name: "accepted Codeforces problem", problems: []gameSpec{{difficulty: "medium", attempts: gameAccepted("with_help"), slug: "cf-1538-c"}}, xp: 20, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept", "first-codeforces"}},
		{name: "Codeforces problem not accepted", problems: []gameSpec{{difficulty: "medium", slug: "cf-1538-c", attempts: []gameAttempt{{acceptance: "not_accepted"}}}}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: nil},
		{name: "two sets cleared", problems: gameSetProblems(content, "", "permutations-and-combinations", "two-pointers"), xp: 630, level: 4, levelXp: 600, nextLevelXp: 1000, earned: []string{"first-accept", "first-hard", "ten-accepted", "set-cleared", "twenty-five-accepted", "two-sets", "first-codeforces"}},
		{name: "level 4 at 960 XP", problems: slices.Repeat([]gameSpec{{difficulty: "hard", attempts: gameAccepted("with_help")}}, 24), xp: 960, level: 4, levelXp: 600, nextLevelXp: 1000, earned: []string{"first-accept", "first-hard", "ten-accepted"}},
		{name: "level 5 at 1000 XP", problems: slices.Repeat([]gameSpec{{difficulty: "hard", attempts: gameAccepted("with_help")}}, 25), xp: 1000, level: 5, levelXp: 1000, nextLevelXp: 1500, earned: []string{"first-accept", "first-hard", "ten-accepted", "twenty-five-accepted", "level-five"}},
		{name: "failed runs below 0 XP", problems: []gameSpec{{difficulty: "easy", attempts: gameAccepted("with_help"), runs: slices.Concat(slices.Repeat([]gameRun{gameRunOf(0, "2026-10-01")}, 3), slices.Repeat([]gameRun{gameRunOf(0, "2026-10-02")}, 3))}}, xp: 0, level: 1, levelXp: 0, nextLevelXp: 100, earned: []string{"first-accept"}},
	}
	// The quizzes list order is the time order of the attempts.
	quizStart := time.Date(2026, 10, 1, 12, 0, 0, 0, time.UTC)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool := database(t)
			s := newServerWithSets(t, pool, content)
			student := loginAs(t, s, "student")
			for _, problem := range tt.problems {
				gameSeed(t, pool, problem)
			}
			for _, card := range tt.cards {
				exec(t, pool, gameInsertCard, newID(), card.correct, card.on, card.on)
			}
			for i, quiz := range tt.quizzes {
				exec(t, pool, gameInsertQuiz, newID(), quiz.deck, quiz.correct, quiz.total, quiz.passed, quizStart.Add(time.Duration(i)*time.Minute).Format("2006-01-02T15:04:05.000Z"))
			}
			for _, offset := range tt.visits {
				exec(t, pool, gameInsertVisit, gameDay(offset))
			}
			cookie := student
			if tt.role != "" {
				cookie = loginAs(t, s, tt.role)
			}
			w := request(t, s, "/game", http.MethodGet, nil, cookie)
			if w.Code != http.StatusOK {
				t.Fatalf("status = %d, body %s", w.Code, w.Body.String())
			}
			badges := make([]map[string]any, len(gameOrder))
			for i, id := range gameOrder {
				badges[i] = map[string]any{"id": id, "earned": slices.Contains(tt.earned, id)}
			}
			// json.Marshal sorts the keys of a map, so equal values give equal text.
			got, _ := json.Marshal(decode[any](t, w))
			want, _ := json.Marshal(map[string]any{"xp": tt.xp, "level": tt.level, "levelXp": tt.levelXp, "nextLevelXp": tt.nextLevelXp, "badges": badges})
			if string(got) != string(want) {
				t.Errorf("game =\n%s\nwant\n%s", got, want)
			}
			// GET /game is strictly read-only: it writes neither visits nor earned_badges.
			if stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`); len(stored) != 0 {
				t.Errorf("GET /game wrote earned_badges = %v, want empty", stored)
			}
			if visitCount := queryValue[int64](t, pool, "SELECT count(*) FROM visits"); visitCount != int64(len(tt.visits)) {
				t.Errorf("GET /game changed visits count = %d, want %d", visitCount, len(tt.visits))
			}
		})
	}
}

func TestVisitRecordsDayAndRefreshesBadges(t *testing.T) {
	today := gameDay(0)
	t.Run("GET /game records nothing for student or parent", func(t *testing.T) {
		for _, role := range []string{"student", "parent"} {
			pool := database(t)
			s := newServerWithSets(t, pool, goldenSets(t))
			cookie := loginAs(t, s, role)
			if w := request(t, s, "/game", http.MethodGet, nil, cookie); w.Code != http.StatusOK {
				t.Fatalf("%s GET /game: status = %d, body %s", role, w.Code, w.Body.String())
			}
			if days := queryValue[[]string](t, pool, "SELECT coalesce(array_agg(day::text),'{}') FROM visits"); len(days) != 0 {
				t.Errorf("%s GET /game visits = %v, want empty", role, days)
			}
		}
	})

	t.Run("POST /visit access control and method validation", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, goldenSets(t))
		parent := loginAs(t, s, "parent")
		student := loginAs(t, s, "student")
		cases := []struct {
			name       string
			method     string
			cookie     string
			origin     string
			wantStatus int
			wantCode   string
		}{
			{name: "anonymous POST returns 401", method: http.MethodPost, cookie: "", origin: publicOrigin, wantStatus: http.StatusUnauthorized, wantCode: "unauthorized"},
			{name: "cross-origin POST returns 403", method: http.MethodPost, cookie: student, origin: "https://other.example", wantStatus: http.StatusForbidden, wantCode: "forbidden"},
			{name: "parent POST returns 403", method: http.MethodPost, cookie: parent, origin: publicOrigin, wantStatus: http.StatusForbidden, wantCode: "forbidden"},
			{name: "student GET returns 405", method: http.MethodGet, cookie: student, origin: publicOrigin, wantStatus: http.StatusMethodNotAllowed, wantCode: "method_not_allowed"},
		}
		for _, tc := range cases {
			t.Run(tc.name, func(t *testing.T) {
				r := httptest.NewRequest(tc.method, serviceURL+"/leetcode/api/visit", nil)
				r.Header.Set("Origin", tc.origin)
				if tc.cookie != "" {
					r.Header.Set("Cookie", tc.cookie)
				}
				w := httptest.NewRecorder()
				s.ServeHTTP(w, r)
				if w.Code != tc.wantStatus || errorCode(w) != tc.wantCode {
					t.Errorf("status %d code %q, want %d %q; body %s", w.Code, errorCode(w), tc.wantStatus, tc.wantCode, w.Body.String())
				}
			})
		}
		if days := queryValue[[]string](t, pool, "SELECT coalesce(array_agg(day::text),'{}') FROM visits"); len(days) != 0 {
			t.Errorf("visits = %v, want empty", days)
		}
	})

	t.Run("student POST /visit returns updated game on new day and 204 without work on repeat", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, goldenSets(t))
		student := loginAs(t, s, "student")
		for _, offset := range gameDays(-6, -1) {
			exec(t, pool, gameInsertVisit, gameDay(offset))
		}
		first := request(t, s, "/visit", http.MethodPost, nil, student)
		if first.Code != http.StatusOK {
			t.Fatalf("first POST /visit: status = %d, want 200; body %s", first.Code, first.Body.String())
		}
		firstGame := decode[gameView](t, first)
		if !slices.Contains(firstGame.Badges, gameBadge{ID: "week-no-miss", Earned: true}) {
			t.Errorf("first POST /visit badges = %v, want week-no-miss earned", firstGame.Badges)
		}
		if got := queryValue[int64](t, pool, "SELECT count(*) FROM visits WHERE day=$1", today); got != 1 {
			t.Errorf("visits for today = %d, want 1", got)
		}
		stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`)
		if !slices.Equal(stored, []string{"week-no-miss"}) {
			t.Errorf("earned_badges after first visit = %v, want [week-no-miss]", stored)
		}

		// Seed a newly satisfiable badge directly and confirm a no-op repeat POST /visit skips refreshBadges.
		gameSeed(t, pool, gameSpec{difficulty: "easy", attempts: gameAccepted("with_help")})
		second := request(t, s, "/visit", http.MethodPost, nil, student)
		if second.Code != http.StatusNoContent {
			t.Fatalf("second POST /visit: status = %d, want 204; body %s", second.Code, second.Body.String())
		}
		storedAfter := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`)
		if !slices.Equal(storedAfter, []string{"week-no-miss"}) {
			t.Errorf("earned_badges after no-op visit = %v, want [week-no-miss] unchanged", storedAfter)
		}
	})
}

func TestWritePathsRefreshBadges(t *testing.T) {
	t.Run("POST /solved persists acceptance and hard badges", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, goldenSets(t))
		student := loginAs(t, s, "student")
		id := newID()
		attemptID := newID()
		exec(t, pool, gameInsertProblem, id, "cf-1538-c", "hard", nil)
		exec(t, pool, gameInsertAttempt, attemptID, id, "draft", "not_submitted", "needs_practice", nil)
		exec(t, pool, `UPDATE attempts SET document='{"notes":"Idea","approaches":[{"id":"00000000-0000-4000-8000-000000000001","label":"","idea":"x","correctness":"","timeComplexity":"","spaceComplexity":"","edgeCases":"","mistakes":"","language":"python3","code":"print(1)"}]}' WHERE id=$1`, attemptID)

		w := request(t, s, "/problems/"+id+"/solved", http.MethodPost, map[string]any{"attemptId": attemptID}, student)
		if w.Code != http.StatusOK {
			t.Fatalf("POST /solved: status = %d, body %s", w.Code, w.Body.String())
		}
		stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`)
		want := []string{"first-accept", "first-codeforces", "first-hard"}
		if !slices.Equal(stored, want) {
			t.Errorf("earned_badges = %v, want %v", stored, want)
		}
	})

	t.Run("POST /attempts/{id}/save persists three-day-streak", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, goldenSets(t))
		student := loginAs(t, s, "student")
		id, attemptID := newID(), newID()
		exec(t, pool, gameInsertProblem, id, "two-sum", "easy", nil)
		exec(t, pool, gameInsertAttempt, newID(), id, "saved", "not_accepted", "with_help", gameDay(-2)+"T12:00:00.000Z")
		exec(t, pool, gameInsertAttempt, newID(), id, "saved", "not_accepted", "with_help", gameDay(-1)+"T12:00:00.000Z")
		exec(t, pool, gameInsertAttempt, attemptID, id, "draft", "not_submitted", "needs_practice", nil)

		w := request(t, s, "/problems/"+id+"/attempts/"+attemptID+"/save", http.MethodPost, map[string]any{"version": 1}, student)
		if w.Code != http.StatusOK {
			t.Fatalf("POST /save: status = %d, body %s", w.Code, w.Body.String())
		}
		stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`)
		if !slices.Equal(stored, []string{"three-day-streak"}) {
			t.Errorf("earned_badges = %v, want [three-day-streak]", stored)
		}
	})

	t.Run("POST /reviews persists ten-recalls and independent-five", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, goldenSets(t))
		student := loginAs(t, s, "student")
		for range 4 {
			gameSeed(t, pool, gameSpec{difficulty: "easy", attempts: gameAccepted("independent")})
		}
		id := newID()
		exec(t, pool, gameInsertProblem, id, "target-prob", "easy", nil)
		exec(t, pool, gameInsertAttempt, newID(), id, "saved", "accepted", "with_help", nil)
		for _, rev := range gameRecalls(9) {
			exec(t, pool, gameInsertReview, newID(), id, rev.result, rev.on)
		}
		w := request(t, s, "/problems/"+id+"/reviews", http.MethodPost, map[string]any{"version": 1, "result": "independent", "note": "", "reviewedOn": "2026-09-10", "nextReviewDate": nil}, student)
		if w.Code != http.StatusCreated {
			t.Fatalf("POST /reviews: status = %d, body %s", w.Code, w.Body.String())
		}
		stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`)
		want := []string{"first-accept", "independent-five", "ten-recalls"}
		if !slices.Equal(stored, want) {
			t.Errorf("earned_badges = %v, want %v", stored, want)
		}
	})

	t.Run("POST /runs persists first-try only when no earlier run exists for that problem", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, goldenSets(t))
		student := loginAs(t, s, "student")
		// Seed a problem with a failed earlier run and another problem with no earlier runs.
		pFailed, aFailed := newID(), newID()
		exec(t, pool, gameInsertProblem, pFailed, "three-sum", "medium", nil)
		exec(t, pool, gameInsertAttempt, aFailed, pFailed, "draft", "not_submitted", "needs_practice", nil)
		exec(t, pool, gameInsertRun, newID(), pFailed, aFailed, 2, 3, "2026-10-01", "2026-10-01T10:00:00.000Z")

		wFailPass := request(t, s, "/problems/"+pFailed+"/runs", http.MethodPost, map[string]any{
			"attemptId":  aFailed,
			"approachId": "00000000-0000-4000-8000-000000000001",
			"codeHash":   "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
			"passed":     3,
			"total":      3,
			"runOn":      "2026-10-01",
		}, student)
		if wFailPass.Code != http.StatusCreated {
			t.Fatalf("POST /runs after failure: status = %d, body %s", wFailPass.Code, wFailPass.Body.String())
		}
		if stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`); len(stored) != 0 {
			t.Fatalf("earned_badges after second-try pass = %v, want empty", stored)
		}

		// Seed an accepted problem without earned_badges to prove POST /runs does not run full computeGame.
		gameSeed(t, pool, gameSpec{difficulty: "easy", attempts: gameAccepted("with_help")})

		id, attemptID := newID(), newID()
		exec(t, pool, gameInsertProblem, id, "two-sum", "easy", nil)
		exec(t, pool, gameInsertAttempt, attemptID, id, "draft", "not_submitted", "needs_practice", nil)
		w := request(t, s, "/problems/"+id+"/runs", http.MethodPost, map[string]any{
			"attemptId":  attemptID,
			"approachId": "00000000-0000-4000-8000-000000000001",
			"codeHash":   "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
			"passed":     3,
			"total":      3,
			"runOn":      "2026-10-01",
		}, student)
		if w.Code != http.StatusCreated {
			t.Fatalf("POST /runs: status = %d, body %s", w.Code, w.Body.String())
		}
		stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`)
		if !slices.Equal(stored, []string{"first-try"}) {
			t.Errorf("earned_badges = %v, want [first-try]", stored)
		}
	})

	t.Run("POST /quiz/{slug}/answer persists fifty-cards on passing deck completion", func(t *testing.T) {
		pool := database(t)
		oneCardSet := []sets.LearningSet{{Slug: "mini-set", Title: "Mini", Chapters: []sets.Chapter{{
			Title: "Ch 1",
			Cards: []sets.Card{{ID: "c1", Type: "choice", Prompt: "?", Options: []string{"yes", "no"}, Answer: 0, Explain: "yes"}},
		}}}}
		s := newServerWithSets(t, pool, oneCardSet)
		student := loginAs(t, s, "student")
		for _, card := range gameCardDays(49) {
			exec(t, pool, gameInsertCard, newID(), card.correct, card.on, card.on)
		}
		w := request(t, s, "/quiz/mini-set-1/answer", http.MethodPost, map[string]any{"cardId": "c1", "answer": 0}, student)
		if w.Code != http.StatusCreated {
			t.Fatalf("POST /quiz/mini-set-1/answer: status = %d, body %s", w.Code, w.Body.String())
		}
		stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`)
		if !slices.Equal(stored, []string{"fifty-cards"}) {
			t.Errorf("earned_badges = %v, want [fifty-cards]", stored)
		}
	})
}

func TestPenaltiesRemoved(t *testing.T) {
	tests := []struct {
		name       string
		method     string
		role       string
		wantStatus int
		wantCode   string
	}{
		{name: "anonymous GET returns 401", method: http.MethodGet, role: "", wantStatus: http.StatusUnauthorized, wantCode: "unauthorized"},
		{name: "anonymous HEAD returns 401", method: http.MethodHead, role: "", wantStatus: http.StatusUnauthorized},
		{name: "student GET returns 404", method: http.MethodGet, role: "student", wantStatus: http.StatusNotFound, wantCode: "not_found"},
		{name: "parent GET returns 404", method: http.MethodGet, role: "parent", wantStatus: http.StatusNotFound, wantCode: "not_found"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool := database(t)
			s := newServerWithSets(t, pool, goldenSets(t))
			cookie := ""
			if tt.role != "" {
				cookie = loginAs(t, s, tt.role)
			}
			w := request(t, s, "/penalties", tt.method, nil, cookie)
			if w.Code != tt.wantStatus {
				t.Fatalf("status = %d, want %d; body %s", w.Code, tt.wantStatus, w.Body.String())
			}
			if tt.wantCode != "" && errorCode(w) != tt.wantCode {
				t.Errorf("error code = %q, want %q; body %s", errorCode(w), tt.wantCode, w.Body.String())
			}
		})
	}
}

// The level badge follows the current XP.
func TestGameKeepsBadgesAfterAProblemEdit(t *testing.T) {
	tests := []struct {
		name        string
		count       int
		read        bool
		levelBefore int
	}{
		{name: "keeps a hard-problem badge before the first game read", count: 1, read: false, levelBefore: 1},
		{name: "keeps earned badges when the current level falls", count: 25, read: true, levelBefore: 5},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool := database(t)
			s := newServerWithSets(t, pool, goldenSets(t))
			student := loginAs(t, s, "student")
			ids := make([]string, tt.count)
			for i := range ids {
				ids[i] = newID()
				exec(t, pool, gameInsertProblem, ids[i], ids[i], "hard", nil)
				exec(t, pool, gameInsertAttempt, newID(), ids[i], "saved", "accepted", "with_help", gameDay(0))
			}
			if tt.read {
				game := decode[gameView](t, request(t, s, "/game", http.MethodGet, nil, student))
				if game.Level != tt.levelBefore {
					t.Errorf("level before the edit = %d, want %d", game.Level, tt.levelBefore)
				}
				if !slices.Contains(game.Badges, gameBadge{ID: "level-five", Earned: true}) {
					t.Errorf("badges before the edit = %v, want level-five earned", game.Badges)
				}
			}
			w := request(t, s, "/problems/"+ids[0], http.MethodPatch, map[string]any{"version": 1, "url": "https://leetcode.com/problems/" + ids[0] + "/", "number": nil, "title": "Problem", "difficulty": "easy", "topics": []string{}, "summary": ""}, student)
			if w.Code != http.StatusOK {
				t.Fatalf("edit: status = %d, body %s", w.Code, w.Body.String())
			}
			badges := decode[gameView](t, request(t, s, "/game", http.MethodGet, nil, student)).Badges
			if !slices.Contains(badges, gameBadge{ID: "first-hard", Earned: true}) {
				t.Errorf("badges = %v, want first-hard earned", badges)
			}
			if !slices.Contains(badges, gameBadge{ID: "level-five", Earned: false}) {
				t.Errorf("badges = %v, want level-five not earned", badges)
			}
		})
	}

	t.Run("persists first-hard when editing a solved problem to hard and skips unrelated or stale edits", func(t *testing.T) {
		pool := database(t)
		s := newServerWithSets(t, pool, goldenSets(t))
		student := loginAs(t, s, "student")
		solvedID, unsolvedID := newID(), newID()
		exec(t, pool, gameInsertProblem, solvedID, "easy-solved", "easy", nil)
		exec(t, pool, gameInsertAttempt, newID(), solvedID, "saved", "accepted", "with_help", gameDay(0))
		exec(t, pool, gameInsertProblem, unsolvedID, "hard-unsolved", "hard", nil)

		// Unsolved hard edit writes no earned_badges.
		wUnsolved := request(t, s, "/problems/"+unsolvedID, http.MethodPatch, map[string]any{"version": 1, "url": "https://leetcode.com/problems/hard-unsolved/", "number": nil, "title": "Renamed", "difficulty": "easy", "topics": []string{}, "summary": ""}, student)
		if wUnsolved.Code != http.StatusOK {
			t.Fatalf("unsolved edit: status = %d, body %s", wUnsolved.Code, wUnsolved.Body.String())
		}
		// Stale version on solved problem returns 409 and writes no earned_badges.
		wStale := request(t, s, "/problems/"+solvedID, http.MethodPatch, map[string]any{"version": 99, "url": "https://leetcode.com/problems/easy-solved/", "number": nil, "title": "Problem", "difficulty": "hard", "topics": []string{}, "summary": ""}, student)
		if wStale.Code != http.StatusConflict {
			t.Fatalf("stale edit: status = %d, want 409; body %s", wStale.Code, wStale.Body.String())
		}
		if stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`); len(stored) != 0 {
			t.Fatalf("earned_badges after unsolved and stale edits = %v, want empty", stored)
		}

		// Changing solved easy problem to hard persists only first-hard.
		wHard := request(t, s, "/problems/"+solvedID, http.MethodPatch, map[string]any{"version": 1, "url": "https://leetcode.com/problems/easy-solved/", "number": nil, "title": "Problem", "difficulty": "hard", "topics": []string{}, "summary": ""}, student)
		if wHard.Code != http.StatusOK {
			t.Fatalf("promote to hard: status = %d, body %s", wHard.Code, wHard.Body.String())
		}
		stored := queryValue[[]string](t, pool, `SELECT coalesce(array_agg(id ORDER BY id COLLATE "C"),'{}') FROM earned_badges`)
		if !slices.Equal(stored, []string{"first-hard"}) {
			t.Errorf("earned_badges after easy->hard edit = %v, want [first-hard]", stored)
		}
	})
}
