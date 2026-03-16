-- ============================================================
-- DocFlow Platform - Database Schema
-- ============================================================

-- Roles & Permissions
CREATE TABLE IF NOT EXISTS roles (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(50) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS permissions (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    description VARCHAR(255),
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS role_permissions (
    role_id       INT NOT NULL,
    permission_id INT NOT NULL,
    PRIMARY KEY (role_id, permission_id),
    FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
    FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
);

-- Users
CREATE TABLE IF NOT EXISTS users (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    role_id         INT NOT NULL,
    department      VARCHAR(100),
    is_active       TINYINT(1) DEFAULT 1,
    last_login_at   TIMESTAMP NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role_id);

-- Refresh Tokens
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id          INT AUTO_INCREMENT PRIMARY KEY,
    user_id     INT NOT NULL,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMP NOT NULL,
    revoked     TINYINT(1) DEFAULT 0,
    created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);

-- Documents
CREATE TABLE IF NOT EXISTS documents (
    id                  INT AUTO_INCREMENT PRIMARY KEY,
    title               VARCHAR(255) NOT NULL,
    description         TEXT,
    original_filename   VARCHAR(255) NOT NULL,
    mime_type           VARCHAR(100) NOT NULL,
    file_size_bytes     BIGINT NOT NULL,
    storage_path        VARCHAR(500) NOT NULL,
    storage_type        ENUM('local','s3') NOT NULL DEFAULT 'local',
    status              ENUM('uploaded','parsing','parsed','extraction_failed',
                             'in_review','approved','rejected','archived')
                        NOT NULL DEFAULT 'uploaded',
    extracted_data      JSON,
    extraction_model    VARCHAR(100),
    extraction_prompt   TEXT,
    parsed_text         LONGTEXT,
    page_count          INT,
    uploaded_by         INT NOT NULL,
    current_version     INT NOT NULL DEFAULT 1,
    created_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (uploaded_by) REFERENCES users(id)
);

CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_uploaded_by ON documents(uploaded_by);
CREATE INDEX idx_documents_created ON documents(created_at);

-- Document Versions
CREATE TABLE IF NOT EXISTS document_versions (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    document_id     INT NOT NULL,
    version_number  INT NOT NULL,
    storage_path    VARCHAR(500) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    extracted_data  JSON,
    parsed_text     LONGTEXT,
    change_summary  TEXT,
    created_by      INT NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (created_by) REFERENCES users(id),
    UNIQUE KEY uq_doc_version (document_id, version_number)
);

-- Workflow Templates
CREATE TABLE IF NOT EXISTS workflow_templates (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    name            VARCHAR(150) NOT NULL,
    description     TEXT,
    steps_json      JSON NOT NULL,
    is_active       TINYINT(1) DEFAULT 1,
    created_by      INT NOT NULL,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

-- Workflow Instances
CREATE TABLE IF NOT EXISTS workflow_instances (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    document_id           INT NOT NULL,
    template_id           INT NOT NULL,
    current_step          INT NOT NULL DEFAULT 1,
    total_steps           INT NOT NULL,
    status                ENUM('pending','in_progress','approved','rejected','cancelled')
                          NOT NULL DEFAULT 'pending',
    started_by            INT NOT NULL,
    completed_at          TIMESTAMP NULL,
    created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (template_id) REFERENCES workflow_templates(id),
    FOREIGN KEY (started_by) REFERENCES users(id)
);

CREATE INDEX idx_workflow_instances_doc ON workflow_instances(document_id);
CREATE INDEX idx_workflow_instances_status ON workflow_instances(status);

-- Approvals
CREATE TABLE IF NOT EXISTS approvals (
    id                    INT AUTO_INCREMENT PRIMARY KEY,
    workflow_instance_id  INT NOT NULL,
    step_number           INT NOT NULL,
    step_name             VARCHAR(150),
    assigned_to           INT,
    assigned_role_id      INT,
    decision              ENUM('pending','approved','rejected','returned')
                          NOT NULL DEFAULT 'pending',
    comments              TEXT,
    decided_by            INT,
    decided_at            TIMESTAMP NULL,
    due_date              TIMESTAMP NULL,
    created_at            TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (workflow_instance_id) REFERENCES workflow_instances(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_to) REFERENCES users(id),
    FOREIGN KEY (assigned_role_id) REFERENCES roles(id),
    FOREIGN KEY (decided_by) REFERENCES users(id)
);

CREATE INDEX idx_approvals_workflow ON approvals(workflow_instance_id);
CREATE INDEX idx_approvals_assigned ON approvals(assigned_to);
CREATE INDEX idx_approvals_decision ON approvals(decision);

-- Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
    id              BIGINT AUTO_INCREMENT PRIMARY KEY,
    entity_type     VARCHAR(50) NOT NULL,
    entity_id       INT NOT NULL,
    action          VARCHAR(50) NOT NULL,
    old_values      JSON,
    new_values      JSON,
    performed_by    INT,
    ip_address      VARCHAR(45),
    user_agent      VARCHAR(500),
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (performed_by) REFERENCES users(id)
);

CREATE INDEX idx_audit_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_user ON audit_logs(performed_by);
CREATE INDEX idx_audit_created ON audit_logs(created_at);

-- Notifications
CREATE TABLE IF NOT EXISTS notifications (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT NOT NULL,
    type            VARCHAR(50) NOT NULL,
    title           VARCHAR(255) NOT NULL,
    message         TEXT,
    reference_type  VARCHAR(50),
    reference_id    INT,
    is_read         TINYINT(1) DEFAULT 0,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);
