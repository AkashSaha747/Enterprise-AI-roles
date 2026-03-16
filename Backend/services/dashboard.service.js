const { getPool } = require('../config/db');

const DashboardService = {
  async getStats() {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT
        COUNT(*) AS total_documents,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS approved,
        SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) AS rejected,
        SUM(CASE WHEN status = 'in_review' THEN 1 ELSE 0 END) AS in_review,
        SUM(CASE WHEN status = 'uploaded' THEN 1 ELSE 0 END) AS pending_parse,
        SUM(CASE WHEN status = 'parsed' THEN 1 ELSE 0 END) AS parsed,
        SUM(CASE WHEN status = 'extraction_failed' THEN 1 ELSE 0 END) AS extraction_failed
       FROM documents`
    );

    const [workflowRows] = await pool.execute(
      `SELECT
        COUNT(*) AS total_workflows,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS active_workflows,
        SUM(CASE WHEN status = 'approved' THEN 1 ELSE 0 END) AS completed_workflows
       FROM workflow_instances`
    );

    const [pendingApprovals] = await pool.execute(
      `SELECT COUNT(*) AS total FROM approvals WHERE decision = 'pending'`
    );

    return {
      documents: rows[0],
      workflows: workflowRows[0],
      pendingApprovals: pendingApprovals[0].total,
    };
  },

  async getDocumentsByStatus() {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT status, COUNT(*) AS count FROM documents GROUP BY status`
    );
    return rows;
  },

  async getApprovalsTimeline({ days = 30 } = {}) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT DATE(decided_at) AS date, decision, COUNT(*) AS count
       FROM approvals
       WHERE decided_at IS NOT NULL AND decided_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY DATE(decided_at), decision
       ORDER BY date`,
      [days]
    );
    return rows;
  },

  async getUserActivity({ days = 30 } = {}) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT u.full_name, COUNT(a.id) AS decisions_made,
        SUM(CASE WHEN a.decision = 'approved' THEN 1 ELSE 0 END) AS approved_count,
        SUM(CASE WHEN a.decision = 'rejected' THEN 1 ELSE 0 END) AS rejected_count
       FROM approvals a
       JOIN users u ON a.decided_by = u.id
       WHERE a.decided_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
       GROUP BY u.id, u.full_name
       ORDER BY decisions_made DESC
       LIMIT 10`,
      [days]
    );
    return rows;
  },

  async getProcessingTimes() {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT wt.name AS workflow_name,
        AVG(TIMESTAMPDIFF(HOUR, wi.created_at, wi.completed_at)) AS avg_hours,
        MIN(TIMESTAMPDIFF(HOUR, wi.created_at, wi.completed_at)) AS min_hours,
        MAX(TIMESTAMPDIFF(HOUR, wi.created_at, wi.completed_at)) AS max_hours,
        COUNT(*) AS total_completed
       FROM workflow_instances wi
       JOIN workflow_templates wt ON wi.template_id = wt.id
       WHERE wi.status IN ('approved','rejected') AND wi.completed_at IS NOT NULL
       GROUP BY wt.id, wt.name`
    );
    return rows;
  },
};

module.exports = DashboardService;
