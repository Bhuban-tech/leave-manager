'use strict';

const { query } = require('../config/db');

/**
 * GET /api/leaves/calendar
 * Query: start, end, scope (mine | team | all)
 * Role gates:
 *   EMPLOYEE  → always mine
 *   MANAGER   → mine or team
 *   HR/ADMIN  → mine, team, or all
 *
 * Returns FullCalendar-compatible event objects:
 * { id, title, start, end, color, extendedProps }
 */
const STATUS_COLORS = {
  PENDING:              '#F59E0B',
  APPROVED_BY_MANAGER:  '#6366F1',
  APPROVED:             '#10B981',
  REJECTED:             '#F43F5E',
  CANCELLED:            '#6B7280',
};

const getCalendar = async (req, res, next) => {
  try {
    const { start, end, scope = 'mine' } = req.query;
    const { role, id: userId } = req.user;

    if (!start || !end) {
      return res.status(400).json({ message: '`start` and `end` query params are required (ISO date strings)' });
    }

    // Enforce scope permissions
    const allowedScopes = {
      EMPLOYEE: ['mine'],
      MANAGER:  ['mine', 'team'],
      HR:       ['mine', 'team', 'all'],
      ADMIN:    ['mine', 'team', 'all'],
    };
    const resolvedScope = allowedScopes[role].includes(scope) ? scope : allowedScopes[role][0];

    let sql;
    let params;

    if (resolvedScope === 'mine') {
      sql = `
        SELECT l.id, l.start_date, l.end_date, l.leave_type, l.status, l.total_days,
               u.name AS employee_name
        FROM leaves l
        JOIN users u ON u.id = l.user_id
        WHERE l.user_id = $1
          AND l.start_date <= $3 AND l.end_date >= $2
          AND l.status NOT IN ('CANCELLED','REJECTED')
        ORDER BY l.start_date
      `;
      params = [userId, start, end];

    } else if (resolvedScope === 'team') {
      sql = `
        SELECT l.id, l.start_date, l.end_date, l.leave_type, l.status, l.total_days,
               u.name AS employee_name
        FROM leaves l
        JOIN users u ON u.id = l.user_id
        WHERE (l.manager_id = $1 OR l.user_id = $1)
          AND l.start_date <= $3 AND l.end_date >= $2
          AND l.status NOT IN ('CANCELLED','REJECTED')
        ORDER BY l.start_date
      `;
      params = [userId, start, end];

    } else {
      // all — HR + Admin
      sql = `
        SELECT l.id, l.start_date, l.end_date, l.leave_type, l.status, l.total_days,
               u.name AS employee_name, d.name AS department
        FROM leaves l
        JOIN users u ON u.id = l.user_id
        LEFT JOIN departments d ON d.id = u.department_id
        WHERE l.start_date <= $2 AND l.end_date >= $1
          AND l.status NOT IN ('CANCELLED','REJECTED')
        ORDER BY l.start_date
      `;
      params = [start, end];
    }

    const result = await query(sql, params);

    // Transform to FullCalendar event format
    const events = result.rows.map((row) => ({
      id:    row.id,
      title: resolvedScope === 'mine'
        ? `${row.leave_type} (${row.status})`
        : `${row.employee_name} — ${row.leave_type}`,
      start: row.start_date,
      end:   row.end_date,
      color: STATUS_COLORS[row.status] || '#6B7280',
      extendedProps: {
        leaveType:    row.leave_type,
        status:       row.status,
        totalDays:    row.total_days,
        employeeName: row.employee_name,
        department:   row.department || null,
      },
    }));

    res.json(events);
  } catch (err) {
    next(err);
  }
};

module.exports = { getCalendar };
