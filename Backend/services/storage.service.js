const fs = require('fs');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { getSupabase } = require('../config/supabase');
const logger = require('../utils/logger');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');
const BUCKET = process.env.SUPABASE_BUCKET || 'docflow-files';

const StorageService = {
  async uploadFile(fileBuffer, originalFilename, mimeType) {
    const ext = path.extname(originalFilename);
    const key = `${Date.now()}-${uuidv4()}${ext}`;
    const supabase = getSupabase();

    if (supabase) {
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(key, fileBuffer, {
          contentType: mimeType,
          upsert: false,
        });

      if (error) throw new Error(`Supabase upload failed: ${error.message}`);
      logger.info(`File uploaded to Supabase: ${key}`);
      return { storagePath: key, storageType: 's3' };
    }

    // Fallback: local storage
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    const localPath = path.join(UPLOADS_DIR, key);
    fs.writeFileSync(localPath, fileBuffer);
    logger.info(`File saved locally: ${key}`);
    return { storagePath: key, storageType: 'local' };
  },

  async getFileBuffer(storagePath, storageType) {
    if (storageType === 's3') {
      const supabase = getSupabase();
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .download(storagePath);

      if (error) throw new Error(`Supabase download failed: ${error.message}`);
      const arrayBuffer = await data.arrayBuffer();
      return Buffer.from(arrayBuffer);
    }

    // Local
    const localPath = path.join(UPLOADS_DIR, storagePath);
    return fs.readFileSync(localPath);
  },

  async getDownloadUrl(storagePath, storageType) {
    if (storageType === 's3') {
      const supabase = getSupabase();
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .createSignedUrl(storagePath, 3600);

      if (error) throw new Error(`Supabase signed URL failed: ${error.message}`);
      return data.signedUrl;
    }

    // For local, return null (API endpoint will stream the file)
    return null;
  },

  async deleteFile(storagePath, storageType) {
    if (storageType === 's3') {
      const supabase = getSupabase();
      const { error } = await supabase.storage
        .from(BUCKET)
        .remove([storagePath]);

      if (error) throw new Error(`Supabase delete failed: ${error.message}`);
      return;
    }

    const localPath = path.join(UPLOADS_DIR, storagePath);
    if (fs.existsSync(localPath)) {
      fs.unlinkSync(localPath);
    }
  },

  async listAllFiles() {
    const supabase = getSupabase();
    if (!supabase) return [];

    const allFiles = [];
    let offset = 0;
    const batchSize = 100;

    while (true) {
      const { data, error } = await supabase.storage
        .from(BUCKET)
        .list('', { limit: batchSize, offset });

      if (error) throw new Error(`Supabase list failed: ${error.message}`);
      if (!data || data.length === 0) break;

      allFiles.push(...data);
      if (data.length < batchSize) break;
      offset += batchSize;
    }

    return allFiles;
  },

  async purgeAll() {
    const supabase = getSupabase();
    const files = await this.listAllFiles();

    if (files.length === 0) return { deleted: 0 };

    const filePaths = files.map(f => f.name);

    // Supabase allows removing in batches
    const batchSize = 100;
    let totalDeleted = 0;

    for (let i = 0; i < filePaths.length; i += batchSize) {
      const batch = filePaths.slice(i, i + batchSize);
      const { error } = await supabase.storage.from(BUCKET).remove(batch);
      if (error) {
        logger.error(`Purge batch failed: ${error.message}`);
      } else {
        totalDeleted += batch.length;
      }
    }

    // Also clean local uploads
    if (fs.existsSync(UPLOADS_DIR)) {
      const localFiles = fs.readdirSync(UPLOADS_DIR);
      for (const f of localFiles) {
        fs.unlinkSync(path.join(UPLOADS_DIR, f));
        totalDeleted++;
      }
    }

    return { deleted: totalDeleted };
  },

  async getStorageStats() {
    const files = await this.listAllFiles();
    const totalSize = files.reduce((sum, f) => sum + (f.metadata?.size || 0), 0);

    return {
      fileCount: files.length,
      totalSizeBytes: totalSize,
      files: files.map(f => ({
        name: f.name,
        size: f.metadata?.size || 0,
        created: f.created_at,
        mimetype: f.metadata?.mimetype,
      })),
    };
  },
};

module.exports = StorageService;
