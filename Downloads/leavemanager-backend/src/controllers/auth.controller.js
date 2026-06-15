'use strict';

const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { signToken } = require('../utils/jwt');
const { countWorkingDays } = require('../utils/dateUtils');

const LEAVE_TYPES = ['EARNED', 'SICK', 'CASUAL', 'UNPAID'];

/**
 * POST /api/auth/login
 * Body: { email, password }
 * Response: { token, userId, role, name, email }
 * — matches what auth.service.js in the frontend stores in localStorage
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const result = await query(
      'SELECT id, name, email, password_hash, role, is_active FROM users WHERE email = $1',
      [email.toLowerCase().trim()]
    );

    const user = result.rows[0];
    if (!user || !user.is_active) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const passwordMatch = await bcrypt.compare(password, user.password_hash);
    if (!passwordMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const token = signToken({ id: user.id, role: user.role, name: user.name, email: user.email });

    res.json({
      token,
      userId: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/auth/register
 * Body: { name, email, password, departmentId? }
 * — New users default to EMPLOYEE. Admin assigns role separately.
 */
const register = async (req, res, next) => {
  try {
    const { name, email, password, departmentId } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existing = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length) {
      return res.status(409).json({ message: 'Email already registered' });
    }

    const hash = await bcrypt.hash(password, 12);
    const userRes = await query(
      `INSERT INTO users (name, email, password_hash, role, department_id)
       VALUES ($1, $2, $3, 'EMPLOYEE', $4) RETURNING id, name, email, role`,
      [name.trim(), normalizedEmail, hash, departmentId || null]
    );
    const newUser = userRes.rows[0];

    // Provision leave balances for the current year
    const year = new Date().getFullYear();
    const configs = await query('SELECT type, annual_quota FROM leave_type_config');
    for (const cfg of configs.rows) {
      await query(
        `INSERT INTO leave_balances (user_id, year, leave_type, total, used, pending)
         VALUES ($1, $2, $3, $4, 0, 0) ON CONFLICT DO NOTHING`,
        [newUser.id, year, cfg.type, cfg.annual_quota]
      );
    }

    const token = signToken({ id: newUser.id, role: newUser.role, name: newUser.name, email: newUser.email });
    res.status(201).json({
      token,
      userId: newUser.id,
      role: newUser.role,
      name: newUser.name,
      email: newUser.email,
    });
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
const me = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT u.id, u.name, u.email, u.role, u.created_at,
              d.name AS department, m.name AS manager_name
       FROM users u
       LEFT JOIN departments d ON d.id = u.department_id
       LEFT JOIN users m ON m.id = u.manager_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

module.exports = { login, register, me };
