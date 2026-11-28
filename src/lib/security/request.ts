import "server-only";
import { headers } from "next/headers";
import { getPublicEnv } from "@/lib/env/public";

export async function assertSameOrigin(): Promise<void> {
  const requestHeaders = await headers();
  const expectedOrigin = new URL(getPublicEnv().NEXT_PUBLIC_SITE_URL).origin;
  const origin = requestHeaders.get("origin");
  const referer = requestHeaders.get("referer");

  if (origin) {
    if (origin !== expectedOrigin) {
      throw new Error("Invalid request origin");
    }
    return;
  }

  if (!referer) {
    throw new Error("Missing request origin");
  }

  try {
    if (new URL(referer).origin !== expectedOrigin) {
      throw new Error("Invalid request origin");
    }
  } catch {
    throw new Error("Invalid request origin");
  }
}

export async function getClientIdentifier(): Promise<string> {
  const requestHeaders = await headers();
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const realIp = requestHeaders.get("x-real-ip");
  return forwardedFor?.split(",")[0]?.trim() || realIp || "unknown";
}
