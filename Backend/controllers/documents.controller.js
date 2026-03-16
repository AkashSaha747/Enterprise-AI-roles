const DocumentService = require('../services/document.service');
const StorageService = require('../services/storage.service');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');
const { AppError } = require('../middleware/errorHandler');
const { formatPaginationResponse } = require('../utils/helpers');
const path = require('path');
const fs = require('fs');

const DocumentsController = {
  async upload(req, res) {
    if (!req.file) throw new AppError('No file uploaded', 400);

    const document = await DocumentService.uploadDocument({
      file: req.file,
      title: req.body.title,
      description: req.body.description,
      userId: req.user.id,
    });

    await AuditService.log({
      entityType: 'document', entityId: document.id, action: 'created',
      newValues: { title: document.title, filename: document.original_filename },
      performedBy: req.user.id, req,
    });

    // Notify admins & managers about the new document (not the uploader themselves)
    await NotificationService.notifyRoles(['admin', 'manager'], {
      type: 'document_uploaded',
      title: 'New Document Uploaded',
      message: `"${document.title || document.original_filename}" was uploaded by ${req.user.full_name || 'a user'}.`,
      referenceType: 'document',
      referenceId: document.id,
    }, req.user.id);

    const io = req.app.get('io');
    if (io) {
      io.to(`user:${req.user.id}`).emit('document:uploaded', { documentId: document.id });
    }

    res.status(201).json({ success: true, data: document });
  },

  async list(req, res) {
    const { page = 1, limit = 20, status, search } = req.query;
    const result = await DocumentService.list({ status, page, limit, search });
    res.json({ success: true, ...formatPaginationResponse(result.data, { page, limit, total: result.total }) });
  },

  async getById(req, res) {
    const doc = await DocumentService.getById(req.params.id);
    if (!doc) throw new AppError('Document not found', 404);
    res.json({ success: true, data: doc });
  },

  async update(req, res) {
    const { id } = req.params;
    const doc = await DocumentService.getById(id);
    if (!doc) throw new AppError('Document not found', 404);

    await DocumentService.update(id, req.body);

    await AuditService.log({
      entityType: 'document', entityId: parseInt(id), action: 'updated',
      oldValues: { title: doc.title, description: doc.description },
      newValues: req.body,
      performedBy: req.user.id, req,
    });

    const updated = await DocumentService.getById(id);
    res.json({ success: true, data: updated });
  },

  async delete(req, res) {
    const { id } = req.params;
    const doc = await DocumentService.getById(id);
    if (!doc) throw new AppError('Document not found', 404);

    await DocumentService.delete(id);

    await AuditService.log({
      entityType: 'document', entityId: parseInt(id), action: 'deleted',
      oldValues: { title: doc.title },
      performedBy: req.user.id, req,
    });

    res.json({ success: true, message: 'Document deleted' });
  },

  async triggerExtract(req, res) {
    const { id } = req.params;
    const doc = await DocumentService.getById(id);
    if (!doc) throw new AppError('Document not found', 404);

    const documentType = req.body.document_type || 'general';

    // Respond immediately
    res.json({ success: true, message: 'Extraction started' });

    // Process in background
    const io = req.app.get('io');
    if (io) {
      NotificationService.emitDocumentStatusChange(io, parseInt(id), doc.status, 'parsing');
    }

    try {
      const result = await DocumentService.parseAndExtract(parseInt(id), documentType);
      if (io) {
        NotificationService.emitDocumentStatusChange(io, parseInt(id), 'parsing', result.status);
      }
    } catch (err) {
      if (io) {
        NotificationService.emitDocumentStatusChange(io, parseInt(id), 'parsing', 'extraction_failed');
      }
    }
  },

  async download(req, res) {
    const { id } = req.params;
    const doc = await DocumentService.getById(id);
    if (!doc) throw new AppError('Document not found', 404);

    res.setHeader('Content-Disposition', `attachment; filename="${doc.original_filename}"`);
    res.setHeader('Content-Type', doc.mime_type || 'application/octet-stream');

    if (doc.storage_type === 's3') {
      // Download from Supabase and pipe to response
      const fileBuffer = await StorageService.getFileBuffer(doc.storage_path, doc.storage_type);
      return res.send(fileBuffer);
    }

    // Local file: stream it
    const filePath = path.join(__dirname, '..', 'uploads', doc.storage_path);
    if (!fs.existsSync(filePath)) throw new AppError('File not found on disk', 404);
    fs.createReadStream(filePath).pipe(res);
  },

  async getExtractedData(req, res) {
    const doc = await DocumentService.getById(req.params.id);
    if (!doc) throw new AppError('Document not found', 404);
    res.json({
      success: true,
      data: {
        extracted_data: doc.extracted_data,
        extraction_model: doc.extraction_model,
        page_count: doc.page_count,
        status: doc.status,
      },
    });
  },

  async getVersions(req, res) {
    const versions = await DocumentService.getVersions(req.params.id);
    res.json({ success: true, data: versions });
  },

  async uploadNewVersion(req, res) {
    if (!req.file) throw new AppError('No file uploaded', 400);

    const document = await DocumentService.uploadNewVersion({
      documentId: parseInt(req.params.id),
      file: req.file,
      changeSummary: req.body.change_summary,
      userId: req.user.id,
    });

    await AuditService.log({
      entityType: 'document', entityId: document.id, action: 'new_version',
      newValues: { version: document.current_version, filename: document.original_filename },
      performedBy: req.user.id, req,
    });

    res.status(201).json({ success: true, data: document });
  },
};

module.exports = DocumentsController;
