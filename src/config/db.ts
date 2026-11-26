import { Pool } from 'pg';
import { env } from './env';

const isLocalDatabase =
  env.databaseUrl.includes('localhost') || env.databaseUrl.includes('127.0.0.1');

/**
 * One pool for the whole process. Clients are borrowed per query and
 * returned straight away, so concurrent requests reuse a handful of
 * TCP/TLS connections instead of opening a new one every time.
 */
export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: isLocalDatabase ? false : { rejectUnauthorized: true },
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

// A client can drop while sitting idle (network blip, provider restart).
// Without this listener that surfaces as an unhandled error and kills the process.
pool.on('error', (error: Error) => {
  console.error('Unexpected error on an idle database client:', error.message);
});

/** Verified once during start-up so a bad DATABASE_URL fails loudly. */
export const connectDatabase = async (): Promise<void> => {
  const client = await pool.connect();

  try {
    await client.query('SELECT 1');
  } finally {
    client.release();
  }
};
