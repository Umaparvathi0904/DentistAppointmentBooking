const express = require('express');
const {
  listMyAppointments,
  getMyAppointment,
  cancelMyAppointment,
  getMyProfile,
  updateMyProfile,
} = require('../controllers/patientController');
const { requirePatientAuth } = require('../middleware/authMiddleware');
const { validateRequest } = require('../middleware/validationMiddleware');
const { validateAppointmentIdParam } = require('../validators/appointmentValidator');
const { validateProfileUpdate } = require('../validators/authValidator');

const router = express.Router();

// All routes in this router require an authenticated PATIENT
router.use(requirePatientAuth);

router.get('/me/appointments', listMyAppointments);
router.get(
  '/me/appointments/:id',
  validateRequest(validateAppointmentIdParam, 'params'),
  getMyAppointment
);
router.patch(
  '/me/appointments/:id/cancel',
  validateRequest(validateAppointmentIdParam, 'params'),
  cancelMyAppointment
);

router.get('/me/profile', getMyProfile);
router.patch(
  '/me/profile',
  validateRequest(validateProfileUpdate, 'body'),
  updateMyProfile
);

module.exports = router;
