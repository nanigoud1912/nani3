import pg from 'pg';
import { config } from '../config.js';

const { Pool } = pg;

export const pool = new Pool({
  connectionString: config.databaseUrl,
  ssl: { rejectUnauthorized: false }, // Supabase requires SSL
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});

export async function runQuery(text, params = []) {
  const start = Date.now();
  const client = await pool.connect();
  try {
    const result = await client.query(text, params);
    const durationMs = Date.now() - start;
    if (durationMs > 200) {
      console.log(`Slow query (${durationMs}ms):`, text);
    }
    return result;
  } finally {
    client.release();
  }
}