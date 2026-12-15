const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const AppError = require('./AppError');

const REFRESH_COOKIE_NAME = 'aranya_refresh_token';
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function getAccessSecret() {
  const secret = (process.env.JWT_ACCESS_SECRET || '').trim();
  if (secret) {
    return secret;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new AppError(
      'JWT_ACCESS_SECRET is not configured on the server.',
      503,
      'AUTH_CONFIG_ERROR'
    );
  }
  return 'dev-only-aranya-access-secret-change-in-production';
}

function getAccessExpiresIn() {
  return (process.env.JWT_ACCESS_EXPIRES_IN || '15m').trim();
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      type: 'access',
    },
    getAccessSecret(),
    { expiresIn: getAccessExpiresIn() }
  );
}

function verifyAccessToken(token) {
  try {
    const decoded = jwt.verify(token, getAccessSecret());
    if (!decoded || decoded.type !== 'access' || !decoded.sub) {
      throw new AppError('Invalid access token.', 401, 'INVALID_ACCESS_TOKEN');
    }
    return decoded;
  } catch (err) {
    if (err instanceof AppError) {
      throw err;
    }
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Session access token expired.', 401, 'ACCESS_TOKEN_EXPIRED');
    }
    throw new AppError('Invalid or malformed access token.', 401, 'INVALID_ACCESS_TOKEN');
  }
}

function generateRefreshToken() {
  return crypto.randomBytes(48).toString('hex');
}

function hashRefreshToken(rawToken) {
  const pepper = (process.env.JWT_REFRESH_SECRET || '').trim();
  return crypto
    .createHmac('sha256', pepper || 'dev-refresh-pepper')
    .update(String(rawToken))
    .digest('hex');
}

function getRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/api/auth',
    maxAge: REFRESH_TTL_MS,
  };
}

function getClearRefreshCookieOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/api/auth',
  };
}

module.exports = {
  REFRESH_COOKIE_NAME,
  REFRESH_TTL_MS,
  signAccessToken,
  verifyAccessToken,
  generateRefreshToken,
  hashRefreshToken,
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
};
