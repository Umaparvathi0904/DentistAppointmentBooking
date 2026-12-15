const mongoose = require('mongoose');

const APPOINTMENT_STATUSES = ['BOOKED', 'CANCELLED'];

const appointmentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    dentistId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Dentist',
      required: [true, 'Dentist ID is required.'],
    },
    patientName: {
      type: String,
      required: [true, 'Patient name is required.'],
      trim: true,
      minlength: [2, 'Patient name must be at least 2 characters.'],
      maxlength: [100, 'Patient name cannot exceed 100 characters.'],
    },
    phone: {
      type: String,
      required: [true, 'Mobile number is required.'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number.'],
    },
    reason: {
      type: String,
      required: [true, 'Reason for visit is required.'],
      trim: true,
      minlength: [2, 'Reason for visit must be at least 2 characters.'],
      maxlength: [300, 'Reason for visit cannot exceed 300 characters.'],
    },
    appointmentDate: {
      type: String,
      required: [true, 'Appointment date is required.'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Appointment date must be in YYYY-MM-DD format.'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required.'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'Start time must be in HH:mm format.'],
    },
    endTime: {
      type: String,
      required: [true, 'End time is required.'],
      match: [/^([01]\d|2[0-3]):[0-5]\d$/, 'End time must be in HH:mm format.'],
    },
    status: {
      type: String,
      enum: APPOINTMENT_STATUSES,
      default: 'BOOKED',
    },
  },
  {
    timestamps: true,
  }
);

// Fast lookup for availability and receptionist daily schedule queries
appointmentSchema.index(
  { dentistId: 1, appointmentDate: 1, status: 1, startTime: 1 },
  { name: 'dentist_date_status_time_idx' }
);

// Fast lookup for authenticated patient's personal appointments and history
appointmentSchema.index(
  { userId: 1, appointmentDate: -1, startTime: -1 },
  { name: 'user_appointments_history_idx' }
);

// CRITICAL: Database-level concurrency guard preventing double booking.
// Only active BOOKED appointments lock a slot; CANCELLED appointments release it.
appointmentSchema.index(
  { dentistId: 1, appointmentDate: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'BOOKED' },
    name: 'unique_active_appointment_slot',
  }
);

const Appointment = mongoose.model('Appointment', appointmentSchema);

module.exports = Appointment;
module.exports.APPOINTMENT_STATUSES = APPOINTMENT_STATUSES;
