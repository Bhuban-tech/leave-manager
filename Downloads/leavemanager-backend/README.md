# LeaveManager — Node.js Backend

Aligned one-to-one to the React frontend's `services/` layer.
Every endpoint the frontend calls exists here, at the exact path, with the exact response shape.

---

## Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js 18+ |
| Framework | Express 4.18 |
| Database | PostgreSQL 15 |
| Auth | JWT (HS256, 7d expiry) |
| Password hashing | bcryptjs (12 rounds) |
| Email | Nodemailer (SMTP) |
| Validation | express-validator |
| Logging | Winston |
| Rate limiting | express-rate-limit |

---

## Project structure

```
src/
├── config/
│   ├── db.js                    pg Pool, query(), getClient()
│   └── logger.js                Winston (dev=colorized, prod=JSON)
│
├── controllers/
│   ├── auth.controller.js       login, register, me
│   ├── leave.controller.js      apply, cancel, balance, pending, approve, reject
│   ├── calendar.controller.js   FullCalendar event feed (scoped by role)
│   ├── reports.controller.js    aggregated stats + CSV export
│   ├── user.controller.js       Admin user management
│   ├── leaveType.controller.js  HR/Admin leave policy config
│   └── department.controller.js Admin department CRUD
│
├── middleware/
│   ├── auth.js                  authenticate (JWT verify) + authorize (role guard)
│   ├── errorHandler.js          central error handler with pg error codes
│   └── validate.js              express-validator result collector
│
├── routes/
│   ├── auth.routes.js
│   ├── leave.routes.js
│   └── index.js                 calendar, report, user, leaveType, department routers
│
├── services/
│   └── mail.service.js          Nodemailer + notification log to DB
│
├── utils/
│   ├── jwt.js                   signToken, verifyToken
│   ├── dateUtils.js             countWorkingDays, rangesOverlap, toISODate
│   ├── migrate.js               run once: creates all tables + triggers
│   └── seed.js                  admin user + leave type defaults
│
└── server.js                    Express app, all routes mounted
```

---

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Copy env and fill in values
cp .env.example .env

# 3. Create the PostgreSQL database
createdb leavemanager

# 4. Run migrations (creates all tables)
npm run migrate

# 5. Seed admin user + leave type defaults
npm run seed

# 6. Start dev server (nodemon)
npm run dev
```

Server starts on `http://localhost:8080`.

---

## Environment variables

| Variable | Description |
|---|---|
| `PORT` | Server port (default 8080) |
| `DB_HOST` | PostgreSQL host |
| `DB_PORT` | PostgreSQL port (default 5432) |
| `DB_NAME` | Database name |
| `DB_USER` | Database user |
| `DB_PASSWORD` | Database password |
| `JWT_SECRET` | Min 32 chars. Use a random 64-char string in production. |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `SMTP_HOST` | SMTP server host |
| `SMTP_PORT` | SMTP port (587 for TLS) |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP app password |
| `MAIL_FROM` | Sender name + address |
| `CLIENT_URL` | React dev server URL for CORS (default `http://localhost:5173`) |

---

## Default seeded credentials

```
Email:    admin@leavemanager.com
Password: Admin@1234
Role:     ADMIN
```

Use the Admin dashboard to create HR, Manager, and Employee accounts after first login.

---

## API surface — matched to frontend services

```
POST   /api/auth/login               { token, userId, role, name, email }
POST   /api/auth/register            { token, userId, role, name, email }
GET    /api/auth/me                  user profile

GET    /api/leaves/my                paginated leave history (Employee)
POST   /api/leaves/apply             create leave application
DELETE /api/leaves/:id               cancel leave (own pending / Admin any)

GET    /api/leaves/balance           balance per type — feeds ring charts
GET    /api/leaves/pending/team      Manager: direct reports pending
GET    /api/leaves/pending/all       HR/Admin: all pending leaves
PUT    /api/leaves/:id/approve       Manager/HR/Admin approval
PUT    /api/leaves/:id/reject        Manager/HR/Admin rejection (comment required)

GET    /api/leaves/calendar          FullCalendar events (?start=&end=&scope=mine|team|all)
GET    /api/leaves/reports           aggregated stats (?year=&month=&department=&format=json|csv)
GET    /api/leaves/reports/team      Manager team report

GET    /api/users                    Admin: paginated user list
GET    /api/users/managers           all roles: manager dropdown
GET    /api/users/:id                Admin: single user
PUT    /api/users/:id                Admin: update fields
PUT    /api/users/:id/role           Admin: assign role
PUT    /api/users/:id/password       Admin or self: reset password
DELETE /api/users/:id                Admin: deactivate (soft delete)

GET    /api/leave-types              all roles: config for apply form dropdown
PUT    /api/leave-types/:type        HR/Admin: update quota + policy

GET    /api/departments              all roles: list for filters
POST   /api/departments              Admin: create
PUT    /api/departments/:id          Admin: update
DELETE /api/departments/:id          Admin: delete (blocked if has active employees)
```

---

## Approval flow

```
Employee applies
      |
  status: PENDING
      |
  Manager approves
      |
  status: APPROVED_BY_MANAGER
      |
  HR / Admin approves
      |
  status: APPROVED       <- balance: pending days move to used
```

```
Any PENDING step  -->  REJECTED  (comment required, balance.pending restored)
Employee cancels own PENDING  -->  CANCELLED  (balance.pending restored)
Admin cancels any leave at any status  -->  CANCELLED
If leave was already APPROVED and cancelled, balance.used also restored
```

---

## Adding a new employee

1. Register via `POST /api/auth/register` — role defaults to EMPLOYEE
2. Log in as Admin, use `PUT /api/users/:id` to assign department + manager
3. Use `PUT /api/users/:id/role` to promote to MANAGER or HR if needed
4. Leave balances for the current year are provisioned automatically on register

---

## Leave balance provisioning

On register, balances are created for all four leave types using the current quota from `leave_type_config`:

| Type | Default quota | Paid | Carry forward | Requires doc |
|---|---|---|---|---|
| EARNED | 18 days | Yes | Yes | No |
| SICK | 12 days | Yes | No | Yes |
| CASUAL | 8 days | Yes | No | No |
| UNPAID | 30 days | No | No | No |

HR/Admin can update quotas via `PUT /api/leave-types/:type`. Quota increases are applied immediately to active employee balances for the current year. Reductions are not retroactive.

---

## Rate limiting

| Route group | Window | Max requests |
|---|---|---|
| Global | 15 minutes | 500 |
| `/api/auth/*` | 15 minutes | 10 |

---

## Email notifications

Triggered automatically (fire-and-forget, logged to `notifications` table):

| Event | Recipient |
|---|---|
| Leave applied | Manager |
| Leave approved by manager | Employee |
| Leave approved by HR | Employee |
| Leave rejected | Employee |
| Leave cancelled | Employee |

All emails use the dark-themed HTML template in `mail.service.js`, color-coded by status to match the frontend's design system.
