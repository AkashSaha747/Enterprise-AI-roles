const ApprovalModel = require('../models/approval.model');
const WorkflowService = require('./workflow.service');
const { AppError } = require('../middleware/errorHandler');
const logger = require('../utils/logger');

const ApprovalService = {
  async getPendingForUser(userId, roleId, roleName) {
    return ApprovalModel.findPendingForUser(userId, roleId, roleName);
  },

  async getHistoryForUser(userId, pagination, roleName) {
    return ApprovalModel.findHistoryForUser(userId, pagination, roleName);
  },

  async makeDecision(approvalId, { decision, comments, userId, roleId, roleName }) {
    const approval = await ApprovalModel.findById(approvalId);
    if (!approval) throw new AppError('Approval not found', 404);
    if (approval.decision !== 'pending') throw new AppError('Approval already decided', 400);

    // Check authorization: admin can approve anything; others need direct assignment or matching role
    const isAdmin = roleName === 'admin';
    const isAssigned = approval.assigned_to === userId;
    const hasRole = approval.assigned_role_id === roleId;
    if (!isAdmin && !isAssigned && !hasRole) {
      throw new AppError('You are not authorized to decide on this approval', 403);
    }

    // Update the approval decision
    await ApprovalModel.updateDecision(approvalId, {
      decision,
      comments,
      decidedBy: userId,
    });

    // Advance the workflow
    const result = await WorkflowService.advanceWorkflow(approval.workflow_instance_id, decision);

    logger.info(`Approval ${approvalId} decided: ${decision} by user ${userId}`);
    return { approval: await ApprovalModel.findById(approvalId), workflowResult: result };
  },
};

module.exports = ApprovalService;
