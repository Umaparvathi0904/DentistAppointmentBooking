const test = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');

const { getAvailability } = require('../services/availabilityService');
const { createAppointment, cancelAppointment } = require('../services/bookingService');
const { createInMemoryStore } = require('./helpers/inMemoryModels');

// Fixed "now" in Asia/Kolkata: 2026-12-15 11:15 IST (Tuesday)
// 11:15 IST = 05:45 UTC on 2026-12-15
const FIXED_NOW = new Date('2026-12-15T05:45:00.000Z');
const nowProvider = () => FIXED_NOW;

function buildTestStore() {
  const dentistId = new mongoose.Types.ObjectId();
  return {
    dentistId: String(dentistId),
    ...createInMemoryStore([
      {
        _id: dentistId,
        name: 'Dr. Ananya Deshmukh',
        specialization: 'Prosthodontics',
        experience: 11,
        workingDays: ['MONDAY', 'TUESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'], // Wednesday & Sunday off
      },
    ]),
  };
}

test('Working day generates all 12 expected 30-minute slots and excludes lunch break', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildTestStore();

  // 2026-12-17 is Thursday (working day, future within 14 days)
  const result = await getAvailability(
    { dentistId, date: '2026-12-17' },
    { DentistModel, AppointmentModel, nowProvider }
  );

  assert.equal(result.workingDay, true);
  assert.equal(result.availableSlots.length, 12);
  assert.deepEqual(result.availableSlots, [
    '10:00',
    '10:30',
    '11:00',
    '11:30',
    '12:00',
    '12:30',
    '16:00',
    '16:30',
    '17:00',
    '17:30',
    '18:00',
    '18:30',
  ]);

  // Verify no lunch slots (13:00 - 15:30) exist
  for (const lunchSlot of ['13:00', '13:30', '14:00', '14:30', '15:00', '15:30']) {
    assert.equal(result.availableSlots.includes(lunchSlot), false);
  }
});

test('Non-working day generates zero slots', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildTestStore();

  // 2026-12-16 is Wednesday (dentist off)
  const result = await getAvailability(
    { dentistId, date: '2026-12-16' },
    { DentistModel, AppointmentModel, nowProvider }
  );

  assert.equal(result.workingDay, false);
  assert.deepEqual(result.availableSlots, []);
  assert.match(result.message, /not available/i);
});

test('Past slots on today (Asia/Kolkata) are excluded', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildTestStore();

  // Today is 2026-12-15 (Tuesday) at 11:15 IST -> 10:00, 10:30, 11:00 are past
  const result = await getAvailability(
    { dentistId, date: '2026-12-15' },
    { DentistModel, AppointmentModel, nowProvider }
  );

  assert.equal(result.workingDay, true);
  assert.deepEqual(result.availableSlots, [
    '11:30',
    '12:00',
    '12:30',
    '16:00',
    '16:30',
    '17:00',
    '17:30',
    '18:00',
    '18:30',
  ]);
});

test('Booked slots are excluded and cancelled slots become available again', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildTestStore();

  const booking = await createAppointment(
    {
      dentistId,
      patientName: 'Riya Verma',
      phone: '9876543210',
      reason: 'Routine scaling',
      appointmentDate: '2026-12-17',
      startTime: '10:30',
    },
    { DentistModel, AppointmentModel, nowProvider }
  );

  const afterBook = await getAvailability(
    { dentistId, date: '2026-12-17' },
    { DentistModel, AppointmentModel, nowProvider }
  );
  assert.equal(afterBook.availableSlots.includes('10:30'), false);
  assert.equal(afterBook.availableSlots.length, 11);

  await cancelAppointment(String(booking.appointment._id), { AppointmentModel });

  const afterCancel = await getAvailability(
    { dentistId, date: '2026-12-17' },
    { DentistModel, AppointmentModel, nowProvider }
  );
  assert.equal(afterCancel.availableSlots.includes('10:30'), true);
  assert.equal(afterCancel.availableSlots.length, 12);
});

test('Dates beyond 14-day booking window and past dates are rejected', async () => {
  const { dentistId, DentistModel, AppointmentModel } = buildTestStore();

  // 15 days ahead from 2026-12-15 is 2026-12-30
  await assert.rejects(
    () =>
      getAvailability(
        { dentistId, date: '2026-12-30' },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 400 && err.code === 'BEYOND_BOOKING_WINDOW'
  );

  // Day 14 (2026-12-29, Tuesday) should succeed
  const day14 = await getAvailability(
    { dentistId, date: '2026-12-29' },
    { DentistModel, AppointmentModel, nowProvider }
  );
  assert.equal(day14.workingDay, true);

  // Past date (2026-12-14)
  await assert.rejects(
    () =>
      getAvailability(
        { dentistId, date: '2026-12-14' },
        { DentistModel, AppointmentModel, nowProvider }
      ),
    (err) => err.statusCode === 400 && err.code === 'PAST_DATE'
  );
});
