import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { config } from "dotenv";
import { Client } from "pg";
import { z } from "zod";

config({ path: ".env.local" });

const envSchema = z.object({
  DATABASE_URL_UNPOOLED: z.string().url()
}).strict();

async function main() {
  const env = envSchema.parse({
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED
  });
  const migrationDir = path.join(process.cwd(), "neon", "migrations");
  const files = readdirSync(migrationDir)
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const client = new Client({
    connectionString: env.DATABASE_URL_UNPOOLED,
    ssl: { rejectUnauthorized: true }
  });

  await client.connect();
  try {
    await client.query(
      "create table if not exists public.neon_migrations (filename text primary key, applied_at timestamptz not null default now())"
    );

    for (const file of files) {
      const existing = await client.query(
        "select 1 from public.neon_migrations where filename = $1",
        [file]
      );
      if (existing.rowCount) {
        console.log(`Skipped neon/migrations/${file}`);
        continue;
      }

      if (file === "0001_core.sql") {
        await client.query(
          "insert into public.neon_migrations (filename) values ($1)",
          [file]
        );
        console.log(`Marked neon/migrations/${file}`);
        continue;
      }

      const sql = readFileSync(path.join(migrationDir, file), "utf8");
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query(
          "insert into public.neon_migrations (filename) values ($1)",
          [file]
        );
        await client.query("commit");
        console.log(`Applied neon/migrations/${file}`);
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
    }
  } finally {
    await client.end();
  }
}

void main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown migration failure";
  console.error("Neon migration failed:", message);
  process.exitCode = 1;
});
