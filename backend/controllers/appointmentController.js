const { getAvailability } = require('../services/availabilityService');
const {
  createAppointment,
  getDayAppointments,
  cancelAppointment,
} = require('../services/bookingService');

async function getAppointmentAvailability(req, res, next) {
  try {
    const { dentistId, date } = req.validated.query;
    const result = await getAvailability({ dentistId, date });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

async function bookAppointment(req, res, next) {
  try {
    const payload = req.validated.body;
    const result = await createAppointment(payload, { userId: req.user._id });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

async function listDayAppointments(req, res, next) {
  try {
    const { dentistId, date } = req.validated.query;
    const includeCancelled = req.query.includeCancelled === 'true';
    const result = await getDayAppointments({ dentistId, date, includeCancelled });
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

async function cancelExistingAppointment(req, res, next) {
  try {
    const { id } = req.validated.params;
    const result = await cancelAppointment(id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAppointmentAvailability,
  bookAppointment,
  listDayAppointments,
  cancelExistingAppointment,
};
