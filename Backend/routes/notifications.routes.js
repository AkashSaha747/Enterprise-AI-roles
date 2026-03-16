const express = require('express');
const router = express.Router();
const { authenticate } = require('../middleware/auth');
const NotificationsController = require('../controllers/notifications.controller');

router.use(authenticate);

router.get('/', NotificationsController.list);
router.get('/unread-count', NotificationsController.unreadCount);
router.post('/:id/read', NotificationsController.markRead);
router.post('/read-all', NotificationsController.markAllRead);

module.exports = router;
