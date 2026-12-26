package notebook

import (
	"cmp"
	"context"
	"hash/fnv"
	"net/http"
	"regexp"
	"slices"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/rustatian/redlamp.me/backend/internal/db"
	"github.com/rustatian/redlamp.me/backend/internal/sets"
)

const reviewColumns = "id,problem_id,result,note,reviewed_on,next_review_date,created_at"

// review is one recall of a problem in the form of the API.
type review struct {
	ID             string  `json:"id"`
	ProblemID      string  `json:"problemId"`
	Result         string  `json:"result"`
	Note           string  `json:"note"`
	ReviewedOn     string  `json:"reviewedOn"`
	NextReviewDate *string `json:"nextReviewDate"`
	CreatedAt      string  `json:"createdAt"`
}

func scanReview(row pgx.Row) (review, error) {
	var v review
	var reviewedOn, createdAt time.Time
	var nextReview *time.Time
	if err := row.Scan(&v.ID, &v.ProblemID, &v.Result, &v.Note, &reviewedOn, &nextReview, &createdAt); err != nil {
		return v, err
	}
	v.ReviewedOn = formatDate(reviewedOn)
	v.NextReviewDate = formatDatePtr(nextReview)
	v.CreatedAt = formatTS(createdAt)
	return v, nil
}

// addDays returns the calendar date that is days after date.
func addDays(date string, days int) (string, error) {
	day, err := time.Parse(time.DateOnly, date)
	if err != nil {
		return "", err
	}
	return day.AddDate(0, 0, days).Format(time.DateOnly), nil
}

// spreadProblem is a problem for the 30-day spread. NextReviewDate is nil for a problem without a recall date.
type spreadProblem struct {
	ID              string
	NextReviewDate  *string
	ProgressVersion int64
}

// spreadDays gives a recall date to each problem that has no date in the window [today + 1, today + 30].
// A date in the window stays. Each other problem gets a random day of the days with the fewest problems.
func spreadDays(today string, problems []spreadProblem, random func(count int) int) (map[string]string, error) {
	window := make([]string, 30)
	uses := map[string]int{}
	for i := range window {
		day, err := addDays(today, i+1)
		if err != nil {
			return nil, err
		}
		window[i], uses[day] = day, 0
	}
	inWindow := func(p spreadProblem) bool {
		if p.NextReviewDate == nil {
			return false
		}
		_, ok := uses[*p.NextReviewDate]
		return ok
	}
	for _, p := range problems {
		if inWindow(p) {
			uses[*p.NextReviewDate]++
		}
	}
	result := map[string]string{}
	for _, p := range problems {
		if inWindow(p) {
			continue
		}
		least := uses[window[0]]
		for _, day := range window {
			least = min(least, uses[day])
		}
		var free []string
		for _, day := range window {
			if uses[day] == least {
				free = append(free, day)
			}
		}
		day := free[random(len(free))]
		uses[day] = least + 1
		result[p.ID] = day
	}
	return result, nil
}

// recallPools are the sources of the recall picks of the Today page: a number of problems of a learning set, or of a list of slugs.
var recallPools = []struct {
	count int
	set   string
	slugs []string
}{
	{count: 3, set: "two-pointers"},
	{count: 2, slugs: []string{"sum-of-all-subset-xor-totals", "letter-case-permutation", "letter-combinations-of-a-phone-number"}},
}

// recallPick is a problem that the Today page offers for a recall: the task with its slug, its label and its problem of the library.
type recallPick struct {
	sets.Task
	Slug      string  `json:"slug"`
	Label     string  `json:"label"`
	ProblemID *string `json:"problemId"`
}

// setTasks returns the problems of all chapters of a learning set.
func (s *Server) setTasks(slug string) []sets.Task {
	for _, set := range s.sets {
		if set.Slug == slug {
			return set.Tasks()
		}
	}
	return nil
}

