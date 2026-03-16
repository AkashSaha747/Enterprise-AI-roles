const AuditService = require('../services/audit.service');
const { formatPaginationResponse } = require('../utils/helpers');

const AuditController = {
  async getLogs(req, res) {
    const { page = 1, limit = 50, entity_type, action, performed_by } = req.query;
    const result = await AuditService.getLogs({
      page, limit, entityType: entity_type, action, performedBy: performed_by,
    });
    res.json({ success: true, ...formatPaginationResponse(result.data, { page, limit, total: result.total }) });
  },

  async getByEntity(req, res) {
    const { type, id } = req.params;
    const data = await AuditService.getByEntity(type, parseInt(id));
    res.json({ success: true, data });
  },

  async getByUser(req, res) {
    const { userId } = req.params;
    const { page = 1, limit = 50 } = req.query;
    const result = await AuditService.getLogs({ page, limit, performedBy: parseInt(userId) });
    res.json({ success: true, ...formatPaginationResponse(result.data, { page, limit, total: result.total }) });
  },
};

module.exports = AuditController;
