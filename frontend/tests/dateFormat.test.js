import test from 'node:test';
import assert from 'node:assert/strict';

import {
  addDaysToDateString,
  formatDisplayDate,
  formatShortDay,
  formatTime12h,
  getInitials,
  getWeekdayName,
} from '../src/utils/dateFormat.js';

test('addDaysToDateString performs safe calendar math across month/year boundaries', () => {
  assert.equal(addDaysToDateString('2026-12-15', 14), '2026-12-29');
  assert.equal(addDaysToDateString('2026-12-25', 10), '2027-01-04');
});

test('getWeekdayName and formatShortDay match clinic weekday enums', () => {
  assert.equal(getWeekdayName('2026-12-15'), 'TUESDAY');
  assert.equal(formatShortDay('TUESDAY'), 'Tue');
});

test('formatTime12h formats 24-hour slots cleanly for morning and evening sessions', () => {
  assert.equal(formatTime12h('10:00'), '10:00 AM');
  assert.equal(formatTime12h('12:30'), '12:30 PM');
  assert.equal(formatTime12h('16:00'), '4:00 PM');
  assert.equal(formatTime12h('18:30'), '6:30 PM');
});

test('getInitials and formatDisplayDate format studio labels properly', () => {
  assert.equal(getInitials('Dr. Ananya Deshmukh'), 'AD');
  assert.match(formatDisplayDate('2026-12-17'), /17 Dec,? 2026/);
});
