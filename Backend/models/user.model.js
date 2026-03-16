const { getPool } = require('../config/db');

const UserModel = {
  async create({ email, passwordHash, fullName, roleId, department }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO users (email, password_hash, full_name, role_id, department)
       VALUES (?, ?, ?, ?, ?)`,
      [email, passwordHash, fullName, roleId, department || null]
    );
    return result.insertId;
  },

  async findByEmail(email) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT u.*, r.name AS role_name FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.email = ?`,
      [email]
    );
    return rows[0] || null;
  },

  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT u.id, u.email, u.full_name, u.role_id, u.department, u.is_active,
              u.last_login_at, u.created_at, u.updated_at, r.name AS role_name
       FROM users u
       JOIN roles r ON u.role_id = r.id
       WHERE u.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async findAll({ page = 1, limit = 20, search, roleId }) {
    const pool = getPool();
    let query = `SELECT u.id, u.email, u.full_name, u.role_id, u.department, u.is_active,
                        u.last_login_at, u.created_at, r.name AS role_name
                 FROM users u JOIN roles r ON u.role_id = r.id WHERE 1=1`;
    const params = [];

    if (search) {
      query += ` AND (u.full_name LIKE ? OR u.email LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }
    if (roleId) {
      query += ` AND u.role_id = ?`;
      params.push(roleId);
    }

    // Count total
    const countQuery = `SELECT COUNT(*) AS total FROM (${query}) AS t`;
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0]?.total || 0;

    const limitNum = parseInt(limit);
    const offsetNum = (parseInt(page) - 1) * limitNum;
    query += ` ORDER BY u.created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const [rows] = await pool.execute(query, params);
    return { data: rows, total };
  },

  async update(id, { fullName, department }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `UPDATE users SET full_name = COALESCE(?, full_name), department = COALESCE(?, department) WHERE id = ?`,
      [fullName || null, department || null, id]
    );
    return result.affectedRows;
  },

  async changeRole(id, roleId) {
    const pool = getPool();
    const [result] = await pool.execute(`UPDATE users SET role_id = ? WHERE id = ?`, [roleId, id]);
    return result.affectedRows;
  },

  async deactivate(id) {
    const pool = getPool();
    const [result] = await pool.execute(`UPDATE users SET is_active = 0 WHERE id = ?`, [id]);
    return result.affectedRows;
  },

  async updateLastLogin(id) {
    const pool = getPool();
    await pool.execute(`UPDATE users SET last_login_at = NOW() WHERE id = ?`, [id]);
  },

  async findByRoleName(roleName) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT u.id, u.email, u.full_name, u.role_id, r.name AS role_name
       FROM users u JOIN roles r ON u.role_id = r.id
       WHERE r.name = ? AND u.is_active = 1`,
      [roleName]
    );
    return rows;
  },

  async findByRoleNames(roleNames) {
    const pool = getPool();
    if (!roleNames.length) return [];
    const placeholders = roleNames.map(() => '?').join(',');
    const [rows] = await pool.execute(
      `SELECT u.id, u.email, u.full_name, u.role_id, r.name AS role_name
       FROM users u JOIN roles r ON u.role_id = r.id
       WHERE r.name IN (${placeholders}) AND u.is_active = 1`,
      roleNames
    );
    return rows;
  },
};

module.exports = UserModel;
