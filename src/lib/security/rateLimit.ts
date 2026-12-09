import type { NextRequest } from "next/server";
import { HOUSEHOLD_COOKIE_NAME } from "./householdAuth";

interface RateLimitBucket {
  count: number;
  resetAtMs: number;
}

const globalForRateLimit = globalThis as unknown as {
  __wondermathRateLimitStore?: Map<string, RateLimitBucket>;
};

const rateLimitStore =
  globalForRateLimit.__wondermathRateLimitStore ??
  new Map<string, RateLimitBucket>();

if (!globalForRateLimit.__wondermathRateLimitStore) {
  globalForRateLimit.__wondermathRateLimitStore = rateLimitStore;
}

function pruneExpiredBuckets(now: number): void {
  if (rateLimitStore.size < 1500) return;
  for (const [key, bucket] of rateLimitStore.entries()) {
    if (bucket.resetAtMs <= now) {
      rateLimitStore.delete(key);
    }
  }
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

export function getRateLimitClientKey(req: NextRequest, scope: string): string {
  const ip = getClientIp(req);
  const cookieVal = req.cookies.get(HOUSEHOLD_COOKIE_NAME)?.value;
  const sessionSuffix = cookieVal ? cookieVal.slice(-12) : "anon";
  return `${scope}:${ip}:${sessionSuffix}`;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now();
  pruneExpiredBuckets(now);

  const existing = rateLimitStore.get(key);
  if (!existing || existing.resetAtMs <= now) {
    rateLimitStore.set(key, {
      count: 1,
      resetAtMs: now + windowMs,
    });
    return {
      allowed: true,
      remaining: Math.max(0, maxRequests - 1),
      retryAfterSec: Math.ceil(windowMs / 1000),
    };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAtMs - now) / 1000)),
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - existing.count),
    retryAfterSec: Math.max(1, Math.ceil((existing.resetAtMs - now) / 1000)),
  };
}
