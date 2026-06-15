'use strict';

require('dotenv').config();
const express        = require('express');
const helmet         = require('helmet');
const cors           = require('cors');
const compression    = require('compression');
const morgan         = require('morgan');
const rateLimit      = require('express-rate-limit');

const logger         = require('./config/logger');
const errorHandler   = require('./middleware/errorHandler');
const authRoutes     = require('./routes/auth.routes');
const leaveRoutes    = require('./routes/leave.routes');
const { calendarRouter, reportRouter, userRouter, ltRouter, deptRouter } = require('./routes/index');

const app  = express();
const PORT = process.env.PORT || 8080;

// ─── Security headers ───────────────────────────────────────────────────────
app.use(helmet());

// ─── CORS — matches CLIENT_URL from .env ────────────────────────────────────
app.use(cors({
  origin:      process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods:     ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Compression + body parsing ─────────────────────────────────────────────
app.use(compression());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false }));

// ─── HTTP request logging ────────────────────────────────────────────────────
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}));

// ─── Global rate limiter ─────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max:      500,
  standardHeaders: true,
  legacyHeaders:   false,
  message: { message: 'Too many requests, please try again later' },
});
app.use(globalLimiter);

// Auth endpoints get a tighter limit — 10 attempts per 15 minutes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      10,
  message: { message: 'Too many login attempts, please try again later' },
});

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (_req, res) => res.json({
  status:    'ok',
  timestamp: new Date().toISOString(),
  env:       process.env.NODE_ENV,
}));

// ─── API routes ───────────────────────────────────────────────────────────────
// Matches the frontend's apiRoutes.js constants exactly:
//   POST /api/auth/login          → auth.service.js → login()
//   POST /api/auth/register       → auth.service.js → register()
//   GET  /api/auth/me             → auth.service.js → getProfile()
//   GET  /api/leaves/my           → leave.service.js → getMyLeaves()
//   POST /api/leaves/apply        → leave.service.js → applyLeave()
//   DELETE /api/leaves/:id        → leave.service.js → cancelLeave()
//   GET  /api/leaves/balance      → leave.service.js → getBalance()
//   GET  /api/leaves/pending/team → approval.service.js → getPendingTeam()
//   GET  /api/leaves/pending/all  → approval.service.js → getPendingAll()
//   PUT  /api/leaves/:id/approve  → approval.service.js → approve()
//   PUT  /api/leaves/:id/reject   → approval.service.js → reject()
//   GET  /api/leaves/calendar     → calendar.service.js → getCalendarEvents()
//   GET  /api/leaves/reports      → report.service.js → getReports()
//   GET  /api/leaves/reports/team → report.service.js → getTeamReport()
//   GET  /api/users               → (admin) UserManagement.jsx
//   GET  /api/users/managers      → (admin) assign manager dropdown
//   PUT  /api/users/:id/role      → (admin) role assignment
//   DELETE /api/users/:id         → (admin) deactivate
//   GET  /api/leave-types         → (all) apply form dropdown
//   PUT  /api/leave-types/:type   → (hr/admin) LeaveTypeManager.jsx
//   GET  /api/departments         → (all) filters + dropdowns
//   POST /api/departments         → (admin) DepartmentManager.jsx
//   PUT  /api/departments/:id     → (admin)
//   DELETE /api/departments/:id   → (admin)

app.use('/api/auth',         authLimiter, authRoutes);
app.use('/api/leaves',       leaveRoutes);
app.use('/api/leaves/calendar', calendarRouter);
app.use('/api/leaves/reports',  reportRouter);
app.use('/api/users',        userRouter);
app.use('/api/leave-types',  ltRouter);
app.use('/api/departments',  deptRouter);

// ─── 404 ──────────────────────────────────────────────────────────────────────
app.use((_req, res) => res.status(404).json({ message: 'Route not found' }));

// ─── Central error handler ────────────────────────────────────────────────────
app.use(errorHandler);

// ─── Boot ─────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  logger.info(`LeaveManager API running on port ${PORT} [${process.env.NODE_ENV}]`);
  logger.info(`Client origin: ${process.env.CLIENT_URL}`);
});

// Graceful shutdown
const shutdown = (signal) => {
  logger.info(`${signal} received — shutting down`);
  process.exit(0);
};
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT',  () => shutdown('SIGINT'));

module.exports = app;
