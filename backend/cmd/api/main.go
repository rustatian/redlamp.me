// Command api serves the site and learning notebook over HTTP.
// Without flags it reads PORT, SITE_DIR, CLOUDSQL_*, PUBLIC_ORIGIN, LEETCODE_ACCOUNTS, and VERTEX_* environment variables for Cloud Run.
package main

import (
	"cmp"
	"context"
	"errors"
	"flag"
	"log/slog"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"google.golang.org/genai"

	"github.com/rustatian/redlamp.me/backend/internal/bank"
	"github.com/rustatian/redlamp.me/backend/internal/db"
	"github.com/rustatian/redlamp.me/backend/internal/editorials"
	"github.com/rustatian/redlamp.me/backend/internal/notebook"
	"github.com/rustatian/redlamp.me/backend/internal/poleno"
	"github.com/rustatian/redlamp.me/backend/internal/sets/content"
	"github.com/rustatian/redlamp.me/backend/internal/site"
)

type options struct {
	listenAddr string
	dbURL      string
	assetsDir  string
}

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stderr, &slog.HandlerOptions{ReplaceAttr: cloudLogAttr})))

	listen := flag.String("listen", "", "HTTP listen address, overriding PORT (default :8080)")
	dbURL := flag.String("database-url", "", "PostgreSQL connection string, instead of Cloud SQL IAM auth")
	assets := flag.String("assets", "", "folder of the built site, overriding SITE_DIR")
	flag.Parse()

	opts := options{
		listenAddr: cmp.Or(*listen, ":"+cmp.Or(os.Getenv("PORT"), "8080")),
		dbURL:      cmp.Or(*dbURL, os.Getenv("DATABASE_URL")),
		assetsDir:  cmp.Or(*assets, os.Getenv("SITE_DIR")),
	}
	if err := run(opts); err != nil {
		slog.Error("server stopped with error", "err", err)
		os.Exit(1)
	}
}

func run(opts options) error {
	ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer stop()

	pool, err := openDatabase(ctx, opts.dbURL)
	if err != nil {
		return err
	}
	defer func() { _ = pool.Close() }()

	if err := pingWithRetry(ctx, pool.Ping, 5, 200*time.Millisecond); err != nil {
		return err
	}

	var files http.Handler
	if opts.assetsDir != "" {
		static, err := site.StaticHandler(opts.assetsDir)
		if err != nil {
			return err
		}
		defer func() { _ = static.Close() }()
		files = static
	}

	var speech notebook.Transcriber
	ai := vertexClient(ctx)
	if ai != nil {
		speech = notebook.NewVertexTranscriber(ai)
	}

	problems, err := bank.Load()
	if err != nil {
		return err
	}

	tours, err := poleno.Load()
	if err != nil {
		return err
	}

	publicOrigin := os.Getenv("PUBLIC_ORIGIN")
	srv, err := notebook.New(notebook.Config{
		DB:           pool.Pool,
		Assets:       files,
		PublicOrigin: publicOrigin,
		Accounts:     os.Getenv("LEETCODE_ACCOUNTS"),
		LeetCode:     notebook.GraphQL{URL: "https://leetcode.com/graphql"},
		Sets:         content.Sets,
		References:   content.References,
		Generators:   content.Generators,
		Bank:         problems,
		Poleno:       tours,
		Editorial:    editorials.Lookup,
		Tutor:        ai,
		Transcriber:  speech,
	})
	if err != nil {
		return err
	}

	ln, err := net.Listen("tcp", opts.listenAddr)
	if err != nil {
		return err
	}

	httpServer := &http.Server{
		Handler:           newHandler(pool.Ping, publicOrigin, srv),
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       60 * time.Second,
		IdleTimeout:       120 * time.Second,
	}

	errCh := make(chan error, 1)
	go func() {
		errCh <- httpServer.Serve(ln)
	}()
	slog.Info("listening", "addr", ln.Addr().String())

	select {
	case err := <-errCh:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	case <-ctx.Done():
		slog.Info("shutting down")
		shutCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		defer cancel()
		shutErr := httpServer.Shutdown(shutCtx)
		if shutErr != nil {
			_ = httpServer.Close()
		}
		serveErr := <-errCh
		if errors.Is(serveErr, http.ErrServerClosed) {
			serveErr = nil
		}
		return errors.Join(shutErr, serveErr)
	}
}

