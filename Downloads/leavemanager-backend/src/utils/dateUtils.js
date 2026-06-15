'use strict';

/**
 * Count working days between two dates (Mon–Fri), inclusive.
 * @param {string|Date} startDate
 * @param {string|Date} endDate
 * @returns {number}
 */
const countWorkingDays = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);
  start.setHours(0, 0, 0, 0);
  end.setHours(0, 0, 0, 0);

  if (end < start) return 0;

  let count = 0;
  const cursor = new Date(start);
  while (cursor <= end) {
    const day = cursor.getDay();
    if (day !== 0 && day !== 6) count++;
    cursor.setDate(cursor.getDate() + 1);
  }
  return count;
};

/**
 * Return ISO date string (YYYY-MM-DD) from a Date or string.
 */
const toISODate = (d) => new Date(d).toISOString().split('T')[0];

/**
 * Check if two date ranges overlap (both inclusive).
 */
const rangesOverlap = (s1, e1, s2, e2) => {
  const a = new Date(s1), b = new Date(e1);
  const c = new Date(s2), d = new Date(e2);
  return a <= d && c <= b;
};

module.exports = { countWorkingDays, toISODate, rangesOverlap };
