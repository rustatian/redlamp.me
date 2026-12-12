package notebook

import (
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"reflect"
	"slices"
	"strings"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"google.golang.org/genai"
)

// The frames of a Vertex AI streamGenerateContent SSE response: https://cloud.google.com/vertex-ai/generative-ai/docs/reference/rest/v1beta1/GenerateContentResponse
const (
	tutorOpen       = "data: {\"candidates\":[{\"content\":{\"role\":\"model\",\"parts\":[]}}]}\n\n"
	tutorEnd        = "data: {\"candidates\":[{\"finishReason\":\"STOP\"}]}\n\n"
	tutorTokenLimit = "data: {\"candidates\":[{\"finishReason\":\"MAX_TOKENS\"}]}\n\n"
	tutorContinue   = "data: {\"candidates\":[{\"finishReason\":\"CONTINUATION\"}]}\n\n"
	tutorRefusal    = "data: {\"candidates\":[{\"finishReason\":\"SAFETY\"}]}\n\n"
	tutorBlocked    = "data: {\"promptFeedback\":{\"blockReason\":\"PROHIBITED_CONTENT\"}}\n\n"
	tutorOverloaded = "data: {\"error\":{\"code\":503,\"message\":\"Overloaded\",\"status\":\"UNAVAILABLE\"}}\n\n"
	tutorRateLimit  = "data: {\"error\":{\"code\":429,\"message\":\"Rate limited\",\"status\":\"RESOURCE_EXHAUSTED\"}}\n\n"
	// tutorThought is a thought part with reasoning text. IncludeThoughts is false, and the server must never send a thought part to the browser.
	tutorThought = "data: {\"candidates\":[{\"content\":{\"role\":\"model\",\"parts\":[{\"thought\":true,\"text\":\"The full solution is a hash map.\"}]}}]}\n\n"

	tutorSet = "permutations-and-combinations"
)

// tutorText is the frame of one part of the answer text.
func tutorText(text string) string {
	data, _ := json.Marshal(map[string]any{"candidates": []any{map[string]any{"content": map[string]any{"role": "model", "parts": []any{map[string]any{"text": text}}}}}})
	return "data: " + string(data) + "\n\n"
}

// tutorReply is one answer of the fake upstream: an error with status and grpcStatus, or a stream.
// A step of the stream is a string of frames or a time.Duration of silence. pause is the silence before the response starts.
type tutorReply struct {
	status     int
	grpcStatus string
	pause      time.Duration
	steps      []any
}

// tutorSent is one request that the fake upstream got.
type tutorSent struct {
	path   string
	query  string
	header http.Header
	body   map[string]any
}

// tutorUpstream is a fake of the Vertex AI API. It gives each request the next reply and records the request.
type tutorUpstream struct {
	server  *httptest.Server
	mu      sync.Mutex
	replies []tutorReply
	sent    []tutorSent
}

func newTutorUpstream(t *testing.T, replies ...tutorReply) *tutorUpstream {
	t.Helper()
	u := &tutorUpstream{replies: replies}
	u.server = httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		var body map[string]any
		_ = json.NewDecoder(r.Body).Decode(&body)
		u.mu.Lock()
		u.sent = append(u.sent, tutorSent{path: r.URL.Path, query: r.URL.RawQuery, header: r.Header.Clone(), body: body})
		var reply tutorReply
		if len(u.replies) > 0 {
			reply, u.replies = u.replies[0], u.replies[1:]
		} else {
			reply = tutorReply{status: http.StatusTeapot, grpcStatus: "INVALID_ARGUMENT"}
		}
		u.mu.Unlock()
		time.Sleep(reply.pause)
		if reply.status != 0 {
			w.Header().Set("Content-Type", "application/json")
			w.WriteHeader(reply.status)
			_ = json.NewEncoder(w).Encode(map[string]any{"error": map[string]any{"code": reply.status, "message": "Failed.", "status": reply.grpcStatus}})
			return
		}
		w.Header().Set("Content-Type", "text/event-stream")
		w.WriteHeader(http.StatusOK)
		for _, step := range reply.steps {
			switch value := step.(type) {
			case string:
				_, _ = io.WriteString(w, value)
				_ = http.NewResponseController(w).Flush()
			case time.Duration:
				time.Sleep(value)
			}
		}
	}))
	t.Cleanup(u.server.Close)
	return u
}

