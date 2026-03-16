const { createClient } = require('@supabase/supabase-js');
const logger = require('../utils/logger');

let supabase = null;

const initSupabase = async () => {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
    logger.warn('Supabase not configured — file uploads will use local storage.');
    return null;
  }

  supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

  // Ensure the storage bucket exists
  const bucket = process.env.SUPABASE_BUCKET || 'docflow-files';
  const { error } = await supabase.storage.getBucket(bucket);
  if (error && error.message.includes('not found')) {
    const { error: createErr } = await supabase.storage.createBucket(bucket, {
      public: false,
      fileSizeLimit: (parseInt(process.env.MAX_FILE_SIZE_MB, 10) || 25) * 1024 * 1024,
    });
    if (createErr) {
      logger.warn(`Could not create bucket: ${createErr.message}. You may need to create it manually in Supabase dashboard.`);
    } else {
      logger.info(`Supabase bucket "${bucket}" created`);
    }
  }

  logger.info('Supabase client initialized');
  return supabase;
};

const getSupabase = () => supabase;

module.exports = { initSupabase, getSupabase };
