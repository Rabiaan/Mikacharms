import "server-only";
import { z } from "zod";
import { getPublicEnv, type PublicEnv } from "@/lib/env/public";

const seedEnvSchema = z.object({
  SEED_ADMIN_EMAIL: z.union([z.literal(""), z.string().email()])
}).strict();

export type ServerEnv = PublicEnv;
export type SeedEnv = ServerEnv & z.infer<typeof seedEnvSchema>;

let serverEnvCache: ServerEnv | undefined;
let seedEnvCache: SeedEnv | undefined;

export function getServerEnv(): ServerEnv {
  if (!serverEnvCache) {
    serverEnvCache = getPublicEnv();
  }
  return serverEnvCache;
}

export function getSeedEnv(): SeedEnv {
  if (!seedEnvCache) {
    seedEnvCache = {
      ...getServerEnv(),
      ...seedEnvSchema.parse({
        SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL ?? ""
      })
    };
  }
  return seedEnvCache;
}
