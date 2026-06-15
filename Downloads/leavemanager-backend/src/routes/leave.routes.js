'use strict';

const { Router } = require('express');
const { body, query: qv } = require('express-validator');
const {
  getMyLeaves, applyLeave, cancelLeave,
  getBalance, getPendingTeam, getPendingAll,
  approveLeave, rejectLeave,
} = require('../controllers/leave.controller');
const { authenticate, authorize } = require('../middleware/auth');
const validate                    = require('../middleware/validate');

const router = Router();

// All leave routes require authentication
router.use(authenticate);

// Employee routes
router.get('/my',      getMyLeaves);
router.get('/balance', getBalance);

router.post(
  '/apply',
  [
    body('leaveType').isIn(['EARNED','SICK','CASUAL','UNPAID']).withMessage('Invalid leave type'),
    body('startDate').isDate().withMessage('startDate must be a valid date (YYYY-MM-DD)'),
    body('endDate').isDate().withMessage('endDate must be a valid date (YYYY-MM-DD)')
      .custom((endDate, { req }) => {
        if (new Date(endDate) < new Date(req.body.startDate)) {
          throw new Error('endDate must be on or after startDate');
        }
        return true;
      }),
    body('reason').trim().isLength({ min: 10 }).withMessage('Reason must be at least 10 characters'),
  ],
  validate,
  applyLeave
);

// Manager routes
router.get('/pending/team', authorize('MANAGER', 'ADMIN'), getPendingTeam);

// HR + Admin routes
router.get('/pending/all', authorize('HR', 'ADMIN'), getPendingAll);

// Approval / rejection — Manager, HR, Admin
router.put(
  '/:id/approve',
  authorize('MANAGER', 'HR', 'ADMIN'),
  [body('comment').optional().trim()],
  validate,
  approveLeave
);

router.put(
  '/:id/reject',
  authorize('MANAGER', 'HR', 'ADMIN'),
  [body('comment').trim().notEmpty().withMessage('Rejection comment is required')],
  validate,
  rejectLeave
);

// Cancel — Employee cancels own pending; Admin cancels any
router.delete('/:id', cancelLeave);

module.exports = router;
