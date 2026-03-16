const { getPool } = require('../config/db');

const AuditModel = {
  async create({ entityType, entityId, action, oldValues, newValues, performedBy, ipAddress, userAgent }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO audit_logs (entity_type, entity_id, action, old_values, new_values, performed_by, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entityType, entityId, action,
        oldValues ? JSON.stringify(oldValues) : null,
        newValues ? JSON.stringify(newValues) : null,
        performedBy || null, ipAddress || null, userAgent || null,
      ]
    );
    return result.insertId;
  },

  async findAll({ page = 1, limit = 50, entityType, entityId, performedBy, action }) {
    const pool = getPool();
    let query = `SELECT al.*, u.full_name AS performed_by_name
                 FROM audit_logs al LEFT JOIN users u ON al.performed_by = u.id WHERE 1=1`;
    const params = [];

    if (entityType) { query += ` AND al.entity_type = ?`; params.push(entityType); }
    if (entityId) { query += ` AND al.entity_id = ?`; params.push(entityId); }
    if (performedBy) { query += ` AND al.performed_by = ?`; params.push(performedBy); }
    if (action) { query += ` AND al.action = ?`; params.push(action); }

    const countQuery = `SELECT COUNT(*) AS total FROM (${query}) AS t`;
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0]?.total || 0;

    const limitNum = parseInt(limit);
    const offsetNum = (parseInt(page) - 1) * limitNum;
    query += ` ORDER BY al.created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const [rows] = await pool.execute(query, params);
    return { data: rows, total };
  },

  async findByEntity(entityType, entityId) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT al.*, u.full_name AS performed_by_name
       FROM audit_logs al LEFT JOIN users u ON al.performed_by = u.id
       WHERE al.entity_type = ? AND al.entity_id = ?
       ORDER BY al.created_at DESC`,
      [entityType, entityId]
    );
    return rows;
  },
};

module.exports = AuditModel;
