import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getPublicEnvOrNull, getSupabasePublishableKey } from "@/lib/env/public";
import type { Database } from "@/types/database";

export async function createClient() {
  const env = getPublicEnvOrNull();
  if (!env) {
    return null;
  }
  const cookieStore = await cookies();

  return createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    getSupabasePublishableKey(env),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options);
            });
          } catch {
            console.warn("Supabase cookie refresh was not persisted");
            return;
          }
        }
      }
    }
  );
}
