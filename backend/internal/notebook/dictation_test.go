package notebook

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"slices"
	"strings"
	"testing"

	"google.golang.org/genai"
)

// fakeTranscriber is the speech service of the tests. It records each call.
type fakeTranscriber struct {
	text  string
	err   error
	fn    func(context.Context) (string, error)
	calls []dictationCall
}

type dictationCall struct {
	mimeType string
	audio    []byte
}

func (f *fakeTranscriber) Transcribe(ctx context.Context, mimeType string, audio []byte) (string, error) {
	f.calls = append(f.calls, dictationCall{mimeType: mimeType, audio: audio})
	if f.fn != nil {
		return f.fn(ctx)
	}
	return f.text, f.err
}

// dictationPost sends a recording from the public origin with the content type.
func dictationPost(s *Server, cookie, contentType string, audio []byte) *httptest.ResponseRecorder {
	r := httptest.NewRequest(http.MethodPost, serviceURL+"/leetcode/api/dictation", bytes.NewReader(audio))
	r.Header.Set("Origin", publicOrigin)
	r.Header.Set("Content-Type", contentType)
	r.Header.Set("Cookie", cookie)
	w := httptest.NewRecorder()
	s.ServeHTTP(w, r)
	return w
}

// dictationServer makes a server with the speech service. A nil service is a server without one.
func dictationServer(t *testing.T, transcriber Transcriber) *Server {
	t.Helper()
	s, err := New(Config{DB: database(t), PublicOrigin: publicOrigin, Accounts: testAccounts, LeetCode: &fakeLeetCode{}, Transcriber: transcriber})
	if err != nil {
		t.Fatal(err)
	}
	return s
}

func TestDictationRejects(t *testing.T) {
	tests := []struct {
		name        string
		role        string
		contentType string
		audio       []byte
		wantStatus  int
		wantCode    string
	}{
		{name: "parent account", role: "parent", contentType: "audio/webm", audio: []byte{1, 2, 3}, wantStatus: 403, wantCode: "forbidden"},
		{name: "parent account with mp4", role: "parent", contentType: "audio/mp4", audio: []byte{1, 2, 3}, wantStatus: 403, wantCode: "forbidden"},
		{name: "no audio", role: "student", contentType: "audio/webm", audio: nil, wantStatus: 400, wantCode: "invalid_input"},
		{name: "legacy octet-stream PCM rejected", role: "student", contentType: "application/octet-stream", audio: []byte{1, 2, 3, 4}, wantStatus: 400, wantCode: "invalid_input"},
		{name: "JSON body rejected", role: "student", contentType: "application/json", audio: []byte(`{"audio":"AAAA"}`), wantStatus: 400, wantCode: "invalid_input"},
		{name: "unsupported audio/ogg rejected", role: "student", contentType: "audio/ogg", audio: []byte{1, 2, 3, 4}, wantStatus: 400, wantCode: "invalid_input"},
		{name: "malformed content type rejected", role: "student", contentType: "audio/webm; bad==", audio: []byte{1, 2, 3, 4}, wantStatus: 400, wantCode: "invalid_input"},
		{name: "above 2 MiB limit rejected", role: "student", contentType: "audio/webm", audio: make([]byte, maxDictationBytes+1), wantStatus: 413, wantCode: "too_large"},
		{name: "mp4 above 2 MiB limit rejected", role: "student", contentType: "audio/mp4", audio: make([]byte, maxDictationBytes+1), wantStatus: 413, wantCode: "too_large"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			speech := &fakeTranscriber{text: "text"}
			s := dictationServer(t, speech)
			w := dictationPost(s, loginAs(t, s, tt.role), tt.contentType, tt.audio)
			if w.Code != tt.wantStatus || errorCode(w) != tt.wantCode {
				t.Errorf("status %d with the code %q, want %d with %q; body %s", w.Code, errorCode(w), tt.wantStatus, tt.wantCode, w.Body.String())
			}
			if len(speech.calls) != 0 {
				t.Errorf("%d calls of the speech service, want none", len(speech.calls))
			}
		})
	}
}

