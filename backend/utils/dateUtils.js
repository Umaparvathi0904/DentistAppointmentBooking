const DEFAULT_TIMEZONE = 'Asia/Kolkata';
const MAX_BOOKING_WINDOW_DAYS = 14;
const WEEKDAY_NAMES = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

function getClinicTimezone() {
  return process.env.CLINIC_TIMEZONE || DEFAULT_TIMEZONE;
}

/**
 * Returns the current date (YYYY-MM-DD), time (HH:mm), minutes since midnight,
 * and uppercase weekday name in the clinic's timezone (Asia/Kolkata).
 */
function getClinicNow(timezone = getClinicTimezone(), nowDate = new Date()) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'long',
  });

  const parts = formatter.formatToParts(nowDate);
  const map = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  const hour = Number(map.hour);
  const minute = Number(map.minute);

  return {
    date: `${map.year}-${map.month}-${map.day}`,
    time: `${map.hour}:${map.minute}`,
    minutesFromMidnight: hour * 60 + minute,
    dayOfWeek: String(map.weekday).toUpperCase(),
    timezone,
  };
}

/**
 * Validates strict YYYY-MM-DD format and ensures the calendar date actually exists
 * (rejecting dates like 2026-02-30 or 2026-13-01).
 */
function isValidDateFormat(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));

  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day
  );
}

/**
 * Computes uppercase weekday name for a YYYY-MM-DD string independently of host TZ.
 */
function getDayOfWeekFromDateString(dateStr) {
  if (!isValidDateFormat(dateStr)) {
    return null;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return WEEKDAY_NAMES[utcDate.getUTCDay()];
}

/**
 * Returns whole-day difference (toDateStr - fromDateStr).
 */
function getDateDiffInDays(fromDateStr, toDateStr) {
  const [fy, fm, fd] = fromDateStr.split('-').map(Number);
  const [ty, tm, td] = toDateStr.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000);
}

/**
 * Validates that a booking/availability date is well-formed, not in the past,
 * and within the 14-day booking window relative to clinic-local today.
 */
function validateBookingDateWindow(
  dateStr,
  { now = new Date(), timezone = getClinicTimezone(), maxDays = MAX_BOOKING_WINDOW_DAYS } = {}
) {
  if (!isValidDateFormat(dateStr)) {
    return {
      valid: false,
      code: 'INVALID_DATE_FORMAT',
      message: 'Date must be a valid calendar date in YYYY-MM-DD format.',
    };
  }

  const clinicNow = getClinicNow(timezone, now);
  const diffDays = getDateDiffInDays(clinicNow.date, dateStr);

  if (diffDays < 0) {
    return {
      valid: false,
      code: 'PAST_DATE',
      message: 'Appointments cannot be booked or checked for past dates.',
    };
  }

  if (diffDays > maxDays) {
    return {
      valid: false,
      code: 'BEYOND_BOOKING_WINDOW',
      message: `Appointments can only be booked up to ${maxDays} days in advance.`,
    };
  }

  return {
    valid: true,
    diffDays,
    isToday: diffDays === 0,
    dayOfWeek: getDayOfWeekFromDateString(dateStr),
    clinicNow,
  };
}

module.exports = {
  DEFAULT_TIMEZONE,
  MAX_BOOKING_WINDOW_DAYS,
  WEEKDAY_NAMES,
  getClinicTimezone,
  getClinicNow,
  isValidDateFormat,
  getDayOfWeekFromDateString,
  getDateDiffInDays,
  validateBookingDateWindow,
};
