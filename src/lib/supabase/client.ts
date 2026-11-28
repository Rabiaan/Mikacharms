import { createBrowserClient } from "@supabase/ssr";
import { getPublicEnvOrNull, getSupabasePublishableKey } from "@/lib/env/public";
import type { Database } from "@/types/database";

export function createClient() {
  const env = getPublicEnvOrNull();
  if (!env) {
    return null;
  }
  return createBrowserClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    getSupabasePublishableKey(env)
  );
}
