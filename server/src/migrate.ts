import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { escapeIdentifier } from 'pg';
import { openCloudSql, openDatabaseUrl, type ManagedDbPool } from './db.ts';

/**
 * Return true when role matches PostgreSQL and Cloud SQL IAM principal syntax
 * (`^[a-z0-9][a-z0-9._@-]{0,62}$`) without regular expressions.
 */
export function isValidAppRole(role: string): boolean {
	if (role.length === 0 || role.length > 63) return false;
	for (let i = 0; i < role.length; i++) {
		const code = role.charCodeAt(i);
		const lower = code >= 97 && code <= 122;
		const digit = code >= 48 && code <= 57;
		if (i === 0) {
			if (!lower && !digit) return false;
		} else {
			const punctuation = code === 46 || code === 95 || code === 64 || code === 45;
			if (!lower && !digit && !punctuation) return false;
		}
	}
	return true;
}

/**
 * Apply sorted *.sql migration files from migrationsDir inside per-file atomic transactions,
 * coordinated by a schema-scoped PostgreSQL advisory lock and recorded in schema_migrations.
 */
export async function applyMigrations(pool: ManagedDbPool, migrationsDir: string): Promise<string[]> {
	const files = readdirSync(migrationsDir)
		.filter(name => name.endsWith('.sql'))
		.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

	return pool.withClient(async (client, markDirty) => {
		await client.query("SELECT pg_advisory_lock(hashtextextended(current_schema() || ':migrate', 0))");
		try {
			await client.query(
				'CREATE TABLE IF NOT EXISTS schema_migrations (version text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())',
			);
			const existing = await client.query<{ version: string }>('SELECT version FROM schema_migrations');
			const done = new Set(existing.rows.map(row => row.version));

			const applied: string[] = [];
			for (const name of files) {
				const version = name.slice(0, -'.sql'.length);
				if (done.has(version)) continue;
				const sql = readFileSync(path.join(migrationsDir, name), 'utf8');
				try {
					await client.query('BEGIN');
					await client.query(sql);
					await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
					await client.query('COMMIT');
				} catch (err) {
					try {
						await client.query('ROLLBACK');
					} catch {
						// Destroy the backend connection when ROLLBACK fails so an aborted session never returns to the pool.
						markDirty();
					}
					const msg = err instanceof Error ? err.message : String(err);
					throw new Error(`${name}: ${msg}`, { cause: err });
				}
				applied.push(version);
			}
			return applied;
		} finally {
			try {
				await client.query("SELECT pg_advisory_unlock(hashtextextended(current_schema() || ':migrate', 0))");
			} catch {
				// Destroy the backend connection when unlock fails so closing the socket releases the session lock.
				markDirty();
			}
		}
	});
}

/**
 * Grant DML-only privileges in the current schema to role and revoke access to schema_migrations.
 */
export async function grantAppRole(pool: ManagedDbPool, role: string): Promise<void> {
	if (!isValidAppRole(role)) {
		throw new Error(`invalid PostgreSQL role name ${JSON.stringify(role)}`);
	}
	const roleCheck = await pool.query<{ exists: boolean }>(
		'SELECT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = $1) AS exists',
		[role],
	);
	if (!roleCheck.rows[0]?.exists) {
		throw new Error(`role ${JSON.stringify(role)} does not exist`);
	}
	const schemaRow = await pool.query<{ schema: string }>('SELECT current_schema() AS schema');
	const schema = schemaRow.rows[0]?.schema;
	if (!schema) {
		throw new Error('current_schema() returned no schema');
	}
	const schemaIdent = escapeIdentifier(schema);
	const roleIdent = escapeIdentifier(role);
	const migrationsIdent = `${schemaIdent}.${escapeIdentifier('schema_migrations')}`;

	const statements = [
		`GRANT USAGE ON SCHEMA ${schemaIdent} TO ${roleIdent}`,
		`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA ${schemaIdent} TO ${roleIdent}`,
		`ALTER DEFAULT PRIVILEGES IN SCHEMA ${schemaIdent} GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${roleIdent}`,
		`REVOKE ALL ON TABLE ${migrationsIdent} FROM ${roleIdent}`,
	];

	await pool.tx(async client => {
		for (const stmt of statements) {
			try {
				await client.query(stmt);
			} catch (err) {
				const msg = err instanceof Error ? err.message : String(err);
				throw new Error(`${stmt}: ${msg}`, { cause: err });
			}
		}
	});
}

