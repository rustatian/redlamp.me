package notebook

import (
	"context"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"net/http"
	"regexp"
	"slices"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"google.golang.org/genai"
)

// The system prompts of the tutor chat and of the evaluation of a solution.
var (
	//go:embed tutor-prompt.txt
	tutorPrompt string
	//go:embed evaluate-prompt.txt
	evaluatePrompt string
)

const (
	tutorModel = "gemini-4-neon"
	// The thinking tokens count against this limit.
	tutorMaxTokens = 64_000
	// The request ends before the function timeout of 600 seconds.
	tutorTimeout = 9 * time.Minute
)

// TutorMessage is one message of a tutor chat.
type TutorMessage struct {
	ID        string  `json:"id"`
	Author    string  `json:"author"`
	Body      string  `json:"body"`
	Quote     *string `json:"quote"`
	CreatedAt string  `json:"createdAt"`
}

// tutorEvent is one server-sent event of an answer: a part of the text, the end, an error, or the sign that the model works.
type tutorEvent struct {
	Delta    string      `json:"delta,omitzero"`
	Done     bool        `json:"done,omitzero"`
	Error    *tutorError `json:"error,omitzero"`
	Thinking bool        `json:"thinking,omitzero"`
}

type tutorError struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

func tutorUnavailable() *HTTPError {
	return &HTTPError{Status: http.StatusServiceUnavailable, Code: "ai_unavailable", Message: "ИИ-репетитор сейчас недоступен. Попробуйте снова через несколько минут."}
}

func tutorInterrupted() *HTTPError {
	return &HTTPError{Status: http.StatusBadGateway, Code: "ai_interrupted", Message: "Ответ прервался. Отправьте сообщение ещё раз."}
}

func tutorSetup() *HTTPError {
	return &HTTPError{Status: http.StatusServiceUnavailable, Code: "setup_required", Message: "ИИ-репетитор не настроен. Попросите родителя проверить настройки доступа."}
}

// tutorFailure maps an error of Vertex AI to the error of the notebook.
// https://pkg.go.dev/google.golang.org/genai#APIError
func tutorFailure(err error) *HTTPError {
	var failure genai.APIError
	if !errors.As(err, &failure) {
		// A network error or the timeout.
		return tutorUnavailable()
	}
	switch {
	case failure.Code == http.StatusTooManyRequests || failure.Status == "RESOURCE_EXHAUSTED":
		return &HTTPError{Status: http.StatusTooManyRequests, Code: "ai_usage_limit", Message: "Лимит запросов к ИИ-репетитору исчерпан. Попробуйте позже."}
	case failure.Code == http.StatusUnauthorized || failure.Code == http.StatusForbidden || failure.Status == "UNAUTHENTICATED" || failure.Status == "PERMISSION_DENIED":
		return tutorSetup()
	case failure.Code >= http.StatusInternalServerError || failure.Status == "INTERNAL" || failure.Status == "UNAVAILABLE" || failure.Status == "DEADLINE_EXCEEDED":
		return tutorUnavailable()
	}
	return &HTTPError{Status: http.StatusBadGateway, Code: "ai_failed", Message: "ИИ-репетитор сейчас не может ответить. Попробуйте снова."}
}

func isTutorRefusal(reason genai.FinishReason) bool {
	switch reason {
	case genai.FinishReasonSafety,
		genai.FinishReasonRecitation,
		genai.FinishReasonLanguage,
		genai.FinishReasonBlocklist,
		genai.FinishReasonProhibitedContent,
		genai.FinishReasonSPII,
		genai.FinishReasonModelArmor:
		return true
	default:
		return false
	}
}

// clip keeps the first max characters of a long text and marks the cut.
func clip(value string, max int) string {
	if start, cut := head(value, max); cut {
		return start + " [cut]"
	}
	return value
}

// said is the text of a student message for the model, with the selected text of the lesson.
func said(message string, quote *string) string {
	if quote == nil {
		return message
	}
	return "Selected text:\n> " + *quote + "\n\n" + message
}

var (
	// spaces matches the white space of a JavaScript regular expression.
	spaces        = regexp.MustCompile(`[\t\n\v\f\r \x{a0}\x{1680}\x{2000}-\x{200a}\x{2028}\x{2029}\x{202f}\x{205f}\x{3000}\x{feff}]+`)
	sectionStart  = regexp.MustCompile(`(?m)^## `)
	outlineHeader = regexp.MustCompile(`^#{1,4} `)
)

