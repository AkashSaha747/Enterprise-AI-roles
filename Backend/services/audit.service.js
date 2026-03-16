const AuditModel = require('../models/audit.model');

const AuditService = {
  async log({ entityType, entityId, action, oldValues, newValues, performedBy, req }) {
    const ipAddress = req ? (req.headers['x-forwarded-for'] || req.ip) : null;
    const userAgent = req ? req.headers['user-agent'] : null;

    return AuditModel.create({
      entityType,
      entityId,
      action,
      oldValues,
      newValues,
      performedBy,
      ipAddress,
      userAgent,
    });
  },

  async getLogs(filters) {
    return AuditModel.findAll(filters);
  },

  async getByEntity(entityType, entityId) {
    return AuditModel.findByEntity(entityType, entityId);
  },
};

module.exports = AuditService;
