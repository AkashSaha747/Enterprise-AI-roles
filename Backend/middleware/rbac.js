const { AppError } = require('./errorHandler');

const authorize = (...requiredPermissions) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    const hasAll = requiredPermissions.every((p) => req.user.permissions.includes(p));
    if (!hasAll) {
      throw new AppError('Insufficient permissions', 403, 'FORBIDDEN');
    }

    next();
  };
};

const requireRole = (...roleNames) => {
  return (req, res, next) => {
    if (!req.user) {
      throw new AppError('Authentication required', 401);
    }

    if (!roleNames.includes(req.user.role_name)) {
      throw new AppError('Role not authorized', 403, 'FORBIDDEN');
    }

    next();
  };
};

module.exports = { authorize, requireRole };
