const Dentist = require('../models/Dentist');
const Appointment = require('../models/Appointment');
const AppError = require('../utils/AppError');
const { isValidDateFormat, validateBookingDateWindow } = require('../utils/dateUtils');
const {
  generateSlotsFromWorkingHours,
  parseTimeToMinutes,
} = require('../utils/slotUtils');

/**
 * Books a new 30-minute dental appointment after independently validating
 * dentist activity, date window, working day, schedule slot, past-time cutoff,
 * and relying on the MongoDB partial unique index to block concurrent double-bookings.
 */
async function createAppointment(
  payload,
  {
    DentistModel = Dentist,
    AppointmentModel = Appointment,
    nowProvider = () => new Date(),
    userId = null,
  } = {}
) {
  const { dentistId, patientName, phone, reason, appointmentDate, startTime } = payload;
  const now = nowProvider();

  const dateCheck = validateBookingDateWindow(appointmentDate, { now });
  if (!dateCheck.valid) {
    throw new AppError(dateCheck.message, 400, dateCheck.code);
  }

  const dentist = await DentistModel.findOne({ _id: dentistId, isActive: true }).lean();
  if (!dentist) {
    throw new AppError(
      'Selected dentist was not found or is currently inactive.',
      404,
      'DENTIST_UNAVAILABLE'
    );
  }

  const worksOnDay = Array.isArray(dentist.workingDays)
    ? dentist.workingDays.includes(dateCheck.dayOfWeek)
    : false;

  if (!worksOnDay) {
    throw new AppError(
      'This dentist does not work on the selected day.',
      400,
      'NON_WORKING_DAY'
    );
  }

  const generatedSlots = generateSlotsFromWorkingHours(dentist.workingHours);
  const matchedSlot = generatedSlots.find((slot) => slot.startTime === startTime);

  if (!matchedSlot) {
    throw new AppError(
      'Selected time slot is invalid, outside clinic working hours, or falls during lunch break.',
      400,
      'INVALID_SLOT'
    );
  }

  if (dateCheck.isToday) {
    const startMin = parseTimeToMinutes(startTime);
    if (startMin <= dateCheck.clinicNow.minutesFromMidnight) {
      throw new AppError(
        'Selected time slot has already passed for today. Please choose an upcoming slot.',
        400,
        'PAST_TIME_SLOT'
      );
    }
  }

  try {
    const created = await AppointmentModel.create({
      ...(userId ? { userId } : {}),
      dentistId,
      patientName,
      phone,
      reason,
      appointmentDate,
      startTime: matchedSlot.startTime,
      endTime: matchedSlot.endTime,
      status: 'BOOKED',
    });

    const appointmentObj = typeof created.toObject === 'function' ? created.toObject() : created;

    return {
      success: true,
      message: 'Appointment booked successfully.',
      appointment: {
        ...appointmentObj,
        dentistName: dentist.name,
        dentistSpecialization: dentist.specialization,
      },
    };
  } catch (err) {
    // Handle MongoDB unique partial index violation for concurrent or duplicate bookings
    if (err && err.code === 11000) {
      throw new AppError(
        'This time slot has already been booked. Please select another available slot.',
        409,
        'SLOT_ALREADY_BOOKED'
      );
    }
    throw err;
  }
}

/**
 * Retrieves chronological daily appointments for a dentist & date.
 * Excludes cancelled appointments by default.
 */
async function getDayAppointments(
  { dentistId, date, includeCancelled = false },
  { DentistModel = Dentist, AppointmentModel = Appointment } = {}
) {
  if (!isValidDateFormat(date)) {
    throw new AppError('Date must be a valid calendar date in YYYY-MM-DD format.', 400, 'INVALID_DATE_FORMAT');
  }

  const dentist = await DentistModel.findById(dentistId).lean();
  if (!dentist) {
    throw new AppError('Dentist not found.', 404, 'DENTIST_NOT_FOUND');
  }

  const query = {
    dentistId,
    appointmentDate: date,
  };

  if (!includeCancelled) {
    query.status = 'BOOKED';
  }

  const appointments = await AppointmentModel.find(query)
    .sort({ startTime: 1 })
    .lean();

  return {
    success: true,
    date,
    dentistId: String(dentist._id),
    dentistName: dentist.name,
    count: appointments.length,
    appointments,
    message:
      appointments.length > 0
        ? 'Daily schedule retrieved successfully.'
        : 'No appointments scheduled for this dentist on the selected date.',
  };
}

/**
 * Atomically cancels a BOOKED appointment, immediately freeing the slot
 * under the partial unique index. Rejects already-cancelled appointments.
 */
async function cancelAppointment(
  appointmentId,
  { AppointmentModel = Appointment } = {}
) {
  const updated = await AppointmentModel.findOneAndUpdate(
    { _id: appointmentId, status: 'BOOKED' },
    { $set: { status: 'CANCELLED' } },
    { new: true }
  );

  if (updated) {
    const appointmentObj = typeof updated.toObject === 'function' ? updated.toObject() : updated;
    return {
      success: true,
      message: 'Appointment cancelled successfully. The slot is now available again.',
      appointment: appointmentObj,
    };
  }

  const existing = await AppointmentModel.findById(appointmentId).lean();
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

  throw new AppError('Unable to cancel appointment.', 409, 'CANCEL_CONFLICT');
}

module.exports = {
  createAppointment,
  getDayAppointments,
  cancelAppointment,
};
