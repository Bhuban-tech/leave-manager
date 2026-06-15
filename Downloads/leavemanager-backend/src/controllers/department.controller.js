'use strict';

const { query } = require('../config/db');

/**
 * GET /api/departments
 * All authenticated roles — needed for dropdowns and filters.
 */
const getAll = async (req, res, next) => {
  try {
    const result = await query(
      `SELECT d.id, d.name,
              COUNT(u.id) AS employee_count
       FROM departments d
       LEFT JOIN users u ON u.department_id = d.id AND u.is_active = true
       GROUP BY d.id, d.name
       ORDER BY d.name`
    );
    res.json(result.rows);
  } catch (err) {
    next(err);
  }
};

/**
 * POST /api/departments
 * Admin only.
 */
const create = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Department name is required' });
    const result = await query(
      `INSERT INTO departments (name) VALUES ($1) RETURNING *`,
      [name.trim()]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * PUT /api/departments/:id
 * Admin only.
 */
const update = async (req, res, next) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) return res.status(400).json({ message: 'Department name is required' });
    const result = await query(
      `UPDATE departments SET name = $1 WHERE id = $2 RETURNING *`,
      [name.trim(), req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ message: 'Department not found' });
    res.json(result.rows[0]);
  } catch (err) {
    next(err);
  }
};

/**
 * DELETE /api/departments/:id
 * Admin only. Blocked if employees are assigned to it.
 */
const remove = async (req, res, next) => {
  try {
    const members = await query(
      `SELECT COUNT(*) FROM users WHERE department_id = $1 AND is_active = true`,
      [req.params.id]
    );
    if (parseInt(members.rows[0].count, 10) > 0) {
      return res.status(409).json({ message: 'Cannot delete a department with active employees' });
    }
    const result = await query(`DELETE FROM departments WHERE id = $1 RETURNING id`, [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ message: 'Department not found' });
    res.json({ message: 'Department deleted' });
  } catch (err) {
    next(err);
  }
};

module.exports = { getAll, create, update, remove };
