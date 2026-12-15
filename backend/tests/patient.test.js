const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { createAppointment, getDayAppointments } = require('../services/bookingService');
const { getAvailability } = require('../services/availabilityService');
const {
  getPatientAppointments,
  getPatientAppointmentById,
  cancelPatientAppointment,
  updatePatientProfile,
} = require('../services/patientService');
const { signupPatient } = require('../services/authService');
const { validateProfileUpdate } = require('../validators/authValidator');
const { createInMemoryStore } = require('./helpers/inMemoryModels');

// 2026-12-15 11:15 IST (Tuesday)
const FIXED_NOW = new Date('2026-12-15T05:45:00.000Z');
const nowProvider = () => FIXED_NOW;

function buildClinicStore() {
  const dentistId = new mongoose.Types.ObjectId();
  return {
    dentistId: String(dentistId),
    ...createInMemoryStore([
      {
        _id: dentistId,
        name: 'Dr. Ananya Deshmukh',
        specialization: 'Prosthodontics & Aesthetic Dentistry',
        experience: 11,
        workingDays: ['MONDAY', 'TUESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
      },
    ]),
  };
}

test('Patient dashboard categorizes upcoming, past, and cancelled appointments from DB records', async () => {
  const { dentistId, DentistModel, AppointmentModel, UserModel, appointments } =
    buildClinicStore();

  const patient = await signupPatient(
    {
      name: 'Neha Kulkarni',
      email: 'neha@example.com',
      phone: '9822012345',
      password: 'Smile@2026!',
    },
    { UserModel }
  );
  const userId = patient.user._id;

  // 1. Upcoming appointment on 2026-12-17
  await createAppointment(
    {
      dentistId,
      patientName: patient.user.name,
      phone: patient.user.phone,
      reason: 'Routine scaling',
      appointmentDate: '2026-12-17',
      startTime: '11:00',
    },
    { DentistModel, AppointmentModel, nowProvider, userId }
  );

  // 2. Cancelled appointment on 2026-12-18
  const toCancel = await createAppointment(
    {
      dentistId,
      patientName: patient.user.name,
      phone: patient.user.phone,
      reason: 'Checkup',
      appointmentDate: '2026-12-18',
      startTime: '16:00',
    },
    { DentistModel, AppointmentModel, nowProvider, userId }
  );
  await cancelPatientAppointment(userId, String(toCancel.appointment._id), {
    AppointmentModel,
    nowProvider,
  });

  // 3. Historical completed appointment from yesterday (legacy/past)
  appointments.push({
    _id: new mongoose.Types.ObjectId(),
    userId,
    dentistId,
    patientName: patient.user.name,
    phone: patient.user.phone,
    reason: 'Initial exam',
    appointmentDate: '2026-12-14',
    startTime: '10:00',
    endTime: '10:30',
    status: 'BOOKED',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const dashboard = await getPatientAppointments(userId, {
    AppointmentModel,
    DentistModel,
    nowProvider,
  });

  assert.deepEqual(dashboard.summary, {
    total: 3,
    upcoming: 1,
    past: 1,
    cancelled: 1,
  });
  assert.equal(dashboard.upcoming[0].dentistName, 'Dr. Ananya Deshmukh');
  assert.equal(dashboard.upcoming[0].canCancel, true);
  assert.equal(dashboard.past[0].canCancel, false);
  assert.equal(dashboard.cancelled[0].status, 'CANCELLED');
});

test('Patient ownership isolation blocks reading or cancelling another patient appointment', async () => {
  const { dentistId, DentistModel, AppointmentModel, UserModel } = buildClinicStore();

  const patientA = await signupPatient(
    {
      name: 'Patient Alpha',
      email: 'alpha@example.com',
      phone: '9811111111',
      password: 'Alpha@2026!',
    },
    { UserModel }
  );

  const patientB = await signupPatient(
    {
      name: 'Patient Beta',
      email: 'beta@example.com',
      phone: '9822222222',
      password: 'Beta@2026!',
    },
    { UserModel }
  );

  const booked = await createAppointment(
    {
      dentistId,
      patientName: patientA.user.name,
      phone: patientA.user.phone,
      reason: 'Consultation',
      appointmentDate: '2026-12-17',
      startTime: '10:30',
    },
    { DentistModel, AppointmentModel, nowProvider, userId: patientA.user._id }
  );

  const apptId = String(booked.appointment._id);

  // Patient B cannot read Patient A's appointment
  await assert.rejects(
    () =>
      getPatientAppointmentById(patientB.user._id, apptId, {
        AppointmentModel,
        DentistModel,
        nowProvider,
      }),
    (err) => err.statusCode === 404 && err.code === 'APPOINTMENT_NOT_FOUND'
  );

  // Patient B cannot cancel Patient A's appointment
  await assert.rejects(
    () =>
      cancelPatientAppointment(patientB.user._id, apptId, {
        AppointmentModel,
        nowProvider,
      }),
    (err) => err.statusCode === 404 && err.code === 'APPOINTMENT_NOT_FOUND'
  );

  // Patient A can cancel their own upcoming appointment and slot reopens
  const cancelled = await cancelPatientAppointment(patientA.user._id, apptId, {
    AppointmentModel,
    nowProvider,
  });
  assert.equal(cancelled.appointment.status, 'CANCELLED');

  const availability = await getAvailability(
    { dentistId, date: '2026-12-17' },
    { DentistModel, AppointmentModel, nowProvider }
  );
  assert.equal(availability.availableSlots.includes('10:30'), true);
});

test('Legacy appointments without userId remain visible to receptionist day schedule', async () => {
  const { dentistId, DentistModel, AppointmentModel, appointments } = buildClinicStore();

  // Historical record created prior to patient auth enhancement (no userId)
  appointments.push({
    _id: new mongoose.Types.ObjectId(),
    dentistId,
    patientName: 'Legacy Walk-in Patient',
    phone: '9899999999',
    reason: 'Phone booking',
    appointmentDate: '2026-12-17',
    startTime: '12:00',
    endTime: '12:30',
    status: 'BOOKED',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const daySchedule = await getDayAppointments(
    { dentistId, date: '2026-12-17' },
    { DentistModel, AppointmentModel }
  );

  assert.equal(daySchedule.count, 1);
  assert.equal(daySchedule.appointments[0].patientName, 'Legacy Walk-in Patient');
});

test('Profile update allows safe fields and rejects privileged fields like role', async () => {
  const { UserModel } = createInMemoryStore();

  const signedUp = await signupPatient(
    {
      name: 'Siddharth Rao',
      email: 'sid@example.com',
      phone: '9845011111',
      password: 'Smile@2026!',
    },
    { UserModel }
  );

  const privilegedAttempt = validateProfileUpdate({
    name: 'Siddharth Rao',
    phone: '9845022222',
    role: 'RECEPTIONIST',
  });
  assert.equal(privilegedAttempt.valid, false);

  const updated = await updatePatientProfile(
    signedUp.user._id,
    { name: 'Siddharth V. Rao', phone: '9845022222' },
    { UserModel }
  );
  assert.equal(updated.name, 'Siddharth V. Rao');
  assert.equal(updated.phone, '9845022222');
  assert.equal(updated.role, 'PATIENT');
});
