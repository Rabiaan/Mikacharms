import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnvOrNull, getSupabasePublishableKey } from "@/lib/env/public";
import { buildSecurityHeaders } from "@/lib/security/headers";

let hasWarnedMissingEnv = false;

function createNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return btoa(String.fromCharCode(...bytes));
}

export async function middleware(request: NextRequest) {
  const nonce = createNonce();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);

  const response = NextResponse.next({ request: { headers: requestHeaders } });
  const env = getPublicEnvOrNull();
  let supabaseHost: string | null = null;

  if (env) {
    supabaseHost = new URL(env.NEXT_PUBLIC_SUPABASE_URL).hostname;
    const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, getSupabasePublishableKey(env), {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        }
      }
    });

    await supabase.auth.getUser();
  } else if (!hasWarnedMissingEnv) {
    console.warn("Supabase public environment variables are not configured");
    hasWarnedMissingEnv = true;
  }

  const securityHeaders = buildSecurityHeaders({
    nonce,
    supabaseHost,
    isProduction: process.env.NODE_ENV === "production"
  });

  for (const [name, value] of Object.entries(securityHeaders)) {
    response.headers.set(name, value);
  }

  return response;
}

export const config = {
  matcher: ["/account/:path*", "/checkout/:path*", "/admin/:path*", "/login/:path*", "/signup/:path*"]
};
