import "server-only";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

export async function requireUser(): Promise<{ userId: string; email: string }> {
  const { data: session } = await auth.getSession();
  if (!session?.user) {
    redirect("/login");
  }

  return {
    userId: session.user.id,
    email: session.user.email ?? ""
  };
}
