const { getPool } = require('../config/db');
const { SOCKET_EVENTS } = require('../utils/constants');
const UserModel = require('../models/user.model');
const logger = require('../utils/logger');

const NotificationService = {
  /**
   * Notify a single user
   */
  async create({ userId, type, title, message, referenceType, referenceId }) {
    const pool = getPool();
    const [result] = await pool.execute(
      `INSERT INTO notifications (user_id, type, title, message, reference_type, reference_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, type, title, message || null, referenceType || null, referenceId || null]
    );
    return result.insertId;
  },

  async getUserNotifications(userId, { page = 1, limit = 20, unreadOnly = false }) {
    const pool = getPool();
    let query = `SELECT * FROM notifications WHERE user_id = ?`;
    const params = [userId];

    if (unreadOnly) { query += ` AND is_read = 0`; }

    const [countRows] = await pool.execute(
      `SELECT COUNT(*) AS total FROM notifications WHERE user_id = ?${unreadOnly ? ' AND is_read = 0' : ''}`,
      [userId]
    );

    const limitNum = parseInt(limit);
    const offsetNum = (parseInt(page) - 1) * limitNum;
    query += ` ORDER BY created_at DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

    const [rows] = await pool.execute(query, params);
    return { data: rows, total: countRows[0].total };
  },

  async markAsRead(notificationId, userId) {
    const pool = getPool();
    await pool.execute(
      `UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?`,
      [notificationId, userId]
    );
  },

  async markAllAsRead(userId) {
    const pool = getPool();
    await pool.execute(`UPDATE notifications SET is_read = 1 WHERE user_id = ? AND is_read = 0`, [userId]);
  },

  /**
   * Notify multiple users at once (skips excludeUserId to avoid self-notifications)
   */
  async notifyUsers(userIds, { type, title, message, referenceType, referenceId }, excludeUserId = null) {
    const targets = excludeUserId ? userIds.filter((id) => id !== excludeUserId) : userIds;
    for (const uid of targets) {
      await this.create({ userId: uid, type, title, message, referenceType, referenceId });
    }
  },

  /**
   * Notify all users with a given role name (e.g. 'admin', 'manager')
   */
  async notifyRole(roleName, { type, title, message, referenceType, referenceId }, excludeUserId = null) {
    const users = await UserModel.findByRoleName(roleName);
    const userIds = users.map((u) => u.id);
    await this.notifyUsers(userIds, { type, title, message, referenceType, referenceId }, excludeUserId);
  },

  /**
   * Notify all users with any of the given role names
   */
  async notifyRoles(roleNames, { type, title, message, referenceType, referenceId }, excludeUserId = null) {
    const users = await UserModel.findByRoleNames(roleNames);
    const userIds = users.map((u) => u.id);
    await this.notifyUsers(userIds, { type, title, message, referenceType, referenceId }, excludeUserId);
  },

  async getUnreadCount(userId) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT COUNT(*) AS count FROM notifications WHERE user_id = ? AND is_read = 0`,
      [userId]
    );
    return rows[0].count;
  },

  // Socket.IO emission helpers
  emitDocumentStatusChange(io, documentId, oldStatus, newStatus) {
    io.to(`document:${documentId}`).emit(SOCKET_EVENTS.DOCUMENT_STATUS_CHANGED, {
      documentId, oldStatus, newStatus, timestamp: new Date(),
    });
  },

  emitWorkflowAdvanced(io, workflowId, currentStep, totalSteps) {
    io.to(`workflow:${workflowId}`).emit(SOCKET_EVENTS.WORKFLOW_STEP_ADVANCED, {
      workflowId, currentStep, totalSteps, timestamp: new Date(),
    });
  },

  emitWorkflowCompleted(io, workflowId, decision) {
    io.to(`workflow:${workflowId}`).emit(SOCKET_EVENTS.WORKFLOW_COMPLETED, {
      workflowId, decision, timestamp: new Date(),
    });
  },

  emitApprovalRequired(io, userId, approvalData) {
    io.to(`user:${userId}`).emit(SOCKET_EVENTS.APPROVAL_REQUIRED, {
      ...approvalData, timestamp: new Date(),
    });
  },

  emitNotification(io, userId, notification) {
    io.to(`user:${userId}`).emit(SOCKET_EVENTS.NOTIFICATION_NEW, notification);
  },
};

module.exports = NotificationService;
