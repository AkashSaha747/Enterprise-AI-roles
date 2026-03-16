const router = require('express').Router();
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const { uploadLimiter } = require('../middleware/rateLimiter');
const { uploadSchema, updateSchema, extractSchema, listQuerySchema } = require('../validators/document.validator');
const ctrl = require('../controllers/documents.controller');

router.use(authenticate);

router.get('/', authorize('documents:read'), validate(listQuerySchema, 'query'), ctrl.list);
router.get('/:id', authorize('documents:read'), ctrl.getById);
router.post('/upload', authorize('documents:create'), uploadLimiter, upload.single('file'), validate(uploadSchema), ctrl.upload);
router.post('/:id/extract', authorize('documents:create'), validate(extractSchema), ctrl.triggerExtract);
router.put('/:id', authorize('documents:update'), validate(updateSchema), ctrl.update);
router.delete('/:id', authorize('documents:delete'), ctrl.delete);
router.get('/:id/versions', authorize('documents:read'), ctrl.getVersions);
router.post('/:id/versions', authorize('documents:update'), uploadLimiter, upload.single('file'), ctrl.uploadNewVersion);
router.get('/:id/download', authorize('documents:read'), ctrl.download);
router.get('/:id/extracted-data', authorize('documents:read'), ctrl.getExtractedData);

module.exports = router;
