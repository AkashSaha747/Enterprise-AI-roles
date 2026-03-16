const NotificationService = require('../services/notification.service');

const NotificationsController = {
  async list(req, res) {
    const { page = 1, limit = 20, unread_only } = req.query;
    const result = await NotificationService.getUserNotifications(req.user.id, {
      page, limit, unreadOnly: unread_only === 'true',
    });
    res.json({ success: true, data: result.data, total: result.total });
  },

  async unreadCount(req, res) {
    const count = await NotificationService.getUnreadCount(req.user.id);
    res.json({ success: true, data: { count } });
  },

  async markRead(req, res) {
    await NotificationService.markAsRead(parseInt(req.params.id), req.user.id);
    res.json({ success: true });
  },

  async markAllRead(req, res) {
    await NotificationService.markAllAsRead(req.user.id);
    res.json({ success: true });
  },
};

module.exports = NotificationsController;
