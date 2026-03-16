const AuthService = require('../services/auth.service');
const AuditService = require('../services/audit.service');
const RoleModel = require('../models/role.model');
const UserModel = require('../models/user.model');
const { AppError } = require('../middleware/errorHandler');

const AuthController = {
  async register(req, res) {
    const { email, password, full_name, role_id, department } = req.body;

    // Default role is 'uploader' if not specified
    let roleId = role_id;
    if (!roleId) {
      const defaultRole = await RoleModel.findByName('uploader');
      roleId = defaultRole.id;
    }

    const user = await AuthService.register({
      email,
      password,
      fullName: full_name,
      roleId,
      department,
    });

    await AuditService.log({
      entityType: 'user',
      entityId: user.id,
      action: 'created',
      newValues: { email, full_name, role_id: roleId },
      performedBy: req.user ? req.user.id : user.id,
      req,
    });

    res.status(201).json({ success: true, data: user });
  },

  async login(req, res) {
    const { email, password } = req.body;
    const result = await AuthService.login({ email, password });

    await AuditService.log({
      entityType: 'user',
      entityId: result.user.id,
      action: 'login',
      newValues: { email },
      performedBy: result.user.id,
      req,
    });

    res.json({ success: true, data: result });
  },

  async refresh(req, res) {
    const { refresh_token } = req.body;
    if (!refresh_token) throw new AppError('Refresh token required', 400);

    const tokens = await AuthService.refresh(refresh_token);
    res.json({ success: true, data: tokens });
  },

  async logout(req, res) {
    const { refresh_token } = req.body;
    if (refresh_token) {
      await AuthService.revokeRefreshToken(refresh_token);
    }
    res.json({ success: true, message: 'Logged out' });
  },

  async getProfile(req, res) {
    const user = await UserModel.findById(req.user.id);
    if (!user) throw new AppError('User not found', 404);

    const permissions = req.user.permissions;
    res.json({ success: true, data: { ...user, permissions } });
  },
};

module.exports = AuthController;
