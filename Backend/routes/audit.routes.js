const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const ctrl = require('../controllers/audit.controller');

router.use(authenticate);
router.use(authorize('audit:read'));

router.get('/logs', ctrl.getLogs);
router.get('/logs/entity/:type/:id', ctrl.getByEntity);
router.get('/logs/user/:userId', ctrl.getByUser);

module.exports = router;
