// --- routes/calendar.routes.js ---
'use strict';
const { Router }              = require('express');
const { getCalendar }         = require('../controllers/calendar.controller');
const { authenticate }        = require('../middleware/auth');

const router = Router();
router.use(authenticate);
router.get('/', getCalendar);
module.exports = router;


// --- routes/report.routes.js ---
// (separate file in the real tree; merged here for single-block delivery)
const reportRouter          = require('express').Router();
const { getReports, getTeamReport } = require('../controllers/reports.controller');
const { authorize }         = require('../middleware/auth');

reportRouter.use(authenticate);
reportRouter.get('/',      authorize('HR', 'ADMIN'),           getReports);
reportRouter.get('/team',  authorize('MANAGER', 'HR', 'ADMIN'), getTeamReport);


// --- routes/user.routes.js ---
const userRouter   = require('express').Router();
const {
  getAllUsers, getUserById, updateRole, updateUser,
  deactivateUser, getManagers, resetPassword,
} = require('../controllers/user.controller');

userRouter.use(authenticate);
userRouter.get('/',                authorize('ADMIN'),          getAllUsers);
userRouter.get('/managers',                                     getManagers);  // all authenticated
userRouter.get('/:id',             authorize('ADMIN'),          getUserById);
userRouter.put('/:id',             authorize('ADMIN'),          updateUser);
userRouter.put('/:id/role',        authorize('ADMIN'),          updateRole);
userRouter.put('/:id/password',                                 resetPassword);
userRouter.delete('/:id',          authorize('ADMIN'),          deactivateUser);


// --- routes/leaveType.routes.js ---
const ltRouter    = require('express').Router();
const { getAll: getLT, updateLeaveType } = require('../controllers/leaveType.controller');

ltRouter.use(authenticate);
ltRouter.get('/',      getLT);                              // all roles (dropdowns)
ltRouter.put('/:type', authorize('HR', 'ADMIN'), updateLeaveType);


// --- routes/department.routes.js ---
const deptRouter  = require('express').Router();
const { getAll: getDepts, create, update, remove } = require('../controllers/department.controller');

deptRouter.use(authenticate);
deptRouter.get('/',     getDepts);                         // all roles (filters)
deptRouter.post('/',    authorize('ADMIN'),  create);
deptRouter.put('/:id',  authorize('ADMIN'),  update);
deptRouter.delete('/:id', authorize('ADMIN'), remove);


module.exports = {
  calendarRouter: router,
  reportRouter,
  userRouter,
  ltRouter,
  deptRouter,
};
