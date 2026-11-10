import rateLimit from 'express-rate-limit';
const buckets = new Map();

// Periodic cleanup so the Map doesn't grow forever.
const CLEANUP_INTERVAL_MS = 5 * 60 * 1000;
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}, CLEANUP_INTERVAL_MS).unref();

const getKey = (req) => (req.userId ? `user:${req.userId}` : `ip:${req.ip}`);

export const createRateLimiter = ({ windowMs = 60_000, max = 60, message } = {}) => {
  return (req, res, next) => {
    const key = getKey(req);
    const now = Date.now();
    let bucket = buckets.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      buckets.set(key, bucket);
    }

    bucket.count += 1;

    const remaining = Math.max(0, max - bucket.count);
    res.setHeader('X-RateLimit-Limit', String(max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));
    res.setHeader('X-RateLimit-Reset', String(Math.ceil(bucket.resetAt / 1000)));

    if (bucket.count > max) {
      const retryAfterSec = Math.ceil((bucket.resetAt - now) / 1000);
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message: message || `Too many requests. Try again in ${retryAfterSec}s.`
      });
    }

    next();
  };
};

// General-purpose limiter for most routes.
export const apiLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 100,
  message: 'Too many requests. Please slow down.'
});

// Tighter limiter for endpoints that call an LLM / image-gen provider —
// these cost real money per call and are the most attractive abuse target.
export const aiLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 12,
  message: 'AI generation rate limit reached. Please wait a minute and try again.'
});

// Stricter still for the heaviest, most expensive pipeline (multi-step
// agent runs with several LLM + tool calls per request).
export const agentLimiter = rateLimit({
  windowMs: 60 * 1000, 
  max: 30,             
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Agent Run rate limit reached. Please wait a moment before launching another run.'
  }
});