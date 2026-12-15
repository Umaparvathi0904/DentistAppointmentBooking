const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { createAppointment } = require('../services/bookingService');
const { validateCreateAppointment } = require('../validators/appointmentValidator');
const { createInMemoryStore } = require('./helpers/inMemoryModels');

const FIXED_NOW = new Date('2026-12-15T05:45:00.000Z'); // 11:15 IST Tuesday
const nowProvider = () => FIXED_NOW;

function buildStore() {
  const dentistId = new mongoose.Types.ObjectId();
  return {
    dentistId: String(dentistId),
    ...createInMemoryStore([
      {
        _id: dentistId,
        name: 'Dr. Kabir Malhotra',
        specialization: 'Endodontics',
        experience: 9,
        workingDays: ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'FRIDAY', 'SATURDAY'], // Thursday off
      },
    ]),
  };
}

test('Valid appointment booking succeeds and computes endTime on backend', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildStore();

  const res = await createAppointment(
    {
      dentistId,
      patientName: 'Aarav Mehta',
      phone: '9820012345',
      reason: 'Tooth sensitivity checkup',
      appointmentDate: '2026-12-16',
      startTime: '16:30',
    },
    { DentistModel, AppointmentModel, nowProvider }
  );

  assert.equal(res.success, true);
  assert.equal(res.appointment.startTime, '16:30');
  assert.equal(res.appointment.endTime, '17:00');
  assert.equal(res.appointment.status, 'BOOKED');
});

test('Validator rejects invalid Indian phone numbers and missing fields', () => {
  const dentistId = String(new mongoose.Types.ObjectId());

  const invalidPhone = validateCreateAppointment({
    dentistId,
    patientName: 'Neha Singh',
    phone: '1234567890', // does not start with 6-9
    reason: 'Checkup',
    appointmentDate: '2026-12-16',
    startTime: '10:00',
  });
  assert.equal(invalidPhone.valid, false);
  assert.equal(invalidPhone.errors[0].field, 'phone');

  const shortPhone = validateCreateAppointment({
    dentistId,
    patientName: 'Neha Singh',
    phone: '98765',
    reason: 'Checkup',
    appointmentDate: '2026-12-16',
    startTime: '10:00',
  });
  assert.equal(shortPhone.valid, false);

  const missingName = validateCreateAppointment({
    dentistId,
    patientName: ' ',
    phone: '9876543210',
    reason: 'Checkup',
    appointmentDate: '2026-12-16',
    startTime: '10:00',
  });
  assert.equal(missingName.valid, false);
});

test('Invalid date (past, >14 days, non-calendar) is rejected', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildStore();

  await assert.rejects(
    () =>
      createAppointment(
        {
          dentistId,
          patientName: 'Aarav Mehta',
          phone: '9820012345',
          reason: 'Consultation',
          appointmentDate: '2026-12-14',
          startTime: '10:00',
        },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 400 && err.code === 'PAST_DATE'
  );

  await assert.rejects(
    () =>
      createAppointment(
        {
          dentistId,
          patientName: 'Aarav Mehta',
          phone: '9820012345',
          reason: 'Consultation',
          appointmentDate: '2026-12-30',
          startTime: '10:00',
        },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 400 && err.code === 'BEYOND_BOOKING_WINDOW'
  );

  const badCalendar = validateCreateAppointment({
    dentistId,
    patientName: 'Aarav Mehta',
    phone: '9820012345',
    reason: 'Consultation',
    appointmentDate: '2026-02-30',
    startTime: '10:00',
  });
  assert.equal(badCalendar.valid, false);
});

test('Invalid slot (lunch break, out-of-hours, off-grid, past today, non-working day) is rejected', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildStore();

  // Lunch break 14:00
  await assert.rejects(
    () =>
      createAppointment(
        {
          dentistId,
          patientName: 'Aarav Mehta',
          phone: '9820012345',
          reason: 'Consultation',
          appointmentDate: '2026-12-16',
          startTime: '14:00',
        },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 400 && err.code === 'INVALID_SLOT'
  );

  // Non-30-min grid 10:15
  await assert.rejects(
    () =>
      createAppointment(
        {
          dentistId,
          patientName: 'Aarav Mehta',
          phone: '9820012345',
          reason: 'Consultation',
          appointmentDate: '2026-12-16',
          startTime: '10:15',
        },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 400 && err.code === 'INVALID_SLOT'
  );

  // Past slot today (11:00 when clock is 11:15 IST)
  await assert.rejects(
    () =>
      createAppointment(
        {
          dentistId,
          patientName: 'Aarav Mehta',
          phone: '9820012345',
          reason: 'Consultation',
          appointmentDate: '2026-12-15',
          startTime: '11:00',
        },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 400 && err.code === 'PAST_TIME_SLOT'
  );

  // Dentist non-working day (Thursday 2026-12-17)
  await assert.rejects(
    () =>
      createAppointment(
        {
          dentistId,
          patientName: 'Aarav Mehta',
          phone: '9820012345',
          reason: 'Consultation',
          appointmentDate: '2026-12-17',
          startTime: '10:00',
        },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 400 && err.code === 'NON_WORKING_DAY'
  );
});

test('Already-booked slot is rejected with 409 Conflict', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildStore();

  await createAppointment(
    {
      dentistId,
      patientName: 'First Patient',
      phone: '9820012345',
      reason: 'Cleaning',
      appointmentDate: '2026-12-16',
      startTime: '10:00',
    },
    { DentistModel, AppointmentModel, nowProvider }
  );

  await assert.rejects(
    () =>
      createAppointment(
        {
          dentistId,
          patientName: 'Second Patient',
          phone: '9820054321',
          reason: 'Checkup',
          appointmentDate: '2026-12-16',
          startTime: '10:00',
        },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 409 && err.code === 'SLOT_ALREADY_BOOKED'
  );
});

test('Two simultaneous booking requests for the same slot yield exactly one success and one 409 conflict', async () => {
  const { dentistId, DentistModel, AppointmentModel, appointments } = buildStore();

  const reqA = createAppointment(
    {
      dentistId,
      patientName: 'Concurrent Patient A',
      phone: '9811111111',
      reason: 'Crown fitting',
      appointmentDate: '2026-12-18',
      startTime: '11:30',
    },
    { DentistModel, AppointmentModel, nowProvider }
  );

  const reqB = createAppointment(
    {
      dentistId,
      patientName: 'Concurrent Patient B',
      phone: '9822222222',
      reason: 'Dental pain',
      appointmentDate: '2026-12-18',
      startTime: '11:30',
    },
    { DentistModel, AppointmentModel, nowProvider }
  );

  const results = await Promise.allSettled([reqA, reqB]);

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 1);
  assert.equal(rejected[0].reason.statusCode, 409);
  assert.equal(rejected[0].reason.code, 'SLOT_ALREADY_BOOKED');
  assert.equal(appointments.length, 1);
});
