package db

import (
	"context"
	"errors"
	"net"
	"sync"
	"testing"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"

	"github.com/rustatian/redlamp.me/backend/internal/dbtest"
)

func TestOpenValidation(t *testing.T) {
	tests := []struct {
		name string
		cfg  Config
	}{
		{name: "missing instance", cfg: Config{User: "redlamp-api@redlamp-me.iam", Database: "redlamp"}},
		{name: "missing user", cfg: Config{Instance: "redlamp-me:europe-west4:redlamp", Database: "redlamp"}},
		{name: "missing database", cfg: Config{Instance: "redlamp-me:europe-west4:redlamp", User: "redlamp-api@redlamp-me.iam"}},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			if _, err := Open(t.Context(), tt.cfg); err == nil {
				t.Fatal("Open returned nil error for invalid config")
			}
		})
	}
}

func TestPoolConfig(t *testing.T) {
	dial := func(context.Context, string, string) (net.Conn, error) {
		return nil, errors.New("unused")
	}
	if defaultMaxConns != 3 {
		t.Fatalf("defaultMaxConns = %d, want 3", defaultMaxConns)
	}
	tests := []struct {
		name         string
		maxConns     int32
		wantMaxConns int32
	}{
		{name: "default max conns", maxConns: 0, wantMaxConns: defaultMaxConns},
		{name: "custom max conns", maxConns: 1, wantMaxConns: 1},
	}
	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			pc, err := poolConfig(Config{
				Instance: "redlamp-me:europe-west4:redlamp",
				User:     "redlamp-api@redlamp-me.iam",
				Database: "redlamp",
				MaxConns: tt.maxConns,
			}, dial)
			if err != nil {
				t.Fatal(err)
			}
			if pc.MaxConns != tt.wantMaxConns {
				t.Errorf("MaxConns = %d, want %d", pc.MaxConns, tt.wantMaxConns)
			}
			if pc.MaxConnLifetime != 55*time.Minute {
				t.Errorf("MaxConnLifetime = %v, want 55m", pc.MaxConnLifetime)
			}
			if pc.ConnConfig.User != "redlamp-api@redlamp-me.iam" || pc.ConnConfig.Database != "redlamp" || pc.ConnConfig.Host != "localhost" {
				t.Errorf("conn config = %s@%s/%s", pc.ConnConfig.User, pc.ConnConfig.Host, pc.ConnConfig.Database)
			}
			if pc.ConnConfig.RuntimeParams["TimeZone"] != "UTC" {
				t.Errorf("TimeZone = %q, want UTC", pc.ConnConfig.RuntimeParams["TimeZone"])
			}
			if pc.ConnConfig.TLSConfig != nil {
				t.Error("driver TLS must be nil when using Cloud SQL connector tunnel")
			}
			if pc.ConnConfig.DialFunc == nil {
				t.Error("DialFunc is nil")
			}
		})
	}
}

func TestTxReadOnly(t *testing.T) {
	ctx := t.Context()
	pool := dbtest.New(t)
	if _, err := pool.Exec(ctx, "CREATE TABLE items (id int PRIMARY KEY, v int NOT NULL); INSERT INTO items VALUES (1, 10)"); err != nil {
		t.Fatal(err)
	}

	t.Run("rejects writes in read-only transaction", func(t *testing.T) {
		err := TxReadOnly(ctx, pool, func(tx pgx.Tx) error {
			_, err := tx.Exec(ctx, "INSERT INTO items VALUES (2, 20)")
			return err
		})
		if pgErr, ok := errors.AsType[*pgconn.PgError](err); !ok || pgErr.Code != "25006" {
			t.Errorf("error = %v, want SQLSTATE 25006", err)
		}
	})

	t.Run("keeps one snapshot across queries despite concurrent commit", func(t *testing.T) {
		var first, second int
		var committed sync.WaitGroup
		committed.Add(1)
		err := TxReadOnly(ctx, pool, func(tx pgx.Tx) error {
			if err := tx.QueryRow(ctx, "SELECT v FROM items WHERE id = 1").Scan(&first); err != nil {
				return err
			}
			if _, err := pool.Exec(ctx, "UPDATE items SET v = 99 WHERE id = 1"); err != nil {
				return err
			}
			committed.Done()
			committed.Wait()
			return tx.QueryRow(ctx, "SELECT v FROM items WHERE id = 1").Scan(&second)
		})
		if err != nil {
			t.Fatal(err)
		}
		if first != 10 || second != 10 {
			t.Errorf("snapshot read (%d, %d), want (10, 10)", first, second)
		}
	})
}
