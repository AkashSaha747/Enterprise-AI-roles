const UserModel = require('../models/user.model');
const RoleModel = require('../models/role.model');
const CacheService = require('../services/cache.service');
const AuditService = require('../services/audit.service');
const { AppError } = require('../middleware/errorHandler');
const { formatPaginationResponse } = require('../utils/helpers');

const UsersController = {
  async list(req, res) {
    const { page = 1, limit = 20, search, role_id } = req.query;
    const result = await UserModel.findAll({ page, limit, search, roleId: role_id });
    res.json({ success: true, ...formatPaginationResponse(result.data, { page, limit, total: result.total }) });
  },

  async getById(req, res) {
    const user = await UserModel.findById(req.params.id);
    if (!user) throw new AppError('User not found', 404);
    res.json({ success: true, data: user });
  },

  async update(req, res) {
    const { id } = req.params;
    const user = await UserModel.findById(id);
    if (!user) throw new AppError('User not found', 404);

    const { full_name, department } = req.body;
    await UserModel.update(id, { fullName: full_name, department });

    await AuditService.log({
      entityType: 'user', entityId: parseInt(id), action: 'updated',
      oldValues: { full_name: user.full_name, department: user.department },
      newValues: { full_name, department },
      performedBy: req.user.id, req,
    });

    const updated = await UserModel.findById(id);
    res.json({ success: true, data: updated });
  },

  async changeRole(req, res) {
    const { id } = req.params;
    const { role_id } = req.body;
    if (!role_id) throw new AppError('role_id is required', 400);

    const user = await UserModel.findById(id);
    if (!user) throw new AppError('User not found', 404);

    const role = await RoleModel.findById(role_id);
    if (!role) throw new AppError('Role not found', 404);

    await UserModel.changeRole(id, role_id);
    await CacheService.invalidateUserPermissions(id);

    await AuditService.log({
      entityType: 'user', entityId: parseInt(id), action: 'role_changed',
      oldValues: { role_id: user.role_id, role_name: user.role_name },
      newValues: { role_id, role_name: role.name },
      performedBy: req.user.id, req,
    });

    const updated = await UserModel.findById(id);
    res.json({ success: true, data: updated });
  },

  async deactivate(req, res) {
    const { id } = req.params;
    const user = await UserModel.findById(id);
    if (!user) throw new AppError('User not found', 404);

    await UserModel.deactivate(id);

    await AuditService.log({
      entityType: 'user', entityId: parseInt(id), action: 'deactivated',
      performedBy: req.user.id, req,
    });

    res.json({ success: true, message: 'User deactivated' });
  },

  async getRoles(req, res) {
    const roles = await RoleModel.findAll();
    res.json({ success: true, data: roles });
  },
};

module.exports = UsersController;
