const User = require('../models/User');
const AppError = require('../utils/AppError');
const {
  REFRESH_TTL_MS,
  signAccessToken,
  generateRefreshToken,
  hashRefreshToken,
} = require('../utils/tokenUtils');

const MAX_ACTIVE_SESSIONS = 5;

function sanitizeUser(userDoc) {
  return {
    _id: String(userDoc._id),
    name: userDoc.name,
    email: userDoc.email,
    phone: userDoc.phone,
    role: userDoc.role,
    isActive: userDoc.isActive,
    createdAt: userDoc.createdAt,
  };
}

function buildRefreshRecord(rawToken, now = new Date()) {
  return {
    tokenHash: hashRefreshToken(rawToken),
    expiresAt: new Date(now.getTime() + REFRESH_TTL_MS),
    createdAt: now,
  };
}

async function signupPatient(
  { name, email, phone, password },
  { UserModel = User } = {}
) {
  const normalizedEmail = email.trim().toLowerCase();

  const existing = await UserModel.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw new AppError(
      'An account with this email address already exists.',
      409,
      'EMAIL_ALREADY_EXISTS'
    );
  }

  const refreshToken = generateRefreshToken();
  const refreshRecord = buildRefreshRecord(refreshToken);

  try {
    const created = await UserModel.create({
      name,
      email: normalizedEmail,
      phone,
      password,
      role: 'PATIENT', // Public signup can never create privileged roles
      isActive: true,
      refreshTokens: [refreshRecord],
    });

    const accessToken = signAccessToken(created);

    return {
      user: sanitizeUser(created),
      accessToken,
      refreshToken,
    };
  } catch (err) {
    if (err && err.code === 11000) {
      throw new AppError(
        'An account with this email address already exists.',
        409,
        'EMAIL_ALREADY_EXISTS'
      );
    }
    throw err;
  }
}

async function loginPatient(
  { email, password },
  { UserModel = User } = {}
) {
  const normalizedEmail = email.trim().toLowerCase();
  const user = await UserModel.findOne({ email: normalizedEmail }).select(
    '+password +refreshTokens'
  );

  if (!user || !user.isActive || user.role !== 'PATIENT') {
    throw new AppError(
      'Invalid email or password.',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError(
      'Invalid email or password.',
      401,
      'INVALID_CREDENTIALS'
    );
  }

  const now = new Date();
  const activeTokens = (user.refreshTokens || []).filter(
    (entry) => entry.expiresAt > now
  );

  const refreshToken = generateRefreshToken();
  const nextTokens = [...activeTokens, buildRefreshRecord(refreshToken, now)].slice(
    -MAX_ACTIVE_SESSIONS
  );

  user.refreshTokens = nextTokens;
  await user.save();

  const accessToken = signAccessToken(user);

  return {
    user: sanitizeUser(user),
    accessToken,
    refreshToken,
  };
}

async function refreshSession(rawRefreshToken, { UserModel = User } = {}) {
  if (!rawRefreshToken) {
    throw new AppError(
      'Refresh session is missing. Please log in.',
      401,
      'REFRESH_TOKEN_MISSING'
    );
  }

  const tokenHash = hashRefreshToken(rawRefreshToken);
  const user = await UserModel.findOne({
    'refreshTokens.tokenHash': tokenHash,
  }).select('+refreshTokens');

  if (!user || !user.isActive || user.role !== 'PATIENT') {
    throw new AppError(
      'Session has expired or been revoked. Please log in again.',
      401,
      'INVALID_REFRESH_TOKEN'
    );
  }

  const now = new Date();
  const matched = (user.refreshTokens || []).find(
    (entry) => entry.tokenHash === tokenHash
  );

  const remainingActive = (user.refreshTokens || []).filter(
    (entry) => entry.tokenHash !== tokenHash && entry.expiresAt > now
  );

  if (!matched || matched.expiresAt <= now) {
    user.refreshTokens = remainingActive;
    await user.save();
    throw new AppError(
      'Your session has expired. Please log in again.',
      401,
      'REFRESH_TOKEN_EXPIRED'
    );
  }

  // Rotate refresh token on every refresh call
  const newRefreshToken = generateRefreshToken();
  user.refreshTokens = [
    ...remainingActive,
    buildRefreshRecord(newRefreshToken, now),
  ].slice(-MAX_ACTIVE_SESSIONS);

  await user.save();

  return {
    user: sanitizeUser(user),
    accessToken: signAccessToken(user),
    refreshToken: newRefreshToken,
  };
}

async function logoutPatient(rawRefreshToken, { UserModel = User } = {}) {
  if (!rawRefreshToken) {
    return;
  }
  const tokenHash = hashRefreshToken(rawRefreshToken);
  await UserModel.updateOne(
    { 'refreshTokens.tokenHash': tokenHash },
    { $pull: { refreshTokens: { tokenHash } } }
  );
}

async function getAuthenticatedUser(userId, { UserModel = User } = {}) {
  const user = await UserModel.findById(userId).lean();
  if (!user || !user.isActive) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }
  return sanitizeUser(user);
}

module.exports = {
  sanitizeUser,
  signupPatient,
  loginPatient,
  refreshSession,
  logoutPatient,
  getAuthenticatedUser,
};
