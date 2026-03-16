const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const ctrl = require('../controllers/users.controller');

router.use(authenticate);

router.get('/', authorize('users:read'), ctrl.list);
router.get('/roles', ctrl.getRoles);
router.get('/:id', authorize('users:read'), ctrl.getById);
router.put('/:id', authorize('users:update'), ctrl.update);
router.patch('/:id/role', authorize('users:manage_roles'), ctrl.changeRole);
router.delete('/:id', authorize('users:delete'), ctrl.deactivate);

module.exports = router;
