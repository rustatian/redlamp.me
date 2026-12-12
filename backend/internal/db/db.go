// Package db connects to Cloud SQL PostgreSQL with IAM authentication and manages read-only snapshot transactions.
package db

import (
	"cmp"
	"context"
	"errors"
	"fmt"
	"io"
	"net"
	"time"

	"cloud.google.com/go/cloudsqlconn"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

// defaultMaxConns caps per-instance Cloud SQL connections so 5 Cloud Run instances fit inside db-f1-micro max_connections (25).
const defaultMaxConns int32 = 3

// Config selects a Cloud SQL instance connection name, IAM database user, database name, and optional pool limit.
type Config struct {
	Instance string
	User     string
	Database string
	MaxConns int32
}

func (c Config) validate() error {
	if c.Instance == "" || c.User == "" || c.Database == "" {
		return errors.New("cloud sql instance, user, and database must all be set")
	}
	return nil
}

// Pool wraps pgxpool.Pool together with an optional Cloud SQL connector dialer.
type Pool struct {
	*pgxpool.Pool
	closer io.Closer
}

// Close closes the connection pool and underlying Cloud SQL dialer, if any.
func (p *Pool) Close() error {
	if p == nil {
		return nil
	}
	if p.Pool != nil {
		p.Pool.Close()
	}
	if p.closer != nil {
		return p.closer.Close()
	}
	return nil
}

// Open returns a pool authenticated via Cloud SQL IAM over Private IP.
func Open(ctx context.Context, cfg Config) (*Pool, error) {
	if err := cfg.validate(); err != nil {
		return nil, err
	}
	dialer, err := cloudsqlconn.NewDialer(
		ctx,
		cloudsqlconn.WithIAMAuthN(),
		cloudsqlconn.WithLazyRefresh(),
		cloudsqlconn.WithDefaultDialOptions(cloudsqlconn.WithPrivateIP()),
	)
	if err != nil {
		return nil, fmt.Errorf("cloud sql dialer: %w", err)
	}
	pc, err := poolConfig(cfg, func(ctx context.Context, _, _ string) (net.Conn, error) {
		return dialer.Dial(ctx, cfg.Instance)
	})
	if err != nil {
		_ = dialer.Close()
		return nil, err
	}
	pool, err := pgxpool.NewWithConfig(ctx, pc)
	if err != nil {
		_ = dialer.Close()
		return nil, err
	}
	return &Pool{Pool: pool, closer: dialer}, nil
}

// OpenURL returns a pool for a PostgreSQL connection string with UTC as the default session time zone.
func OpenURL(ctx context.Context, url string) (*Pool, error) {
	pc, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, err
	}
	if pc.ConnConfig.RuntimeParams == nil {
		pc.ConnConfig.RuntimeParams = map[string]string{}
	}
	if _, ok := pc.ConnConfig.RuntimeParams["TimeZone"]; !ok {
		pc.ConnConfig.RuntimeParams["TimeZone"] = "UTC"
	}
	pool, err := pgxpool.NewWithConfig(ctx, pc)
	if err != nil {
		return nil, err
	}
	return &Pool{Pool: pool}, nil
}

func poolConfig(cfg Config, dial func(ctx context.Context, network, addr string) (net.Conn, error)) (*pgxpool.Config, error) {
	if err := cfg.validate(); err != nil {
		return nil, err
	}
	// The Cloud SQL connector wraps TCP in TLS 1.3 and handles server verification, so driver TLS is disabled.
	pc, err := pgxpool.ParseConfig("sslmode=disable")
	if err != nil {
		return nil, err
	}
	pc.MaxConns = cmp.Or(cfg.MaxConns, defaultMaxConns)
	pc.ConnConfig.User = cfg.User
	pc.ConnConfig.Database = cfg.Database
	pc.ConnConfig.Host = "localhost"
	if pc.ConnConfig.RuntimeParams == nil {
		pc.ConnConfig.RuntimeParams = map[string]string{}
	}
	pc.ConnConfig.RuntimeParams["TimeZone"] = "UTC"
	pc.ConnConfig.DialFunc = dial
	// Refresh IAM database auth tokens before Cloud SQL's 60-minute session lifetime expires.
	pc.MaxConnLifetime = 55 * time.Minute
	return pc, nil
}

// TxReadOnly runs fn inside a read-only REPEATABLE READ transaction for multi-query snapshot reads.
func TxReadOnly(ctx context.Context, pool *pgxpool.Pool, fn func(pgx.Tx) error) error {
	return pgx.BeginTxFunc(ctx, pool, pgx.TxOptions{
		IsoLevel:   pgx.RepeatableRead,
		AccessMode: pgx.ReadOnly,
	}, fn)
}