// requests returns the requests that the fake got.
func (u *tutorUpstream) requests() []tutorSent {
	u.mu.Lock()
	defer u.mu.Unlock()
	return slices.Clone(u.sent)
}

// tutorServer makes a notebook server with cfg and the client of the fake upstream. Passing HTTPClient avoids ADC lookup in tests.
func tutorServer(t *testing.T, cfg Config, u *tutorUpstream) *Server {
	t.Helper()
	client, err := genai.NewClient(t.Context(), &genai.ClientConfig{
		Backend:     genai.BackendVertexAI,
		Project:     "test-project",
		Location:    "eu",
		HTTPClient:  u.server.Client(),
		HTTPOptions: genai.HTTPOptions{BaseURL: u.server.URL},
	})
	if err != nil {
		t.Fatal(err)
	}
	cfg.PublicOrigin, cfg.Accounts, cfg.Tutor = publicOrigin, testAccounts, client
	if cfg.LeetCode == nil {
		cfg.LeetCode = &fakeLeetCode{}
	}
	s, err := New(cfg)
	if err != nil {
		t.Fatal(err)
	}
	return s
}

// tutorAnswer is the stream of the answer "Hi".
func tutorAnswer() tutorReply {
	return tutorReply{steps: []any{tutorText("Hi") + tutorEnd}}
}

// tutorSend is the body of a question about the learning set, with the fields of data in place of the defaults.
func tutorSend(data map[string]any) map[string]any {
	body := map[string]any{"kind": "set", "id": tutorSet, "message": "Explain this part.", "quote": nil}
	for key, value := range data {
		body[key] = value
	}
	return body
}

// tutorEvents returns the server-sent events of a response as decoded JSON values.
func tutorEvents(t *testing.T, w *httptest.ResponseRecorder) []any {
	t.Helper()
	events := []any{}
	for frame := range strings.SplitSeq(w.Body.String(), "\n\n") {
		if frame == "" {
			continue
		}
		var event any
		if err := json.Unmarshal([]byte(strings.TrimPrefix(frame, "data: ")), &event); err != nil {
			t.Fatalf("frame %q: %v", frame, err)
		}
		events = append(events, event)
	}
	return events
}

// tutorStored returns the stored messages, the message of the student first.
func tutorStored(t *testing.T, pool *pgxpool.Pool) []map[string]any {
	t.Helper()
	return problemsTableRows(t, pool, "SELECT context_kind AS kind,context_ref AS ref,author,body,quote FROM tutor_messages ORDER BY author DESC")
}

var (
	tutorInterruptedEvent = map[string]any{"error": map[string]any{"code": "ai_interrupted", "message": "Ответ прервался. Отправьте сообщение ещё раз."}}
	tutorUnavailableEvent = map[string]any{"error": map[string]any{"code": "ai_unavailable", "message": "ИИ-репетитор сейчас недоступен. Попробуйте снова через несколько минут."}}
	tutorUsageLimitEvent  = map[string]any{"error": map[string]any{"code": "ai_usage_limit", "message": "Лимит запросов к ИИ-репетитору исчерпан. Попробуйте позже."}}
	tutorRefusedEvent     = map[string]any{"error": map[string]any{"code": "ai_refused", "message": "ИИ-репетитор не может ответить на это сообщение. Измените вопрос и отправьте его снова."}}
)

