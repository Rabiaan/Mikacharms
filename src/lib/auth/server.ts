import "server-only";
import { createNeonAuth } from "@neon/auth/next/server";
import { getNeonEnv } from "@/lib/env/neon";

const env = getNeonEnv();

export const auth = createNeonAuth({
  baseUrl: env.NEON_AUTH_BASE_URL,
  cookies: {
    secret: env.NEON_AUTH_COOKIE_SECRET
  }
});
