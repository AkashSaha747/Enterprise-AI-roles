const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const validate = require('../middleware/validate');
const { createTemplateSchema, startWorkflowSchema } = require('../validators/workflow.validator');
const ctrl = require('../controllers/workflows.controller');

router.use(authenticate);

router.get('/templates', authorize('workflows:read'), ctrl.listTemplates);
router.post('/templates', authorize('workflows:manage'), validate(createTemplateSchema), ctrl.createTemplate);
router.put('/templates/:id', authorize('workflows:manage'), ctrl.updateTemplate);
router.post('/start', authorize('workflows:create'), validate(startWorkflowSchema), ctrl.startWorkflow);
router.get('/instances', authorize('workflows:read'), ctrl.listInstances);
router.get('/instances/:id', authorize('workflows:read'), ctrl.getInstance);
router.post('/instances/:id/cancel', authorize('workflows:manage'), ctrl.cancelWorkflow);

module.exports = router;