// tutorTurn is the stored turn of the default question with the quote "Each circle is one call" and the answer.
func tutorTurn(answer string) []map[string]any {
	return []map[string]any{
		{"kind": "set", "ref": tutorSet, "author": "student", "body": "Explain this part.", "quote": "Each circle is one call"},
		{"kind": "set", "ref": tutorSet, "author": "assistant", "body": answer, "quote": nil},
	}
}

// The upstream stream becomes the events of the browser. Only a complete answer is stored.
func TestTutorAnswerStream(t *testing.T) {
	tests := []struct {
		name       string
		steps      []any
		wantEvents []any
		wantRows   []map[string]any
	}{
		{name: "complete answer", steps: []any{tutorText("Hi "), tutorText("there") + tutorEnd},
			wantEvents: []any{map[string]any{"delta": "Hi "}, map[string]any{"delta": "there"}, map[string]any{"done": true}}, wantRows: tutorTurn("Hi there")},
		{name: "thinking text stays on the server", steps: []any{tutorThought + tutorText("Hi") + tutorEnd},
			wantEvents: []any{map[string]any{"delta": "Hi"}, map[string]any{"done": true}}, wantRows: tutorTurn("Hi")},
		{name: "stream that ends before the end of the message", steps: []any{tutorText("Hi ")},
			wantEvents: []any{map[string]any{"delta": "Hi "}, tutorInterruptedEvent}, wantRows: []map[string]any{}},
		{name: "answer at the token limit", steps: []any{tutorText("Hi ") + tutorTokenLimit},
			wantEvents: []any{map[string]any{"delta": "Hi "}, tutorInterruptedEvent}, wantRows: []map[string]any{}},
		{name: "answer stopped for continuation", steps: []any{tutorText("Hi ") + tutorContinue},
			wantEvents: []any{map[string]any{"delta": "Hi "}, tutorInterruptedEvent}, wantRows: []map[string]any{}},
		{name: "refusal via finish reason", steps: []any{tutorRefusal},
			wantEvents: []any{tutorRefusedEvent}, wantRows: []map[string]any{}},
		{name: "refusal via prompt feedback", steps: []any{tutorBlocked},
			wantEvents: []any{tutorRefusedEvent}, wantRows: []map[string]any{}},
		{name: "overload after text", steps: []any{tutorText("Hi ") + tutorOverloaded},
			wantEvents: []any{map[string]any{"delta": "Hi "}, tutorUnavailableEvent}, wantRows: []map[string]any{}},
		{name: "rate limit in the stream", steps: []any{tutorOpen + tutorRateLimit},
			wantEvents: []any{tutorUsageLimitEvent}, wantRows: []map[string]any{}},
		{name: "empty answer with stop", steps: []any{tutorOpen + tutorEnd},
			wantEvents: []any{tutorInterruptedEvent}, wantRows: []map[string]any{}},
	}
	content := goldenSets(t)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool := database(t)
			s := tutorServer(t, Config{DB: pool, Sets: content}, newTutorUpstream(t, tutorReply{steps: tt.steps}))
			w := request(t, s, "/tutor/messages", http.MethodPost, tutorSend(map[string]any{"quote": "Each circle is one call"}), loginAs(t, s, "student"))
			if w.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200; body %s", w.Code, w.Body.String())
			}
			if got := w.Header().Get("Content-Type"); got != "text/event-stream; charset=utf-8" {
				t.Errorf("content type = %q, want text/event-stream; charset=utf-8", got)
			}
			if got := tutorEvents(t, w); !reflect.DeepEqual(got, tt.wantEvents) {
				t.Errorf("events = %v, want %v", got, tt.wantEvents)
			}
			reviewsEqualJSON(t, tutorStored(t, pool), tt.wantRows)
		})
	}
}