// recallPicks chooses the recall picks of a day. A problem in the archive, a problem that is due, and a problem that was recalled today are not picked.
// The order of a pool follows a hash of the day and the slug, so the picks stay the same for the whole day.
func (s *Server) recallPicks(ctx context.Context, q querier, today string) ([]recallPick, error) {
	pools := make([][]sets.Task, len(recallPools))
	var slugs []string
	for i, pool := range recallPools {
		pools[i] = s.setTasks(pool.set)
		for _, slug := range pool.slugs {
			pools[i] = append(pools[i], sets.Task{URL: sets.URL(slug)})
		}
		for _, task := range pools[i] {
			slugs = append(slugs, task.Slug())
		}
	}
	type libraryRow struct {
		id         string
		number     *int64
		title      string
		difficulty string
		topics     []string
		summary    string
		skip       bool
	}
	library := map[string]libraryRow{}
	rows, err := q.Query(ctx, "SELECT p.slug,p.id,p.number,p.title,p.difficulty,p.topics,p.summary,coalesce(p.archived_at IS NOT NULL OR p.next_review_date<=$1 OR EXISTS(SELECT 1 FROM reviews r WHERE r.problem_id=p.id AND r.reviewed_on=$1),false) FROM problems p WHERE p.slug=ANY($2)", today, slugs)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	for rows.Next() {
		var slug string
		var row libraryRow
		if err := rows.Scan(&slug, &row.id, &row.number, &row.title, &row.difficulty, &row.topics, &row.summary, &row.skip); err != nil {
			return nil, err
		}
		library[slug] = row
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	hash := func(slug string) uint32 {
		// 32-bit FNV-1a: https://www.rfc-editor.org/rfc/rfc9923.html#section-2
		h := fnv.New32a()
		_, _ = h.Write([]byte(today + ":" + slug))
		return h.Sum32()
	}
	picks := []recallPick{}
	for i, pool := range recallPools {
		var poolPicks []recallPick
		for _, task := range pools[i] {
			slug := task.Slug()
			row, inLibrary := library[slug]
			if pool.slugs != nil {
				// A pool of slugs offers only the problems of the library, with the data of the library.
				if !inLibrary {
					continue
				}
				task = sets.Task{URL: task.URL, Number: row.number, Title: row.title, Difficulty: row.difficulty, Topics: row.topics, Note: row.summary}
			}
			if inLibrary && row.skip {
				continue
			}
			pick := recallPick{Task: task, Slug: slug, Label: task.Label()}
			pick.Topics = normalizeTopics(task.Topics, slug)
			if inLibrary {
				pick.ProblemID = &row.id
			}
			poolPicks = append(poolPicks, pick)
		}
		slices.SortStableFunc(poolPicks, func(a, b recallPick) int { return cmp.Compare(hash(a.Slug), hash(b.Slug)) })
		picks = append(picks, poolPicks[:min(len(poolPicks), pool.count)]...)
	}
	return picks, nil
}

var reviewsPath = regexp.MustCompile(`^/leetcode/api/problems/([^/]+)/(reviews|practice)$`)

func (s *Server) handleReviews(w http.ResponseWriter, r *http.Request, user *SessionUser) (bool, error) {
	switch r.URL.Path {
	case "/leetcode/api/dashboard":
		return true, s.dashboard(w, r)
	case "/leetcode/api/reviews/distribute":
		return true, s.distribute(w, r)
	case "/leetcode/api/game":
		return true, s.game(w, r)
	case "/leetcode/api/visit":
		return true, s.visit(w, r, user)
	}
	match := reviewsPath.FindStringSubmatch(r.URL.Path)
	if match == nil {
		return false, nil
	}
	return true, s.reviews(w, r, user, match[1], match[2] == "practice")
}

// readToday reads a request that has only the local date of the browser.
func readToday(r *http.Request) (string, error) {
	data, err := readObject(r, "today")
	if err != nil {
		return "", err
	}
	return todayValue(data["today"])
}

func todayValue(value any) (string, error) {
	day, err := text(value, 10, true)
	if err != nil {
		return "", err
	}
	date, err := calendarDate(day)
	if err != nil {
		return "", err
	}
	return *date, nil
}

func (s *Server) dashboard(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()
	if err := methods(r, http.MethodGet); err != nil {
		return err
	}
	var value any
	if query := r.URL.Query(); query.Has("today") {
		value = query.Get("today")
	}
	today, err := todayValue(value)
	if err != nil {
		return err
	}
	type topicCount struct {
		Topic       string `json:"topic"`
		Solved      int    `json:"solved"`
		Independent int    `json:"independent"`
	}
	type draft struct {
		Attempt
		ProblemTitle string `json:"problemTitle"`
	}
	var result struct {
		Counts struct {
			Recorded    int64 `json:"recorded"`
			Solved      int64 `json:"solved"`
			Independent int64 `json:"independent"`
			DueReviews  int64 `json:"dueReviews"`
		} `json:"counts"`
		Topics      []topicCount `json:"topics"`
		Drafts      []draft      `json:"drafts"`
		DueReviews  []Problem    `json:"dueReviews"`
		RecallPicks []recallPick `json:"recallPicks"`
	}
	if err := db.TxReadOnly(ctx, s.db, func(tx pgx.Tx) error {
		if err := tx.QueryRow(ctx, "SELECT count(*),count(*) FILTER (WHERE "+solvedSQL+"),count(*) FILTER (WHERE "+solvedSQL+" AND p.understanding='independent'),count(*) FILTER (WHERE p.next_review_date<=$1) FROM problems p WHERE p.archived_at IS NULL", today).
			Scan(&result.Counts.Recorded, &result.Counts.Solved, &result.Counts.Independent, &result.Counts.DueReviews); err != nil {
			return err
		}
		rows, err := tx.Query(ctx, "SELECT p.slug,p.topics,p.understanding FROM problems p WHERE p.archived_at IS NULL AND "+solvedSQL)
		if err != nil {
			return err
		}
		byTopic := map[string]*topicCount{}
		var slug, understanding string
		var stored []string
		_, err = pgx.ForEachRow(rows, []any{&slug, &stored, &understanding}, func() error {
			for _, topic := range normalizeTopics(stored, slug) {
				counts := byTopic[topic]
				if counts == nil {
					counts = &topicCount{Topic: topic}
					byTopic[topic] = counts
				}
				counts.Solved++
				if understanding == "independent" {
					counts.Independent++
				}
			}
			return nil
		})
		if err != nil {
			return err
		}
		names := make([]string, 0, len(byTopic))
		for topic := range byTopic {
			names = append(names, topic)
		}
		slices.Sort(names)
		result.Topics = make([]topicCount, 0, min(len(names), 50))
		for _, topic := range names[:min(len(names), 50)] {
			result.Topics = append(result.Topics, *byTopic[topic])
		}
		// The work window opens a draft of an accepted problem after the acceptance, so that draft is not a next step.
		rows, err = tx.Query(ctx, "SELECT a.id,a.problem_id,a.state,a.acceptance,a.understanding,a.version,a.created_at,a.updated_at,a.saved_at,p.title FROM attempts a JOIN problems p ON p.id=a.problem_id WHERE a.state='draft' AND p.archived_at IS NULL AND NOT "+solvedSQL+" ORDER BY a.updated_at DESC,a.id LIMIT 5")
		if err != nil {
			return err
		}
		drafts, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (draft, error) {
			var d draft
			var err error
			d.Attempt, err = scanAttempt(row, false, &d.ProblemTitle)
			return d, err
		})
		if err != nil {
			return err
		}
		if drafts == nil {
			drafts = []draft{}
		}
		result.Drafts = drafts
		rows, err = tx.Query(ctx, "SELECT "+problemColumns+" FROM problems p WHERE p.archived_at IS NULL AND p.next_review_date<=$1 ORDER BY p.next_review_date,p.id LIMIT 10", today)
		if err != nil {
			return err
		}
		due, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (Problem, error) { return scanProblem(row) })
		if err != nil {
			return err
		}
		if due == nil {
			due = []Problem{}
		}
		result.DueReviews = due
		if result.RecallPicks, err = s.recallPicks(ctx, tx, today); err != nil {
			return err
		}
		return nil
	}); err != nil {
		return err
	}
	return writeJSON(w, r, http.StatusOK, result)
}

