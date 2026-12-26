package site

import (
	"crypto/sha256"
	"encoding/base64"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"path"
	"strconv"
	"strings"
	"sync"
)

// ContentSecurityPolicy returns the strict Content-Security-Policy header for public site pages and tools.
// Its inline script hash is computed from InlineThemeScript so templates and response headers stay aligned.
var ContentSecurityPolicy = sync.OnceValue(func() string {
	sum := sha256.Sum256([]byte(InlineThemeScript))
	hash := base64.StdEncoding.EncodeToString(sum[:])
	return "default-src 'self'; script-src 'self' 'sha256-" + hash + "'; img-src 'self' data:; media-src 'self' blob:; font-src 'self'; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-src 'self'; frame-ancestors 'self'; style-src 'self'"
})

// RedirectWWW redirects requests for the www subdomain of publicOrigin to the canonical origin.
func RedirectWWW(publicOrigin string, next http.Handler) http.Handler {
	origin := strings.TrimRight(strings.TrimSpace(publicOrigin), "/")
	u, err := url.Parse(origin)
	if err != nil || (u.Scheme != "https" && u.Scheme != "http") {
		return next
	}
	host := u.Hostname()
	if host == "" || strings.EqualFold(host, "localhost") || net.ParseIP(host) != nil || strings.HasPrefix(strings.ToLower(host), "www.") {
		return next
	}
	wwwHost := "www." + host
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		reqHost := r.Host
		if h, _, err := net.SplitHostPort(reqHost); err == nil {
			reqHost = h
		}
		reqHost = strings.TrimSuffix(reqHost, ".")
		if !strings.EqualFold(reqHost, wwwHost) {
			next.ServeHTTP(w, r)
			return
		}
		targetURI := r.URL.RequestURI()
		if strings.HasPrefix(targetURI, "?") {
			targetURI = "/" + targetURI
		} else if !strings.HasPrefix(targetURI, "/") {
			targetURI = "/"
		}
		http.Redirect(w, r, origin+targetURI, http.StatusFound)
	})
}

// StaticFiles serves the generated static site with clean URLs, custom 404 responses, and security headers.
type StaticFiles struct {
	root         *os.Root
	notFoundBody []byte
	hasNotFound  bool
}

// StaticHandler opens dir with os.OpenRoot to serve the built static site.
func StaticHandler(dir string) (*StaticFiles, error) {
	root, err := os.OpenRoot(dir)
	if err != nil {
		return nil, err
	}
	s := &StaticFiles{root: root}
	if f, _, ok := s.openRegular("404.html"); ok {
		body, readErr := io.ReadAll(f)
		_ = f.Close()
		if readErr == nil {
			s.notFoundBody = body
			s.hasNotFound = true
		}
	}
	return s, nil
}

// Close closes the underlying directory root.
func (s *StaticFiles) Close() error {
	return s.root.Close()
}

// ServeHTTP handles static site pages, assets, and custom 404 responses for GET and HEAD requests.
func (s *StaticFiles) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	if r.Method != http.MethodGet && r.Method != http.MethodHead {
		w.Header().Set("Allow", "GET, HEAD")
		http.Error(w, http.StatusText(http.StatusMethodNotAllowed), http.StatusMethodNotAllowed)
		return
	}

	hasTrailingSlash := strings.HasSuffix(r.URL.Path, "/")
	cleaned := path.Clean("/" + r.URL.Path)
	rel := strings.TrimPrefix(cleaned, "/")
	switch {
	case rel == "":
		rel = "index.html"
	case hasTrailingSlash:
		rel += "/index.html"
	case path.Ext(rel) == "":
		rel += ".html"
	}

	f, info, ok := s.openRegular(rel)
	if !ok {
		s.serveNotFound(w, r)
		return
	}
	defer func() { _ = f.Close() }()

	var assetCache string
	switch {
	case strings.HasPrefix(cleaned, "/assets/"):
		assetCache = "public, max-age=31536000, immutable"
	case strings.HasPrefix(cleaned, "/leetcode/assets/"):
		assetCache = "public, max-age=0, must-revalidate"
	case strings.HasPrefix(cleaned, "/music/"):
		assetCache = "public, max-age=86400"
	}
	if assetCache != "" {
		setAssetHeaders(w.Header(), assetCache)
		if strings.EqualFold(path.Ext(rel), ".svg") {
			setSVGSecurityHeaders(w.Header())
		}
	} else {
		setSiteSecurityHeaders(w.Header())
	}
	http.ServeContent(w, r, rel, info.ModTime(), f)
}

func (s *StaticFiles) openRegular(rel string) (*os.File, os.FileInfo, bool) {
	f, err := s.root.Open(rel)
	if err != nil {
		return nil, nil, false
	}
	info, err := f.Stat()
	if err != nil || !info.Mode().IsRegular() {
		_ = f.Close()
		return nil, nil, false
	}
	return f, info, true
}

func (s *StaticFiles) serveNotFound(w http.ResponseWriter, r *http.Request) {
	setSiteSecurityHeaders(w.Header())
	if !s.hasNotFound {
		if r.Method == http.MethodHead {
			w.Header().Set("Content-Type", "text/plain; charset=utf-8")
			w.WriteHeader(http.StatusNotFound)
			return
		}
		http.NotFound(w, r)
		return
	}

	w.Header().Set("Content-Type", "text/html; charset=utf-8")
	w.Header().Set("Content-Length", strconv.Itoa(len(s.notFoundBody)))
	w.WriteHeader(http.StatusNotFound)
	if r.Method == http.MethodHead {
		return
	}
	_, _ = w.Write(s.notFoundBody)
}

func setAssetHeaders(h http.Header, cacheControl string) {
	h.Set("Cache-Control", cacheControl)
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("Cross-Origin-Resource-Policy", "same-origin")
}

func setSVGSecurityHeaders(h http.Header) {
	h.Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload")
	h.Set("Content-Security-Policy", ContentSecurityPolicy())
}

func setSiteSecurityHeaders(h http.Header) {
	h.Set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload")
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("X-Frame-Options", "SAMEORIGIN")
	h.Set("Referrer-Policy", "strict-origin-when-cross-origin")
	h.Set("Content-Security-Policy", ContentSecurityPolicy())
	h.Set("Cache-Control", "public, max-age=0, must-revalidate")
	h.Set("Permissions-Policy", "geolocation=(), microphone=(self), camera=()")
	h.Set("Cross-Origin-Opener-Policy", "same-origin")
	h.Set("Cross-Origin-Resource-Policy", "same-origin")
}
