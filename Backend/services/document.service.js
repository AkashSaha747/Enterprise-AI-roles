const pdfParse = require('pdf-parse');
const XLSX = require('xlsx');
const DocumentModel = require('../models/document.model');
const StorageService = require('./storage.service');
const AIService = require('./ai.service');
const AuditService = require('./audit.service');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const DocumentService = {
  async uploadDocument({ file, title, description, userId }) {
    const { storagePath, storageType } = await StorageService.uploadFile(
      file.buffer, file.originalname, file.mimetype
    );

    const docId = await DocumentModel.create({
      title: title || file.originalname,
      description,
      originalFilename: file.originalname,
      mimeType: file.mimetype,
      fileSizeBytes: file.size,
      storagePath,
      storageType,
      uploadedBy: userId,
    });

    return DocumentModel.findById(docId);
  },

  async parseAndExtract(documentId, documentType = 'general') {
    const doc = await DocumentModel.findById(documentId);
    if (!doc) throw new AppError('Document not found', 404);

    // Update status to parsing
    await DocumentModel.updateStatus(documentId, 'parsing');

    try {
      // Get file buffer
      const fileBuffer = await StorageService.getFileBuffer(doc.storage_path, doc.storage_type);

      let parsedText = '';
      let pageCount = 0;
      const ext = (doc.original_filename || '').toLowerCase();

      if (doc.mime_type === 'application/pdf') {
        // PDF
        const pdfData = await pdfParse(fileBuffer);
        parsedText = pdfData.text;
        pageCount = pdfData.numpages;
      } else if (
        ext.endsWith('.xlsx') || ext.endsWith('.xls') ||
        doc.mime_type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        doc.mime_type === 'application/vnd.ms-excel'
      ) {
        // Excel
        const workbook = XLSX.read(fileBuffer, { type: 'buffer' });
        const texts = [];
        for (const sheetName of workbook.SheetNames) {
          const sheet = workbook.Sheets[sheetName];
          const csv = XLSX.utils.sheet_to_csv(sheet);
          texts.push(`--- Sheet: ${sheetName} ---\n${csv}`);
        }
        parsedText = texts.join('\n\n');
        pageCount = workbook.SheetNames.length;
      } else if (ext.endsWith('.csv') || doc.mime_type === 'text/csv') {
        // CSV
        parsedText = fileBuffer.toString('utf-8');
        pageCount = 1;
      } else if (
        ext.endsWith('.docx') ||
        doc.mime_type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      ) {
        // DOCX — extract raw text from XML
        const zip = XLSX.read(fileBuffer, { type: 'buffer', bookType: 'docx' });
        // Fallback: read as plain text
        parsedText = fileBuffer.toString('utf-8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        pageCount = 1;
      } else {
        // Plain text fallback
        parsedText = fileBuffer.toString('utf-8');
        pageCount = 1;
      }

      if (!parsedText || parsedText.trim().length === 0) {
        await DocumentModel.updateStatus(documentId, 'extraction_failed');
        throw new AppError('Could not extract text from document', 422);
      }

      // AI extraction
      let extractedData = null;
      let extractionModel = null;
      let extractionPrompt = null;

      try {
        const result = await AIService.extractDocumentData(parsedText, documentType);
        extractedData = result.data;
        extractionModel = result.model;
        extractionPrompt = result.prompt;
      } catch (aiErr) {
        logger.warn(`AI extraction failed for document ${documentId}: ${aiErr.message}`);
        // Still save parsed text even if AI fails
      }

      await DocumentModel.updateExtractedData(documentId, {
        extractedData,
        extractionModel,
        extractionPrompt,
        parsedText,
        pageCount,
      });

      if (!extractedData) {
        await DocumentModel.updateStatus(documentId, 'extraction_failed');
      }

      return DocumentModel.findById(documentId);
    } catch (err) {
      if (err instanceof AppError) throw err;
      await DocumentModel.updateStatus(documentId, 'extraction_failed');
      logger.error(`Parse/extract failed for document ${documentId}:`, err);
      throw new AppError('Document processing failed', 500);
    }
  },

  async getById(id) {
    return DocumentModel.findById(id);
  },

  async list(filters) {
    return DocumentModel.findAll(filters);
  },

  async update(id, data) {
    return DocumentModel.update(id, data);
  },

  async delete(id) {
    const doc = await DocumentModel.findById(id);
    if (!doc) throw new AppError('Document not found', 404);

    await StorageService.deleteFile(doc.storage_path, doc.storage_type);
    return DocumentModel.delete(id);
  },

  async getDownloadInfo(id) {
    const doc = await DocumentModel.findById(id);
    if (!doc) throw new AppError('Document not found', 404);

    const url = await StorageService.getDownloadUrl(doc.storage_path, doc.storage_type);
    return { document: doc, downloadUrl: url };
  },

  async uploadNewVersion({ documentId, file, changeSummary, userId }) {
    const doc = await DocumentModel.findById(documentId);
    if (!doc) throw new AppError('Document not found', 404);

    // Save current as version
    await DocumentModel.createVersion({
      documentId,
      versionNumber: doc.current_version,
      storagePath: doc.storage_path,
      fileSizeBytes: doc.file_size_bytes,
      extractedData: doc.extracted_data,
      parsedText: doc.parsed_text,
      changeSummary,
      createdBy: userId,
    });

    // Upload new file
    const { storagePath, storageType } = await StorageService.uploadFile(
      file.buffer, file.originalname, file.mimetype
    );

    const pool = require('../config/db').getPool();
    await pool.execute(
      `UPDATE documents SET storage_path = ?, storage_type = ?, file_size_bytes = ?,
       original_filename = ?, mime_type = ?, current_version = current_version + 1,
       status = 'uploaded', extracted_data = NULL, parsed_text = NULL WHERE id = ?`,
      [storagePath, storageType, file.size, file.originalname, file.mimetype, documentId]
    );

    return DocumentModel.findById(documentId);
  },

  async getVersions(documentId) {
    return DocumentModel.getVersions(documentId);
  },
};

module.exports = DocumentService;
