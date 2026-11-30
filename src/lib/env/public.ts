import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url()
}).strict();

export type PublicEnv = z.infer<typeof publicEnvSchema>;

let publicEnvCache: PublicEnv | undefined;

export function getPublicEnvOrNull(): PublicEnv | null {
  if (publicEnvCache) {
    return publicEnvCache;
  }

  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL
  });

  if (!parsed.success) {
    return null;
  }

  publicEnvCache = parsed.data;
  return publicEnvCache;
}

export function getPublicEnv(): PublicEnv {
  const env = getPublicEnvOrNull();
  if (!env) {
    throw new Error("Missing or invalid public environment variables");
  }
  return env;
}
