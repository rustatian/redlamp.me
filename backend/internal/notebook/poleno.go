package notebook

import (
	"errors"
	"net/http"
	"regexp"
	"time"

	"github.com/jackc/pgx/v5"

	"github.com/rustatian/redlamp.me/backend/internal/bank"
	"github.com/rustatian/redlamp.me/backend/internal/editorials"
	"github.com/rustatian/redlamp.me/backend/internal/poleno"
)

type polenoProblemRow struct {
	Slug       string   `json:"slug"`
	Letter     string   `json:"letter"`
	Title      string   `json:"title"`
	Rating     int      `json:"rating"`
	Difficulty string   `json:"difficulty"`
	Topics     []string `json:"topics"`
	Solved     bool     `json:"solved"`
	Wrong      int      `json:"wrong"`
}

type polenoTourView struct {
	Slug     string             `json:"slug"`
	Title    string             `json:"title"`
	Source   string             `json:"source"`
	Problems []polenoProblemRow `json:"problems"`
}

type polenoList struct {
	Tours []polenoTourView `json:"tours"`
}

type polenoProblemView struct {
	Slug        string                `json:"slug"`
	TourSlug    string                `json:"tourSlug"`
	TourTitle   string                `json:"tourTitle"`
	Letter      string                `json:"letter"`
	Title       string                `json:"title"`
	Rating      int                   `json:"rating"`
	Difficulty  string                `json:"difficulty"`
	Topics      []string              `json:"topics"`
	Source      string                `json:"source"`
	Statement   string                `json:"statement"`
	IgnoreCase  bool                  `json:"ignoreCase"`
	Examples    []bank.Test           `json:"examples"`
	Code        string                `json:"code"`
	Solved      bool                  `json:"solved"`
	Submissions []contestSubmission   `json:"submissions"`
	Editorial   *editorials.Editorial `json:"editorial"`
}

type polenoCheckInputs struct {
	Inputs []string `json:"inputs"`
}

var polenoPath = regexp.MustCompile(`^/leetcode/api/poleno(?:/([a-z0-9-]+)(?:/(code|check|submissions))?)?$`)

func (s *Server) handlePoleno(w http.ResponseWriter, r *http.Request, user *SessionUser) (bool, error) {
	match := polenoPath.FindStringSubmatch(r.URL.Path)
	if match == nil {
		return false, nil
	}
	if match[1] == "" {
		if err := methods(r, http.MethodGet); err != nil {
			return true, err
		}
		return true, s.listPoleno(w, r)
	}
	return true, s.polenoProblemRoute(w, r, user, match[1], match[2])
}

func (s *Server) listPoleno(w http.ResponseWriter, r *http.Request) error {
	type stats struct {
		solved bool
		wrong  int
	}
	bySlug := map[string]stats{}
	rows, err := s.db.Query(r.Context(), "SELECT slug, bool_or(verdict = 'accepted'), count(*) FILTER (WHERE verdict <> 'accepted') FROM poleno_submissions GROUP BY slug")
	if err != nil {
		return err
	}
	var slug string
	var st stats
	if _, err := pgx.ForEachRow(rows, []any{&slug, &st.solved, &st.wrong}, func() error {
		bySlug[slug] = st
		return nil
	}); err != nil {
		return err
	}
	out := polenoList{Tours: make([]polenoTourView, 0, len(s.poleno))}
	for _, tour := range s.poleno {
		view := polenoTourView{
			Slug:     tour.Slug,
			Title:    tour.Title,
			Source:   tour.Source,
			Problems: make([]polenoProblemRow, 0, len(tour.Problems)),
		}
		for _, p := range tour.Problems {
			st := bySlug[p.Slug]
			view.Problems = append(view.Problems, polenoProblemRow{
				Slug:       p.Slug,
				Letter:     p.Letter,
				Title:      p.Title,
				Rating:     p.Rating,
				Difficulty: bank.Difficulty(p.Rating),
				Topics:     p.Topics,
				Solved:     st.solved,
				Wrong:      st.wrong,
			})
		}
		out.Tours = append(out.Tours, view)
	}
	return writeJSON(w, r, http.StatusOK, out)
}

