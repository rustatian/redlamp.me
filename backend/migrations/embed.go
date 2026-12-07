// Package migrations embeds the SQL migration files applied in filename order.
package migrations

import "embed"

// FS holds the migration files.
//
//go:embed *.sql
var FS embed.FS