func squash(value string) string {
	return strings.Trim(spaces.ReplaceAllString(value, " "), " ")
}

// lessonText gives the outline of a lesson and its whole h2 sections from the one that contains the quote, while they fit the budget.
func lessonText(html string, quote *string) string {
	value := htmlText(html)
	var sections []string
	from := 0
	for _, at := range sectionStart.FindAllStringIndex(value, -1) {
		if at[0] > 0 {
			sections = append(sections, value[from:at[0]])
			from = at[0]
		}
	}
	sections = append(sections, value[from:])
	needle := ""
	if quote != nil {
		needle, _ = head(squash(*quote), 80)
	}
	start := max(0, slices.IndexFunc(sections, func(section string) bool { return strings.Contains(squash(section), needle) }))
	// The four lessons of permutations-and-combinations, and the four lessons of modular-arithmetic, fit with their chapter headings inside 90,000 characters.
	end, size := start+1, units(sections[start])
	for end < len(sections) && size+units(sections[end]) <= 90_000 {
		size += units(sections[end])
		end++
	}
	var outline []string
	for line := range strings.SplitSeq(value, "\n") {
		if outlineHeader.MatchString(line) {
			outline = append(outline, line)
		}
	}
	rest := ""
	if start > 0 || end < len(sections) {
		rest = " The rest is cut."
	}
	return fmt.Sprintf("Lesson outline:\n%s\n\nLesson text (sections %d-%d of %d).%s\n%s", clip(strings.Join(outline, "\n"), 3000), start+1, end, len(sections), rest, clip(strings.Join(sections[start:end], ""), 90_000))
}

func setNotFound() *HTTPError {
	return &HTTPError{Status: http.StatusNotFound, Code: "not_found", Message: "Такого набора нет."}
}

