require('dotenv').config();
const { query, pool } = require('../config/db');
const logger = require('../config/logger');

const schema = `
  -- ENUM types
  DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('ADMIN', 'HR', 'MANAGER', 'EMPLOYEE');
  EXCEPTION WHEN duplicate_object THEN NULL; END $$;

  DO $$ BEGIN
    CREATE TYPE leave_status AS ENUM ('PENDING', 'APPROVED_BY_MANAGER', 'APPROVED', 'REJECTED', 'CANCELLED');
  EXCEPTION WHEN duplicate_object THEN NULL; END $$;

  DO $$ BEGIN
    CREATE TYPE leave_type_enum AS ENUM ('EARNED', 'SICK', 'CASUAL', 'UNPAID');
  EXCEPTION WHEN duplicate_object THEN NULL; END $$;

  -- Departments
  CREATE TABLE IF NOT EXISTS departments (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(100) NOT NULL UNIQUE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- Users
  CREATE TABLE IF NOT EXISTS users (
    id            SERIAL PRIMARY KEY,
    name          VARCHAR(150) NOT NULL,
    email         VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          user_role NOT NULL DEFAULT 'EMPLOYEE',
    department_id INTEGER REFERENCES departments(id) ON DELETE SET NULL,
    manager_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
    is_active     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
  CREATE INDEX IF NOT EXISTS idx_users_department ON users(department_id);
  CREATE INDEX IF NOT EXISTS idx_users_manager ON users(manager_id);

  -- Leave type configuration (managed by HR/Admin)
  CREATE TABLE IF NOT EXISTS leave_type_config (
    id            SERIAL PRIMARY KEY,
    type          leave_type_enum NOT NULL UNIQUE,
    label         VARCHAR(50) NOT NULL,
    annual_quota  INTEGER NOT NULL DEFAULT 0,
    carry_forward BOOLEAN NOT NULL DEFAULT FALSE,
    requires_doc  BOOLEAN NOT NULL DEFAULT FALSE,
    is_paid       BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  -- Leave balances per user per year
  CREATE TABLE IF NOT EXISTS leave_balances (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    year        SMALLINT NOT NULL,
    leave_type  leave_type_enum NOT NULL,
    total       INTEGER NOT NULL DEFAULT 0,
    used        INTEGER NOT NULL DEFAULT 0,
    pending     INTEGER NOT NULL DEFAULT 0,
    UNIQUE(user_id, year, leave_type)
  );

  CREATE INDEX IF NOT EXISTS idx_balances_user_year ON leave_balances(user_id, year);

  -- Leave applications
  CREATE TABLE IF NOT EXISTS leaves (
    id              SERIAL PRIMARY KEY,
    user_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    leave_type      leave_type_enum NOT NULL,
    start_date      DATE NOT NULL,
    end_date        DATE NOT NULL,
    total_days      INTEGER NOT NULL,
    reason          TEXT NOT NULL,
    status          leave_status NOT NULL DEFAULT 'PENDING',
    manager_id      INTEGER REFERENCES users(id) ON DELETE SET NULL,
    manager_comment TEXT,
    hr_id           INTEGER REFERENCES users(id) ON DELETE SET NULL,
    hr_comment      TEXT,
    applied_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
  );

  CREATE INDEX IF NOT EXISTS idx_leaves_user ON leaves(user_id);
  CREATE INDEX IF NOT EXISTS idx_leaves_status ON leaves(status);
  CREATE INDEX IF NOT EXISTS idx_leaves_dates ON leaves(start_date, end_date);
  CREATE INDEX IF NOT EXISTS idx_leaves_manager ON leaves(manager_id);

  -- Notification log
  CREATE TABLE IF NOT EXISTS notifications (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    type        VARCHAR(50) NOT NULL,
    subject     VARCHAR(255) NOT NULL,
    body        TEXT NOT NULL,
    sent_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    success     BOOLEAN NOT NULL DEFAULT TRUE,
    error_msg   TEXT
  );

  -- Auto-update updated_at trigger
  CREATE OR REPLACE FUNCTION update_updated_at()
  RETURNS TRIGGER AS $$
  BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
  $$ LANGUAGE plpgsql;

  DROP TRIGGER IF EXISTS trg_users_updated_at ON users;
  CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();

  DROP TRIGGER IF EXISTS trg_leaves_updated_at ON leaves;
  CREATE TRIGGER trg_leaves_updated_at
    BEFORE UPDATE ON leaves FOR EACH ROW EXECUTE FUNCTION update_updated_at();
`;

(async () => {
  try {
    logger.info('Running migrations...');
    await query(schema);
    logger.info('Migration complete.');
  } catch (err) {
    logger.error('Migration failed', { error: err.message });
    process.exit(1);
  } finally {
    await pool.end();
  }
})();
