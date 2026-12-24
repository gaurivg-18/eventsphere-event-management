import pg from 'pg';
import { env } from '../config/env.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.databaseSsl ? { rejectUnauthorized: false } : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

// An idle client can drop out of the pool. Log it and keep the pool alive.
pool.on('error', (error) => {
  console.error('[EventSphere API] PostgreSQL pool error:', error.message);
});

// Always call this with $1, $2 ... placeholders. Never join user input into SQL.
export function query(text, params) {
  return pool.query(text, params);
}

export async function withTransaction(work) {
  const client = await pool.connect();

  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // The connection is already broken. The original error is more useful.
    }
    throw error;
  } finally {
    client.release();
  }
}

export function closePool() {
  return pool.end();
}