// An upstream failure before the stream gives the JSON error of the notebook. No message names the old upstream.
func TestTutorUpstreamErrors(t *testing.T) {
	tests := []struct {
		name string
		// reply is nil for an upstream that does not accept connections.
		reply *tutorReply
		// noClient is true for a server without a tutor client.
		noClient   bool
		wantStatus int
		wantCode   string
		wantCalls  int
	}{
		{name: "rate limit", reply: &tutorReply{status: 429, grpcStatus: "RESOURCE_EXHAUSTED"}, wantStatus: 429, wantCode: "ai_usage_limit", wantCalls: 1},
		{name: "unauthenticated", reply: &tutorReply{status: 401, grpcStatus: "UNAUTHENTICATED"}, wantStatus: 503, wantCode: "setup_required", wantCalls: 1},
		{name: "permission denied", reply: &tutorReply{status: 403, grpcStatus: "PERMISSION_DENIED"}, wantStatus: 503, wantCode: "setup_required", wantCalls: 1},
		{name: "overload", reply: &tutorReply{status: 503, grpcStatus: "UNAVAILABLE"}, wantStatus: 503, wantCode: "ai_unavailable", wantCalls: 1},
		{name: "server error", reply: &tutorReply{status: 500, grpcStatus: "INTERNAL"}, wantStatus: 503, wantCode: "ai_unavailable", wantCalls: 1},
		{name: "request that the API does not accept", reply: &tutorReply{status: 400, grpcStatus: "INVALID_ARGUMENT"}, wantStatus: 502, wantCode: "ai_failed", wantCalls: 1},
		{name: "network error", wantStatus: 503, wantCode: "ai_unavailable", wantCalls: 0},
		{name: "server without a tutor client", reply: &tutorReply{}, noClient: true, wantStatus: 503, wantCode: "setup_required", wantCalls: 0},
	}
	content := goldenSets(t)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pool := database(t)
			var u *tutorUpstream
			if tt.reply != nil {
				u = newTutorUpstream(t, *tt.reply)
			} else {
				u = newTutorUpstream(t)
				u.server.Close()
			}
			s := tutorServer(t, Config{DB: pool, Sets: content}, u)
			if tt.noClient {
				s.tutor = nil
			}
			w := request(t, s, "/tutor/messages", http.MethodPost, tutorSend(nil), loginAs(t, s, "student"))
			body := decode[map[string]map[string]string](t, w)["error"]
			if w.Code != tt.wantStatus || body["code"] != tt.wantCode {
				t.Errorf("status %d with the code %q, want %d with %q; body %s", w.Code, body["code"], tt.wantStatus, tt.wantCode, w.Body.String())
			}
			if body["message"] == "" || strings.Contains(body["message"], "ChatGPT") {
				t.Errorf("message = %q, want a text without the name ChatGPT", body["message"])
			}
			if got := len(u.requests()); got != tt.wantCalls {
				t.Errorf("%d requests to the upstream, want %d", got, tt.wantCalls)
			}
			reviewsEqualJSON(t, tutorStored(t, pool), []map[string]any{})
		})
	}
}

// The request to Vertex AI has the model, the system prompt, the max output tokens, and the xhigh thinking config without thought text.
func TestTutorRequest(t *testing.T) {
	pool := database(t)
	u := newTutorUpstream(t, tutorAnswer())
	s := tutorServer(t, Config{DB: pool, Sets: goldenSets(t)}, u)
	if w := request(t, s, "/tutor/messages", http.MethodPost, tutorSend(nil), loginAs(t, s, "student")); w.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200; body %s", w.Code, w.Body.String())
	}
	sent := u.requests()
	if len(sent) != 1 {
		t.Fatalf("%d requests to the upstream, want 1", len(sent))
	}
	const wantPath = "/v1beta1/projects/test-project/locations/eu/publishers/google/models/gemini-4-neon:streamGenerateContent"
	if sent[0].path != wantPath {
		t.Errorf("path = %q, want %q", sent[0].path, wantPath)
	}
	if sent[0].query != "alt=sse" {
		t.Errorf("query = %q, want alt=sse", sent[0].query)
	}
	body := sent[0].body
	delete(body, "contents")
	reviewsEqualJSON(t, body, map[string]any{
		"systemInstruction": map[string]any{"role": "user", "parts": []any{map[string]any{"text": tutorPrompt}}},
		"generationConfig": map[string]any{
			"maxOutputTokens": 64000,
			"thinkingConfig":  map[string]any{"thinkingLevel": "XHIGH"},
		},
	})
}

