/**
 * Handles requests that do not match any registered route.
 */
const notFoundHandler = (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
};

/**
 * Centralized Express error handler.
 * Maps Mongoose/MongoDB errors and unexpected failures to clean JSON without stack traces.
 */
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    const messages = Object.values(err.errors || {}).map((item) => item.message);
    return res.status(400).json({
      success: false,
      message: messages.join('; ') || 'Validation failed.',
    });
  }

  // MongoDB duplicate key error (e.g., duplicate email or trackingId)
  if (err.code === 11000) {
    const duplicateFields = Object.keys(err.keyValue || {});
    const fieldLabel = duplicateFields.length > 0 ? duplicateFields.join(', ') : 'Record';
    return res.status(409).json({
      success: false,
      message: `${fieldLabel} already exists.`,
    });
  }

  // Invalid MongoDB ObjectId or type cast failure
  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: `Invalid ${err.path || 'identifier'} value.`,
    });
  }

  // Malformed JSON request body
  if (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON in request body.',
    });
  }

  const statusCode = err.statusCode || 500;
  const message =
    statusCode === 500
      ? 'Internal server error.'
      : err.message || 'Request failed.';

  if (statusCode === 500) {
    console.error(`[ERROR] ${err.message}`);
  }

  return res.status(statusCode).json({
    success: false,
    message,
  });
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