// tutorContext is the text that shows the model the page of the student: the learning set with its lessons, or the problem with its statement, homework, chapter and work.
func (s *Server) tutorContext(ctx context.Context, kind, id string, quote *string) (string, error) {
	if kind == "set" {
		set, ok := s.set(id)
		if !ok {
			return "", setNotFound()
		}
		var chapters, lessons []string
		for i, chapter := range set.Chapters {
			chapters = append(chapters, strconv.Itoa(i+1)+". "+chapter.Title+": "+chapter.Summary)
			for _, task := range chapter.Tasks {
				chapters = append(chapters, task.Title+" ("+task.Label()+", "+task.Difficulty+"). "+task.Note)
			}
			lessons = append(lessons, "<h1>Глава "+strconv.Itoa(i+1)+". "+chapter.Title+"</h1>\n"+chapter.Lesson)
		}
		return clip("Learning set: "+set.Title+"\nSummary: "+set.Summary+"\nTopics: "+strings.Join(set.Topics, ", ")+"\nChapters:\n"+strings.Join(chapters, "\n"), 4000) + "\n\n" + lessonText(strings.Join(lessons, "\n"), quote), nil
	}
	problem, err := getProblem(ctx, s.db, id)
	if err != nil {
		return "", err
	}
	codeforces := strings.HasPrefix(problem.Slug, "cf-")
	statement := ""
	if task, ok := s.setTask(problem.Slug); ok && task.Statement != "" {
		statement = task.Statement
	} else if !codeforces {
		// A problem for paid accounts has no content.
		statement = s.leetcodeContent(ctx, problem.Slug)
	}
	// The active homework task of the problem.
	var homework *struct {
		title, instructions, state string
		dueDate                    *string
	}
	var title, instructions, taskState string
	var dueDate *string
	err = s.db.QueryRow(ctx, "SELECT h.title,h.instructions,h.due_date::text,t.state FROM homework_tasks t JOIN homework h ON h.id=t.homework_id WHERE t.problem_id=$1 AND t.state NOT IN ('completed','cancelled') LIMIT 1", id).Scan(&title, &instructions, &dueDate, &taskState)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return "", err
	}
	if err == nil {
		homework = &struct {
			title, instructions, state string
			dueDate                    *string
		}{title, instructions, taskState, dueDate}
	}
	lines := []string{"Problem: ", "Topics: " + strings.Join(problem.Topics, ", "), "Summary: " + problem.Summary}
	if problem.Number != nil {
		lines[0] += strconv.FormatInt(*problem.Number, 10) + ". "
	}
	lines[0] += problem.Title + " (" + problem.Difficulty + ")"
	if homework != nil {
		due := "none"
		if homework.dueDate != nil {
			due = *homework.dueDate
		}
		lines = append(lines, "Homework: "+homework.title+". State: "+homework.state+". Due date: "+due+".")
	}
	parts := []string{clip(strings.Join(lines, "\n"), 4000)}
	if statement != "" {
		site := "LeetCode"
		if codeforces {
			site = "Codeforces"
		}
		parts = append(parts, site+" statement:\n"+clip(htmlText(statement), 6000))
	}
	if homework != nil {
		parts = append(parts, "Homework instructions:\n"+clip(homework.instructions, 2000))
	}
	if chapters := s.chaptersOf(problem.Slug); len(chapters) > 0 {
		ref := chapters[0]
		chapter, _ := s.chapter(ref.Set, ref.Number)
		// A lesson of up to 24,000 characters fits with its outline of up to 3,000.
		parts = append(parts, "Chapter: "+ref.SetTitle+", глава "+strconv.FormatInt(ref.Number, 10)+". "+ref.Title+"\n"+clip(lessonText(chapter.Lesson, quote), 27_000))
	}
	// The draft comes before a saved attempt, and a newer saved attempt before an older one.
	var state, document string
	err = s.db.QueryRow(ctx, "SELECT state,document FROM attempts WHERE problem_id=$1 ORDER BY state,saved_at DESC LIMIT 1", id).Scan(&state, &document)
	if err != nil && !errors.Is(err, pgx.ErrNoRows) {
		return "", err
	}
	if err == nil {
		var work attemptDocument
		if err := json.Unmarshal([]byte(document), &work); err != nil {
			return "", err
		}
		texts := []string{"Notes: " + work.Notes}
		for i, a := range work.Approaches {
			texts = append(texts, "Approach "+strconv.Itoa(i+1)+": "+a.Label+"\nIdea: "+a.Idea+"\nWhy it works: "+a.Correctness+"\nTime complexity: "+a.TimeComplexity+"\nSpace complexity: "+a.SpaceComplexity+"\nEdge cases: "+a.EdgeCases+"\nMistakes: "+a.Mistakes+"\nLanguage: "+a.Language+"\nCode:\n"+a.Code)
		}
		name := "Newest saved attempt"
		if state == "draft" {
			name = "Current draft"
		}
		parts = append(parts, name+":\n"+clip(strings.Join(texts, "\n\n"), 12_000))
	}
	return strings.Join(parts, "\n\n"), nil
}

// tutorHistory returns the newest stored messages of a chat in the order of the chat: 20 messages or fewer, and 16,000 characters or fewer.
func (s *Server) tutorHistory(ctx context.Context, kind, id string) ([]*genai.Content, error) {
	rows, err := s.db.Query(ctx, "SELECT author,body,quote FROM tutor_messages WHERE context_kind=$1 AND context_ref=$2 ORDER BY created_at DESC,id DESC LIMIT 20", kind, id)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var history []*genai.Content
	size := 0
	for rows.Next() {
		var author, body string
		var quote *string
		if err := rows.Scan(&author, &body, &quote); err != nil {
			return nil, err
		}
		content := said(body, quote)
		// Skip stored answers that have a blank body.
		if strings.TrimSpace(content) == "" {
			continue
		}
		if size += units(content); size > 16_000 {
			break
		}
		if author == "student" {
			history = append(history, genai.NewContentFromText(content, genai.RoleUser))
		} else {
			history = append(history, genai.NewContentFromText(content, genai.RoleModel))
		}
	}
	// Vertex AI takes a user turn first. The limits can cut the history before an answer, and two questions at the same time store two answers one after the other.
	for len(history) > 0 && history[len(history)-1].Role == genai.RoleModel {
		history = history[:len(history)-1]
	}
	slices.Reverse(history)
	return history, rows.Err()
}

// thread checks the kind and the ID of a chat: a problem ID or the slug of a learning set.
func thread(kind, id any) (string, string, error) {
	value, err := choice(kind, "problem", "set")
	if err != nil {
		return "", "", err
	}
	if value == "set" {
		slug, err := text(id, 100, false)
		return value, slug, err
	}
	ref, err := uuid(id)
	return value, ref, err
}

