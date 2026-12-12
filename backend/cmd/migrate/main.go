// Command migrate applies the SQL migrations to Cloud SQL PostgreSQL (via IAM auth) or a PostgreSQL URL.
// With -app-role or CLOUDSQL_APP_ROLE it also grants DML privileges to the API role and revokes schema_migrations access.
package main

import (
	"cmp"
	"context"
	"errors"
	"flag"
	"fmt"
	"log"
	"os"

	"github.com/rustatian/redlamp.me/backend/internal/db"
	"github.com/rustatian/redlamp.me/backend/migrations"
)

func main() {
	if err := run(); err != nil {
		log.Fatal(err)
	}
}

func run() error {
	urlFlag := flag.String("database-url", "", "PostgreSQL connection string (or set DATABASE_URL)")
	instanceFlag := flag.String("instance", "", "Cloud SQL instance connection name (or set CLOUDSQL_INSTANCE)")
	userFlag := flag.String("user", "", "Cloud SQL IAM database user (or set CLOUDSQL_USER)")
	databaseFlag := flag.String("database", "", "Cloud SQL database name (or set CLOUDSQL_DATABASE)")
	appRoleFlag := flag.String("app-role", "", "PostgreSQL role to grant DML privileges (or set CLOUDSQL_APP_ROLE)")
	flag.Parse()

	dbURL := cmp.Or(*urlFlag, os.Getenv("DATABASE_URL"))
	instance := cmp.Or(*instanceFlag, os.Getenv("CLOUDSQL_INSTANCE"))
	user := cmp.Or(*userFlag, os.Getenv("CLOUDSQL_USER"))
	database := cmp.Or(*databaseFlag, os.Getenv("CLOUDSQL_DATABASE"), "postgres")
	appRole := cmp.Or(*appRoleFlag, os.Getenv("CLOUDSQL_APP_ROLE"))

	if (dbURL == "") == (instance == "") {
		return errors.New("set either -database-url/DATABASE_URL or -instance/CLOUDSQL_INSTANCE")
	}

	ctx := context.Background()
	var pool *db.Pool
	var err error
	if dbURL != "" {
		pool, err = db.OpenURL(ctx, dbURL)
	} else {
		pool, err = db.Open(ctx, db.Config{Instance: instance, User: user, Database: database, MaxConns: 1})
	}
	if err != nil {
		return err
	}
	defer func() { _ = pool.Close() }()

	applied, err := db.Migrate(ctx, pool.Pool, migrations.FS)
	for _, v := range applied {
		fmt.Println("applied", v)
	}
	if err != nil {
		return err
	}
	if appRole != "" {
		if err := db.GrantAppRole(ctx, pool.Pool, appRole); err != nil {
			return err
		}
		fmt.Println("role ready", appRole)
	}
	return nil
}
