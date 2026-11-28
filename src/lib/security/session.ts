import "server-only";
import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { getServerEnv } from "@/lib/env/server";
import { CART_SESSION_COOKIE } from "@/lib/security/cookie-names";

const CART_SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 30;
const sessionPayloadSchema = z.object({
  sid: z.string().regex(/^[0-9a-f]{64}$/),
  exp: z.number().int().positive()
}).strict();

function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("hex");
}

export function createCartSessionToken(expiresAtMs?: number): string {
  const sessionId = randomBytes(32).toString("hex");
  const expiresAt = expiresAtMs ?? Date.now() + CART_SESSION_TTL_MS;
  const payload = Buffer.from(JSON.stringify({ sid: sessionId, exp: expiresAt }), "utf8").toString("base64url");
  const signature = signPayload(payload, getServerEnv().CART_SESSION_SECRET);
  return `${payload}.${signature}`;
}

export function verifyCartSessionToken(value: string | undefined): { sessionIdHash: string; expiresAt: number } | null {
  if (!value) {
    return null;
  }

  const parts = value.split(".");
  const payload = parts[0];
  const signature = parts[1];

  if (parts.length !== 2 || !payload || !signature || !/^[0-9a-f]{64}$/.test(signature)) {
    return null;
  }

  const expectedSignature = signPayload(payload, getServerEnv().CART_SESSION_SECRET);
  const provided = Buffer.from(signature, "hex");
  const expected = Buffer.from(expectedSignature, "hex");

  if (provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
    return null;
  }

  let decoded: unknown;
  try {
    decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
  } catch {
    return null;
  }

  const parsed = sessionPayloadSchema.safeParse(decoded);
  if (!parsed.success || parsed.data.exp <= Date.now()) {
    return null;
  }

  return {
    sessionIdHash: createHash("sha256").update(parsed.data.sid).digest("hex"),
    expiresAt: parsed.data.exp
  };
}

export const cartSessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: Math.floor(CART_SESSION_TTL_MS / 1000)
};

export { CART_SESSION_COOKIE };