func (s *Server) handleTutor(w http.ResponseWriter, r *http.Request, user *SessionUser) (bool, error) {
	if r.URL.Path != "/leetcode/api/tutor/messages" {
		return false, nil
	}
	return true, s.tutorRoute(w, r, user)
}

func (s *Server) tutorRoute(w http.ResponseWriter, r *http.Request, user *SessionUser) error {
	if err := methods(r, http.MethodGet, http.MethodPost); err != nil {
		return err
	}
	// The chats belong to the student: the parent can neither read nor write them.
	if err := requireRole(user, "student"); err != nil {
		return err
	}
	if r.Method == http.MethodPost {
		return s.ask(w, r)
	}
	ctx, query := r.Context(), r.URL.Query()
	limit, offset, err := pagination(query)
	if err != nil {
		return err
	}
	// A parameter that the query does not have is not a string.
	var kindValue, idValue any
	if query.Has("kind") {
		kindValue = query.Get("kind")
	}
	if query.Has("id") {
		idValue = query.Get("id")
	}
	kind, id, err := thread(kindValue, idValue)
	if err != nil {
		return err
	}
	if kind == "set" {
		if _, ok := s.set(id); !ok {
			return setNotFound()
		}
	} else if _, err := getProblem(ctx, s.db, id); err != nil {
		return err
	}
	rows, err := s.db.Query(ctx, "SELECT id,author,body,quote,created_at FROM tutor_messages WHERE context_kind=$1 AND context_ref=$2 ORDER BY created_at DESC,id DESC LIMIT $3 OFFSET $4", kind, id, limit+1, offset)
	if err != nil {
		return err
	}
	items, err := pgx.CollectRows(rows, func(row pgx.CollectableRow) (TutorMessage, error) {
		var m TutorMessage
		var createdAt time.Time
		if err := row.Scan(&m.ID, &m.Author, &m.Body, &m.Quote, &createdAt); err != nil {
			return m, err
		}
		m.CreatedAt = formatTS(createdAt)
		return m, nil
	})
	if err != nil {
		return err
	}
	return writeJSON(w, r, http.StatusOK, page(items, limit, offset))
}

