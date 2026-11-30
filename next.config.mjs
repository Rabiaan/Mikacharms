import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

function safeHostname(value) {
  if (!value) {
    return null;
  }
  try {
    const parsed = new URL(value);
    if (parsed.protocol === "https:" && /^[a-z0-9.-]+$/i.test(parsed.hostname) && !parsed.hostname.startsWith("*")) {
      return parsed.hostname;
    }
  } catch {
    return null;
  }
  return null;
}

const authHost = safeHostname(process.env.NEON_AUTH_BASE_URL);
const remoteSources = authHost ? ` https://${authHost}` : "";

const publicContentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  `img-src 'self' data: https://images.unsplash.com https://images.pexels.com${remoteSources}`,
  `connect-src 'self'${remoteSources}`,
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
        source: "/((?!account|checkout|admin|login|signup|forgot-password|reset-password).*)",
        headers: publicSecurityHeaders.map(({ key, value }) => ({ key, value }))
      }
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "images.pexels.com" },
      ...(authHost ? [{ protocol: "https", hostname: authHost }] : [])
    ]
  }
};

export default nextConfig;
