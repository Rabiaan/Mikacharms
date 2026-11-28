"use server";

import { z } from "zod";
import { getPublicEnvOrNull } from "@/lib/env/public";
import { assertSameOrigin, getClientIdentifier } from "@/lib/security/request";
import { enforceRateLimit } from "@/lib/security/rate-limit";
import { createClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().email().max(254);
const passwordSchema = z.string().min(12).max(200);

const credentialsSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(200)
}).strict();

const registrationSchema = z.object({
  email: emailSchema,
  password: passwordSchema
}).strict();

const emailOnlySchema = z.object({ email: emailSchema }).strict();
const newPasswordSchema = z.object({ password: passwordSchema }).strict();

interface AuthResult {
  ok: boolean;
  error?: string;
  message?: string;
}

async function applyAuthGates(action: "login" | "signup" | "passwordReset", email?: string): Promise<void> {
  await assertSameOrigin();
  enforceRateLimit(action, await getClientIdentifier());
  if (email) {
    enforceRateLimit(action, email.toLowerCase());
  }
}

export async function signIn(input: unknown): Promise<AuthResult> {
  try {
    const parsed = credentialsSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Invalid email or password" };
    }
    await applyAuthGates("login", parsed.data.email);

    const supabase = await createClient();
    if (!supabase) {
      return { ok: false, error: "Authentication is temporarily unavailable" };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: parsed.data.email,
      password: parsed.data.password
    });
    if (error) {
      return { ok: false, error: "Invalid email or password" };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: "Invalid email or password" };
  }
}

export async function signUp(input: unknown): Promise<AuthResult> {
  try {
    const parsed = registrationSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Enter a valid email and a password of at least 12 characters" };
    }
    await applyAuthGates("signup", parsed.data.email);

    const supabase = await createClient();
    const env = getPublicEnvOrNull();
    if (!supabase || !env) {
      return { ok: false, error: "Registration is temporarily unavailable" };
    }

    const { error } = await supabase.auth.signUp({
      email: parsed.data.email,
      password: parsed.data.password,
      options: {
        emailRedirectTo: `${env.NEXT_PUBLIC_SITE_URL}/account`
      }
    });
    if (error) {
      return { ok: false, error: "Registration could not be completed" };
    }
    return { ok: true, message: "If that address can be registered, you will receive a confirmation email." };
  } catch {
    return { ok: false, error: "Registration could not be completed" };
  }
}

export async function requestPasswordReset(input: unknown): Promise<AuthResult> {
  try {
    const parsed = emailOnlySchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Enter a valid email address" };
    }
    await applyAuthGates("passwordReset", parsed.data.email);

    const supabase = await createClient();
    const env = getPublicEnvOrNull();
    if (!supabase || !env) {
      return { ok: false, error: "Password reset is temporarily unavailable" };
    }

    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${env.NEXT_PUBLIC_SITE_URL}/reset-password`
    });
    if (error) {
      return { ok: false, error: "Password reset is temporarily unavailable" };
    }
    return { ok: true, message: "If an account exists, a reset link has been sent." };
  } catch {
    return { ok: false, error: "Password reset is temporarily unavailable" };
  }
}

export async function updatePassword(input: unknown): Promise<AuthResult> {
  try {
    const parsed = newPasswordSchema.safeParse(input);
    if (!parsed.success) {
      return { ok: false, error: "Use a password of at least 12 characters" };
    }
    await assertSameOrigin();
    enforceRateLimit("passwordReset", await getClientIdentifier());

    const supabase = await createClient();
    if (!supabase) {
      return { ok: false, error: "Password update is temporarily unavailable" };
    }
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      return { ok: false, error: "Your reset link is no longer valid" };
    }
    enforceRateLimit("passwordReset", data.user.id);

    const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
    if (error) {
      return { ok: false, error: "Password could not be updated" };
    }
    return { ok: true, message: "Your password has been updated." };
  } catch {
    return { ok: false, error: "Password could not be updated" };
  }
}
