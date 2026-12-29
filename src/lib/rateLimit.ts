/**
 * Best-effort in-memory sliding-window rate limiter.
 * Note: On serverless platforms (e.g., Vercel), each instance keeps separate memory,
 * so this limit is weak across distributed instances and should be paired with a
 * provider-level spending cap.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

const requestTimestamps = new Map<string, number[]>();

export function resetRateLimitStore(): void {
  requestTimestamps.clear();
}

export function checkRateLimit(
  clientKey: string,
  nowMs = Date.now()
): RateLimitResult {
  const maxRequests = Math.max(
    1,
    Number(process.env.ANALYZE_RATE_LIMIT_MAX || 20)
  );
  const windowMs = Math.max(
    1000,
    Number(process.env.ANALYZE_RATE_LIMIT_WINDOW_MS || 60_000)
  );

  const windowStart = nowMs - windowMs;
  const existing = requestTimestamps.get(clientKey) ?? [];
  const active = existing.filter((ts) => ts > windowStart);

  if (active.length >= maxRequests) {
    const oldest = active[0];
    const retryAfterMs = Math.max(1000, oldest + windowMs - nowMs);
    requestTimestamps.set(clientKey, active);
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.ceil(retryAfterMs / 1000),
    };
  }

  active.push(nowMs);
  requestTimestamps.set(clientKey, active);

  return {
    allowed: true,
    remaining: Math.max(0, maxRequests - active.length),
    retryAfterSeconds: 0,
  };
}
