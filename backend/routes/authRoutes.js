const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  signup,
  login,
  refresh,
  logout,
  getMe,
} = require('../controllers/authController');
const { validateRequest } = require('../middleware/validationMiddleware');
const { requirePatientAuth } = require('../middleware/authMiddleware');
const { verifyCsrfForCookieAuth } = require('../middleware/csrfMiddleware');
const {
  validateSignup,
  validateLogin,
} = require('../validators/authValidator');

const router = express.Router();

const authAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    code: 'TOO_MANY_AUTH_ATTEMPTS',
    message: 'Too many authentication attempts. Please wait a few minutes and try again.',
  },
});

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    code: 'TOO_MANY_REFRESH_REQUESTS',
    message: 'Too many session refresh requests. Please wait a moment.',
  },
});

router.post(
  '/signup',
  authAttemptLimiter,
  validateRequest(validateSignup, 'body'),
  signup
);

router.post(
  '/login',
  authAttemptLimiter,
  validateRequest(validateLogin, 'body'),
  login
);

router.post('/refresh', refreshLimiter, verifyCsrfForCookieAuth, refresh);
router.post('/logout', verifyCsrfForCookieAuth, logout);
router.get('/me', requirePatientAuth, getMe);

module.exports = router;
