const WorkflowModel = require('../models/workflow.model');
const WorkflowService = require('../services/workflow.service');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');
const { AppError } = require('../middleware/errorHandler');
const { formatPaginationResponse } = require('../utils/helpers');

const WorkflowsController = {
  async listTemplates(req, res) {
    const templates = await WorkflowModel.findAllTemplates();
    res.json({ success: true, data: templates });
  },

  async createTemplate(req, res) {
    const { name, description, steps } = req.body;
    const templateId = await WorkflowModel.createTemplate({
      name,
      description,
      stepsJson: steps,
      createdBy: req.user.id,
    });

    await AuditService.log({
      entityType: 'workflow_template', entityId: templateId, action: 'created',
      newValues: { name, steps_count: steps.length },
      performedBy: req.user.id, req,
    });

    const template = await WorkflowModel.findTemplateById(templateId);
    res.status(201).json({ success: true, data: template });
  },

  async updateTemplate(req, res) {
    const { id } = req.params;
    const template = await WorkflowModel.findTemplateById(id);
    if (!template) throw new AppError('Template not found', 404);

    const { name, description, steps } = req.body;
    await WorkflowModel.updateTemplate(id, {
      name,
      description,
      stepsJson: steps,
    });

    const updated = await WorkflowModel.findTemplateById(id);
    res.json({ success: true, data: updated });
  },

  async startWorkflow(req, res) {
    const { document_id, template_id } = req.body;

    const instance = await WorkflowService.startWorkflow({
      documentId: document_id,
      templateId: template_id,
      startedBy: req.user.id,
    });

    await AuditService.log({
      entityType: 'workflow', entityId: instance.id, action: 'started',
      newValues: { document_id, template_id },
      performedBy: req.user.id, req,
    });

    // Notify users with the role assigned to step 1 (the first approvers)
    const steps = typeof instance.steps_json === 'string'
      ? JSON.parse(instance.steps_json) : instance.steps_json;
    const firstStepRole = steps[0]?.required_role;
    const docTitle = instance.document_title || `Document #${document_id}`;

    if (firstStepRole) {
      await NotificationService.notifyRole(firstStepRole, {
        type: 'approval_required',
        title: 'Approval Required',
        message: `"${docTitle}" needs your approval (Step 1: ${steps[0].name}).`,
        referenceType: 'workflow',
        referenceId: instance.id,
      }, req.user.id);
    }

    // Also notify admins
    await NotificationService.notifyRole('admin', {
      type: 'workflow_started',
      title: 'Workflow Started',
      message: `Approval workflow started for "${docTitle}" by ${req.user.full_name || 'a user'}.`,
      referenceType: 'workflow',
      referenceId: instance.id,
    }, req.user.id);

    const io = req.app.get('io');
    if (io) {
      NotificationService.emitDocumentStatusChange(io, document_id, 'parsed', 'in_review');
    }

    res.status(201).json({ success: true, data: instance });
  },

  async listInstances(req, res) {
    const { page = 1, limit = 20, status, document_id } = req.query;
    const result = await WorkflowModel.findAllInstances({
      status, documentId: document_id, page, limit,
    });
    res.json({ success: true, ...formatPaginationResponse(result.data, { page, limit, total: result.total }) });
  },

  async getInstance(req, res) {
    const instance = await WorkflowModel.findInstanceById(req.params.id);
    if (!instance) throw new AppError('Workflow instance not found', 404);

    // Fetch all approvals for this workflow with decider names
    const { getPool } = require('../config/db');
    const pool = getPool();
    const [approvals] = await pool.execute(
      `SELECT a.*, u.full_name AS decided_by_name
       FROM approvals a
       LEFT JOIN users u ON a.decided_by = u.id
       WHERE a.workflow_instance_id = ?
       ORDER BY a.step_number ASC, a.created_at ASC`,
      [req.params.id]
    );

    res.json({ success: true, data: { ...instance, approvals } });
  },

  async cancelWorkflow(req, res) {
    const result = await WorkflowService.cancelWorkflow(parseInt(req.params.id));

    await AuditService.log({
      entityType: 'workflow', entityId: parseInt(req.params.id), action: 'cancelled',
      performedBy: req.user.id, req,
    });

    res.json({ success: true, data: result });
  },
};

module.exports = WorkflowsController;
