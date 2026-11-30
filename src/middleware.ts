import { NextRequest } from "next/server";
import { auth } from "@/lib/auth/server";
import { getNeonEnv } from "@/lib/env/neon";
import { buildSecurityHeaders } from "@/lib/security/headers";

const authMiddleware = auth.middleware({
  loginUrl: "/login",
  publicRoutes: ["/login", "/signup", "/forgot-password", "/reset-password"]
});

function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export async function middleware(request: NextRequest) {
  const nonce = createNonce();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  const authRequest = new NextRequest(request, { headers: requestHeaders });
  const response = await authMiddleware(authRequest);

  const authHost = new URL(getNeonEnv().NEON_AUTH_BASE_URL).hostname;
  const securityHeaders = buildSecurityHeaders({
    nonce,
    authHost,
    isProduction: process.env.NODE_ENV === "production"
  });

  for (const [name, value] of Object.entries(securityHeaders)) {
    response.headers.set(name, value);
  }

  return response;
}

export const config = {
  matcher: [
    "/account/:path*",
    "/checkout/:path*",
    "/admin/:path*",
    "/login/:path*",
    "/signup/:path*",
    "/forgot-password/:path*",
    "/reset-password/:path*"
  ]
};
