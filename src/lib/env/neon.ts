import "server-only";
import { z } from "zod";

const postgresUrlSchema = z.string().url().refine((value) => {
  const parsed = new URL(value);
  return parsed.protocol === "postgres:" || parsed.protocol === "postgresql:";
}, "Expected a Postgres connection string");

const neonEnvSchema = z.object({
  NEON_AUTH_BASE_URL: z.string().url(),
  NEON_AUTH_COOKIE_SECRET: z.string().min(32),
  DATABASE_URL: postgresUrlSchema,
  DATABASE_URL_UNPOOLED: postgresUrlSchema
}).strict();

export type NeonEnv = z.infer<typeof neonEnvSchema>;

let neonEnvCache: NeonEnv | undefined;

export function getNeonEnv(): NeonEnv {
  if (!neonEnvCache) {
    neonEnvCache = neonEnvSchema.parse({
      NEON_AUTH_BASE_URL: process.env.NEON_AUTH_BASE_URL,
      NEON_AUTH_COOKIE_SECRET: process.env.NEON_AUTH_COOKIE_SECRET,
      DATABASE_URL: process.env.DATABASE_URL,
      DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED
    });
  }
  return neonEnvCache;
}