func (s *Server) polenoProblemRoute(w http.ResponseWriter, r *http.Request, user *SessionUser, slug, action string) error {
	ctx := r.Context()
	method := http.MethodPost
	switch action {
	case "":
		method = http.MethodGet
	case "code":
		method = http.MethodPut
	}
	if err := methods(r, method); err != nil {
		return err
	}
	if action != "" {
		if err := requireRole(user, "student"); err != nil {
			return err
		}
	}
	problem, ok := s.polenoBySlug[slug]
	if !ok {
		return &HTTPError{Status: http.StatusNotFound, Code: "not_found", Message: "Такой задачи нет."}
	}
	now := s.now().UTC().Truncate(time.Millisecond)
	switch action {
	case "code":
		body, err := readJSON(r, 1_048_576)
		if err != nil {
			return err
		}
		data, err := object(body, "code")
		if err != nil {
			return err
		}
		code, err := text(data["code"], 100_000, false)
		if err != nil {
			return err
		}
		if _, err := s.db.Exec(ctx, "INSERT INTO poleno_code (slug,code,updated_at) VALUES ($1,$2,$3) ON CONFLICT (slug) DO UPDATE SET code=EXCLUDED.code, updated_at=EXCLUDED.updated_at", slug, code, now); err != nil {
			return err
		}
		w.WriteHeader(http.StatusNoContent)
		return nil
	case "check":
		inputs := make([]string, len(problem.Tests))
		for i, test := range problem.Tests {
			inputs[i] = test.Input
		}
		return writeJSON(w, r, http.StatusOK, polenoCheckInputs{Inputs: inputs})
	case "submissions":
		body, err := readJSON(r, 17_825_792)
		if err != nil {
			return err
		}
		data, err := object(body, "code", "outputs")
		if err != nil {
			return err
		}
		code, err := text(data["code"], 100_000, false)
		if err != nil {
			return err
		}
		raw, ok := data["outputs"].([]any)
		if !ok || len(raw) != len(problem.Tests) {
			return invalid("Проверьте поля запроса.")
		}
		outputs := make([]judgeOutput, len(raw))
		for i, item := range raw {
			if outputs[i], err = outputOf(item); err != nil {
				return err
			}
		}
		verdict, test, message := polenoVerdict(*problem, outputs)
		result := submissionVerdict{Verdict: verdict}
		if test > 0 {
			result.Test = &test
		}
		if verdict == "error" {
			result.Error = &message
		}
		createdAt := formatTS(now)
		err = s.tx(ctx, func(tx pgx.Tx) error {
			if _, err := tx.Exec(ctx, "INSERT INTO poleno_code (slug,code,updated_at) VALUES ($1,$2,$3) ON CONFLICT (slug) DO UPDATE SET code=EXCLUDED.code, updated_at=EXCLUDED.updated_at", slug, code, now); err != nil {
				return err
			}
			_, err := tx.Exec(ctx, "INSERT INTO poleno_submissions (id,slug,verdict,failed_test,error,code,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)",
				newID(), slug, verdict, result.Test, result.Error, code, createdAt)
			return err
		})
		if err != nil {
			return err
		}
		return writeJSON(w, r, http.StatusCreated, result)
	}

	tour := s.polenoTourBySlug[slug]
	view := polenoProblemView{
		Slug:        problem.Slug,
		TourSlug:    tour.Slug,
		TourTitle:   tour.Title,
		Letter:      problem.Letter,
		Title:       problem.Title,
		Rating:      problem.Rating,
		Difficulty:  bank.Difficulty(problem.Rating),
		Topics:      problem.Topics,
		Source:      problem.Source,
		Statement:   problem.Statement,
		IgnoreCase:  problem.IgnoreCase,
		Examples:    append([]bank.Test{}, problem.Examples...),
		Submissions: []contestSubmission{},
	}
	err := s.db.QueryRow(ctx, "SELECT code FROM poleno_code WHERE slug=$1", slug).Scan(&view.Code)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return err
	}
	rows, err := s.db.Query(ctx, "SELECT verdict,failed_test,error,created_at FROM poleno_submissions WHERE slug=$1 ORDER BY created_at,id", slug)
	if err != nil {
		return err
	}
	var item contestSubmission
	var createdAt time.Time
	if _, err := pgx.ForEachRow(rows, []any{&item.Verdict, &item.Test, &item.Error, &createdAt}, func() error {
		item.CreatedAt = formatTS(createdAt)
		view.Solved = view.Solved || item.Verdict == "accepted"
		view.Submissions = append(view.Submissions, item)
		return nil
	}); err != nil {
		return err
	}
	if editorial, ok := s.editorial(slug); ok {
		view.Editorial = &editorial
	}
	return writeJSON(w, r, http.StatusOK, view)
}

func polenoVerdict(p poleno.Problem, outputs []judgeOutput) (verdict string, test int, message string) {
	for i, t := range p.Tests {
		output := outputs[i]
		if output.Value != nil && poleno.Check(p, t.Input, t.Output, *output.Value) {
			continue
		}
		switch {
		case output.Value != nil:
			return "wrong", i + 1, ""
		case output.Error != nil:
			return "error", i + 1, cut(*output.Error)
		}
		return "timeout", i + 1, ""
	}
	return "accepted", 0, ""
}
