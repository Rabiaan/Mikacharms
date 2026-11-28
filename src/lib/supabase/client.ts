import { createBrowserClient } from "@supabase/ssr";
import { getPublicEnvOrNull } from "@/lib/env/public";
import type { Database } from "@/types/database";

export function createClient() {
  const env = getPublicEnvOrNull();
  if (!env) {
    return null;
  }
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
