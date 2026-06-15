'use strict';

const bcrypt = require('bcryptjs');
const { query } = require('../config/db');

const VALID_ROLES = ['ADMIN', 'HR', 'MANAGER', 'EMPLOYEE'];

/**
 * GET /api/users
 * Admin: all users with department + manager info.
 * Query: role, department, isActive, search, page, limit
 */
const getAllUsers = async (req, res, next) => {
  try {
    const { role, department, isActive, search, page = 1, limit = 25 } = req.query;
    const offset = (parseInt(page, 10) - 1) * parseInt(limit, 10);
    const conditions = [];
    const params = [];
    let idx = 1;

    if (role)       { conditions.push(`u.role = $${idx++}`);                 params.push(role); }
    if (department) { conditions.push(`u.department_id = $${idx++}`);        params.push(department); }
    if (isActive !== undefined) {
                      conditions.push(`u.is_active = $${idx++}`);            params.push(isActive === 'true'); }
    if (search)     { conditions.push(`(u.name ILIKE $${idx} OR u.email ILIKE $${idx++})`); params.push(`%${search}%`); }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await query(`SELECT COUNT(*) FROM users u ${where}`, params);
    const dataRes  = await query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
              d.name AS department, d.id AS department_id,
              m.name AS manager_name, m.id AS manager_id
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN users m ON m.id = u.manager_id
       ${where}
       ORDER BY u.name ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, parseInt(limit, 10), offset]
    );

    res.json({
      total:  parseInt(countRes.rows[0].count, 10),
      page:   parseInt(page, 10),
      limit:  parseInt(limit, 10),
      users:  dataRes.rows,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/:id
 */
const getUserById = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT u.id, u.name, u.email, u.role, u.is_active, u.created_at,
              d.name AS department, d.id AS department_id,
              m.name AS manager_name, m.id AS manager_id
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN users m ON m.id = u.manager_id
       WHERE u.id = $1`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'User not found' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/users/:id/role
 * Admin: assign role. Body: { role }
 */
const updateRole = async (req, res, next) => {
  try {
    const { role } = req.body;
    if (!VALID_ROLES.includes(role)) {
      return res.status(400).json({ message: `role must be one of: ${VALID_ROLES.join(', ')}` });
    }
    // Prevent self-demotion of the only admin
    if (parseInt(req.params.id, 10) === req.user.id && role !== 'ADMIN') {
      const adminCount = await query(`SELECT COUNT(*) FROM users WHERE role = 'ADMIN' AND is_active = true`);
      if (parseInt(adminCount.rows[0].count, 10) <= 1) {
        return res.status(400).json({ message: 'Cannot demote the only active ADMIN' });
      }
    }
    await query(`UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2`, [role, req.params.id]);
    res.json({ message: `Role updated to ${role}` });
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/users/:id
 * Admin: update name, email, department_id, manager_id, is_active
 */
const updateUser = async (req, res, next) => {
  try {
    const { name, email, departmentId, managerId, isActive } = req.body;
    const fields  = [];
    const params  = [];
    let   idx     = 1;

    if (name         !== undefined) { fields.push(`name = $${idx++}`);          params.push(name.trim()); }
    if (email        !== undefined) { fields.push(`email = $${idx++}`);         params.push(email.toLowerCase().trim()); }
    if (departmentId !== undefined) { fields.push(`department_id = $${idx++}`); params.push(departmentId || null); }
    if (managerId    !== undefined) { fields.push(`manager_id = $${idx++}`);    params.push(managerId || null); }
    if (isActive     !== undefined) { fields.push(`is_active = $${idx++}`);     params.push(Boolean(isActive)); }

    if (!fields.length) return res.status(400).json({ message: 'No fields to update' });

    fields.push(`updated_at = NOW()`);
    params.push(req.params.id);

    await query(`UPDATE users SET ${fields.join(', ')} WHERE id = $${idx}`, params);
    res.json({ message: 'User updated' });
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/users/:id
 * Admin: soft-delete (deactivate). Hard delete not exposed — audit trail must stay intact.
 */
const deactivateUser = async (req, res, next) => {
  try {
    if (parseInt(req.params.id, 10) === req.user.id) {
      return res.status(400).json({ message: 'Cannot deactivate your own account' });
    }
    const result = await query(
      `UPDATE users SET is_active = false, updated_at = NOW() WHERE id = $1 RETURNING id`,
      [req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'User not found' });
    res.json({ message: 'User deactivated' });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/users/managers
 * Returns all active MANAGERs — used by Admin when assigning manager_id.
 */
const getManagers = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT u.id, u.name, u.email, d.name AS department
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.role IN ('MANAGER','ADMIN') AND u.is_active = true
       ORDER BY u.name`,
      []
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/users/:id/password
 * Admin can reset any password. Employee can reset own only.
 */
const resetPassword = async (req, res, next) => {
  try {
    const targetId = parseInt(req.params.id, 10);
    const isAdmin  = req.user.role === 'ADMIN';
    const isSelf   = req.user.id === targetId;

    if (!isAdmin && !isSelf) {
      return res.status(403).json({ message: 'Cannot reset another user\'s password' });
    }

    const { newPassword } = req.body;
    if (!newPassword || newPassword.length < 8) {
      return res.status(400).json({ message: 'Password must be at least 8 characters' });
    }

    const hash = await bcrypt.hash(newPassword, 12);
    await query(`UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2`, [hash, targetId]);
    res.json({ message: 'Password updated' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAllUsers, getUserById, updateRole, updateUser, deactivateUser, getManagers, resetPassword };
