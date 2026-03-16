const StorageService = require('../services/storage.service');
const DocumentModel = require('../models/document.model');
const AuditService = require('../services/audit.service');
const { getPool } = require('../config/db');
const logger = require('../utils/logger');

const StorageController = {
  async getStats(req, res) {
    const stats = await StorageService.getStorageStats();

    // Also get DB document count
    const dbCount = await DocumentModel.count();

    res.json({
      success: true,
      data: {
        cloud: {
          fileCount: stats.fileCount,
          totalSizeBytes: stats.totalSizeBytes,
          files: stats.files,
        },
        database: {
          documentCount: dbCount,
        },
      },
    });
  },

  async purge(req, res) {
    const pool = getPool();

    // 1. Purge files from cloud storage
    const { deleted } = await StorageService.purgeAll();
    logger.info(`Purged ${deleted} files from storage`);

    // 2. Delete all document versions from DB
    await pool.execute(`DELETE FROM document_versions`);

    // 3. Delete related approvals and workflow instances
    await pool.execute(`DELETE FROM approvals`);
    await pool.execute(`DELETE FROM workflow_instances`);

    // 4. Delete all documents from DB
    await pool.execute(`DELETE FROM documents`);

    // 5. Audit log
    await AuditService.log({
      entityType: 'storage',
      entityId: 0,
      action: 'purged',
      newValues: { filesDeleted: deleted },
      performedBy: req.user.id,
      req,
    });

    res.json({
      success: true,
      message: `Storage cleared. ${deleted} files removed.`,
      data: { filesDeleted: deleted },
    });
  },
};

module.exports = StorageController;
