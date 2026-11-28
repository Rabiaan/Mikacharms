import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
let supabaseHost = null;

if (supabaseUrl) {
  try {
    const parsed = new URL(supabaseUrl);
    if (parsed.protocol === "https:" && /^[a-z0-9.-]+$/i.test(parsed.hostname) && !parsed.hostname.startsWith("*")) {
      supabaseHost = parsed.hostname;
    }
  } catch {
    supabaseHost = null;
  }
}

const supabaseSource = supabaseHost ? ` https://${supabaseHost}` : "";
const publicContentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  `img-src 'self' data: https://images.unsplash.com https://images.pexels.com${supabaseSource}`,
  `connect-src 'self'${supabaseSource}`,
  "frame-ancestors 'none'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'"
].join("; ");

const publicSecurityHeaders = [
  { key: "Content-Security-Policy", value: publicContentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  ...(process.env.NODE_ENV === "production"
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains; preload" }]
    : [])
];

const nextConfig = {
  outputFileTracingRoot: projectRoot,
  poweredByHeader: false,
  reactStrictMode: true,
  async headers() {
    return [
      {
        source: "/((?!account|checkout|admin|login|signup).*)",
        headers: publicSecurityHeaders.map(({ key, value }) => ({ key, value }))
      }
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      ...(supabaseHost ? [{ protocol: "https", hostname: supabaseHost }] : [])
    ]
  }
};

export default nextConfig;
