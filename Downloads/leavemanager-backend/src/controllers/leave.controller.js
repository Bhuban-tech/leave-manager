'use strict';

const { query, getClient } = require('../config/db');
const { countWorkingDays, rangesOverlap } = require('../utils/dateUtils');
const { sendLeaveStatusEmail, sendNewLeaveNotification } = require('../services/mail.service');
const logger = require('../config/logger');

/**
 * GET /api/leaves/my
 * Returns the authenticated employee's leave history.
 * Query params: status, year, page, limit
 */
const getMyLeaves = async (req, res, next) => {
  try {
    const { status, year, page = 1, limit = 20 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = ['l.user_id = $1'];
    const params = [req.user.id];
    let idx = 2;

    if (status) { conditions.push(`l.status = $${idx++}`); params.push(status); }
    if (year)   { conditions.push(`EXTRACT(YEAR FROM l.start_date) = $${idx++}`); params.push(year); }

    const countRes = await query(
      `SELECT COUNT(*) FROM leaves l WHERE ${conditions.join(' AND ')}`,
      params
    );

    const dataRes = await query(
      `SELECT l.*, u.name AS approver_name
       FROM leaves l
       LEFT JOIN users u ON u.id = COALESCE(l.hr_id, l.manager_id)
       WHERE ${conditions.join(' AND ')}
       ORDER BY l.applied_at DESC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, parseInt(limit, 10), offset]
    );

    res.json({
      total: parseInt(countRes.rows[0].count, 10),
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      leaves: dataRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/leaves/apply
 * Body: { leaveType, startDate, endDate, reason }
 */
const applyLeave = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { leaveType, startDate, endDate, reason } = req.body;
    const userId = req.user.id;
    const year = new Date(startDate).getFullYear();
    const totalDays = countWorkingDays(startDate, endDate);

    if (totalDays <= 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Start date must be before end date and span at least one working day' });
    }

    // Overlap check — no two approved/pending leaves on same dates
    const overlap = await client.query(
      `SELECT id FROM leaves
       WHERE user_id = $1
         AND status NOT IN ('REJECTED','CANCELLED')
         AND start_date <= $3 AND end_date >= $2`,
      [userId, startDate, endDate]
    );
    if (overlap.rows.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({ message: 'You already have a leave application overlapping these dates' });
    }

    // Balance check
    const balance = await client.query(
      `SELECT total, used, pending FROM leave_balances
       WHERE user_id = $1 AND year = $2 AND leave_type = $3`,
      [userId, year, leaveType]
    );
    if (!balance.rows.length) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Leave balance record not found for this year' });
    }

    const { total, used, pending } = balance.rows[0];
    const available = total - used - pending;
    if (leaveType !== 'UNPAID' && available < totalDays) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        message: `Insufficient balance — ${available} day(s) available, ${totalDays} requested`,
      });
    }

    // Lookup manager
    const userRow = await client.query(
      'SELECT manager_id FROM users WHERE id = $1',
      [userId]
    );
    const managerId = userRow.rows[0]?.manager_id || null;

    // Insert leave
    const leaveRes = await client.query(
      `INSERT INTO leaves (user_id, leave_type, start_date, end_date, total_days, reason, manager_id)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [userId, leaveType, startDate, endDate, totalDays, reason.trim(), managerId]
    );
    const leave = leaveRes.rows[0];

    // Deduct from pending balance
    await client.query(
      `UPDATE leave_balances SET pending = pending + $1
       WHERE user_id = $2 AND year = $3 AND leave_type = $4`,
      [totalDays, userId, year, leaveType]
    );

    await client.query('COMMIT');

    // Fire-and-forget notifications
    if (managerId) {
      const mgr = await query('SELECT name, email FROM users WHERE id = $1', [managerId]);
      if (mgr.rows.length) {
        sendNewLeaveNotification({
          managerEmail: mgr.rows[0].email,
          managerName: mgr.rows[0].name,
          employeeName: req.user.name,
          leave,
        }).catch((e) => logger.error('Notification error', { error: e.message }));
      }
    }

    res.status(201).json(leave);
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * DELETE /api/leaves/:id
 * Employee cancels own PENDING leave. Admin can cancel any.
 */
const cancelLeave = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const leaveRes = await client.query('SELECT * FROM leaves WHERE id = $1', [req.params.id]);
    if (!leaveRes.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Leave not found' });
    }

    const leave = leaveRes.rows[0];
    const isOwner = leave.user_id === req.user.id;
    const isAdmin = req.user.role === 'ADMIN';

    if (!isOwner && !isAdmin) {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Cannot cancel another employee\'s leave' });
    }

    if (!isAdmin && leave.status !== 'PENDING') {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Only PENDING leaves can be cancelled' });
    }

    await client.query('UPDATE leaves SET status = $1 WHERE id = $2', ['CANCELLED', leave.id]);

    // Return pending days to balance
    const year = new Date(leave.start_date).getFullYear();
    await client.query(
      `UPDATE leave_balances SET pending = GREATEST(pending - $1, 0)
       WHERE user_id = $2 AND year = $3 AND leave_type = $4`,
      [leave.total_days, leave.user_id, year, leave.leave_type]
    );

    // If leave was already approved, return used days too
    if (leave.status === 'APPROVED') {
      await client.query(
        `UPDATE leave_balances SET used = GREATEST(used - $1, 0)
         WHERE user_id = $2 AND year = $3 AND leave_type = $4`,
        [leave.total_days, leave.user_id, year, leave.leave_type]
      );
    }

    await client.query('COMMIT');

    const employee = await query('SELECT name, email FROM users WHERE id = $1', [leave.user_id]);
    sendLeaveStatusEmail({
      userId: leave.user_id,
      toEmail: employee.rows[0].email,
      toName: employee.rows[0].name,
      leave: { ...leave, status: 'CANCELLED' },
    }).catch((e) => logger.error('Notification error', { error: e.message }));

    res.json({ message: 'Leave cancelled successfully' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * GET /api/leaves/balance
 * Returns all leave types with total/used/pending/available for the current year.
 * — Feeds the LeaveBalanceCard animated ring charts in the frontend
 */
const getBalance = async (req, res, next) => {
  try {
    const year = req.query.year || new Date().getFullYear();
    const result = await query(
      `SELECT lb.leave_type, lb.total, lb.used, lb.pending,
              (lb.total - lb.used - lb.pending) AS available,
              ltc.label, ltc.is_paid, ltc.requires_doc
       FROM leave_balances lb
       JOIN leave_type_config ltc ON ltc.type = lb.leave_type
       WHERE lb.user_id = $1 AND lb.year = $2
       ORDER BY lb.leave_type`,
      [req.user.id, year]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/leaves/pending/team
 * Manager sees PENDING leaves from their direct reports.
 */
const getPendingTeam = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT l.*, u.name AS employee_name, u.email AS employee_email,
              d.name AS department
       FROM leaves l
       JOIN users u ON u.id = l.user_id
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE l.manager_id = $1 AND l.status = 'PENDING'
       ORDER BY l.applied_at ASC`,
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/leaves/pending/all
 * HR sees APPROVED_BY_MANAGER. Admin sees all statuses.
 */
const getPendingAll = async (req, res, next) => {
  try {
    const { status, department, page = 1, limit = 30 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = [];
    const params = [];
    let idx = 1;

    if (req.user.role === 'HR') {
      conditions.push(`l.status = 'APPROVED_BY_MANAGER'`);
    } else if (status) {
      conditions.push(`l.status = $${idx++}`);
      params.push(status);
    }

    if (department) {
      conditions.push(`d.id = $${idx++}`);
      params.push(department);
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(
      `SELECT COUNT(*) FROM leaves l
       JOIN users u ON u.id = l.user_id
       LEFT JOIN departments d ON d.id = u.department_id ${where}`,
      params
    );

    const dataRes = await query(
      `SELECT l.*, u.name AS employee_name, u.email AS employee_email,
              d.name AS department,
              m.name AS manager_name
       FROM leaves l
       JOIN users u ON u.id = l.user_id
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN users m ON m.id = l.manager_id
       ${where}
       ORDER BY l.applied_at ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, parseInt(limit, 10), offset]
    );

    res.json({
      total: parseInt(countRes.rows[0].count, 10),
      page: parseInt(page, 10),
      limit: parseInt(limit, 10),
      leaves: dataRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/leaves/:id/approve
 * Manager: PENDING → APPROVED_BY_MANAGER
 * HR/Admin: APPROVED_BY_MANAGER (or PENDING) → APPROVED
 */
const approveLeave = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { comment } = req.body;
    const leaveRes = await client.query('SELECT * FROM leaves WHERE id = $1', [req.params.id]);
    if (!leaveRes.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Leave not found' });
    }

    const leave = leaveRes.rows[0];
    const role = req.user.role;
    let newStatus;

    if (role === 'MANAGER') {
      if (leave.status !== 'PENDING') {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Manager can only approve PENDING leaves' });
      }
      if (leave.manager_id !== req.user.id) {
        await client.query('ROLLBACK');
        return res.status(403).json({ message: 'This leave is not assigned to your team' });
      }
      newStatus = 'APPROVED_BY_MANAGER';
      await client.query(
        `UPDATE leaves SET status = $1, manager_comment = $2, manager_id = $3 WHERE id = $4`,
        [newStatus, comment || null, req.user.id, leave.id]
      );
    } else if (role === 'HR' || role === 'ADMIN') {
      if (!['PENDING', 'APPROVED_BY_MANAGER'].includes(leave.status)) {
        await client.query('ROLLBACK');
        return res.status(400).json({ message: 'Leave is not in an approvable state' });
      }
      newStatus = 'APPROVED';
      await client.query(
        `UPDATE leaves SET status = $1, hr_comment = $2, hr_id = $3 WHERE id = $4`,
        [newStatus, comment || null, req.user.id, leave.id]
      );
      // Move pending → used in balance
      const year = new Date(leave.start_date).getFullYear();
      await client.query(
        `UPDATE leave_balances
         SET used = used + $1, pending = GREATEST(pending - $1, 0)
         WHERE user_id = $2 AND year = $3 AND leave_type = $4`,
        [leave.total_days, leave.user_id, year, leave.leave_type]
      );
    } else {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'Insufficient role to approve leaves' });
    }

    await client.query('COMMIT');

    const employee = await query('SELECT name, email FROM users WHERE id = $1', [leave.user_id]);
    sendLeaveStatusEmail({
      userId: leave.user_id,
      toEmail: employee.rows[0].email,
      toName: employee.rows[0].name,
      leave: { ...leave, status: newStatus },
      comment,
    }).catch((e) => logger.error('Notification error', { error: e.message }));

    res.json({ message: `Leave ${newStatus.toLowerCase().replace(/_/g, ' ')}`, status: newStatus });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

/**
 * PUT /api/leaves/:id/reject
 * Manager or HR/Admin can reject with a required comment.
 */
const rejectLeave = async (req, res, next) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');

    const { comment } = req.body;
    if (!comment || !comment.trim()) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Rejection comment is required' });
    }

    const leaveRes = await client.query('SELECT * FROM leaves WHERE id = $1', [req.params.id]);
    if (!leaveRes.rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Leave not found' });
    }

    const leave = leaveRes.rows[0];
    const role = req.user.role;

    if (role === 'MANAGER' && leave.manager_id !== req.user.id) {
      await client.query('ROLLBACK');
      return res.status(403).json({ message: 'This leave is not assigned to your team' });
    }

    if (!['PENDING', 'APPROVED_BY_MANAGER'].includes(leave.status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ message: 'Leave cannot be rejected in its current state' });
    }

    if (role === 'MANAGER') {
      await client.query(
        `UPDATE leaves SET status = 'REJECTED', manager_comment = $1, manager_id = $2 WHERE id = $3`,
        [comment.trim(), req.user.id, leave.id]
      );
    } else {
      await client.query(
        `UPDATE leaves SET status = 'REJECTED', hr_comment = $1, hr_id = $2 WHERE id = $3`,
        [comment.trim(), req.user.id, leave.id]
      );
    }

    // Return pending days to balance
    const year = new Date(leave.start_date).getFullYear();
    await client.query(
      `UPDATE leave_balances SET pending = GREATEST(pending - $1, 0)
       WHERE user_id = $2 AND year = $3 AND leave_type = $4`,
      [leave.total_days, leave.user_id, year, leave.leave_type]
    );

    await client.query('COMMIT');

    const employee = await query('SELECT name, email FROM users WHERE id = $1', [leave.user_id]);
    sendLeaveStatusEmail({
      userId: leave.user_id,
      toEmail: employee.rows[0].email,
      toName: employee.rows[0].name,
      leave: { ...leave, status: 'REJECTED' },
      comment: comment.trim(),
    }).catch((e) => logger.error('Notification error', { error: e.message }));

    res.json({ message: 'Leave rejected' });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
};

module.exports = {
  getMyLeaves,
  applyLeave,
  cancelLeave,
  getBalance,
  getPendingTeam,
  getPendingAll,
  approveLeave,
  rejectLeave,
};
