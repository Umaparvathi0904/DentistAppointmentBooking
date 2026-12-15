const crypto = require('crypto');
const AppError = require('../utils/AppError');

function timingSafeEqualString(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') {
    return false;
  }
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

function extractStaffToken(req) {
  const headerKey = req.get('x-staff-key');
  if (headerKey) {
    return headerKey.trim();
  }
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

/**
 * Protects receptionist endpoints.
 * - In production, STAFF_ACCESS_KEY must be set (fail-closed) and verified.
 * - Whenever STAFF_ACCESS_KEY is configured, callers must supply it via
 *   `x-staff-key` or `Authorization: Bearer <key>`.
 * - In development/test without STAFF_ACCESS_KEY, attaches dev staff context
 *   so local testing remains frictionless while keeping the auth boundary modular.
 */
function requireStaffAuth(req, _res, next) {
  const configuredKey = (process.env.STAFF_ACCESS_KEY || '').trim();
  const isProd = process.env.NODE_ENV === 'production';

  if (!configuredKey) {
    if (isProd) {
      return next(
        new AppError(
          'Staff authentication is not configured on the server.',
          503,
          'STAFF_AUTH_UNCONFIGURED'
        )
      );
    }
    req.staff = { role: 'RECEPTIONIST', authMode: 'development-bypass' };
    return next();
  }

  const providedKey = extractStaffToken(req);
  if (!providedKey || !timingSafeEqualString(providedKey, configuredKey)) {
    return next(
      new AppError(
        'Staff authorization required. Please enter a valid receptionist access key.',
        401,
        'UNAUTHORIZED_STAFF'
      )
    );
  }

  req.staff = { role: 'RECEPTIONIST', authMode: 'staff-key' };
  return next();
}

module.exports = { requireStaffAuth };
