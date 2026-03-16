const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const ctrl = require('../controllers/storage.controller');

router.use(authenticate);

// Admin only
router.get('/stats', requireRole('admin'), ctrl.getStats);
router.delete('/purge', requireRole('admin'), ctrl.purge);

module.exports = router;
