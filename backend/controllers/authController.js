const {
  signupPatient,
  loginPatient,
  refreshSession,
  logoutPatient,
  getAuthenticatedUser,
} = require('../services/authService');
const {
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
  getClearRefreshCookieOptions,
} = require('../utils/tokenUtils');

async function signup(req, res, next) {
  try {
    const result = await signupPatient(req.validated.body);
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const result = await loginPatient(req.validated.body);
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Signed in successfully.',
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (err) {
    next(err);
  }
}

async function refresh(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const result = await refreshSession(rawRefreshToken);
    res.cookie(REFRESH_COOKIE_NAME, result.refreshToken, getRefreshCookieOptions());

    res.status(200).json({
      success: true,
      accessToken: result.accessToken,
      user: result.user,
    });
  } catch (err) {
    res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());
    next(err);
  }
}

async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    await logoutPatient(rawRefreshToken);
    res.clearCookie(REFRESH_COOKIE_NAME, getClearRefreshCookieOptions());

    res.status(200).json({
      success: true,
      message: 'Signed out successfully.',
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    const user = await getAuthenticatedUser(req.user._id);
    res.status(200).json({
      success: true,
      user,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  signup,
  login,
  refresh,
  logout,
  getMe,
};
