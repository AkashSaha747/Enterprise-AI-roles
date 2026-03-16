require('dotenv').config();
require('express-async-errors');

const express = require('express');
const http = require('http');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');

const { initDB } = require('./config/db');
const { initRedis } = require('./config/redis');
const { initSupabase } = require('./config/supabase');
const { initGemini } = require('./config/gemini');
const { initSocket } = require('./config/socket');
const setupSocketHandlers = require('./socket');
const logger = require('./utils/logger');
const { errorHandler } = require('./middleware/errorHandler');

// Routes
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/users.routes');
const documentRoutes = require('./routes/documents.routes');
const workflowRoutes = require('./routes/workflows.routes');
const approvalRoutes = require('./routes/approvals.routes');
const dashboardRoutes = require('./routes/dashboard.routes');
const auditRoutes = require('./routes/audit.routes');
const storageRoutes = require('./routes/storage.routes');
const notificationRoutes = require('./routes/notifications.routes');

const app = express();
const server = http.createServer(app);

async function boot() {
  // 1. Connect to MySQL
  await initDB();

  // 2. Connect to Redis (optional)
  await initRedis();

  // 3. Initialize Supabase Storage (optional)
  await initSupabase();

  // 4. Initialize Gemini AI (optional)
  initGemini();

  // 5. Initialize Socket.IO
  const io = initSocket(server);
  setupSocketHandlers(io);
  app.set('io', io);

  // 6. Global middleware
  app.use(helmet());
  app.use(compression());
  app.use(cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
    credentials: true,
  }));
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use(morgan('combined', {
    stream: { write: (msg) => logger.info(msg.trim()) },
  }));

  // 7. API routes
  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/documents', documentRoutes);
  app.use('/api/workflows', workflowRoutes);
  app.use('/api/approvals', approvalRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/audit', auditRoutes);
  app.use('/api/storage', storageRoutes);
  app.use('/api/notifications', notificationRoutes);

  // 8. Health check
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // 9. 404 handler
  app.use((req, res) => {
    res.status(404).json({ success: false, error: { message: 'Route not found', code: 'NOT_FOUND' } });
  });

  // 10. Global error handler (must be last)
  app.use(errorHandler);

  // 11. Start server
  const PORT = process.env.PORT || 5000;
  server.listen(PORT, () => {
    logger.info(`Server running on port ${PORT} in ${process.env.NODE_ENV || 'development'} mode`);
    logger.info(`Health check: http://localhost:${PORT}/api/health`);
  });
}

boot().catch((err) => {
  logger.error('Failed to start server:', err);
  process.exit(1);
});

// Graceful shutdown — releases port when nodemon restarts or you press Ctrl+C
const shutdown = () => {
  logger.info('Shutting down...');
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 3000);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