func TestDictationReturnsTheText(t *testing.T) {
	tests := []struct {
		name        string
		contentType string
		audio       []byte
		heard       string
		wantMime    string
		wantText    string
	}{
		{name: "opus webm speech", contentType: "audio/webm;codecs=opus", audio: []byte{0x1a, 0x45, 0xdf, 0xa3, 1, 2, 3}, heard: " Основная идея - два указателя. ", wantMime: "audio/webm", wantText: "Основная идея - два указателя."},
		{name: "plain webm silence", contentType: "audio/webm", audio: []byte{0x1a, 0x45, 0xdf, 0xa3, 0}, heard: "", wantMime: "audio/webm", wantText: ""},
		{name: "exact 2 MiB limit", contentType: "audio/webm;codecs=opus", audio: make([]byte, maxDictationBytes), heard: "Два указателя.", wantMime: "audio/webm", wantText: "Два указателя."},
		{name: "Safari mp4 speech", contentType: "audio/mp4", audio: []byte{0x00, 0x00, 0x00, 0x18, 'f', 't', 'y', 'p'}, heard: "Бинарный поиск.", wantMime: "audio/mp4", wantText: "Бинарный поиск."},
		{name: "Safari mp4 with codec parameter", contentType: "audio/mp4; codecs=mp4a.40.2", audio: []byte{0x00, 0x00, 0x00, 0x18, 'f', 't', 'y', 'p'}, heard: "Граф.", wantMime: "audio/mp4", wantText: "Граф."},
		{name: "Safari aac speech", contentType: "audio/aac", audio: []byte{0xff, 0xf1, 0x50, 0x80}, heard: "Куча.", wantMime: "audio/aac", wantText: "Куча."},
		{name: "Safari aac with codec parameter", contentType: "AUDIO/AAC;codecs=mp4a.40.2", audio: []byte{0xff, 0xf1, 0x50, 0x80}, heard: "Дерево.", wantMime: "audio/aac", wantText: "Дерево."},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			speech := &fakeTranscriber{text: tt.heard}
			s := dictationServer(t, speech)
			w := dictationPost(s, loginAs(t, s, "student"), tt.contentType, tt.audio)
			if w.Code != http.StatusOK {
				t.Fatalf("status = %d, want 200; body %s", w.Code, w.Body.String())
			}
			if got := decode[map[string]string](t, w); len(got) != 1 || got["text"] != tt.wantText {
				t.Errorf("body = %v, want the text %q only", got, tt.wantText)
			}
			if len(speech.calls) != 1 || speech.calls[0].mimeType != tt.wantMime || !bytes.Equal(speech.calls[0].audio, tt.audio) {
				t.Errorf("speech call = %+v, want mimeType %q and matching audio", speech.calls, tt.wantMime)
			}
		})
	}
}

func TestDictationReportsAFailedTranscription(t *testing.T) {
	tests := []struct {
		name   string
		speech Transcriber
	}{
		{name: "error of the speech service", speech: &fakeTranscriber{err: errors.New("upstream unavailable")}},
		{name: "server without a speech service", speech: nil},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			s := dictationServer(t, tt.speech)
			w := dictationPost(s, loginAs(t, s, "student"), "audio/webm", []byte{0x1a, 0x45, 0xdf, 0xa3})
			want := map[string]map[string]string{"error": {"code": "dictation_unavailable", "message": "Распознавание речи сейчас недоступно. Попробуйте позже."}}
			if w.Code != http.StatusServiceUnavailable {
				t.Errorf("status = %d, want 503", w.Code)
			}
			equalJSON(t, decode[any](t, w), want)
		})
	}
}

func TestDictationCancellation(t *testing.T) {
	var logBuf bytes.Buffer
	prevLogger := slog.Default()
	slog.SetDefault(slog.New(slog.NewTextHandler(&logBuf, &slog.HandlerOptions{Level: slog.LevelError})))
	t.Cleanup(func() { slog.SetDefault(prevLogger) })

	tests := []struct {
		name         string
		cancelClient bool
		wantStatus   int
		wantErrorLog bool
	}{
		{name: "client cancels request mid-transcribe returns 499 without error log", cancelClient: true, wantStatus: statusClientClosed, wantErrorLog: false},
		{name: "upstream context.Canceled without client cancel returns 503 and logs error", cancelClient: false, wantStatus: http.StatusServiceUnavailable, wantErrorLog: true},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			logBuf.Reset()
			ctx, cancel := context.WithCancel(t.Context())
			defer cancel()

			speech := &fakeTranscriber{
				fn: func(reqCtx context.Context) (string, error) {
					if tt.cancelClient {
						cancel()
						<-reqCtx.Done()
						return "", reqCtx.Err()
					}
					return "", context.Canceled
				},
			}
			s := dictationServer(t, speech)
			r := httptest.NewRequestWithContext(ctx, http.MethodPost, serviceURL+"/leetcode/api/dictation", bytes.NewReader([]byte{0x1a, 0x45, 0xdf, 0xa3}))
			r.Header.Set("Origin", publicOrigin)
			r.Header.Set("Content-Type", "audio/webm")
			r.Header.Set("Cookie", loginAs(t, s, "student"))
			w := httptest.NewRecorder()
			s.ServeHTTP(w, r)

			if w.Code != tt.wantStatus {
				t.Errorf("status = %d, want %d; body %s", w.Code, tt.wantStatus, w.Body.String())
			}
			if tt.wantStatus == statusClientClosed && w.Body.Len() != 0 {
				t.Errorf("body = %q, want empty body for 499", w.Body.String())
			}
			if gotLog := logBuf.Len() > 0; gotLog != tt.wantErrorLog {
				t.Errorf("logged error = %v (%q), want %v", gotLog, logBuf.String(), tt.wantErrorLog)
			}
		})
	}
}

