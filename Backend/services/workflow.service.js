const WorkflowModel = require('../models/workflow.model');
const ApprovalModel = require('../models/approval.model');
const DocumentModel = require('../models/document.model');
const RoleModel = require('../models/role.model');
const { AppError } = require('../middleware/errorHandler');
const { WORKFLOW_STATUS, DOCUMENT_STATUS } = require('../utils/constants');
const logger = require('../utils/logger');

const WorkflowService = {
  async startWorkflow({ documentId, templateId, startedBy }) {
    // Check document exists and is parsed
    const doc = await DocumentModel.findById(documentId);
    if (!doc) throw new AppError('Document not found', 404);
    if (!['parsed', 'extraction_failed'].includes(doc.status)) {
      throw new AppError('Document must be parsed before starting a workflow', 400);
    }

    // Check no active workflow
    const activeWf = await WorkflowModel.findActiveByDocument(documentId);
    if (activeWf) throw new AppError('Document already has an active workflow', 409);

    // Get template
    const template = await WorkflowModel.findTemplateById(templateId);
    if (!template) throw new AppError('Workflow template not found', 404);

    const steps = typeof template.steps_json === 'string'
      ? JSON.parse(template.steps_json) : template.steps_json;

    // Create workflow instance
    const instanceId = await WorkflowModel.createInstance({
      documentId,
      templateId,
      totalSteps: steps.length,
      startedBy,
    });

    // Update document status
    await DocumentModel.updateStatus(documentId, DOCUMENT_STATUS.IN_REVIEW);

    // Create first step approval
    const firstStep = steps[0];
    const role = await RoleModel.findByName(firstStep.required_role);

    await ApprovalModel.create({
      workflowInstanceId: instanceId,
      stepNumber: 1,
      stepName: firstStep.name,
      assignedRoleId: role ? role.id : null,
    });

    logger.info(`Workflow started: instance=${instanceId}, document=${documentId}, template=${templateId}`);
    return WorkflowModel.findInstanceById(instanceId);
  },

  async advanceWorkflow(workflowInstanceId, approvalDecision) {
    const instance = await WorkflowModel.findInstanceById(workflowInstanceId);
    if (!instance) throw new AppError('Workflow instance not found', 404);

    const steps = typeof instance.steps_json === 'string'
      ? JSON.parse(instance.steps_json) : instance.steps_json;

    if (approvalDecision === 'rejected') {
      await WorkflowModel.updateInstance(workflowInstanceId, {
        status: WORKFLOW_STATUS.REJECTED,
        completedAt: new Date(),
      });
      await DocumentModel.updateStatus(instance.document_id, DOCUMENT_STATUS.REJECTED);
      logger.info(`Workflow rejected: instance=${workflowInstanceId}`);
      return { action: 'rejected', workflowInstanceId, documentId: instance.document_id };
    }

    if (approvalDecision === 'returned') {
      // Reset to step 1
      await WorkflowModel.updateInstance(workflowInstanceId, { currentStep: 1 });
      const firstStep = steps[0];
      const role = await RoleModel.findByName(firstStep.required_role);
      await ApprovalModel.create({
        workflowInstanceId,
        stepNumber: 1,
        stepName: firstStep.name,
        assignedRoleId: role ? role.id : null,
      });
      logger.info(`Workflow returned to step 1: instance=${workflowInstanceId}`);
      return { action: 'returned', workflowInstanceId, documentId: instance.document_id, firstStepRole: firstStep.required_role, firstStepName: firstStep.name };
    }

    // Approved - advance to next step
    if (instance.current_step < instance.total_steps) {
      const nextStepIdx = instance.current_step; // 0-indexed for array
      const nextStep = steps[nextStepIdx];
      const role = await RoleModel.findByName(nextStep.required_role);

      await WorkflowModel.updateInstance(workflowInstanceId, {
        currentStep: instance.current_step + 1,
      });

      await ApprovalModel.create({
        workflowInstanceId,
        stepNumber: instance.current_step + 1,
        stepName: nextStep.name,
        assignedRoleId: role ? role.id : null,
      });

      logger.info(`Workflow advanced to step ${instance.current_step + 1}: instance=${workflowInstanceId}`);
      return { action: 'advanced', workflowInstanceId, nextStep: instance.current_step + 1, nextStepRole: nextStep.required_role, nextStepName: nextStep.name, documentId: instance.document_id };
    }

    // Last step approved - workflow complete
    await WorkflowModel.updateInstance(workflowInstanceId, {
      status: WORKFLOW_STATUS.APPROVED,
      completedAt: new Date(),
    });
    await DocumentModel.updateStatus(instance.document_id, DOCUMENT_STATUS.APPROVED);

    logger.info(`Workflow approved: instance=${workflowInstanceId}`);
    return { action: 'completed', workflowInstanceId, documentId: instance.document_id };
  },

  async cancelWorkflow(workflowInstanceId) {
    const instance = await WorkflowModel.findInstanceById(workflowInstanceId);
    if (!instance) throw new AppError('Workflow instance not found', 404);
    if (['approved', 'rejected', 'cancelled'].includes(instance.status)) {
      throw new AppError('Cannot cancel a completed workflow', 400);
    }

    await WorkflowModel.updateInstance(workflowInstanceId, {
      status: WORKFLOW_STATUS.CANCELLED,
      completedAt: new Date(),
    });

    return { cancelled: true };
  },
};

module.exports = WorkflowService;
