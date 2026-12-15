const CLINIC_TIMEZONE = 'Asia/Kolkata';

const DAY_SHORT_LABELS = {
  MONDAY: 'Mon',
  TUESDAY: 'Tue',
  WEDNESDAY: 'Wed',
  THURSDAY: 'Thu',
  FRIDAY: 'Fri',
  SATURDAY: 'Sat',
  SUNDAY: 'Sun',
};

const WEEKDAY_NAMES = [
  'SUNDAY',
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
];

/**
 * Returns today's YYYY-MM-DD string in Asia/Kolkata regardless of browser timezone.
 */
export function getClinicTodayString() {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: CLINIC_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

/**
 * Adds N calendar days to a YYYY-MM-DD string safely using UTC calendar arithmetic.
 */
export function addDaysToDateString(dateStr, daysToAdd) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + daysToAdd));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns uppercase weekday name (MONDAY..SUNDAY) for a YYYY-MM-DD string.
 */
export function getWeekdayName(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return WEEKDAY_NAMES[utc.getUTCDay()];
}

export function formatShortDay(dayEnum) {
  return DAY_SHORT_LABELS[dayEnum] || dayEnum;
}

/**
 * Builds the 15-date window (today + 14 days ahead) in Asia/Kolkata.
 */
export function getBookingDateWindow(daysAhead = 14) {
  const today = getClinicTodayString();
  const dates = [];

  for (let offset = 0; offset <= daysAhead; offset += 1) {
    const iso = addDaysToDateString(today, offset);
    const [y, m, d] = iso.split('-').map(Number);
    const utc = new Date(Date.UTC(y, m - 1, d));
    const dayEnum = WEEKDAY_NAMES[utc.getUTCDay()];

    dates.push({
      iso,
      offset,
      dayEnum,
      shortWeekday: utc.toLocaleDateString('en-IN', {
        timeZone: 'UTC',
        weekday: 'short',
      }),
      dayNumber: String(d).padStart(2, '0'),
      monthShort: utc.toLocaleDateString('en-IN', {
        timeZone: 'UTC',
        month: 'short',
      }),
      isToday: offset === 0,
    });
  }

  return {
    today,
    maxDate: addDaysToDateString(today, daysAhead),
    dates,
  };
}

/**
 * Formats YYYY-MM-DD to readable editorial date e.g. "Thu, 17 Dec 2026".
 */
export function formatDisplayDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(y, m - 1, d));
  return utc.toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Formats 24-hour HH:mm string to 12-hour clinic display (e.g. "10:30 AM", "4:00 PM").
 */
export function formatTime12h(time24) {
  if (!time24 || !time24.includes(':')) return time24;
  const [hStr, mStr] = time24.split(':');
  const h = Number(hStr);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${period}`;
}

export function getInitials(fullName = '') {
  const cleaned = fullName.replace(/^Dr\.\s*/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}
