const logger = require('../../utils/logger');

module.exports = (socket, io) => {
  socket.on('join:document', (documentId) => {
    socket.join(`document:${documentId}`);
    logger.debug(`User ${socket.user.id} joined document:${documentId}`);
  });

  socket.on('leave:document', (documentId) => {
    socket.leave(`document:${documentId}`);
    logger.debug(`User ${socket.user.id} left document:${documentId}`);
  });
};
