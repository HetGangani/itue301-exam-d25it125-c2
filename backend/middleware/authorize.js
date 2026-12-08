/**
 * Role-based authorization middleware factory.
 * Allows access only when req.user.role is included in the allowed roles.
 *
 * @param {...string} roles - Allowed user roles.
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access forbidden: insufficient permissions for this resource.',
      });
    }

    return next();
  };
};

module.exports = authorize;
