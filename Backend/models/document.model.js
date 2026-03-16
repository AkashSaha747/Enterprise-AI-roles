const { getPool } = require('../config/db');

const DocumentModel = {
  async create({ title, description, originalFilename, mimeType, fileSizeBytes, storagePath, storageType, uploadedBy }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO documents (title, description, original_filename, mime_type, file_size_bytes, storage_path, storage_type, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [title, description || null, originalFilename, mimeType, fileSizeBytes, storagePath, storageType || 'local', uploadedBy]
    );
    return result.insertId;
  },

  async findById(id) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT d.*, u.full_name AS uploader_name
       FROM documents d JOIN users u ON d.uploaded_by = u.id
       WHERE d.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async findAll({ status, uploadedBy, page = 1, limit = 20, search }) {
    const pool = getPool();
    let query = `SELECT d.*, u.full_name AS uploader_name
                 FROM documents d JOIN users u ON d.uploaded_by = u.id WHERE 1=1`;
    const params = [];

    if (status) { query += ` AND d.status = ?`; params.push(status); }
    if (uploadedBy) { query += ` AND d.uploaded_by = ?`; params.push(uploadedBy); }
    if (search) {
      query += ` AND (d.title LIKE ? OR d.original_filename LIKE ?)`;
      params.push(`%${search}%`, `%${search}%`);
    }

    const countQuery = `SELECT COUNT(*) AS total FROM (${query}) AS t`;
    const [countRows] = await pool.execute(countQuery, params);
    const total = countRows[0]?.total || 0;

    const limitNum = parseInt(limit);
    const offsetNum = (parseInt(page) - 1) * limitNum;
    query += ` ORDER BY d.created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const [rows] = await pool.execute(query, params);
    return { data: rows, total };
  },

  async updateStatus(id, status) {
    const pool = getPool();
    const [result] = await pool.execute(`UPDATE documents SET status = ? WHERE id = ?`, [status, id]);
    return result.affectedRows;
  },

  async updateExtractedData(id, { extractedData, extractionModel, extractionPrompt, parsedText, pageCount }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `UPDATE documents SET extracted_data = ?, extraction_model = ?, extraction_prompt = ?,
       parsed_text = ?, page_count = ?, status = 'parsed' WHERE id = ?`,
      [JSON.stringify(extractedData), extractionModel, extractionPrompt, parsedText, pageCount, id]
    );
    return result.affectedRows;
  },

  async update(id, { title, description }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `UPDATE documents SET title = COALESCE(?, title), description = COALESCE(?, description) WHERE id = ?`,
      [title || null, description || null, id]
    );
    return result.affectedRows;
  },

  async delete(id) {
    const pool = getPool();
    const [result] = await pool.execute(`DELETE FROM documents WHERE id = ?`, [id]);
    return result.affectedRows;
  },

  async count({ status } = {}) {
    const pool = getPool();
    let query = `SELECT COUNT(*) AS total FROM documents`;
    const params = [];
    if (status) { query += ` WHERE status = ?`; params.push(status); }
    const [rows] = await pool.execute(query, params);
    return rows[0].total;
  },

  // Versions
  async createVersion({ documentId, versionNumber, storagePath, fileSizeBytes, extractedData, parsedText, changeSummary, createdBy }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO document_versions (document_id, version_number, storage_path, file_size_bytes, extracted_data, parsed_text, change_summary, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [documentId, versionNumber, storagePath, fileSizeBytes, extractedData ? JSON.stringify(extractedData) : null, parsedText, changeSummary, createdBy]
    );
    return result.insertId;
  },

  async getVersions(documentId) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT dv.*, u.full_name AS created_by_name
       FROM document_versions dv JOIN users u ON dv.created_by = u.id
       WHERE dv.document_id = ? ORDER BY dv.version_number DESC`,
      [documentId]
    );
    return rows;
  },
};

module.exports = DocumentModel;
