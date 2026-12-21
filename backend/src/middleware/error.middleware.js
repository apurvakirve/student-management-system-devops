const { nodeEnv } = require('../config/environment');

/**
 * Centralized error-handling middleware.
 * Catches errors passed via next(err) or thrown in synchronous route handlers.
 */
const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  const response = {
    success: false,
    message,
  };
  if (err.code) {
    response.code = err.code;
  }

  // Only expose stack traces during development to avoid leaking internals in production
  if (nodeEnv === 'development') {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

module.exports = errorHandler;
