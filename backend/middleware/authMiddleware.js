const crypto = require('crypto');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { verifyAccessToken } = require('../utils/tokenUtils');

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

function extractBearerToken(req) {
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

/**
 * Authenticates a user via short-lived Bearer JWT access token
 * and enforces role authorization on the backend.
 */
function createAuthMiddleware({ allowedRoles = ['PATIENT'], UserModel = User } = {}) {
  return async (req, _res, next) => {
    try {
      const token = extractBearerToken(req);
      if (!token) {
        return next(
          new AppError(
            'Authentication required. Please log in to continue.',
            401,
            'UNAUTHENTICATED'
          )
        );
      }

      const decoded = verifyAccessToken(token);
      const user = await UserModel.findById(decoded.sub).lean();

      if (!user || !user.isActive) {
        return next(
          new AppError(
            'Account not found or inactive. Please log in again.',
            401,
            'UNAUTHENTICATED'
          )
        );
      }

      if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
        return next(
          new AppError(
            'You do not have permission to access this resource.',
            403,
            'FORBIDDEN_ROLE'
          )
        );
      }

      req.user = {
        _id: String(user._id),
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
      };
      return next();
    } catch (err) {
      return next(err);
    }
  };
}

const requirePatientAuth = createAuthMiddleware({ allowedRoles: ['PATIENT'] });

module.exports = {
  requireStaffAuth,
  requirePatientAuth,
  createAuthMiddleware,
};
