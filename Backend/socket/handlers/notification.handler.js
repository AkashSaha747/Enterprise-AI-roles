const NotificationService = require('../../services/notification.service');
const logger = require('../../utils/logger');

module.exports = (socket, io) => {
  socket.on('notification:mark_read', async (notificationId) => {
    try {
      await NotificationService.markAsRead(notificationId, socket.user.id);
    } catch (err) {
      logger.error(`Error marking notification read: ${err.message}`);
    }
  });

  socket.on('notification:mark_all_read', async () => {
    try {
      await NotificationService.markAllAsRead(socket.user.id);
    } catch (err) {
      logger.error(`Error marking all notifications read: ${err.message}`);
    }
  });
};
