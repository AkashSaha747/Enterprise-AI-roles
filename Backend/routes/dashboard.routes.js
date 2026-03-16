const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const ctrl = require('../controllers/dashboard.controller');

router.use(authenticate);
router.use(authorize('dashboard:read'));

router.get('/stats', ctrl.getStats);
router.get('/documents-by-status', ctrl.docsByStatus);
router.get('/approvals-timeline', ctrl.approvalsTimeline);
router.get('/user-activity', ctrl.userActivity);
router.get('/processing-times', ctrl.processingTimes);

module.exports = router;
