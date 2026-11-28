export interface SecurityHeaderOptions {
  nonce: string;
  supabaseHost: string | null;
  isProduction: boolean;
}

export function buildSecurityHeaders(options: SecurityHeaderOptions): Record<string, string> {
  const supabaseSource = options.supabaseHost ? ` https://${options.supabaseHost}` : "";
  const contentSecurityPolicy = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${options.nonce}' 'strict-dynamic'`,
    "script-src-attr 'none'",
    "style-src 'self' 'unsafe-inline'",
    "style-src-attr 'unsafe-inline'",
    "font-src 'self'",
    `img-src 'self' data: https://images.unsplash.com https://images.pexels.com${supabaseSource}`,
    `connect-src 'self'${supabaseSource}`,
    "frame-ancestors 'none'",
    "form-action 'self'",
    "base-uri 'self'",
    "object-src 'none'"
  ].join("; ");

  return {
    "Content-Security-Policy": contentSecurityPolicy,
    ...(options.isProduction
      ? { "Strict-Transport-Security": "max-age=31536000; includeSubDomains; preload" }
      : {}),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()"
  };
}
