import type { Context, Next } from 'hono';
import { checkRateLimit } from '../lib/cache.js';

interface RateLimitOptions {
  limit: number;
  windowMs: number;
  keyGenerator?: (c: Context) => string;
}

const DEFAULT_OPTIONS: RateLimitOptions = {
  limit: 100,
  windowMs: 60 * 1000, // 1 minute
};

export function rateLimit(options: Partial<RateLimitOptions> = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options };

  return async (c: Context, next: Next) => {
    const key = opts.keyGenerator
      ? opts.keyGenerator(c)
      : c.req.header('CF-Connecting-IP') ||
        c.req.header('X-Forwarded-For')?.split(',')[0] ||
        'anonymous';

    const result = checkRateLimit(`ratelimit:${key}`, opts.limit, opts.windowMs);

    c.header('X-RateLimit-Limit', opts.limit.toString());
    c.header('X-RateLimit-Remaining', result.remaining.toString());
    c.header('X-RateLimit-Reset', Math.ceil(result.resetAt / 1000).toString());

    if (!result.allowed) {
      return c.json(
        {
          success: false,
          error: {
            code: 'RATE_LIMIT_EXCEEDED',
            message: 'Too many requests. Please try again later.',
          },
        },
        429
      );
    }

    await next();
  };
}
