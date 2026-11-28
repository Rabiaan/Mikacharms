import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional()
}).strict().refine(
  (env) => Boolean(env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
  {
    path: ["NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY"],
    message: "Missing Supabase publishable key"
  }
);

export type PublicEnv = z.infer<typeof publicEnvSchema>;

export function getSupabasePublishableKey(env: PublicEnv): string {
  const key = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!key) {
    throw new Error("Missing Supabase publishable key");
  }
  return key;
}

let publicEnvCache: PublicEnv | undefined;

export function getPublicEnvOrNull(): PublicEnv | null {
  if (publicEnvCache) {
    return publicEnvCache;
  }

  const parsed = publicEnvSchema.safeParse({
    NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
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
