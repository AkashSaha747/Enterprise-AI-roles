const { getPool } = require('../config/db');

const RoleModel = {
  async findAll() {
    const pool = getPool();
    const [rows] = await pool.execute(`SELECT * FROM roles ORDER BY id`);
    return rows;
  },

  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(`SELECT * FROM roles WHERE id = ?`, [id]);
    return rows[0] || null;
  },

  async findByName(name) {
    const pool = getPool();
    const [rows] = await pool.execute(`SELECT * FROM roles WHERE name = ?`, [name]);
    return rows[0] || null;
  },

  async getPermissions(roleId) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT p.name FROM permissions p
       JOIN role_permissions rp ON p.id = rp.permission_id
       WHERE rp.role_id = ?`,
      [roleId]
    );
    return rows.map((r) => r.name);
  },
};

module.exports = RoleModel;
