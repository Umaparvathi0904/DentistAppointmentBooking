const express = require('express');
const rateLimit = require('express-rate-limit');
const {
  getAppointmentAvailability,
  bookAppointment,
  listDayAppointments,
  cancelExistingAppointment,
} = require('../controllers/appointmentController');
const { validateRequest } = require('../middleware/validationMiddleware');
const { requireStaffAuth, requirePatientAuth } = require('../middleware/authMiddleware');
const {
  validateAvailabilityQuery,
  validateDayScheduleQuery,
  validateCreateAppointment,
  validateAppointmentIdParam,
} = require('../validators/appointmentValidator');

const router = express.Router();

const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  message: {
    success: false,
    code: 'TOO_MANY_REQUESTS',
    message: 'Too many booking attempts from this device. Please wait a few minutes and try again.',
  },
});

// Public patient endpoints
router.get(
  '/availability',
  validateRequest(validateAvailabilityQuery, 'query'),
  getAppointmentAvailability
);

router.post(
  '/',
  requirePatientAuth,
  bookingLimiter,
  validateRequest(validateCreateAppointment, 'body'),
  bookAppointment
);

// Protected receptionist endpoints
router.get(
  '/day',
  requireStaffAuth,
  validateRequest(validateDayScheduleQuery, 'query'),
  listDayAppointments
);

router.patch(
  '/:id/cancel',
  requireStaffAuth,
  validateRequest(validateAppointmentIdParam, 'params'),
  cancelExistingAppointment
);

module.exports = router;