func TestVertexTranscriber(t *testing.T) {
	tests := []struct {
		name     string
		mimeType string
		status   int
		body     string
		wantText string
		wantErr  bool
	}{
		{
			name:     "transcribes webm audio and trims whitespace",
			mimeType: "audio/webm",
			status:   http.StatusOK,
			body:     `{"candidates":[{"content":{"parts":[{"text":"  используем Two Pointers  "}]}}]}`,
			wantText: "используем Two Pointers",
		},
		{
			name:     "transcribes Safari mp4 audio",
			mimeType: "audio/mp4",
			status:   http.StatusOK,
			body:     `{"candidates":[{"content":{"parts":[{"text":"Два указателя."}]}}]}`,
			wantText: "Два указателя.",
		},
		{
			name:     "transcribes Safari aac audio",
			mimeType: "audio/aac",
			status:   http.StatusOK,
			body:     `{"candidates":[{"content":{"parts":[{"text":"Бинарный поиск."}]}}]}`,
			wantText: "Бинарный поиск.",
		},
		{
			name:     "empty candidates returns empty string on silence",
			mimeType: "audio/webm",
			status:   http.StatusOK,
			body:     `{"candidates":[]}`,
			wantText: "",
		},
		{
			name:     "propagates Vertex AI API error",
			mimeType: "audio/webm",
			status:   http.StatusServiceUnavailable,
			body:     `{"error":{"code":503,"status":"UNAVAILABLE","message":"busy"}}`,
			wantErr:  true,
		},
	}

	sample := []byte{0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42, 0x86, 0x81}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var reqPath string
			var reqPayload map[string]any
			upstream := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
				reqPath = r.URL.Path
				raw, _ := io.ReadAll(r.Body)
				_ = json.Unmarshal(raw, &reqPayload)
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(tt.status)
				_, _ = w.Write([]byte(tt.body))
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

			got, err := NewVertexTranscriber(client).Transcribe(t.Context(), tt.mimeType, sample)
			if (err != nil) != tt.wantErr {
				t.Fatalf("err = %v, wantErr = %v", err, tt.wantErr)
			}
			if !strings.HasSuffix(reqPath, "/models/"+dictationModel+":generateContent") {
				t.Errorf("request path = %q, want suffix /models/%s:generateContent", reqPath, dictationModel)
			}
			genCfg, _ := reqPayload["generationConfig"].(map[string]any)
			audioCfg, _ := genCfg["audioTranscriptionConfig"].(map[string]any)
			if audioCfg["mode"] != "SMART" {
				t.Errorf("audioTranscriptionConfig.mode = %v, want SMART", audioCfg["mode"])
			}
			langs, _ := audioCfg["languageCodes"].([]any)
			if !slices.Equal(langs, []any{"ru-RU"}) {
				t.Errorf("languageCodes = %v, want [ru-RU]", langs)
			}
			vocab, _ := audioCfg["customVocabulary"].([]any)
			if !slices.Contains(vocab, any("Two Pointers")) || !slices.Contains(vocab, any("heapq")) {
				t.Errorf("customVocabulary missing expected terms: %v", vocab)
			}
			contents, _ := reqPayload["contents"].([]any)
			first, _ := contents[0].(map[string]any)
			parts, _ := first["parts"].([]any)
			inline, _ := parts[0].(map[string]any)["inlineData"].(map[string]any)
			if inline["mimeType"] != tt.mimeType {
				t.Errorf("inlineData.mimeType = %v, want %s", inline["mimeType"], tt.mimeType)
			}
			if !tt.wantErr && got != tt.wantText {
				t.Errorf("got = %q, want %q", got, tt.wantText)
			}
		})
	}
}
