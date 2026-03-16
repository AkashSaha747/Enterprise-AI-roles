const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { getPool } = require('../config/db');
const UserModel = require('../models/user.model');
const { AppError } = require('../middleware/errorHandler');

const AuthService = {
  async hashPassword(password) {
    return bcrypt.hash(password, 12);
  },

  async comparePassword(password, hash) {
    return bcrypt.compare(password, hash);
  },

  generateAccessToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email, role_id: user.role_id, role_name: user.role_name },
      process.env.ACCESS_TOKEN_SECRET,
      { expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m' }
    );
  },

  generateRefreshToken() {
    return crypto.randomBytes(40).toString('hex');
  },

  async saveRefreshToken(userId, token) {
    const pool = getPool();
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    await pool.execute(
      `INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)`,
      [userId, hash, expiresAt]
    );
    return token;
  },

  async verifyRefreshToken(token) {
    const pool = getPool();
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const [rows] = await pool.execute(
      `SELECT rt.*, u.email, u.role_id, r.name AS role_name
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       JOIN roles r ON u.role_id = r.id
       WHERE rt.token_hash = ? AND rt.revoked = 0 AND rt.expires_at > NOW()`,
      [hash]
    );
    return rows[0] || null;
  },

  async revokeRefreshToken(token) {
    const pool = getPool();
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    await pool.execute(`UPDATE refresh_tokens SET revoked = 1 WHERE token_hash = ?`, [hash]);
  },

  async revokeAllUserTokens(userId) {
    const pool = getPool();
    await pool.execute(`UPDATE refresh_tokens SET revoked = 1 WHERE user_id = ?`, [userId]);
  },

  async register({ email, password, fullName, roleId, department }) {
    const existing = await UserModel.findByEmail(email);
    if (existing) throw new AppError('Email already registered', 409, 'DUPLICATE_EMAIL');

    const passwordHash = await this.hashPassword(password);
    const userId = await UserModel.create({ email, passwordHash, fullName, roleId, department });
    return UserModel.findById(userId);
  },

  async login({ email, password }) {
    const user = await UserModel.findByEmail(email);
    if (!user || !user.is_active) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');

    const valid = await this.comparePassword(password, user.password_hash);
    if (!valid) throw new AppError('Invalid credentials', 401, 'INVALID_CREDENTIALS');

    await UserModel.updateLastLogin(user.id);

    // Fetch permissions for this role
    const RoleModel = require('../models/role.model');
    const permissions = await RoleModel.getPermissions(user.role_id);

    const accessToken = this.generateAccessToken(user);
    const refreshToken = this.generateRefreshToken();
    await this.saveRefreshToken(user.id, refreshToken);

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role_id: user.role_id,
        role_name: user.role_name,
        department: user.department,
        permissions,
      },
    };
  },

  async refresh(refreshToken) {
    const tokenRecord = await this.verifyRefreshToken(refreshToken);
    if (!tokenRecord) throw new AppError('Invalid refresh token', 401, 'INVALID_REFRESH_TOKEN');

    // Rotate: revoke old, issue new
    await this.revokeRefreshToken(refreshToken);

    const user = await UserModel.findById(tokenRecord.user_id);
    const newAccessToken = this.generateAccessToken(user);
    const newRefreshToken = this.generateRefreshToken();
    await this.saveRefreshToken(user.id, newRefreshToken);

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  },
};

module.exports = AuthService;
