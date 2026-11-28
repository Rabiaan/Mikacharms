import "server-only";
import { z } from "zod";
import { getPublicEnv, type PublicEnv } from "@/lib/env/public";

const serverEnvSchema = z.object({
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),
  CART_SESSION_SECRET: z.string().min(32)
}).strict();

const seedEnvSchema = serverEnvSchema
  .extend({
    SEED_ADMIN_EMAIL: z.union([z.literal(""), z.string().email()]),
    SEED_ADMIN_PASSWORD: z.string()
  })
  .superRefine((env, ctx) => {
    const hasEmail = env.SEED_ADMIN_EMAIL.length > 0;
    const hasPassword = env.SEED_ADMIN_PASSWORD.length > 0;
    const blocked = new Set([
      "changeme",
      "change_me",
      "change_me_strong_password",
      "password",
      "password123",
      "admin",
      "admin123",
      "letmein"
    ]);

    if (hasEmail !== hasPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [hasEmail ? "SEED_ADMIN_PASSWORD" : "SEED_ADMIN_EMAIL"],
        message: "Set both SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD, or leave both empty"
      });
    }

    if (hasPassword && env.SEED_ADMIN_PASSWORD.length < 12) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SEED_ADMIN_PASSWORD"],
        message: "SEED_ADMIN_PASSWORD must be at least 12 characters"
      });
    }

    if (hasPassword && blocked.has(env.SEED_ADMIN_PASSWORD.trim().toLowerCase())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["SEED_ADMIN_PASSWORD"],
        message: "SEED_ADMIN_PASSWORD is a known placeholder"
      });
    }
  });

export type ServerEnv = PublicEnv & z.infer<typeof serverEnvSchema>;
export type SeedEnv = ServerEnv & {
  SEED_ADMIN_EMAIL: string;
  SEED_ADMIN_PASSWORD: string;
};

let serverEnvCache: ServerEnv | undefined;
let seedEnvCache: SeedEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (!serverEnvCache) {
    serverEnvCache = {
      ...getPublicEnv(),
      ...serverEnvSchema.parse({
        SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
        CART_SESSION_SECRET: process.env.CART_SESSION_SECRET
      })
    };
  }
  return serverEnvCache;
}

export function getSeedEnv(): SeedEnv {
  if (!seedEnvCache) {
    seedEnvCache = {
      ...getServerEnv(),
      ...seedEnvSchema.parse({
        SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
        CART_SESSION_SECRET: process.env.CART_SESSION_SECRET,
        SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL ?? "",
        SEED_ADMIN_PASSWORD: process.env.SEED_ADMIN_PASSWORD ?? ""
      })
    };
  }
  return seedEnvCache;
}
