const { getRedis } = require('../config/redis');
const { AppError } = require('./errorHandler');

const createRateLimiter = (windowMs, maxRequests, keyPrefix = 'rl') => {
  return async (req, res, next) => {
    const redis = getRedis();
    if (!redis) return next(); // Skip if Redis not available

    const key = `${keyPrefix}:${req.ip}`;
    const windowSec = Math.ceil(windowMs / 1000);

    const current = await redis.incr(key);
    if (current === 1) {
      await redis.expire(key, windowSec);
    }

    res.set('X-RateLimit-Limit', maxRequests);
    res.set('X-RateLimit-Remaining', Math.max(0, maxRequests - current));

    if (current > maxRequests) {
      throw new AppError('Too many requests. Please try again later.', 429, 'RATE_LIMITED');
    }

    next();
  };
};

const authLimiter = createRateLimiter(60000, 10, 'rl:auth');
const uploadLimiter = createRateLimiter(60000, 20, 'rl:upload');
const apiLimiter = createRateLimiter(60000, 100, 'rl:api');

module.exports = { createRateLimiter, authLimiter, uploadLimiter, apiLimiter };