// distribute spreads the recall dates of accepted problems over the next 30 days.
func (s *Server) distribute(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()
	if err := methods(r, http.MethodPost); err != nil {
		return err
	}
	today, err := readToday(r)
	if err != nil {
		return err
	}
	const accepted = "archived_at IS NULL AND " + solvedSQL
	rows, err := s.db.Query(ctx, "SELECT id,next_review_date,progress_version FROM problems p WHERE "+accepted+" ORDER BY p.id")
	if err != nil {
		return err
	}
	problems, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (spreadProblem, error) {
		var p spreadProblem
		var nextReview *time.Time
		if err := row.Scan(&p.ID, &nextReview, &p.ProgressVersion); err != nil {
			return p, err
		}
		p.NextReviewDate = formatDatePtr(nextReview)
		return p, nil
	})
	if err != nil {
		return err
	}
	days, err := spreadDays(today, problems, s.random)
	if err != nil {
		return err
	}
	now := isoNow()
	ids := make([]string, 0, len(days))
	dayVals := make([]string, 0, len(days))
	versions := make([]int64, 0, len(days))
	for _, p := range problems {
		if day, ok := days[p.ID]; ok {
			ids = append(ids, p.ID)
			dayVals = append(dayVals, day)
			versions = append(versions, p.ProgressVersion)
		}
	}
	var dates []string
	if len(ids) > 0 {
		err = s.tx(ctx, func(tx pgx.Tx) error {
			// Lock target problem rows in deterministic id order before the set-based update.
			if _, err := tx.Exec(ctx, "SELECT 1 FROM problems WHERE id = ANY($1::uuid[]) ORDER BY id FOR NO KEY UPDATE", ids); err != nil {
				return err
			}
			// The version check keeps a recall that was recorded after the read. The answer reports only the dates that this request changed.
			rows, err := tx.Query(ctx, `
				UPDATE problems p
				SET next_review_date = u.day, progress_version = p.progress_version + 1, updated_at = $1
				FROM unnest($2::uuid[], $3::date[], $4::bigint[]) AS u(id, day, ver)
				WHERE p.id = u.id AND p.progress_version = u.ver AND `+accepted+`
				RETURNING p.next_review_date::text`,
				now, ids, dayVals, versions)
			if err != nil {
				return err
			}
			dates, err = pgx.CollectRows(rows, pgx.RowTo[string])
			return err
		})
		if err != nil {
			return err
		}
	}
	slices.Sort(dates)
	var distribution struct {
		Count int     `json:"count"`
		From  *string `json:"from"`
		To    *string `json:"to"`
	}
	if distribution.Count = len(dates); len(dates) > 0 {
		distribution.From, distribution.To = &dates[0], &dates[len(dates)-1]
	}
	return writeJSON(w, r, http.StatusOK, distribution)
}

