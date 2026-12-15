const mongoose = require('mongoose');
const { isValidDateFormat } = require('../utils/dateUtils');
const { isValidTimeFormat } = require('../utils/slotUtils');

function isValidObjectId(id) {
  return (
    typeof id === 'string' &&
    mongoose.Types.ObjectId.isValid(id) &&
    String(new mongoose.Types.ObjectId(id)) === id
  );
}

function validateAvailabilityQuery(query = {}) {
  const errors = [];
  const dentistId = typeof query.dentistId === 'string' ? query.dentistId.trim() : '';
  const date = typeof query.date === 'string' ? query.date.trim() : '';

  if (!isValidObjectId(dentistId)) {
    errors.push({ field: 'dentistId', message: 'A valid dentistId is required.' });
  }

  if (!isValidDateFormat(date)) {
    errors.push({
      field: 'date',
      message: 'A valid date in YYYY-MM-DD format is required.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { dentistId, date },
  };
}

function validateDayScheduleQuery(query = {}) {
  const errors = [];
  const dentistId = typeof query.dentistId === 'string' ? query.dentistId.trim() : '';
  const date = typeof query.date === 'string' ? query.date.trim() : '';

  if (!isValidObjectId(dentistId)) {
    errors.push({ field: 'dentistId', message: 'A valid dentistId is required.' });
  }

  if (!isValidDateFormat(date)) {
    errors.push({
      field: 'date',
      message: 'A valid date in YYYY-MM-DD format is required.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: { dentistId, date },
  };
}

function validateCreateAppointment(body = {}) {
  const errors = [];

  const dentistId = typeof body.dentistId === 'string' ? body.dentistId.trim() : '';
  const patientName =
    typeof body.patientName === 'string' ? body.patientName.trim().replace(/\s+/g, ' ') : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const reason = typeof body.reason === 'string' ? body.reason.trim().replace(/\s+/g, ' ') : '';
  const appointmentDate =
    typeof body.appointmentDate === 'string' ? body.appointmentDate.trim() : '';
  const startTime = typeof body.startTime === 'string' ? body.startTime.trim() : '';

  if (!isValidObjectId(dentistId)) {
    errors.push({ field: 'dentistId', message: 'A valid dentistId is required.' });
  }

  if (!patientName || patientName.length < 2 || patientName.length > 100) {
    errors.push({
      field: 'patientName',
      message: 'Patient name must be between 2 and 100 characters.',
    });
  }

  if (!/^[6-9]\d{9}$/.test(phone)) {
    errors.push({
      field: 'phone',
      message: 'Please provide a valid 10-digit Indian mobile number starting with 6-9.',
    });
  }

  if (!reason || reason.length < 2 || reason.length > 300) {
    errors.push({
      field: 'reason',
      message: 'Reason for visit must be between 2 and 300 characters.',
    });
  }

  if (!isValidDateFormat(appointmentDate)) {
    errors.push({
      field: 'appointmentDate',
      message: 'Appointment date must be a valid date in YYYY-MM-DD format.',
    });
  }

  if (!isValidTimeFormat(startTime)) {
    errors.push({
      field: 'startTime',
      message: 'Start time must be in HH:mm 24-hour format.',
    });
  }

  return {
    valid: errors.length === 0,
    errors,
    data: {
      dentistId,
      patientName,
      phone,
      reason,
      appointmentDate,
      startTime,
    },
  };
}

function validateAppointmentIdParam(params = {}) {
  const id = typeof params.id === 'string' ? params.id.trim() : '';
  if (!isValidObjectId(id)) {
    return {
      valid: false,
      errors: [{ field: 'id', message: 'A valid appointment ID is required.' }],
      data: { id },
    };
  }
  return {
    valid: true,
    errors: [],
    data: { id },
  };
}

module.exports = {
  isValidObjectId,
  validateAvailabilityQuery,
  validateDayScheduleQuery,
  validateCreateAppointment,
  validateAppointmentIdParam,
};
