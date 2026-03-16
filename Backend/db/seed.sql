-- ============================================================
-- Seed Data - Roles, Permissions, Admin User
-- ============================================================

-- Roles
INSERT IGNORE INTO roles (name, description) VALUES
('admin',    'Full system access'),
('manager',  'Can manage workflows and approve documents'),
('reviewer', 'Can review and approve/reject documents'),
('uploader', 'Can upload documents and view own'),
('viewer',   'Read-only access');

-- Permissions
INSERT IGNORE INTO permissions (name, description) VALUES
('documents:create', 'Upload documents'),
('documents:read',   'View documents'),
('documents:update', 'Edit documents'),
('documents:delete', 'Delete documents'),
('workflows:create', 'Start workflows'),
('workflows:read',   'View workflows'),
('workflows:manage', 'Create/edit workflow templates'),
('approvals:read',   'View approvals'),
('approvals:approve','Make approval decisions'),
('users:read',       'View user list'),
('users:update',     'Edit users'),
('users:delete',     'Deactivate users'),
('users:manage_roles','Change user roles'),
('dashboard:read',   'View dashboard'),
('audit:read',       'View audit logs');

-- Admin gets all permissions
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r CROSS JOIN permissions p WHERE r.name = 'admin';

-- Manager permissions
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'manager' AND p.name IN (
    'documents:create','documents:read','documents:update',
    'workflows:create','workflows:read','workflows:manage',
    'approvals:read','approvals:approve',
    'users:read','dashboard:read','audit:read'
);

-- Reviewer permissions
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'reviewer' AND p.name IN (
    'documents:read','approvals:read','approvals:approve','dashboard:read'
);

-- Uploader permissions
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'uploader' AND p.name IN (
    'documents:create','documents:read','documents:update',
    'workflows:create','workflows:read','dashboard:read'
);

-- Viewer permissions
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.name = 'viewer' AND p.name IN ('documents:read','workflows:read','dashboard:read');

-- Default admin user (password: Admin@123)
-- bcrypt hash for Admin@123
INSERT IGNORE INTO users (email, password_hash, full_name, role_id)
VALUES ('admin@docflow.com', '$2a$12$LJ3GlGOBxWRGJOBxAo5hxOJKXkzHZPMsC7GpNvjMH8HBGTKJ0TrXC', 'System Admin',
        (SELECT id FROM roles WHERE name = 'admin'));

-- Default workflow template
INSERT IGNORE INTO workflow_templates (name, description, steps_json, created_by)
VALUES (
    'Standard Document Approval',
    'Two-step approval: Manager review followed by Admin final approval',
    '[{"step":1,"name":"Manager Review","required_role":"manager","required_approvals":1},{"step":2,"name":"Admin Approval","required_role":"admin","required_approvals":1}]',
    (SELECT id FROM users WHERE email = 'admin@docflow.com')
);
