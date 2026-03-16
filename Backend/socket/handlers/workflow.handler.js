const logger = require('../../utils/logger');

module.exports = (socket, io) => {
  socket.on('join:workflow', (workflowId) => {
    socket.join(`workflow:${workflowId}`);
    logger.debug(`User ${socket.user.id} joined workflow:${workflowId}`);
  });

  socket.on('leave:workflow', (workflowId) => {
    socket.leave(`workflow:${workflowId}`);
    logger.debug(`User ${socket.user.id} left workflow:${workflowId}`);
  });
};