export function resolveMigrationsDir(explicit?: string): string {
	const candidates = [
		explicit,
		process.env.MIGRATIONS_DIR,
		path.resolve(import.meta.dirname, 'migrations'),
		path.resolve(import.meta.dirname, '..', 'migrations'),
		path.resolve(process.cwd(), 'server', 'migrations'),
	];
	for (const candidate of candidates) {
		if (candidate && existsSync(candidate)) return candidate;
	}
	throw new Error('migrations directory not found');
}

interface CliFlags {
	databaseUrl: string;
	instance: string;
	user: string;
	database: string;
	appRole: string;
	migrationsDir: string;
}

function parseMigrateArgs(argv: readonly string[]): CliFlags {
	const flags: CliFlags = {
		databaseUrl: '',
		instance: '',
		user: '',
		database: '',
		appRole: '',
		migrationsDir: '',
	};
	for (let i = 0; i < argv.length; i++) {
		let arg = argv[i];
		if (!arg.startsWith('-')) {
			throw new Error(`unexpected argument: ${arg}`);
		}
		while (arg.startsWith('-')) arg = arg.slice(1);
		let name = arg;
		let value: string | undefined;
		const eq = arg.indexOf('=');
		if (eq >= 0) {
			name = arg.slice(0, eq);
			value = arg.slice(eq + 1);
		} else {
			value = argv[++i];
			if (value === undefined) {
				throw new Error(`missing value for --${name}`);
			}
		}
		if (name === 'database-url') flags.databaseUrl = value;
		else if (name === 'instance') flags.instance = value;
		else if (name === 'user') flags.user = value;
		else if (name === 'database') flags.database = value;
		else if (name === 'app-role') flags.appRole = value;
		else if (name === 'migrations') flags.migrationsDir = value;
		else throw new Error(`unknown flag --${name}`);
	}
	return flags;
}

async function runCli(): Promise<void> {
	const flags = parseMigrateArgs(process.argv.slice(2));
	const dbUrl = flags.databaseUrl || process.env.DATABASE_URL || '';
	const instance = flags.instance || process.env.CLOUDSQL_INSTANCE || '';
	const user = flags.user || process.env.CLOUDSQL_USER || '';
	const database = flags.database || process.env.CLOUDSQL_DATABASE || 'postgres';
	const appRole = flags.appRole || process.env.CLOUDSQL_APP_ROLE || '';

	if ((dbUrl === '') === (instance === '')) {
		throw new Error('set either --database-url/DATABASE_URL or --instance/CLOUDSQL_INSTANCE');
	}

	const pool = dbUrl
		? openDatabaseUrl(dbUrl, { max: 1 })
		: await openCloudSql({ instance, user, database, max: 1 });
	try {
		const migrationsDir = resolveMigrationsDir(flags.migrationsDir || undefined);
		const applied = await applyMigrations(pool, migrationsDir);
		for (const version of applied) {
			console.log('applied', version);
		}
		if (appRole) {
			await grantAppRole(pool, appRole);
			console.log('role ready', appRole);
		}
	} finally {
		await pool.close();
	}
}

const isEntrypoint = process.argv[1] !== undefined && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntrypoint) {
	runCli().catch(err => {
		console.error(err instanceof Error ? err.message : String(err));
		process.exit(1);
	});
}
