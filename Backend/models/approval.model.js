const { getPool } = require('../config/db');

const ApprovalModel = {
  async create({ workflowInstanceId, stepNumber, stepName, assignedTo, assignedRoleId, dueDate }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO approvals (workflow_instance_id, step_number, step_name, assigned_to, assigned_role_id, due_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [workflowInstanceId, stepNumber, stepName, assignedTo || null, assignedRoleId || null, dueDate || null]
    );
    return result.insertId;
  },

  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT a.*, wi.document_id, wi.template_id, wi.status AS workflow_status,
              d.title AS document_title, d.uploaded_by AS document_owner_id,
              u_owner.full_name AS document_owner_name,
              u_assigned.full_name AS assigned_to_name,
              u_decided.full_name AS decided_by_name
       FROM approvals a
       JOIN workflow_instances wi ON a.workflow_instance_id = wi.id
       JOIN documents d ON wi.document_id = d.id
       LEFT JOIN users u_owner ON d.uploaded_by = u_owner.id
       LEFT JOIN users u_assigned ON a.assigned_to = u_assigned.id
       LEFT JOIN users u_decided ON a.decided_by = u_decided.id
       WHERE a.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async findPendingForUser(userId, roleId, roleName) {
    const pool = getPool();
    // Admin sees all pending approvals; others see only their own or their role's
    const isAdmin = roleName === 'admin';
    const query = `SELECT a.*, wi.document_id, d.title AS document_title, wt.name AS workflow_name
       FROM approvals a
       JOIN workflow_instances wi ON a.workflow_instance_id = wi.id
       JOIN documents d ON wi.document_id = d.id
       JOIN workflow_templates wt ON wi.template_id = wt.id
       WHERE a.decision = 'pending'
         AND a.step_number = wi.current_step
         ${isAdmin ? '' : 'AND (a.assigned_to = ? OR (a.assigned_to IS NULL AND a.assigned_role_id = ?))'}
       ORDER BY a.created_at ASC`;
    const params = isAdmin ? [] : [userId, roleId];
    const [rows] = await pool.execute(query, params);
    return rows;
  },

  async findHistoryForUser(userId, { page = 1, limit = 20 }, roleName) {
    const pool = getPool();
    const isAdmin = roleName === 'admin';
    const whereClause = isAdmin ? 'WHERE a.decision != \'pending\'' : 'WHERE a.decided_by = ?';
    const countParams = isAdmin ? [] : [userId];

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM approvals a ${whereClause}`,
      countParams
    );
    const total = countRows[0].total;

    const limitNum = parseInt(limit);
    const offsetNum = (parseInt(page) - 1) * limitNum;
    const [rows] = await pool.execute(
      `SELECT a.*, wi.document_id, d.title AS document_title, wt.name AS workflow_name,
              u.full_name AS decided_by_name
       FROM approvals a
       JOIN workflow_instances wi ON a.workflow_instance_id = wi.id
       JOIN documents d ON wi.document_id = d.id
       JOIN workflow_templates wt ON wi.template_id = wt.id
       LEFT JOIN users u ON a.decided_by = u.id
       ${whereClause}
       ORDER BY a.decided_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`,
      countParams
    );
    return { data: rows, total };
  },

  async updateDecision(id, { decision, comments, decidedBy }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `UPDATE approvals SET decision = ?, comments = ?, decided_by = ?, decided_at = NOW() WHERE id = ?`,
      [decision, comments || null, decidedBy, id]
    );
    return result.affectedRows;
  },

  async findByWorkflowAndStep(workflowInstanceId, stepNumber) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT * FROM approvals WHERE workflow_instance_id = ? AND step_number = ?`,
      [workflowInstanceId, stepNumber]
    );
    return rows;
  },
};

module.exports = ApprovalModel;
