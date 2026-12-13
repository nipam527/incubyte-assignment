const jwt = require('jsonwebtoken');
const AppError = require('../utils/AppError');

// Verifies the "Authorization: Bearer <token>" header and, if valid,
// attaches { id, role } to req.user for later handlers.
const authenticate = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return next(new AppError('Authentication required', 401));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id, role: payload.role };
    return next();
  } catch (err) {
    return next(new AppError('Invalid or expired token', 401));
  }
};

// Must run AFTER authenticate. 401 = "who are you?", 403 = "not allowed".
const requireAdmin = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return next(new AppError('Admin access required', 403));
  }
  return next();
};

module.exports = { authenticate, requireAdmin };