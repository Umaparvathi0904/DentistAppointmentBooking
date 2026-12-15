const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const {
  createAppointment,
  cancelAppointment,
  getDayAppointments,
} = require('../services/bookingService');
const { getAvailability } = require('../services/availabilityService');
const { createInMemoryStore } = require('./helpers/inMemoryModels');

const FIXED_NOW = new Date('2026-12-15T05:45:00.000Z');
const nowProvider = () => FIXED_NOW;

function buildStore() {
  const dentistId = new mongoose.Types.ObjectId();
  return {
    dentistId: String(dentistId),
    ...createInMemoryStore([
      {
        _id: dentistId,
        name: 'Dr. Ananya Deshmukh',
        specialization: 'Prosthodontics',
        experience: 11,
        workingDays: ['MONDAY', 'TUESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'],
      },
    ]),
  };
}

test('Valid cancellation updates status to CANCELLED and frees slot for rebooking', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildStore();

  const booked = await createAppointment(
    {
      dentistId,
      patientName: 'Siddharth Rao',
      phone: '9845012345',
      reason: 'Filling consultation',
      appointmentDate: '2026-12-17',
      startTime: '12:00',
    },
    { DentistModel, AppointmentModel, nowProvider }
  );

  const cancelled = await cancelAppointment(String(booked.appointment._id), {
    AppointmentModel,
  });

  assert.equal(cancelled.success, true);
  assert.equal(cancelled.appointment.status, 'CANCELLED');

  // Excluded from default day schedule
  const daySchedule = await getDayAppointments(
    { dentistId, date: '2026-12-17' },
    { DentistModel, AppointmentModel }
  );
  assert.equal(daySchedule.count, 0);

  // Immediately available in availability check and rebookable
  const availability = await getAvailability(
    { dentistId, date: '2026-12-17' },
    { DentistModel, AppointmentModel, nowProvider }
  );
  assert.equal(availability.availableSlots.includes('12:00'), true);

  const rebooked = await createAppointment(
    {
      dentistId,
      patientName: 'Meera Nair',
      phone: '9845099999',
      reason: 'Dental cleaning',
      appointmentDate: '2026-12-17',
      startTime: '12:00',
    },
    { DentistModel, AppointmentModel, nowProvider }
  );
  assert.equal(rebooked.success, true);
  assert.equal(rebooked.appointment.status, 'BOOKED');
});

test('Already-cancelled appointment is rejected with 409', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildStore();

  const booked = await createAppointment(
    {
      dentistId,
      patientName: 'Kavya Joshi',
      phone: '9810012345',
      reason: 'Checkup',
      appointmentDate: '2026-12-17',
      startTime: '17:00',
    },
    { DentistModel, AppointmentModel, nowProvider }
  );

  await cancelAppointment(String(booked.appointment._id), { AppointmentModel });

  await assert.rejects(
    () => cancelAppointment(String(booked.appointment._id), { AppointmentModel }),
    (err) => err.statusCode === 409 && err.code === 'ALREADY_CANCELLED'
  );
});

test('Cancelling non-existent appointment returns 404', async () => {
  const { AppointmentModel } = buildStore();
  const missingId = String(new mongoose.Types.ObjectId());

  await assert.rejects(
    () => cancelAppointment(missingId, { AppointmentModel }),
    (err) => err.statusCode === 404 && err.code === 'APPOINTMENT_NOT_FOUND'
  );
});
