// --- routes/auth.routes.js ---
'use strict';

const { Router } = require('express');
const { body }   = require('express-validator');
const { login, register, me } = require('../controllers/auth.controller');
const { authenticate }        = require('../middleware/auth');
const validate                = require('../middleware/validate');

const router = Router();

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('email').isEmail().normalizeEmail(),
    body('password')
      .isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
      .matches(/[A-Z]/).withMessage('Password must contain an uppercase letter')
      .matches(/[0-9]/).withMessage('Password must contain a number'),
  ],
  validate,
  register
);

router.get('/me', authenticate, me);

module.exports = router;
