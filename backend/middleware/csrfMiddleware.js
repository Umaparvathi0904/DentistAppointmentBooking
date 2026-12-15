const AppError = require('../utils/AppError');

/**
 * CSRF protection for cookie-authenticated endpoints (/api/auth/refresh, /api/auth/logout).
 * Requires a custom request header (cannot be forged by cross-site HTML forms or simple requests)
 * and verifies Origin against the configured frontend allowlist when Origin is present.
 */
function verifyCsrfForCookieAuth(req, _res, next) {
  const customHeader = req.get('x-clinic-client') || req.get('x-requested-with');
  if (!customHeader) {
    return next(
      new AppError(
        'Missing required CSRF protection header.',
        403,
        'CSRF_HEADER_MISSING'
      )
    );
  }

  const origin = req.get('origin');
  if (origin) {
    const allowedOrigins = (process.env.FRONTEND_URL || '')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);

    const devOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
    const isAllowed =
      allowedOrigins.length > 0
        ? allowedOrigins.includes(origin)
        : process.env.NODE_ENV !== 'production' && devOrigins.includes(origin);

    if (!isAllowed) {
      return next(
        new AppError('Origin rejected by CSRF policy.', 403, 'CSRF_ORIGIN_FORBIDDEN')
      );
    }
  }

  return next();
}

module.exports = { verifyCsrfForCookieAuth };