func openDatabase(ctx context.Context, dbURL string) (*db.Pool, error) {
	if dbURL != "" {
		return db.OpenURL(ctx, dbURL)
	}
	return db.Open(ctx, db.Config{
		Instance: os.Getenv("CLOUDSQL_INSTANCE"),
		User:     os.Getenv("CLOUDSQL_USER"),
		Database: cmp.Or(os.Getenv("CLOUDSQL_DATABASE"), "postgres"),
		MaxConns: 3,
	})
}

// cloudLogAttr maps slog level and message keys to Google Cloud Logging structured JSON fields.
func cloudLogAttr(groups []string, a slog.Attr) slog.Attr {
	if len(groups) > 0 {
		return a
	}
	switch a.Key {
	case slog.LevelKey:
		a.Key = "severity"
		if level, ok := a.Value.Any().(slog.Level); ok && level == slog.LevelWarn {
			a.Value = slog.StringValue("WARNING")
		}
	case slog.MessageKey:
		a.Key = "message"
	}
	return a
}

// pingWithRetry probes the database with exponential backoff so transient Direct VPC Egress cold starts recover.
func pingWithRetry(ctx context.Context, ping func(context.Context) error, attempts int, delay time.Duration) error {
	var err error
	for i := range attempts {
		err = ping(ctx)
		if err == nil || i == attempts-1 {
			return err
		}
		timer := time.NewTimer(delay)
		select {
		case <-ctx.Done():
			timer.Stop()
			return err
		case <-timer.C:
		}
		delay *= 2
	}
	return err
}

// newHandler serves Cloud Run liveness and readiness probes before canonical host redirects.
func newHandler(ready func(context.Context) error, publicOrigin string, app http.Handler) http.Handler {
	redirected := site.RedirectWWW(publicOrigin, app)
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		switch r.URL.Path {
		case "/live":
			if r.Method != http.MethodGet && r.Method != http.MethodHead {
				w.Header().Set("Allow", "GET, HEAD")
				writeProbe(w, r, http.StatusMethodNotAllowed, "method not allowed\n")
				return
			}
			writeProbe(w, r, http.StatusOK, "ok\n")
		case "/ready":
			if r.Method != http.MethodGet && r.Method != http.MethodHead {
				w.Header().Set("Allow", "GET, HEAD")
				writeProbe(w, r, http.StatusMethodNotAllowed, "method not allowed\n")
				return
			}
			probeCtx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
			defer cancel()
			if err := pingWithRetry(probeCtx, ready, 3, 100*time.Millisecond); err != nil {
				slog.Error("readiness check failed", "err", err)
				writeProbe(w, r, http.StatusServiceUnavailable, "unavailable\n")
				return
			}
			writeProbe(w, r, http.StatusOK, "ok\n")
		default:
			redirected.ServeHTTP(w, r)
		}
	})
}

func writeProbe(w http.ResponseWriter, r *http.Request, status int, body string) {
	w.Header().Set("Content-Type", "text/plain; charset=utf-8")
	w.Header().Set("Cache-Control", "no-store")
	w.WriteHeader(status)
	if r.Method != http.MethodHead {
		_, _ = w.Write([]byte(body))
	}
}

// vertexClient returns a Vertex AI client using Application Default Credentials when VERTEX_PROJECT is set.
func vertexClient(ctx context.Context) *genai.Client {
	project := os.Getenv("VERTEX_PROJECT")
	if project == "" {
		return nil
	}
	location := cmp.Or(os.Getenv("VERTEX_LOCATION"), "eu")
	client, err := genai.NewClient(ctx, &genai.ClientConfig{
		Backend:  genai.BackendVertexAI,
		Project:  project,
		Location: location,
	})
	if err != nil {
		slog.Warn("vertex ai client unavailable", "err", err)
		return nil
	}
	return client
}
