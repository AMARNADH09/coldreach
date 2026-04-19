const rateLimit = {};
const MAX_REQUESTS = 100;
const WINDOW_MS = 15 * 60 * 1000; // 15 minutes

function rateLimitMiddleware(req, res, next) {
  const key = req.ip || req.connection.remoteAddress;
  const now = Date.now();

  if (!rateLimit[key]) {
    rateLimit[key] = { count: 1, resetAt: now + WINDOW_MS };
    return next();
  }

  if (now > rateLimit[key].resetAt) {
    rateLimit[key] = { count: 1, resetAt: now + WINDOW_MS };
    return next();
  }

  rateLimit[key].count++;

  if (rateLimit[key].count > MAX_REQUESTS) {
    return res.status(429).json({ error: 'Too many requests, please try again later' });
  }

  next();
}

module.exports = rateLimitMiddleware;
