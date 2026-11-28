import "server-only";
import { createHash } from "node:crypto";

interface RateLimitRule {
  limit: number;
  windowMs: number;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

const rules = {
  checkout: { limit: 5, windowMs: 60_000 },
  orderLookup: { limit: 20, windowMs: 60_000 },
  cartSession: { limit: 10, windowMs: 60_000 },
  login: { limit: 10, windowMs: 60_000 },
  signup: { limit: 5, windowMs: 3_600_000 },
  passwordReset: { limit: 5, windowMs: 3_600_000 }
} as const satisfies Record<string, RateLimitRule>;

export type RateLimitAction = keyof typeof rules;

const buckets = new Map<string, RateLimitBucket>();

export function hashRateLimitIdentifier(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function enforceRateLimit(action: RateLimitAction, identifier: string): void {
  const rule: RateLimitRule = rules[action];
  const key = `${action}:${hashRateLimitIdentifier(identifier)}`;
  const now = Date.now();
  const bucket = buckets.get(key);

  if (buckets.size > 1000) {
    for (const [entryKey, entry] of buckets.entries()) {
      if (entry.resetAt <= now) {
        buckets.delete(entryKey);
      }
    }
  }

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + rule.windowMs });
    return;
  }

  if (bucket.count >= rule.limit) {
    throw new Error("Too many requests");
  }

  bucket.count += 1;
}
