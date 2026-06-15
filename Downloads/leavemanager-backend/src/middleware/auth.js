'use strict';

const { verifyToken } = require('../utils/jwt');
const { query } = require('../config/db');
const logger = require('../config/logger');

/**
 * authenticate — verify Bearer JWT and attach req.user
 */
const authenticate = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided' });
  }

  const token = authHeader.split(' ')[1];
  try {
    const decoded = verifyToken(token);
    // Verify user still exists and is active in DB
    const result = await query(
      'SELECT id, name, email, role, department_id, manager_id, is_active FROM users WHERE id = $1',
      [decoded.userId]
    );
    if (!result.rows.length || !result.rows[0].is_active) {
      return res.status(401).json({ message: 'User not found or deactivated' });
    }
    req.user = result.rows[0];
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired' });
    }
    logger.warn('Invalid JWT', { error: err.message });
    return res.status(401).json({ message: 'Invalid token' });
  }
};

/**
 * authorize(...roles) — role guard, must come after authenticate
 * Usage: router.get('/path', authenticate, authorize('ADMIN', 'HR'), handler)
 */
const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Access denied — required role: ${roles.join(' or ')}`,
    });
  }
  next();
};

module.exports = { authenticate, authorize };
