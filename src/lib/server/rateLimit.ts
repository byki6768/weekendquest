interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Minimal in-memory per-key rate limiter (good enough for a single serverless instance). */
export function checkRateLimit(key: string, limit: number, windowMs: number): boolean {
  // Test runs raise every limit (WQ_RATE_LIMIT_SCALE) because they create many accounts from one address.
  const maxCount = limit * (Number(process.env.WQ_RATE_LIMIT_SCALE) || 1);
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 2000) {
      for (const [bucketKey, value] of buckets) {
        if (value.resetAt <= now) buckets.delete(bucketKey);
      }
    }
    return true;
  }
  bucket.count += 1;
  return bucket.count <= maxCount;
}

export function clientKey(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || headers.get("x-real-ip") || "local";
}
