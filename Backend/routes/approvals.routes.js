const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { decisionSchema } = require('../validators/approval.validator');
const ctrl = require('../controllers/approvals.controller');

router.use(authenticate);

router.get('/pending', authorize('approvals:read'), ctrl.getMyPending);
router.get('/history', authorize('approvals:read'), ctrl.getMyHistory);
router.post('/:id/approve', authorize('approvals:approve'), validate(decisionSchema), ctrl.approve);
router.post('/:id/reject', authorize('approvals:approve'), validate(decisionSchema), ctrl.reject);
router.post('/:id/return', authorize('approvals:approve'), validate(decisionSchema), ctrl.returnForRevision);

module.exports = router;