// badgeIDs is the order of the awards in the answer of the game.
var badgeIDs = []string{"first-accept", "three-day-streak", "first-hard", "ten-accepted", "independent-five", "set-cleared", "week-no-miss", "month-no-miss", "twenty-five-accepted", "fifty-accepted", "fifty-cards", "ten-recalls", "first-codeforces", "first-try", "two-sets", "level-five"}

// gameTotals are the counts of the notebook that give the XP and the awards.
type gameTotals struct {
	accepted, hard, acceptedXP, independent, recalls, cards, passedTests, failedRuns, firstTry, codeforces int64
	// streak is true when attempts were saved on three days in a row.
	streak bool
	// longest is the longest run of consecutive UTC visit days.
	longest int64
	// cleared is the number of learning sets with all problems accepted.
	cleared int
}

type badge struct {
	ID     string `json:"id"`
	Earned bool   `json:"earned"`
}

// game is the answer of GET /leetcode/api/game.
type game struct {
	XP          int64   `json:"xp"`
	Level       int64   `json:"level"`
	LevelXP     int64   `json:"levelXp"`
	NextLevelXP int64   `json:"nextLevelXp"`
	Badges      []badge `json:"badges"`
}

// gameOf computes the XP, the level and the awards from the counts. Level n starts at 50*n*(n-1) XP.
func gameOf(t gameTotals) game {
	xp := max(0, t.acceptedXP+10*t.independent+5*t.recalls+2*t.cards+10*t.passedTests-2*t.failedRuns)
	level := int64(1)
	for xp >= 50*level*(level+1) {
		level++
	}
	earned := map[string]bool{
		"first-accept": t.accepted >= 1, "three-day-streak": t.streak, "first-hard": t.hard >= 1, "ten-accepted": t.accepted >= 10, "independent-five": t.independent >= 5, "set-cleared": t.cleared >= 1,
		"week-no-miss": t.longest >= 7, "month-no-miss": t.longest >= 30, "twenty-five-accepted": t.accepted >= 25, "fifty-accepted": t.accepted >= 50, "fifty-cards": t.cards >= 50, "ten-recalls": t.recalls >= 10,
		"first-codeforces": t.codeforces >= 1, "first-try": t.firstTry >= 1, "two-sets": t.cleared >= 2, "level-five": level >= 5,
	}
	result := game{XP: xp, Level: level, LevelXP: 50 * level * (level - 1), NextLevelXP: 50 * level * (level + 1)}
	for _, id := range badgeIDs {
		result.Badges = append(result.Badges, badge{ID: id, Earned: earned[id]})
	}
	return result
}

