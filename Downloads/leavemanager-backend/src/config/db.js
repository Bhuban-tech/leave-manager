const { Pool } = require('pg');
const logger = require('./logger');

const pool = new Pool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT, 10),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error('Unexpected PostgreSQL pool error', { error: err.message });
  process.exit(1);
});

pool.on('connect', () => {
  logger.info('New PostgreSQL client connected');
});

/**
 * Execute a parameterized query.
 * @param {string} text - SQL statement
 * @param {Array}  params - Bound parameters
 * @returns {Promise<pg.QueryResult>}
 */
const query = (text, params) => pool.query(text, params);

/**
 * Acquire a client from the pool for transaction use.
 * Caller is responsible for client.release().
 */
const getClient = () => pool.connect();

module.exports = { query, getClient, pool };
