const AppError = require('../utils/AppError');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'ROUTE_NOT_FOUND',
    message: `Endpoint ${req.method} ${req.originalUrl} not found.`,
  });
}

function errorHandler(err, _req, res, _next) {
  const isProd = process.env.NODE_ENV === 'production';

  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_SERVER_ERROR';
  let message = err.message || 'An unexpected error occurred.';
  let details = err.details || null;

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'Malformed JSON request body.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    const validationErrors = Object.values(err.errors || {}).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    message = validationErrors[0]?.message || 'Validation failed.';
    details = validationErrors;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_IDENTIFIER';
    message = `Invalid ${err.path || 'identifier'} provided.`;
  } else if (err.code === 11000) {
    statusCode = 409;
    code = 'SLOT_ALREADY_BOOKED';
    message = 'This time slot has already been booked. Please select another available slot.';
  } else if (!(err instanceof AppError) && statusCode === 500) {
    // Mask internal server errors in production
    message = isProd
      ? 'An internal server error occurred. Please try again shortly.'
      : err.message || 'Internal server error.';
  }

  const payload = {
    success: false,
    code,
    message,
  };

  if (details && (!isProd || statusCode < 500)) {
    payload.errors = details;
  }

  if (!isProd && statusCode >= 500 && err.stack) {
    payload.stack = err.stack;
  }

  if (statusCode >= 500) {
    console.error('[ServerError]', err);
  }

  res.status(statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };
