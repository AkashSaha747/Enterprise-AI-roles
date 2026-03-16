const ApprovalService = require('../services/approval.service');
const AuditService = require('../services/audit.service');
const NotificationService = require('../services/notification.service');
const { AppError } = require('../middleware/errorHandler');
const { formatPaginationResponse } = require('../utils/helpers');

const ApprovalsController = {
  async getMyPending(req, res) {
    const approvals = await ApprovalService.getPendingForUser(req.user.id, req.user.role_id, req.user.role_name);
    res.json({ success: true, data: approvals });
  },

  async getMyHistory(req, res) {
    const { page = 1, limit = 20 } = req.query;
    const result = await ApprovalService.getHistoryForUser(req.user.id, { page, limit }, req.user.role_name);
    res.json({ success: true, ...formatPaginationResponse(result.data, { page, limit, total: result.total }) });
  },

  async approve(req, res) {
    const { id } = req.params;
    const { comments } = req.body;

    const result = await ApprovalService.makeDecision(parseInt(id), {
      decision: 'approved',
      comments,
      userId: req.user.id,
      roleId: req.user.role_id,
      roleName: req.user.role_name,
    });

    await AuditService.log({
      entityType: 'approval', entityId: parseInt(id), action: 'approved',
      newValues: { decision: 'approved', comments },
      performedBy: req.user.id, req,
    });

    const approval = result.approval;
    const docTitle = approval?.document_title || `Document #${approval?.document_id}`;
    const wr = result.workflowResult;

    // Notify the document owner that their document was approved at this step
    if (approval?.document_owner_id && approval.document_owner_id !== req.user.id) {
      await NotificationService.create({
        userId: approval.document_owner_id,
        type: 'approval_approved',
        title: 'Document Approved',
        message: `"${docTitle}" was approved at Step ${approval.step_number} by ${req.user.full_name || 'an approver'}.`,
        referenceType: 'approval',
        referenceId: parseInt(id),
      });
    }

    // If workflow advanced, notify users with the next step's role
    if (wr?.action === 'advanced' && wr.nextStepRole) {
      await NotificationService.notifyRole(wr.nextStepRole, {
        type: 'approval_required',
        title: 'Approval Required',
        message: `"${docTitle}" needs your approval (Step ${wr.nextStep}: ${wr.nextStepName}).`,
        referenceType: 'workflow',
        referenceId: wr.workflowInstanceId,
      }, req.user.id);
    }

    // If workflow completed, notify the document owner
    if (wr?.action === 'completed' && approval?.document_owner_id) {
      await NotificationService.create({
        userId: approval.document_owner_id,
        type: 'workflow_completed',
        title: 'Workflow Completed',
        message: `"${docTitle}" has been fully approved! All steps completed.`,
        referenceType: 'workflow',
        referenceId: wr.workflowInstanceId,
      });
    }

    const io = req.app.get('io');
    if (io && wr) {
      if (wr.action === 'advanced') {
        NotificationService.emitWorkflowAdvanced(io, wr.workflowInstanceId, wr.nextStep, null);
      } else if (wr.action === 'completed') {
        NotificationService.emitWorkflowCompleted(io, wr.workflowInstanceId, 'approved');
      }
    }

    res.json({ success: true, data: result });
  },

  async reject(req, res) {
    const { id } = req.params;
    const { comments } = req.body;

    const result = await ApprovalService.makeDecision(parseInt(id), {
      decision: 'rejected',
      comments,
      userId: req.user.id,
      roleId: req.user.role_id,
      roleName: req.user.role_name,
    });

    await AuditService.log({
      entityType: 'approval', entityId: parseInt(id), action: 'rejected',
      newValues: { decision: 'rejected', comments },
      performedBy: req.user.id, req,
    });

    const approval = result.approval;
    const docTitle = approval?.document_title || `Document #${approval?.document_id}`;

    // Notify the document owner that their document was rejected
    if (approval?.document_owner_id && approval.document_owner_id !== req.user.id) {
      await NotificationService.create({
        userId: approval.document_owner_id,
        type: 'approval_rejected',
        title: 'Document Rejected',
        message: `"${docTitle}" was rejected at Step ${approval.step_number} by ${req.user.full_name || 'an approver'}. Workflow terminated.`,
        referenceType: 'approval',
        referenceId: parseInt(id),
      });
    }

    const io = req.app.get('io');
    if (io) {
      NotificationService.emitWorkflowCompleted(io, result.workflowResult.workflowInstanceId, 'rejected');
    }

    res.json({ success: true, data: result });
  },

  async returnForRevision(req, res) {
    const { id } = req.params;
    const { comments } = req.body;

    const result = await ApprovalService.makeDecision(parseInt(id), {
      decision: 'returned',
      comments,
      userId: req.user.id,
      roleId: req.user.role_id,
      roleName: req.user.role_name,
    });

    await AuditService.log({
      entityType: 'approval', entityId: parseInt(id), action: 'returned',
      newValues: { decision: 'returned', comments },
      performedBy: req.user.id, req,
    });

    const approval = result.approval;
    const docTitle = approval?.document_title || `Document #${approval?.document_id}`;
    const wr = result.workflowResult;

    // Notify the document owner that their document was returned for revision
    if (approval?.document_owner_id && approval.document_owner_id !== req.user.id) {
      await NotificationService.create({
        userId: approval.document_owner_id,
        type: 'approval_returned',
        title: 'Document Returned for Revision',
        message: `"${docTitle}" was returned for revision by ${req.user.full_name || 'an approver'} at Step ${approval.step_number}.`,
        referenceType: 'approval',
        referenceId: parseInt(id),
      });
    }

    // Notify step 1 approvers since workflow resets to step 1
    if (wr?.firstStepRole) {
      await NotificationService.notifyRole(wr.firstStepRole, {
        type: 'approval_required',
        title: 'Re-approval Required',
        message: `"${docTitle}" was returned for revision and needs re-approval (Step 1: ${wr.firstStepName}).`,
        referenceType: 'workflow',
        referenceId: wr.workflowInstanceId,
      }, req.user.id);
    }

    res.json({ success: true, data: result });
  },
};

module.exports = ApprovalsController;
