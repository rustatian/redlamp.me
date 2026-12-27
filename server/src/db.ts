import { AuthTypes, Connector, IpAddressTypes } from '@google-cloud/cloud-sql-connector';
import { Pool, types, type CustomTypesConfig, type PoolClient, type QueryResult, type QueryResultRow } from 'pg';
import type { DbPool } from './context.ts';

const DATE_OID = 1082;
const INT8_OID = 20;

export interface ManagedDbPool extends DbPool {
	withClient<T>(fn: (client: PoolClient, markDirty: () => void) => Promise<T>): Promise<T>;
}

/**
 * Custom pg type parsers that keep PostgreSQL DATE values as exact YYYY-MM-DD strings
 * (avoiding local timezone shifts) and parse INT8/BIGINT columns into safe JS numbers.
 */
export function createPgTypes(): CustomTypesConfig {
	return {
		getTypeParser(oid: number, format?: 'text' | 'binary') {
			if (format !== 'binary') {
				if (oid === DATE_OID) {
					return ((val: string) => val) as ReturnType<typeof types.getTypeParser>;
				}
				if (oid === INT8_OID) {
					return ((val: string) => Number(val)) as ReturnType<typeof types.getTypeParser>;
				}
			}
			return types.getTypeParser(oid, format);
		},
	};
}

export function wrapPool(pool: Pool, onClose?: () => void): ManagedDbPool {
	// Prevent idle client disconnects from becoming unhandled EventEmitter errors.
	pool.on('error', err => {
		console.error(
			JSON.stringify({
				severity: 'ERROR',
				message: 'postgres pool idle client error',
				err: err instanceof Error ? err.message : String(err),
			}),
		);
	});

	const runTx = async <T>(beginSql: string, fn: (client: PoolClient) => Promise<T>): Promise<T> => {
		const client = await pool.connect();
		let destroyClient = false;
		try {
			await client.query(beginSql);
			const result = await fn(client);
			await client.query('COMMIT');
			return result;
		} catch (err) {
			try {
				await client.query('ROLLBACK');
			} catch {
				// Destroy the backend connection when ROLLBACK fails so an aborted transaction never returns to the pool.
				destroyClient = true;
			}
			throw err;
		} finally {
			client.release(destroyClient ? true : undefined);
		}
	};

	return {
		query<T extends QueryResultRow = QueryResultRow>(text: string, values?: unknown[]): Promise<QueryResult<T>> {
			return pool.query<T>(text, values);
		},
		tx<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
			return runTx('BEGIN', fn);
		},
		txReadOnly<T>(fn: (client: PoolClient) => Promise<T>): Promise<T> {
			return runTx('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY', fn);
		},
		async withClient<T>(fn: (client: PoolClient, markDirty: () => void) => Promise<T>): Promise<T> {
			const client = await pool.connect();
			let dirty = false;
			try {
				return await fn(client, () => {
					dirty = true;
				});
			} finally {
				client.release(dirty ? true : undefined);
			}
		},
		async ping(): Promise<void> {
			await pool.query('SELECT 1');
		},
		async close(): Promise<void> {
			try {
				await pool.end();
			} finally {
				onClose?.();
			}
		},
	};
}

export interface OpenCloudSqlOptions {
	instance: string;
	user: string;
	database?: string;
	max?: number;
}

function normalizeConnectionOptions(connectionString: string): { connectionString: string; options?: string } {
	let parsed: URL;
	try {
		parsed = new URL(connectionString);
	} catch {
		return { connectionString };
	}
	const searchPath = parsed.searchParams.get('search_path');
	if (!searchPath) {
		return { connectionString };
	}
	parsed.searchParams.delete('search_path');
	const existingOptions = parsed.searchParams.get('options');
	parsed.searchParams.delete('options');
	const searchPathOpt = `-c search_path=${searchPath}`;
	const mergedOptions = existingOptions ? `${existingOptions} ${searchPathOpt}` : searchPathOpt;
	return { connectionString: parsed.toString(), options: mergedOptions };
}

/** Open a PostgreSQL pool from a direct connection string (local dev, CI, and tests). */
export function openDatabaseUrl(connectionString: string, opts: { max?: number } = {}): ManagedDbPool {
	const normalized = normalizeConnectionOptions(connectionString);
	const pool = new Pool({
		connectionString: normalized.connectionString,
		...(normalized.options ? { options: normalized.options } : {}),
		max: opts.max ?? 5,
		types: createPgTypes(),
	});
	return wrapPool(pool);
}

/**
 * Open a PostgreSQL pool through Cloud SQL Node.js Connector using IAM auth over private IP.
 * maxLifetimeSeconds: 3000 recycles connections before the 1-hour IAM token expiry.
 */
export async function openCloudSql(opts: OpenCloudSqlOptions): Promise<ManagedDbPool> {
	if (!opts.instance) {
		throw new Error('CLOUDSQL_INSTANCE is required for Cloud SQL IAM connection');
	}
	if (!opts.user) {
		throw new Error('CLOUDSQL_USER is required for Cloud SQL IAM connection');
	}
	const connector = new Connector();
	try {
		const clientOpts = await connector.getOptions({
			instanceConnectionName: opts.instance,
			authType: AuthTypes.IAM,
			ipType: IpAddressTypes.PRIVATE,
		});
		const pool = new Pool({
			...clientOpts,
			user: opts.user,
			database: opts.database || 'postgres',
			max: opts.max ?? 3,
			maxLifetimeSeconds: 3000,
			types: createPgTypes(),
		});
		return wrapPool(pool, () => {
			connector.close();
		});
	} catch (err) {
		connector.close();
		throw err;
	}
}
