const jwt = require('jsonwebtoken');
const { getPool } = require('../config/db');
const { getRedis } = require('../config/redis');
const { AppError } = require('./errorHandler');

const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    throw new AppError('No token provided', 401, 'NO_TOKEN');
  }

  const token = authHeader.split(' ')[1];
  const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

  // Try to get permissions from Redis cache
  const redis = getRedis();
  let permissions;

  if (redis) {
    const cached = await redis.get(`user:${decoded.id}:permissions`);
    if (cached) {
      permissions = JSON.parse(cached);
    }
  }

  if (!permissions) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT p.name FROM permissions p
       JOIN role_permissions rp ON p.id = rp.permission_id
       WHERE rp.role_id = ?`,
      [decoded.role_id]
    );
    permissions = rows.map((r) => r.name);

    // Cache for 5 minutes
    if (redis) {
      await redis.set(`user:${decoded.id}:permissions`, JSON.stringify(permissions), 'EX', 300);
    }
  }

  req.user = {
    id: decoded.id,
    email: decoded.email,
    role_id: decoded.role_id,
    role_name: decoded.role_name,
    permissions,
  };

  next();
};

const optionalAuth = async (req, res, next) => {
  try {
    await authenticate(req, res, next);
  } catch {
    req.user = null;
    next();
  }
};

module.exports = { authenticate, optionalAuth };
