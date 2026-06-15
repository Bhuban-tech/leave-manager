const jwt = require('jsonwebtoken');

const SECRET = process.env.JWT_SECRET;
const EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

if (!SECRET || SECRET.length < 32) {
  throw new Error('JWT_SECRET must be set and at least 32 characters');
}

/**
 * Sign a JWT for an authenticated user.
 * Payload exposed to the React AuthContext: { userId, role, name, email }
 */
const signToken = ({ id, role, name, email }) =>
  jwt.sign({ userId: id, role, name, email }, SECRET, {
    expiresIn: EXPIRES_IN,
    algorithm: 'HS256',
  });

/**
 * Verify and decode a JWT.
 * Throws JsonWebTokenError / TokenExpiredError on failure.
 */
const verifyToken = (token) => jwt.verify(token, SECRET, { algorithms: ['HS256'] });

module.exports = { signToken, verifyToken };