// The browser gets a thinking event when the answer stream has no event for the time of the server. The times of the cases are short.
func TestTutorThinkingEvents(t *testing.T) {
	tests := []struct {
		name  string
		reply tutorReply
		// wantRest are the events without the thinking events.
		wantRest []any
	}{
		{name: "silence before the first text", reply: tutorReply{steps: []any{tutorOpen, 200 * time.Millisecond, tutorText("Hi") + tutorEnd}},
			wantRest: []any{map[string]any{"delta": "Hi"}, map[string]any{"done": true}}},
		{name: "silence before the upstream answers, then an overload", reply: tutorReply{status: 503, grpcStatus: "UNAVAILABLE", pause: 200 * time.Millisecond},
			wantRest: []any{tutorUnavailableEvent}},
	}
	content := goldenSets(t)
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			s := tutorServer(t, Config{DB: database(t), Sets: content}, newTutorUpstream(t, tt.reply))
			s.thinkingEvery = 20 * time.Millisecond
			w := request(t, s, "/tutor/messages", http.MethodPost, tutorSend(nil), loginAs(t, s, "student"))
			if w.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200; body %s", w.Code, w.Body.String())
			}
			events := tutorEvents(t, w)
			thinking := map[string]any{"thinking": true}
			if len(events) == 0 || !reflect.DeepEqual(events[0], thinking) {
				t.Fatalf("events = %v, want a thinking event first", events)
			}
			rest := slices.DeleteFunc(events, func(event any) bool { return reflect.DeepEqual(event, thinking) })
			if !reflect.DeepEqual(rest, tt.wantRest) {
				t.Errorf("events without the thinking events = %v, want %v", rest, tt.wantRest)
			}
		})
	}
}

type tutorHeaderCounter struct {
	*httptest.ResponseRecorder
	writeHeaders int
	onWrite      func()
}

func (c *tutorHeaderCounter) WriteHeader(code int) {
	c.writeHeaders++
	c.ResponseRecorder.WriteHeader(code)
}

func (c *tutorHeaderCounter) Write(b []byte) (int, error) {
	if c.onWrite != nil {
		c.onWrite()
	}
	return c.ResponseRecorder.Write(b)
}

