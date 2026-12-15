const SLOT_DURATION_MINUTES = 30;

const DEFAULT_WORKING_HOURS = {
  morning: { start: '10:00', end: '13:00' },
  evening: { start: '16:00', end: '19:00' },
};

function isValidTimeFormat(timeStr) {
  return typeof timeStr === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(timeStr);
}

function parseTimeToMinutes(timeStr) {
  if (!isValidTimeFormat(timeStr)) {
    return null;
  }
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

/**
 * Generates non-overlapping 30-minute slots strictly within each configured
 * working session (morning and evening). Lunch break is naturally excluded
 * because slots are only generated inside active session bounds.
 */
function generateSlotsFromWorkingHours(
  workingHours = DEFAULT_WORKING_HOURS,
  slotDurationMinutes = SLOT_DURATION_MINUTES
) {
  const sessions = [
    { key: 'morning', label: 'Morning Session', bounds: workingHours?.morning },
    { key: 'evening', label: 'Evening Session', bounds: workingHours?.evening },
  ];

  const slots = [];

  for (const session of sessions) {
    if (!session.bounds?.start || !session.bounds?.end) {
      continue;
    }

    const startMin = parseTimeToMinutes(session.bounds.start);
    const endMin = parseTimeToMinutes(session.bounds.end);

    if (startMin === null || endMin === null || startMin >= endMin) {
      continue;
    }

    for (let cursor = startMin; cursor + slotDurationMinutes <= endMin; cursor += slotDurationMinutes) {
      slots.push({
        startTime: minutesToTime(cursor),
        endTime: minutesToTime(cursor + slotDurationMinutes),
        session: session.key,
      });
    }
  }

  return slots;
}

module.exports = {
  SLOT_DURATION_MINUTES,
  DEFAULT_WORKING_HOURS,
  isValidTimeFormat,
  parseTimeToMinutes,
  minutesToTime,
  generateSlotsFromWorkingHours,
};
