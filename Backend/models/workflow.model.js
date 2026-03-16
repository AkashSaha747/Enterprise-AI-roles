const { getPool } = require('../config/db');

const WorkflowModel = {
  // Templates
  async createTemplate({ name, description, stepsJson, createdBy }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO workflow_templates (name, description, steps_json, created_by)
       VALUES (?, ?, ?, ?)`,
      [name, description || null, JSON.stringify(stepsJson), createdBy]
    );
    return result.insertId;
  },

  async findAllTemplates() {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT wt.*, u.full_name AS created_by_name
       FROM workflow_templates wt JOIN users u ON wt.created_by = u.id
       WHERE wt.is_active = 1 ORDER BY wt.created_at DESC`
    );
    return rows;
  },

  async findTemplateById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT wt.*, u.full_name AS created_by_name
       FROM workflow_templates wt JOIN users u ON wt.created_by = u.id
       WHERE wt.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async updateTemplate(id, { name, description, stepsJson }) {
    const pool = getPool();
    const fields = [];
    const params = [];
    if (name) { fields.push('name = ?'); params.push(name); }
    if (description !== undefined) { fields.push('description = ?'); params.push(description); }
    if (stepsJson) { fields.push('steps_json = ?'); params.push(JSON.stringify(stepsJson)); }
    if (fields.length === 0) return 0;
    params.push(id);
    const [result] = await pool.execute(`UPDATE workflow_templates SET ${fields.join(', ')} WHERE id = ?`, params);
    return result.affectedRows;
  },

  // Instances
  async createInstance({ documentId, templateId, totalSteps, startedBy }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO workflow_instances (document_id, template_id, total_steps, started_by, status)
       VALUES (?, ?, ?, ?, 'in_progress')`,
      [documentId, templateId, totalSteps, startedBy]
    );
    return result.insertId;
  },

  async findInstanceById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT wi.*, wt.name AS template_name, wt.steps_json,
              d.title AS document_title, u.full_name AS started_by_name
       FROM workflow_instances wi
       JOIN workflow_templates wt ON wi.template_id = wt.id
       JOIN documents d ON wi.document_id = d.id
       JOIN users u ON wi.started_by = u.id
       WHERE wi.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async findAllInstances({ status, documentId, page = 1, limit = 20 }) {
    const pool = getPool();
    let query = `SELECT wi.*, wt.name AS template_name, d.title AS document_title,
                        u.full_name AS started_by_name
                 FROM workflow_instances wi
                 JOIN workflow_templates wt ON wi.template_id = wt.id
                 JOIN documents d ON wi.document_id = d.id
                 JOIN users u ON wi.started_by = u.id WHERE 1=1`;
    const params = [];

    if (status) { query += ` AND wi.status = ?`; params.push(status); }
    if (documentId) { query += ` AND wi.document_id = ?`; params.push(documentId); }

    const countQuery = `SELECT COUNT(*) AS total FROM (${query}) AS t`;
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0]?.total || 0;

    const limitNum = parseInt(limit);
    const offsetNum = (parseInt(page) - 1) * limitNum;
    query += ` ORDER BY wi.created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const [rows] = await pool.execute(query, params);
    return { data: rows, total };
  },

  async updateInstance(id, { currentStep, status, completedAt }) {
    const pool = getPool();
    const fields = [];
    const params = [];
    if (currentStep !== undefined) { fields.push('current_step = ?'); params.push(currentStep); }
    if (status) { fields.push('status = ?'); params.push(status); }
    if (completedAt) { fields.push('completed_at = ?'); params.push(completedAt); }
    if (fields.length === 0) return 0;
    params.push(id);
    const [result] = await pool.execute(`UPDATE workflow_instances SET ${fields.join(', ')} WHERE id = ?`, params);
    return result.affectedRows;
  },

  async findActiveByDocument(documentId) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT * FROM workflow_instances WHERE document_id = ? AND status IN ('pending','in_progress')`,
      [documentId]
    );
    return rows[0] || null;
  },
};

module.exports = WorkflowModel;
