const mysql = require('mysql2/promise');
const logger = require('../utils/logger');

let pool;

const initDB = async () => {
  pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT, 10) || 4000,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: true } : false,
    connectionLimit: parseInt(process.env.DB_CONNECTION_LIMIT, 10) || 10,
    waitForConnections: true,
    queueLimit: 0,
    enableKeepAlive: true,
    keepAliveInitialDelay: 10000,
  });

  const conn = await pool.getConnection();
  await conn.ping();
  conn.release();
  logger.info('MySQL connection pool established');
  return pool;
};

const getPool = () => {
  if (!pool) throw new Error('Database not initialized. Call initDB() first.');
  return pool;
};

module.exports = { initDB, getPool };
