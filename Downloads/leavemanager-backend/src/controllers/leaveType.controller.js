'use strict';

const { query } = require('../config/db');

/**
 * GET /api/leave-types
 * All roles: read leave type config (needed for apply form dropdowns).
 */
const getAll = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT type, label, annual_quota, carry_forward, requires_doc, is_paid, updated_at
       FROM leave_type_config
       ORDER BY type`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/leave-types/:type
 * HR + Admin: update quota and policy for an existing leave type.
 * Body: { label, annualQuota, carryForward, requiresDoc, isPaid }
 *
 * Also re-provisions balances for all active employees for the current year
 * so the new quota takes effect immediately (only increases — no retroactive reduction).
 */
const updateLeaveType = async (req, res, next) => {
  try {
    const { type } = req.params;
    const { label, annualQuota, carryForward, requiresDoc, isPaid } = req.body;

    const existing = await query(`SELECT * FROM leave_type_config WHERE type = $1`, [type]);
    if (!existing.rows.length) {
      return res.status(404).json({ message: `Leave type '${type}' not found` });
    }

    const updated = await query(
      `UPDATE leave_type_config
       SET label         = COALESCE($1, label),
           annual_quota  = COALESCE($2, annual_quota),
           carry_forward = COALESCE($3, carry_forward),
           requires_doc  = COALESCE($4, requires_doc),
           is_paid       = COALESCE($5, is_paid),
           updated_at    = NOW()
       WHERE type = $6
       RETURNING *`,
      [label || null, annualQuota ?? null, carryForward ?? null, requiresDoc ?? null, isPaid ?? null, type]
    );

    // If quota increased, update balances for active employees who haven't exceeded the new quota
    if (annualQuota !== undefined) {
      const year = new Date().getFullYear();
      await query(
        `UPDATE leave_balances
         SET total = $1
         WHERE leave_type = $2 AND year = $3
           AND total < $1`,
        [annualQuota, type, year]
      );
    }

    res.json(updated.rows[0]);
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, updateLeaveType };