// hasStreak reports whether days has three calendar days in a row. A text that is not a date does not count.
func hasStreak(days []string) bool {
	saved := map[string]bool{}
	for _, day := range days {
		saved[day] = true
	}
	for _, day := range days {
		next, err := addDays(day, 1)
		if err != nil {
			continue
		}
		after, _ := addDays(day, 2)
		if saved[next] && saved[after] {
			return true
		}
	}
	return false
}

func (s *Server) computeGame(ctx context.Context, q querier) (game, []string, error) {
	var setSlugs [][]string
	for _, set := range s.sets {
		var slugs []string
		for _, task := range set.Tasks() {
			slugs = append(slugs, task.Slug())
		}
		setSlugs = append(setSlugs, slugs)
	}
	var t gameTotals
	// cards are the correct answers of the single-card quiz and the best passed attempt of each deck.
	err := q.QueryRow(ctx, "SELECT count(*),count(*) FILTER (WHERE p.difficulty='hard'),coalesce(sum(CASE p.difficulty WHEN 'easy' THEN 10 WHEN 'medium' THEN 20 ELSE 40 END),0),"+
		"count(*) FILTER (WHERE EXISTS(SELECT 1 FROM attempts a WHERE a.problem_id=p.id AND a.state='saved' AND a.understanding='independent') OR EXISTS(SELECT 1 FROM reviews r WHERE r.problem_id=p.id AND r.result='independent')),"+
		"(SELECT count(*) FROM (SELECT DISTINCT problem_id,reviewed_on FROM reviews) recalls),"+
		"(SELECT count(*) FROM card_answers WHERE correct)+(SELECT coalesce(sum(best),0)::bigint FROM (SELECT max(correct) AS best FROM quiz_attempts WHERE passed GROUP BY deck) decks),"+
		"(SELECT count(DISTINCT problem_id) FROM test_runs WHERE passed=total AND total>0),"+
		"(SELECT coalesce(sum(least(fails,3)),0)::bigint FROM (SELECT count(*) AS fails FROM test_runs WHERE passed<total GROUP BY problem_id,run_on) days),"+
		"(SELECT count(*) FROM test_runs r WHERE r.passed=r.total AND r.total>0 AND r.created_at=(SELECT min(created_at) FROM test_runs WHERE problem_id=r.problem_id)),"+
		"count(*) FILTER (WHERE p.slug LIKE 'cf-%') FROM problems p WHERE "+solvedSQL).
		Scan(&t.accepted, &t.hard, &t.acceptedXP, &t.independent, &t.recalls, &t.cards, &t.passedTests, &t.failedRuns, &t.firstTry, &t.codeforces)
	if err != nil {
		return game{}, nil, err
	}
	rows, err := q.Query(ctx, "SELECT DISTINCT to_char(saved_at AT TIME ZONE 'UTC', 'YYYY-MM-DD') FROM attempts WHERE state='saved' AND saved_at IS NOT NULL")
	if err != nil {
		return game{}, nil, err
	}
	days, err := pgx.CollectRows(rows, pgx.RowTo[string])
	if err != nil {
		return game{}, nil, err
	}
	t.streak = hasStreak(days)
	// Consecutive UTC visit days share the same date minus row number.
	if err := q.QueryRow(ctx, "SELECT coalesce(max(n),0) FROM (SELECT count(*) AS n FROM (SELECT day-(row_number() OVER (ORDER BY day))::int AS run FROM visits) runs GROUP BY run) lengths").Scan(&t.longest); err != nil {
		return game{}, nil, err
	}
	accepted, err := s.acceptedSetSlugs(ctx, q)
	if err != nil {
		return game{}, nil, err
	}
	t.cleared = 0
	for _, slugs := range setSlugs {
		if len(slugs) > 0 && !slices.ContainsFunc(slugs, func(slug string) bool { return !slices.Contains(accepted, slug) }) {
			t.cleared++
		}
	}
	result := gameOf(t)
	rows, err = q.Query(ctx, "SELECT id FROM earned_badges")
	if err != nil {
		return game{}, nil, err
	}
	stored, err := pgx.CollectRows(rows, pgx.RowTo[string])
	if err != nil {
		return game{}, nil, err
	}
	var missing []string
	for i := range result.Badges {
		if slices.Contains(stored, result.Badges[i].ID) {
			result.Badges[i].Earned = true
		} else if result.Badges[i].Earned && result.Badges[i].ID != "level-five" {
			missing = append(missing, result.Badges[i].ID)
		}
	}
	return result, missing, nil
}

