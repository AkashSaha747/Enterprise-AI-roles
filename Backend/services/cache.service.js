const { getRedis } = require('../config/redis');

const CacheService = {
  async get(key) {
    const redis = getRedis();
    if (!redis) return null;
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  },

  async set(key, value, ttlSeconds = 300) {
    const redis = getRedis();
    if (!redis) return;
    await redis.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  },

  async del(key) {
    const redis = getRedis();
    if (!redis) return;
    await redis.del(key);
  },

  async invalidatePattern(pattern) {
    const redis = getRedis();
    if (!redis) return;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(...keys);
    }
  },

  async invalidateUserPermissions(userId) {
    await this.del(`user:${userId}:permissions`);
  },
};

module.exports = CacheService;
