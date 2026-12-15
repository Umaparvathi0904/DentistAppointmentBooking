const Appointment = require('../models/Appointment');
const Dentist = require('../models/Dentist');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { getClinicNow } = require('../utils/dateUtils');
const { sanitizeUser } = require('./authService');

function isAppointmentUpcoming(appointment, clinicNow) {
  if (appointment.status !== 'BOOKED') {
    return false;
  }
  if (appointment.appointmentDate > clinicNow.date) {
    return true;
  }
  if (appointment.appointmentDate < clinicNow.date) {
    return false;
  }
  return appointment.endTime > clinicNow.time;
}

function isAppointmentCancellable(appointment, clinicNow) {
  if (appointment.status !== 'BOOKED') {
    return false;
  }
  if (appointment.appointmentDate > clinicNow.date) {
    return true;
  }
  if (appointment.appointmentDate < clinicNow.date) {
    return false;
  }
  return appointment.startTime > clinicNow.time;
}

async function attachDentistMetadata(appointments, DentistModel) {
  const dentistIds = [...new Set(appointments.map((a) => String(a.dentistId)))];
  if (dentistIds.length === 0) {
    return [];
  }

  const dentists = await DentistModel.find({ _id: { $in: dentistIds } })
    .select('name specialization')
    .lean();

  const dentistMap = new Map(dentists.map((d) => [String(d._id), d]));

  return appointments.map((appt) => {
    const dentist = dentistMap.get(String(appt.dentistId));
    return {
      ...appt,
      _id: String(appt._id),
      dentistId: String(appt.dentistId),
      dentistName: dentist?.name || 'Studio Dentist',
      dentistSpecialization: dentist?.specialization || 'General Dentistry',
    };
  });
}

async function getPatientAppointments(
  userId,
  {
    AppointmentModel = Appointment,
    DentistModel = Dentist,
    nowProvider = () => new Date(),
  } = {}
) {
  const clinicNow = getClinicNow(undefined, nowProvider());

  const rawAppointments = await AppointmentModel.find({ userId })
    .sort({ appointmentDate: -1, startTime: -1 })
    .lean();

  const enriched = await attachDentistMetadata(rawAppointments, DentistModel);

  const upcoming = [];
  const past = [];
  const cancelled = [];

  for (const appt of enriched) {
    const canCancel = isAppointmentCancellable(appt, clinicNow);
    const withFlags = { ...appt, canCancel };

    if (appt.status === 'CANCELLED') {
      cancelled.push(withFlags);
    } else if (isAppointmentUpcoming(appt, clinicNow)) {
      upcoming.push(withFlags);
    } else {
      past.push(withFlags);
    }
  }

  // Upcoming appointments read more naturally in chronological order
  upcoming.sort((a, b) =>
    `${a.appointmentDate} ${a.startTime}`.localeCompare(`${b.appointmentDate} ${b.startTime}`)
  );

  return {
    summary: {
      total: enriched.length,
      upcoming: upcoming.length,
      past: past.length,
      cancelled: cancelled.length,
    },
    upcoming,
    past,
    cancelled,
  };
}

async function getPatientAppointmentById(
  userId,
  appointmentId,
  {
    AppointmentModel = Appointment,
    DentistModel = Dentist,
    nowProvider = () => new Date(),
  } = {}
) {
  const appt = await AppointmentModel.findOne({ _id: appointmentId, userId }).lean();
  if (!appt) {
    throw new AppError('Appointment not found.', 404, 'APPOINTMENT_NOT_FOUND');
  }

  const [enriched] = await attachDentistMetadata([appt], DentistModel);
  const clinicNow = getClinicNow(undefined, nowProvider());
  return {
    ...enriched,
    canCancel: isAppointmentCancellable(enriched, clinicNow),
  };
}

async function cancelPatientAppointment(
  userId,
  appointmentId,
  {
    AppointmentModel = Appointment,
    nowProvider = () => new Date(),
  } = {}
) {
  const existing = await AppointmentModel.findOne({ _id: appointmentId, userId }).lean();
  if (!existing) {
    throw new AppError('Appointment not found.', 404, 'APPOINTMENT_NOT_FOUND');
  }

  if (existing.status === 'CANCELLED') {
    throw new AppError(
      'This appointment has already been cancelled.',
      409,
      'ALREADY_CANCELLED'
    );
  }

  const clinicNow = getClinicNow(undefined, nowProvider());
  if (!isAppointmentCancellable(existing, clinicNow)) {
    throw new AppError(
      'Past or ongoing appointments cannot be cancelled.',
      400,
      'APPOINTMENT_NOT_CANCELLABLE'
    );
  }

  const updated = await AppointmentModel.findOneAndUpdate(
    { _id: appointmentId, userId, status: 'BOOKED' },
    { $set: { status: 'CANCELLED' } },
    { new: true }
  );

  if (!updated) {
    throw new AppError(
      'This appointment has already been cancelled.',
      409,
      'ALREADY_CANCELLED'
    );
  }

  const apptObj = typeof updated.toObject === 'function' ? updated.toObject() : updated;
  return {
    success: true,
    message: 'Appointment cancelled successfully. The time slot is now available again.',
    appointment: apptObj,
  };
}

async function getPatientProfile(userId, { UserModel = User } = {}) {
  const user = await UserModel.findById(userId).lean();
  if (!user || !user.isActive) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }
  return sanitizeUser(user);
}

async function updatePatientProfile(
  userId,
  { name, phone },
  { UserModel = User } = {}
) {
  const updated = await UserModel.findByIdAndUpdate(
    userId,
    { $set: { name, phone } },
    { new: true, runValidators: true }
  ).lean();

  if (!updated || !updated.isActive) {
    throw new AppError('User account not found.', 404, 'USER_NOT_FOUND');
  }

  return sanitizeUser(updated);
}

module.exports = {
  getPatientAppointments,
  getPatientAppointmentById,
  cancelPatientAppointment,
  getPatientProfile,
  updatePatientProfile,
};
