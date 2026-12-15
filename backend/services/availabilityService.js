const Dentist = require('../models/Dentist');
const Appointment = require('../models/Appointment');
const AppError = require('../utils/AppError');
const { validateBookingDateWindow } = require('../utils/dateUtils');
const {
  generateSlotsFromWorkingHours,
  parseTimeToMinutes,
} = require('../utils/slotUtils');

/**
 * Computes live 30-minute appointment availability for a given dentist and date.
 * Enforces clinic timezone (Asia/Kolkata), 14-day window, working days,
 * lunch-break exclusion, past-slot filtering, and existing BOOKED slots.
 */
async function getAvailability(
  { dentistId, date },
  {
    DentistModel = Dentist,
    AppointmentModel = Appointment,
    nowProvider = () => new Date(),
  } = {}
) {
  const now = nowProvider();
  const dateCheck = validateBookingDateWindow(date, { now });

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
    return {
      success: true,
      date,
      dentistId: String(dentist._id),
      workingDay: false,
      availableSlots: [],
      slots: [],
      message: 'This dentist is not available on the selected day.',
    };
  }

  const generatedSlots = generateSlotsFromWorkingHours(dentist.workingHours);

  const bookedDocs = await AppointmentModel.find({
    dentistId,
    appointmentDate: date,
    status: 'BOOKED',
  })
    .select('startTime -_id')
    .lean();

  const bookedSet = new Set(bookedDocs.map((doc) => doc.startTime));

  const slots = generatedSlots.map((slot) => {
    const slotStartMin = parseTimeToMinutes(slot.startTime);
    const isPast =
      dateCheck.isToday && slotStartMin <= dateCheck.clinicNow.minutesFromMidnight;
    const isBooked = bookedSet.has(slot.startTime);
    const available = !isPast && !isBooked;

    return {
      startTime: slot.startTime,
      endTime: slot.endTime,
      session: slot.session,
      available,
      status: isPast ? 'PAST' : isBooked ? 'BOOKED' : 'AVAILABLE',
    };
  });

  const availableSlots = slots
    .filter((slot) => slot.available)
    .map((slot) => slot.startTime);

  return {
    success: true,
    date,
    dentistId: String(dentist._id),
    workingDay: true,
    workingHours: dentist.workingHours,
    availableSlots,
    slots,
    message:
      availableSlots.length > 0
        ? 'Available slots retrieved successfully'
        : 'No available slots remain for the selected date.',
  };
}

module.exports = { getAvailability };
