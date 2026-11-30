"use server";

import { z } from "zod";
import { auth } from "@/lib/auth/server";
import { query } from "@/lib/db";
import { getPublicEnvOrNull } from "@/lib/env/public";
import { assertSameOrigin, getClientIdentifier } from "@/lib/security/request";
import { enforceRateLimit } from "@/lib/security/rate-limit";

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
const newPasswordSchema = z.object({
  password: passwordSchema,
  token: z.string().min(1).max(500)
}).strict();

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

    const { error } = await auth.signIn.email({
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

    const name = parsed.data.email.split("@")[0].slice(0, 100);
    const { data, error } = await auth.signUp.email({
      email: parsed.data.email,
      password: parsed.data.password,
      name
    });
    if (error || !data?.user?.id) {
      return { ok: false, error: "Registration could not be completed" };
    }

    await query(
      "insert into public.profiles (id, full_name) values ($1, $2) on conflict (id) do nothing",
      [data.user.id, name],
      data.user.id
    );

    return { ok: true, message: "Your account is ready." };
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

    const env = getPublicEnvOrNull();
    if (!env) {
      return { ok: false, error: "Password reset is temporarily unavailable" };
    }

    const { error } = await auth.requestPasswordReset({
      email: parsed.data.email,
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

    enforceRateLimit("passwordReset", parsed.data.token);

    const { error } = await auth.resetPassword({
      newPassword: parsed.data.password,
      token: parsed.data.token
    });
    if (error) {
      return { ok: false, error: "Password could not be updated" };
    }
    return { ok: true, message: "Your password has been updated." };
  } catch {
    return { ok: false, error: "Password could not be updated" };
  }
}
