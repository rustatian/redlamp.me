package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"sync/atomic"
	"testing"
	"time"
)

func TestVertexClient(t *testing.T) {
	credsFile := filepath.Join(t.TempDir(), "adc.json")
	if err := os.WriteFile(credsFile, []byte(`{"type":"authorized_user","client_id":"id","client_secret":"secret","refresh_token":"tok"}`), 0o600); err != nil {
		t.Fatal(err)
	}
	tests := []struct {
		name         string
		project      string
		location     string
		credsPath    string
		wantClient   bool
		wantLocation string
	}{
		{name: "empty project returns nil", project: "", credsPath: credsFile, wantClient: false},
		{name: "invalid ADC returns nil", project: "redlamp-me", location: "eu", credsPath: os.DevNull, wantClient: false},
		{name: "default location is eu", project: "redlamp-me", credsPath: credsFile, wantClient: true, wantLocation: "eu"},
		{name: "explicit location", project: "redlamp-me", location: "us-central1", credsPath: credsFile, wantClient: true, wantLocation: "us-central1"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			t.Setenv("VERTEX_PROJECT", tt.project)
			t.Setenv("VERTEX_LOCATION", tt.location)
			t.Setenv("GOOGLE_APPLICATION_CREDENTIALS", tt.credsPath)
			got := vertexClient(t.Context())
			if (got != nil) != tt.wantClient {
				t.Fatalf("vertexClient != nil is %v, want %v", got != nil, tt.wantClient)
			}
			if got == nil {
				return
			}
			cfg := got.ClientConfig()
			if cfg.Project != tt.project || cfg.Location != tt.wantLocation {
				t.Errorf("ClientConfig = (%q, %q), want (%q, %q)", cfg.Project, cfg.Location, tt.project, tt.wantLocation)
			}
		})
	}
}

func TestHealthAndReadyHandlers(t *testing.T) {
	tests := []struct {
		name         string
		method       string
		host         string
		path         string
		failPings    int
		wantStatus   int
		wantBody     string
		wantLocation string
		wantCalls    int32
	}{
		{name: "healthz GET succeeds on canonical host", method: http.MethodGet, host: "redlamp.me", path: "/healthz", wantStatus: http.StatusOK, wantBody: "ok\n"},
		{name: "healthz HEAD succeeds without body", method: http.MethodHead, host: "redlamp.me", path: "/healthz", wantStatus: http.StatusOK, wantBody: ""},
		{name: "healthz bypasses www redirect", method: http.MethodGet, host: "www.redlamp.me", path: "/healthz", wantStatus: http.StatusOK, wantBody: "ok\n"},
		{name: "healthz rejects POST", method: http.MethodPost, host: "redlamp.me", path: "/healthz", wantStatus: http.StatusMethodNotAllowed, wantBody: "method not allowed\n"},
		{name: "readyz succeeds on healthy db", method: http.MethodGet, host: "redlamp.me", path: "/readyz", failPings: 0, wantStatus: http.StatusOK, wantBody: "ok\n", wantCalls: 1},
		{name: "readyz bypasses www redirect", method: http.MethodGet, host: "www.redlamp.me", path: "/readyz", failPings: 0, wantStatus: http.StatusOK, wantBody: "ok\n", wantCalls: 1},
		{name: "readyz retries transient failure", method: http.MethodGet, host: "redlamp.me", path: "/readyz", failPings: 2, wantStatus: http.StatusOK, wantBody: "ok\n", wantCalls: 3},
		{name: "readyz returns 503 after retries fail", method: http.MethodGet, host: "redlamp.me", path: "/readyz", failPings: 5, wantStatus: http.StatusServiceUnavailable, wantBody: "unavailable\n", wantCalls: 3},
		{name: "readyz HEAD returns 503 without body", method: http.MethodHead, host: "redlamp.me", path: "/readyz", failPings: 5, wantStatus: http.StatusServiceUnavailable, wantBody: "", wantCalls: 3},
		{name: "readyz rejects POST", method: http.MethodPost, host: "redlamp.me", path: "/readyz", wantStatus: http.StatusMethodNotAllowed, wantBody: "method not allowed\n"},
		{name: "non-probe www path still redirects", method: http.MethodGet, host: "www.redlamp.me", path: "/leetcode/login", wantStatus: http.StatusFound, wantLocation: "https://redlamp.me/leetcode/login"},
		{name: "non-probe path reaches app", method: http.MethodGet, host: "redlamp.me", path: "/leetcode/login", wantStatus: http.StatusOK, wantBody: "app"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var calls atomic.Int32
			ready := func(context.Context) error {
				if int(calls.Add(1)) <= tt.failPings {
					return errors.New("dial tcp: connection refused")
				}
				return nil
			}
			app := http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
				_, _ = w.Write([]byte("app"))
			})
			h := newHandler(ready, "https://redlamp.me", app)
			r := httptest.NewRequest(tt.method, "https://"+tt.host+tt.path, nil)
			w := httptest.NewRecorder()
			h.ServeHTTP(w, r)

			if w.Code != tt.wantStatus {
				t.Errorf("status = %d, want %d; body %q", w.Code, tt.wantStatus, w.Body.String())
			}
			if tt.wantLocation != "" {
				if got := w.Header().Get("Location"); got != tt.wantLocation {
					t.Errorf("Location = %q, want %q", got, tt.wantLocation)
				}
			} else if got := w.Body.String(); got != tt.wantBody {
				t.Errorf("body = %q, want %q", got, tt.wantBody)
			}
			if got := calls.Load(); got != tt.wantCalls {
				t.Errorf("ready calls = %d, want %d", got, tt.wantCalls)
			}
		})
	}
}

func TestCloudLogAttr(t *testing.T) {
	tests := []struct {
		name         string
		level        slog.Level
		msg          string
		wantSeverity string
	}{
		{name: "info", level: slog.LevelInfo, msg: "listening", wantSeverity: "INFO"},
		{name: "warn maps to WARNING", level: slog.LevelWarn, msg: "slow db", wantSeverity: "WARNING"},
		{name: "error", level: slog.LevelError, msg: "notebook request failed", wantSeverity: "ERROR"},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			var buf bytes.Buffer
			logger := slog.New(slog.NewJSONHandler(&buf, &slog.HandlerOptions{ReplaceAttr: cloudLogAttr}))
			logger.Log(t.Context(), tt.level, tt.msg)

			var entry map[string]any
			if err := json.Unmarshal(buf.Bytes(), &entry); err != nil {
				t.Fatal(err)
			}
			if entry["severity"] != tt.wantSeverity {
				t.Errorf("severity = %v, want %q", entry["severity"], tt.wantSeverity)
			}
			if entry["message"] != tt.msg {
				t.Errorf("message = %v, want %q", entry["message"], tt.msg)
			}
			if _, ok := entry["level"]; ok {
				t.Errorf("unexpected legacy level field in %v", entry)
			}
			if _, ok := entry["msg"]; ok {
				t.Errorf("unexpected legacy msg field in %v", entry)
			}
		})
	}
}

func TestPingWithRetryStopsOnCancel(t *testing.T) {
	ctx, cancel := context.WithCancel(t.Context())
	var calls atomic.Int32
	err := pingWithRetry(ctx, func(context.Context) error {
		calls.Add(1)
		cancel()
		return errors.New("still starting")
	}, 5, time.Second)
	if err == nil {
		t.Fatal("expected error, got nil")
	}
	if calls.Load() != 1 {
		t.Errorf("calls = %d, want 1", calls.Load())
	}
}