func TestTutorWriteHeaderOnceOnEarlyThinking(t *testing.T) {
	pool := database(t)
	firstThinking := make(chan struct{})
	var once sync.Once
	counter := &tutorHeaderCounter{
		ResponseRecorder: httptest.NewRecorder(),
		onWrite: func() {
			once.Do(func() { close(firstThinking) })
		},
	}

	upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		select {
		case <-firstThinking:
		case <-r.Context().Done():
			return
		}
		w.Header().Set("Content-Type", "text/event-stream")
		w.WriteHeader(http.StatusOK)
		_, _ = io.WriteString(w, tutorOpen)
		_ = http.NewResponseController(w).Flush()
		_, _ = io.WriteString(w, tutorText("Hi")+tutorEnd)
		_ = http.NewResponseController(w).Flush()
	}))
	t.Cleanup(upstream.Close)

	client, err := genai.NewClient(t.Context(), &genai.ClientConfig{
		Backend:     genai.BackendVertexAI,
		Project:     "test-project",
		Location:    "eu",
		HTTPClient:  upstream.Client(),
		HTTPOptions: genai.HTTPOptions{BaseURL: upstream.URL},
	})
	if err != nil {
		t.Fatal(err)
	}
	s, err := New(Config{DB: pool, Sets: goldenSets(t), PublicOrigin: publicOrigin, Accounts: testAccounts, LeetCode: &fakeLeetCode{}, Tutor: client})
	if err != nil {
		t.Fatal(err)
	}
	s.thinkingEvery = 10 * time.Millisecond

	body, err := json.Marshal(tutorSend(map[string]any{"quote": "Each circle is one call"}))
	if err != nil {
		t.Fatal(err)
	}
	r := httptest.NewRequest(http.MethodPost, serviceURL+"/leetcode/api/tutor/messages", strings.NewReader(string(body)))
	r.Header.Set("Origin", publicOrigin)
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Cookie", loginAs(t, s, "student"))
	s.ServeHTTP(counter, r)

	if counter.Code != http.StatusOK {
		t.Fatalf("status = %d, want 200; body %s", counter.Code, counter.Body.String())
	}
	if counter.writeHeaders != 1 {
		t.Errorf("WriteHeader calls = %d, want 1", counter.writeHeaders)
	}
	events := tutorEvents(t, counter.ResponseRecorder)
	if len(events) == 0 || !reflect.DeepEqual(events[0], map[string]any{"thinking": true}) {
		t.Fatalf("events = %v, want thinking event first", events)
	}
	rest := slices.DeleteFunc(events, func(event any) bool {
		return reflect.DeepEqual(event, map[string]any{"thinking": true})
	})
	wantRest := []any{map[string]any{"delta": "Hi"}, map[string]any{"done": true}}
	if !reflect.DeepEqual(rest, wantRest) {
		t.Errorf("events without thinking = %v, want %v", rest, wantRest)
	}
	reviewsEqualJSON(t, tutorStored(t, pool), tutorTurn("Hi"))
}

// tutorClosedBrowser is a response of a browser that closed the connection: each write fails.
type tutorClosedBrowser struct{ header http.Header }

func (b tutorClosedBrowser) Header() http.Header { return b.header }
func (b tutorClosedBrowser) WriteHeader(int)     {}
func (b tutorClosedBrowser) Write([]byte) (int, error) {
	return 0, errors.New("the browser disconnected")
}

func TestTutorStoresTheTurnAfterTheBrowserDisconnects(t *testing.T) {
	pool := database(t)
	s := tutorServer(t, Config{DB: pool, Sets: goldenSets(t)}, newTutorUpstream(t, tutorReply{steps: []any{tutorText("Hi "), tutorText("there") + tutorEnd}}))
	body, err := json.Marshal(tutorSend(map[string]any{"quote": "Each circle is one call"}))
	if err != nil {
		t.Fatal(err)
	}
	r := httptest.NewRequest(http.MethodPost, serviceURL+"/leetcode/api/tutor/messages", strings.NewReader(string(body)))
	r.Header.Set("Origin", publicOrigin)
	r.Header.Set("Content-Type", "application/json")
	r.Header.Set("Cookie", loginAs(t, s, "student"))
	s.ServeHTTP(tutorClosedBrowser{header: http.Header{}}, r)
	reviewsEqualJSON(t, tutorStored(t, pool), tutorTurn("Hi there"))
}

func TestTutorSendsTheInterruptedErrorWhenTheStoreFails(t *testing.T) {
	pool := database(t)
	s := tutorServer(t, Config{DB: pool, Sets: goldenSets(t)}, newTutorUpstream(t, tutorReply{steps: []any{tutorText("a") + tutorEnd}}))
	exec(t, pool, "CREATE FUNCTION fail_message() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'the store failed'; END $$")
	exec(t, pool, "CREATE TRIGGER fail_message BEFORE INSERT ON tutor_messages FOR EACH ROW EXECUTE FUNCTION fail_message()")
	w := request(t, s, "/tutor/messages", http.MethodPost, tutorSend(nil), loginAs(t, s, "student"))
	if got, want := tutorEvents(t, w), []any{map[string]any{"delta": "a"}, tutorInterruptedEvent}; !reflect.DeepEqual(got, want) {
		t.Errorf("events = %v, want %v", got, want)
	}
	reviewsEqualJSON(t, tutorStored(t, pool), []map[string]any{})
}
