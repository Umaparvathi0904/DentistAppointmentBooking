const {
  getPatientAppointments,
  getPatientAppointmentById,
  cancelPatientAppointment,
  getPatientProfile,
  updatePatientProfile,
} = require('../services/patientService');

async function listMyAppointments(req, res, next) {
  try {
    const data = await getPatientAppointments(req.user._id);
    res.status(200).json({
      success: true,
      ...data,
    });
  } catch (err) {
    next(err);
  }
}

async function getMyAppointment(req, res, next) {
  try {
    const { id } = req.validated.params;
    const appointment = await getPatientAppointmentById(req.user._id, id);
    res.status(200).json({
      success: true,
      appointment,
    });
  } catch (err) {
    next(err);
  }
}

async function cancelMyAppointment(req, res, next) {
  try {
    const { id } = req.validated.params;
    const result = await cancelPatientAppointment(req.user._id, id);
    res.status(200).json(result);
  } catch (err) {
    next(err);
  }
}

async function getMyProfile(req, res, next) {
  try {
    const profile = await getPatientProfile(req.user._id);
    res.status(200).json({
      success: true,
      profile,
    });
  } catch (err) {
    next(err);
  }
}

async function updateMyProfile(req, res, next) {
  try {
    const profile = await updatePatientProfile(req.user._id, req.validated.body);
    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      profile,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listMyAppointments,
  getMyAppointment,
  cancelMyAppointment,
  getMyProfile,
  updateMyProfile,
};
