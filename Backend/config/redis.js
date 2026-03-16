const Redis = require('ioredis');
const logger = require('../utils/logger');

let client;

const initRedis = async () => {
  if (!process.env.REDIS_URL) {
    logger.warn('REDIS_URL not set — Redis disabled. Caching and rate limiting will be skipped.');
    return null;
  }

  client = new Redis(process.env.REDIS_URL, {
    tls: { rejectUnauthorized: false },
    maxRetriesPerRequest: 3,
    retryStrategy: (times) => Math.min(times * 200, 2000),
    lazyConnect: false,
  });

  client.on('error', (err) => logger.error('Redis error:', err));

  await client.ping();
  logger.info('Redis connected');
  return client;
};

const getRedis = () => client || null;

module.exports = { initRedis, getRedis };
