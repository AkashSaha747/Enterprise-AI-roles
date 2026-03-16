const jwt = require('jsonwebtoken');
const logger = require('../utils/logger');
const documentHandler = require('./handlers/document.handler');
const workflowHandler = require('./handlers/workflow.handler');
const notificationHandler = require('./handlers/notification.handler');

const setupSocketHandlers = (io) => {
  // Authentication middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const tokenStr = token.startsWith('Bearer ') ? token.slice(7) : token;
      const decoded = jwt.verify(tokenStr, process.env.ACCESS_TOKEN_SECRET);
      socket.user = decoded;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    const { user } = socket;
    logger.info(`Socket connected: user=${user.id}, socket=${socket.id}`);

    // Join personal and role rooms
    socket.join(`user:${user.id}`);
    socket.join(`role:${user.role_name}`);

    // Register handlers
    documentHandler(socket, io);
    workflowHandler(socket, io);
    notificationHandler(socket, io);

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: user=${user.id}, socket=${socket.id}`);
    });

    socket.on('error', (err) => {
      logger.error(`Socket error: user=${user.id}, error=${err.message}`);
    });
  });
};

module.exports = setupSocketHandlers;
