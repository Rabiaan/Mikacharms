import "server-only";
import { Pool, type PoolClient, type QueryResult, type QueryResultRow } from "pg";
import { getNeonEnv } from "@/lib/env/neon";

const env = getNeonEnv();

const globalForDb = globalThis as unknown as { neonPool?: Pool };

const pool = globalForDb.neonPool ?? new Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  ssl: { rejectUnauthorized: true }
});

if (process.env.NODE_ENV !== "production") {
  globalForDb.neonPool = pool;
}

async function beginAppSession(client: PoolClient, userId: string | null): Promise<void> {
  await client.query("begin");
  await client.query("set local role mk_app");
  await client.query("select set_config('app.user_id', $1, true)", [userId ?? ""]);
  await client.query("select set_config('app.privileged', 'off', true)");
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params: readonly unknown[] = [],
  userId: string | null = null
): Promise<QueryResult<T>> {
  const client = await pool.connect();
  try {
    await beginAppSession(client, userId);
    const result = await client.query<T>(text, params as unknown[]);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function withTransaction<T>(
  fn: (client: PoolClient) => Promise<T>,
  userId: string | null = null
): Promise<T> {
  const client = await pool.connect();
  try {
    await beginAppSession(client, userId);
    const result = await fn(client);
    await client.query("commit");
    return result;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}
