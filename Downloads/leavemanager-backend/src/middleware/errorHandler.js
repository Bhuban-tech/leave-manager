'use strict';

const logger = require('../config/logger');

const errorHandler = (err, req, res, next) => {
  logger.error('Unhandled error', {
    method: req.method,
    url: req.originalUrl,
    error: err.message,
    stack: process.env.NODE_ENV !== 'production' ? err.stack : undefined,
  });

  if (err.code === '23505') {
    // PostgreSQL unique_violation
    return res.status(409).json({ message: 'Duplicate entry — resource already exists' });
  }
  if (err.code === '23503') {
    // PostgreSQL foreign_key_violation
    return res.status(400).json({ message: 'Referenced resource not found' });
  }

  const status = err.status || err.statusCode || 500;
  res.status(status).json({
    message: err.message || 'Internal server error',
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