// refreshBadges persists newly satisfied badges inside tx. The level badge follows live XP and stays outside earned_badges.
func (s *Server) refreshBadges(ctx context.Context, tx pgx.Tx) error {
	_, missing, err := s.computeGame(ctx, tx)
	if err != nil || len(missing) == 0 {
		return err
	}
	_, err = tx.Exec(ctx, "INSERT INTO earned_badges (id) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING", missing)
	return err
}

func (s *Server) game(w http.ResponseWriter, r *http.Request) error {
	ctx := r.Context()
	if err := methods(r, http.MethodGet); err != nil {
		return err
	}
	var result game
	err := db.TxReadOnly(ctx, s.db, func(tx pgx.Tx) error {
		var err error
		result, _, err = s.computeGame(ctx, tx)
		return err
	})
	if err != nil {
		return err
	}
	return writeJSON(w, r, http.StatusOK, result)
}

// visit records the current UTC visit day of the student and returns updated game state when a new day is stored.
func (s *Server) visit(w http.ResponseWriter, r *http.Request, user *SessionUser) error {
	ctx := r.Context()
	if err := methods(r, http.MethodPost); err != nil {
		return err
	}
	if err := requireRole(user, "student"); err != nil {
		return err
	}
	today := s.now().UTC().Format(time.DateOnly)
	var recorded bool
	var result game
	err := s.tx(ctx, func(tx pgx.Tx) error {
		recorded = false
		tag, err := tx.Exec(ctx, "INSERT INTO visits (day) VALUES ($1) ON CONFLICT DO NOTHING", today)
		if err != nil {
			return err
		}
		if tag.RowsAffected() == 0 {
			return nil
		}
		recorded = true
		var missing []string
		result, missing, err = s.computeGame(ctx, tx)
		if err != nil {
			return err
		}
		if len(missing) > 0 {
			if _, err := tx.Exec(ctx, "INSERT INTO earned_badges (id) SELECT unnest($1::text[]) ON CONFLICT DO NOTHING", missing); err != nil {
				return err
			}
		}
		return nil
	})
	if err != nil {
		return err
	}
	if !recorded {
		w.WriteHeader(http.StatusNoContent)
		return nil
	}
	return writeJSON(w, r, http.StatusOK, result)
}

