const AppError = require('../utils/AppError');

/**
 * Factory creating Express validation middleware for body, query, or params.
 */
function validateRequest(validatorFn, source = 'body') {
  return (req, _res, next) => {
    const result = validatorFn(req[source]);
    if (!result.valid) {
      const primaryMessage = result.errors[0]?.message || 'Invalid request input.';
      return next(new AppError(primaryMessage, 400, 'VALIDATION_ERROR', result.errors));
    }

    req.validated = req.validated || {};
    req.validated[source] = result.data;
    return next();
  };
}

module.exports = { validateRequest };
