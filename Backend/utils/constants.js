const DOCUMENT_STATUS = {
  UPLOADED: 'uploaded',
  PARSING: 'parsing',
  PARSED: 'parsed',
  EXTRACTION_FAILED: 'extraction_failed',
  IN_REVIEW: 'in_review',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  ARCHIVED: 'archived',
};

const WORKFLOW_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled',
};

const APPROVAL_DECISION = {
  PENDING: 'pending',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  RETURNED: 'returned',
};

const ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  REVIEWER: 'reviewer',
  UPLOADER: 'uploader',
  VIEWER: 'viewer',
};

const PERMISSIONS = {
  DOCUMENTS_CREATE: 'documents:create',
  DOCUMENTS_READ: 'documents:read',
  DOCUMENTS_UPDATE: 'documents:update',
  DOCUMENTS_DELETE: 'documents:delete',
  WORKFLOWS_CREATE: 'workflows:create',
  WORKFLOWS_READ: 'workflows:read',
  WORKFLOWS_MANAGE: 'workflows:manage',
  APPROVALS_READ: 'approvals:read',
  APPROVALS_APPROVE: 'approvals:approve',
  USERS_READ: 'users:read',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',
  USERS_MANAGE_ROLES: 'users:manage_roles',
  DASHBOARD_READ: 'dashboard:read',
  AUDIT_READ: 'audit:read',
};

const SOCKET_EVENTS = {
  DOCUMENT_STATUS_CHANGED: 'document:status_changed',
  DOCUMENT_UPLOADED: 'document:uploaded',
  WORKFLOW_STEP_ADVANCED: 'workflow:step_advanced',
  WORKFLOW_COMPLETED: 'workflow:completed',
  APPROVAL_REQUIRED: 'approval:required',
  NOTIFICATION_NEW: 'notification:new',
};

module.exports = {
  DOCUMENT_STATUS,
  WORKFLOW_STATUS,
  APPROVAL_DECISION,
  ROLES,
  PERMISSIONS,
  SOCKET_EVENTS,
};
