require('dotenv').config();
const bcrypt = require('bcryptjs');
const { query, pool } = require('../config/db');
const logger = require('../config/logger');

const LEAVE_TYPES = [
  { type: 'EARNED',  label: 'Earned Leave',  annual_quota: 18, carry_forward: true,  requires_doc: false, is_paid: true  },
  { type: 'SICK',    label: 'Sick Leave',    annual_quota: 12, carry_forward: false, requires_doc: true,  is_paid: true  },
  { type: 'CASUAL',  label: 'Casual Leave',  annual_quota: 8,  carry_forward: false, requires_doc: false, is_paid: true  },
  { type: 'UNPAID',  label: 'Unpaid Leave',  annual_quota: 30, carry_forward: false, requires_doc: false, is_paid: false },
];

(async () => {
  try {
    // Departments
    await query(`
      INSERT INTO departments (name) VALUES ('Engineering'), ('HR'), ('Operations'), ('Finance')
      ON CONFLICT (name) DO NOTHING
    `);
    logger.info('Departments seeded');

    // Leave type config
    for (const lt of LEAVE_TYPES) {
      await query(`
        INSERT INTO leave_type_config (type, label, annual_quota, carry_forward, requires_doc, is_paid)
        VALUES ($1, $2, $3, $4, $5, $6)
        ON CONFLICT (type) DO UPDATE SET
          label = EXCLUDED.label,
          annual_quota = EXCLUDED.annual_quota,
          carry_forward = EXCLUDED.carry_forward,
          requires_doc = EXCLUDED.requires_doc,
          is_paid = EXCLUDED.is_paid,
          updated_at = NOW()
      `, [lt.type, lt.label, lt.annual_quota, lt.carry_forward, lt.requires_doc, lt.is_paid]);
    }
    logger.info('Leave type config seeded');

    // Admin user
    const hash = await bcrypt.hash('Admin@1234', 12);
    const adminRes = await query(`
      INSERT INTO users (name, email, password_hash, role)
      VALUES ('System Admin', 'admin@leavemanager.com', $1, 'ADMIN')
      ON CONFLICT (email) DO NOTHING
      RETURNING id
    `, [hash]);

    if (adminRes.rows.length) {
      const adminId = adminRes.rows[0].id;
      const year = new Date().getFullYear();
      for (const lt of LEAVE_TYPES) {
        const config = await query(`SELECT annual_quota FROM leave_type_config WHERE type = $1`, [lt.type]);
        await query(`
          INSERT INTO leave_balances (user_id, year, leave_type, total, used, pending)
          VALUES ($1, $2, $3, $4, 0, 0)
          ON CONFLICT (user_id, year, leave_type) DO NOTHING
        `, [adminId, year, lt.type, config.rows[0].annual_quota]);
      }
    }
    logger.info('Admin user seeded — email: admin@leavemanager.com / password: Admin@1234');
  } catch (err) {
    logger.error('Seed failed', { error: err.message });
    process.exit(1);
  } finally {
    await pool.end();
  }
})();