// ask sends a message of the student to the model and streams the answer to the browser as server-sent events.
func (s *Server) ask(w http.ResponseWriter, r *http.Request) error {
	data, err := readObject(r, "kind", "id", "message", "quote", "evaluate")
	if err != nil {
		return err
	}
	kind, id, err := thread(data["kind"], data["id"])
	if err != nil {
		return err
	}
	message, err := text(data["message"], 4000, true)
	if err != nil {
		return err
	}
	// The quote is null or a text. A request without the field is not valid.
	var quote *string
	if value, ok := data["quote"]; !ok || value != nil {
		selected, err := text(value, 2000, true)
		if err != nil {
			return err
		}
		quote = &selected
	}
	evaluate, asked := data["evaluate"]
	if asked && (evaluate != true || kind != "problem") {
		return invalid("Проверьте поля запроса.")
	}
	at := isoNow()
	block, err := s.tutorContext(r.Context(), kind, id, quote)
	if err != nil {
		return err
	}
	messages, err := s.tutorHistory(r.Context(), kind, id)
	if err != nil {
		return err
	}
	if s.tutor == nil {
		return tutorSetup()
	}
	system := tutorPrompt
	if asked {
		system = evaluatePrompt
	}
	// The context has text of the student and of other sites, so it has the user role: the rules of the system prompt stay above it.
	messages = append(messages, genai.NewContentFromText("<context>\n"+block+"\n</context>", genai.RoleUser), genai.NewContentFromText(said(message, quote), genai.RoleUser))
	// A browser disconnect cancels the request context. The answer still goes to the database, so the upstream request has its own context.
	ctx, cancel := context.WithTimeout(context.WithoutCancel(r.Context()), tutorTimeout)
	defer cancel()

	// parts gets each part of the answer text. The empty text is the sign that the upstream stream is open.
	parts := make(chan string)
	var answer struct {
		text    string
		finish  genai.FinishReason
		blocked genai.BlockedReason
		opened  bool
		err     error
	}
	go func() {
		defer close(parts)
		// The thinking text can hold the full solution, so IncludeThoughts stays false and thought parts never leave the server.
		config := &genai.GenerateContentConfig{
			SystemInstruction: &genai.Content{Parts: []*genai.Part{genai.NewPartFromText(system)}},
			MaxOutputTokens:   tutorMaxTokens,
			ThinkingConfig: &genai.ThinkingConfig{
				IncludeThoughts: false,
				ThinkingLevel:   genai.ThinkingLevelXhigh,
			},
			AutomaticContinuation: genai.Ptr(false),
		}
		var text strings.Builder
		for resp, err := range s.tutor.Models.GenerateContentStream(ctx, tutorModel, messages, config) {
			if err != nil {
				answer.err = err
				break
			}
			if !answer.opened {
				answer.opened = true
				parts <- ""
			}
			if resp.PromptFeedback != nil && resp.PromptFeedback.BlockReason != "" && resp.PromptFeedback.BlockReason != genai.BlockedReasonUnspecified {
				answer.blocked = resp.PromptFeedback.BlockReason
			}
			if len(resp.Candidates) == 0 {
				continue
			}
			cand := resp.Candidates[0]
			if cand.Content != nil {
				for _, part := range cand.Content.Parts {
					if !part.Thought && part.Text != "" {
						text.WriteString(part.Text)
						parts <- part.Text
					}
				}
			}
			if cand.FinishReason != "" && cand.FinishReason != genai.FinishReasonUnspecified {
				answer.finish = cand.FinishReason
			}
		}
		answer.text = text.String()
	}()

	started, open := false, true
	start := func() {
		w.Header().Set("Content-Type", "text/event-stream; charset=utf-8")
		w.WriteHeader(http.StatusOK)
		_ = http.NewResponseController(w).Flush()
		started = true
	}
	// A browser disconnect fails the write. The loop reads the upstream to its end, so the turn is still stored.
	send := func(event tutorEvent) {
		if !started {
			start()
		}
		// An event always encodes.
		data, _ := stringify(event)
		if !open {
			return
		}
		if _, err := w.Write([]byte("data: " + string(data) + "\n\n")); err != nil {
			open = false
			return
		}
		_ = http.NewResponseController(w).Flush()
	}
	// CloudFront closes an origin response that is silent for the time of OriginReadTimeout in infra/edge.yaml, and the model can think longer before the first text.
	// https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/DownloadDistValuesOrigin.html
	timer := time.NewTimer(s.thinkingEvery)
	defer timer.Stop()
	for running := true; running; {
		select {
		case part, ok := <-parts:
			switch {
			case !ok:
				running = false
			case part == "":
				start()
			default:
				send(tutorEvent{Delta: part})
				timer.Reset(s.thinkingEvery)
			}
		case <-timer.C:
			send(tutorEvent{Thinking: true})
			timer.Reset(s.thinkingEvery)
		}
	}

	var failure *HTTPError
	var upstream genai.APIError
	switch {
	case answer.err == nil && answer.finish == genai.FinishReasonStop && answer.blocked == "":
		// A turn is the question and its complete answer.
		err := s.tx(ctx, func(tx pgx.Tx) error {
			const insert = "INSERT INTO tutor_messages (id,context_kind,context_ref,author,body,quote,created_at) VALUES ($1,$2,$3,$4,$5,$6,$7)"
			if _, err := tx.Exec(ctx, insert, newID(), kind, id, "student", message, quote, at); err != nil {
				return err
			}
			_, err := tx.Exec(ctx, insert, newID(), kind, id, "assistant", answer.text, nil, isoNow())
			return err
		})
		if err == nil {
			send(tutorEvent{Done: true})
			return nil
		}
		log.Printf("tutor turn is not stored: %v", err)
		failure = tutorInterrupted()
	case errors.As(answer.err, &upstream), answer.err != nil && !answer.opened:
		failure = tutorFailure(answer.err)
	case answer.blocked != "" || isTutorRefusal(answer.finish):
		failure = &HTTPError{Status: http.StatusBadGateway, Code: "ai_refused", Message: "ИИ-репетитор не может ответить на это сообщение. Измените вопрос и отправьте его снова."}
	default:
		// The stream ended before the end of the message, or the answer reached the token limit.
		failure = tutorInterrupted()
	}
	log.Printf("tutor answer failed: code %s, finish %q, blocked %q, status %q", failure.Code, answer.finish, answer.blocked, upstream.Status)
	if !started {
		return failure
	}
	send(tutorEvent{Error: &tutorError{Code: failure.Code, Message: failure.Message}})
	return nil
}
