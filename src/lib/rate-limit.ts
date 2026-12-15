// Tiny in-memory rate limiter for sensitive endpoints (auth, share redeem).
// Sufficient for a single-process deployment; swap for Redis in production.

import { ApiError } from "./api";

const buckets = new Map<string, number[]>();

/**
 * Allow `limit` requests per `windowMs` for a given key. Throws 429 when exceeded.
 */
export function rateLimit(key: string, limit: number, windowMs: number): void {
  const now = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    const wait = Math.ceil((windowMs - (now - hits[0])) / 1000);
    throw new ApiError(429, `Too many attempts. Please wait ${wait}s and try again.`);
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    // opportunistic cleanup
    for (const [k, arr] of buckets) {
      if (arr.every((t) => now - t >= windowMs)) buckets.delete(k);
    }
  }
}
