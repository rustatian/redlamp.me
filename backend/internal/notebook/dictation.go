package notebook

import (
	"context"
	"errors"
	"log/slog"
	"mime"
	"net/http"
	"strings"
	"time"

	"google.golang.org/genai"
)

// Transcriber turns speech audio into text.
type Transcriber interface {
	// Transcribe returns the text of Russian speech in audio of mimeType. Silence returns empty text.
	Transcribe(ctx context.Context, mimeType string, audio []byte) (string, error)
}

const (
	// maxDictationBytes caps uploads at 2 MiB (~100 s of 32 kbps Opus/WebM is ~400 KB).
	maxDictationBytes = 2 * 1024 * 1024
	dictationModel    = "gemini-3.5-transcribe"
	dictationTimeout  = 30 * time.Second
)

var dictationVocabulary = func() []string {
	terms := []string{
		"LeetCode", "Codeforces", "Python", "heapq", "deque", "bisect",
		"defaultdict", "Counter", "BFS", "DFS", "O(n)", "O(log n)", "O(n log n)", "инвариант",
	}
	seen := make(map[string]struct{}, len(terms)+len(topicAliases))
	vocab := make([]string, 0, len(terms)+len(topicAliases))
	add := func(term string) {
		if _, ok := seen[term]; !ok {
			seen[term] = struct{}{}
			vocab = append(vocab, term)
		}
	}
	for _, term := range terms {
		add(term)
	}
	for _, topic := range topicAliases {
		add(topic.name)
	}
	return vocab
}()

// VertexTranscriber transcribes audio recordings through Vertex AI.
type VertexTranscriber struct {
	client *genai.Client
}

// NewVertexTranscriber returns a Transcriber backed by Vertex AI.
func NewVertexTranscriber(client *genai.Client) *VertexTranscriber {
	return &VertexTranscriber{client: client}
}

// Transcribe sends audio of mimeType to Vertex AI gemini-3.5-transcribe with Russian hints and domain vocabulary.
func (v *VertexTranscriber) Transcribe(ctx context.Context, mimeType string, audio []byte) (string, error) {
	callCtx, cancel := context.WithTimeout(ctx, dictationTimeout)
	defer cancel()

	contents := []*genai.Content{{
		Role:  genai.RoleUser,
		Parts: []*genai.Part{genai.NewPartFromBytes(audio, mimeType)},
	}}
	config := &genai.GenerateContentConfig{
		AudioTranscriptionConfig: &genai.AudioTranscriptionConfig{
			Mode:             genai.AudioTranscriptionConfigModeSmart,
			LanguageCodes:    []string{"ru-RU"},
			CustomVocabulary: dictationVocabulary,
		},
	}
	resp, err := v.client.Models.GenerateContent(callCtx, dictationModel, contents, config)
	if err != nil {
		return "", err
	}
	if resp == nil {
		return "", nil
	}
	return strings.TrimSpace(resp.Text()), nil
}

func (s *Server) handleDictation(w http.ResponseWriter, r *http.Request, user *SessionUser) (bool, error) {
	if r.URL.Path != "/leetcode/api/dictation" {
		return false, nil
	}
	return true, s.dictation(w, r, user)
}

func dictationMimeType(contentType string) (string, bool) {
	kind, _, err := mime.ParseMediaType(contentType)
	if err != nil {
		return "", false
	}
	switch kind {
	case "audio/webm", "audio/mp4", "audio/aac":
		return kind, true
	default:
		return "", false
	}
}

// dictation returns the text of a recording of the student. The server does not store the audio.
func (s *Server) dictation(w http.ResponseWriter, r *http.Request, user *SessionUser) error {
	if err := methods(r, http.MethodPost); err != nil {
		return err
	}
	if err := requireRole(user, "student"); err != nil {
		return err
	}
	kind, ok := dictationMimeType(r.Header.Get("Content-Type"))
	if !ok {
		return invalid("Проверьте поля запроса.")
	}
	audio, err := readBody(r, maxDictationBytes)
	if err != nil {
		return err
	}
	if len(audio) == 0 {
		return invalid("Проверьте поля запроса.")
	}
	unavailable := &HTTPError{Status: http.StatusServiceUnavailable, Code: "dictation_unavailable", Message: "Распознавание речи сейчас недоступно. Попробуйте позже."}
	if s.transcriber == nil {
		return unavailable
	}
	text, err := s.transcriber.Transcribe(r.Context(), kind, audio)
	if err != nil {
		if errors.Is(err, context.Canceled) && r.Context().Err() != nil {
			return err
		}
		slog.Error("dictation failed", "err", err)
		return unavailable
	}
	return writeJSON(w, r, http.StatusOK, map[string]string{"text": strings.TrimSpace(text)})
}