func (s *Server) reviews(w http.ResponseWriter, r *http.Request, user *SessionUser, problemID string, practice bool) error {
	ctx := r.Context()
	if _, err := uuid(problemID); err != nil {
		return err
	}
	allowed := []string{http.MethodGet, http.MethodPost}
	if practice {
		allowed = []string{http.MethodPost}
	}
	if err := methods(r, allowed...); err != nil {
		return err
	}
	if _, err := getProblem(ctx, s.db, problemID); err != nil {
		return err
	}
	if practice {
		today, err := readToday(r)
		if err != nil {
			return err
		}
		// A random day in [today + 15, today + 45].
		next, err := addDays(today, 15+s.random(31))
		if err != nil {
			return err
		}
		if _, err := s.db.Exec(ctx, "UPDATE problems SET understanding='needs_practice',next_review_date=$1,progress_version=progress_version+1,updated_at=$2 WHERE id=$3", next, isoNow(), problemID); err != nil {
			return err
		}
		return writeJSON(w, r, http.StatusOK, map[string]string{"nextReviewDate": next})
	}
	if r.Method == http.MethodGet {
		limit, offset, err := pagination(r.URL.Query())
		if err != nil {
			return err
		}
		rows, err := s.db.Query(ctx, "SELECT "+reviewColumns+" FROM reviews WHERE problem_id=$1 ORDER BY created_at DESC,id DESC LIMIT $2 OFFSET $3", problemID, limit+1, offset)
		if err != nil {
			return err
		}
		items, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (review, error) { return scanReview(row) })
		if err != nil {
			return err
		}
		return writeJSON(w, r, http.StatusOK, page(items, limit, offset))
	}
	if err := requireRole(user, "student"); err != nil {
		return err
	}
	data, err := readObject(r, "version", "result", "note", "reviewedOn", "nextReviewDate")
	if err != nil {
		return err
	}
	next, present := data["nextReviewDate"]
	if !present {
		return invalid("Укажите правильную дату.")
	}
	date, err := calendarDate(next)
	if err != nil {
		return err
	}
	version, err := integer(data["version"], 1, maxSafeInteger)
	if err != nil {
		return err
	}
	result, err := choice(data["result"], "needs_practice", "with_help", "independent")
	if err != nil {
		return err
	}
	note, err := text(data["note"], 8000, false)
	if err != nil {
		return err
	}
	reviewedOn, err := todayValue(data["reviewedOn"])
	if err != nil {
		return err
	}
	id, now := newID(), isoNow()
	var created review
	err = s.tx(ctx, func(tx pgx.Tx) error {
		// Update problems first to acquire a row lock and enforce progress_version before recording the recall.
		tag, err := tx.Exec(ctx, "UPDATE problems SET understanding=$1,next_review_date=$2,progress_version=progress_version+1,updated_at=$3 WHERE id=$4 AND progress_version=$5", result, date, now, problemID, version)
		if err != nil {
			return err
		}
		if err := changed(tag); err != nil {
			return err
		}
		created, err = scanReview(tx.QueryRow(ctx, "INSERT INTO reviews (id,problem_id,result,note,reviewed_on,next_review_date,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING "+reviewColumns, id, problemID, result, strings.TrimSpace(note), reviewedOn, date, now))
		if err != nil {
			return err
		}
		return s.refreshBadges(ctx, tx)
	})
	if err != nil {
		return err
	}
	return writeJSON(w, r, http.StatusCreated, created)
}
