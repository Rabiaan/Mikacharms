import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

export async function requireUser(): Promise<{ supabase: SupabaseClient<Database>; userId: string }> {
  const supabase = await createClient();
  if (!supabase) {
    redirect("/login");
  }

  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    redirect("/login");
  }

  return { supabase, userId: data.user.id };
}
