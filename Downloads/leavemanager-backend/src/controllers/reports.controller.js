'use strict';

const { query } = require('../config/db');

/**
 * GET /api/leaves/reports
 * Query: year, month (optional), department (optional), format (json|csv)
 * Access: HR + ADMIN only (enforced at route level)
 *
 * Aggregates:
 *   - Leave counts by type and status
 *   - Department breakdown
 *   - Top leave takers
 *   - Month-by-month trend for the year
 */
const getReports = async (req, res, next) => {
  try {
    const year     = parseInt(req.query.year  || new Date().getFullYear(), 10);
    const month    = req.query.month    ? parseInt(req.query.month, 10) : null;
    const deptId   = req.query.department || null;
    const format   = req.query.format === 'csv' ? 'csv' : 'json';

    const baseConditions = [`EXTRACT(YEAR FROM l.start_date) = $1`];
    const baseParams     = [year];
    let   idx            = 2;

    if (month) {
      baseConditions.push(`EXTRACT(MONTH FROM l.start_date) = $${idx++}`);
      baseParams.push(month);
    }
    if (deptId) {
      baseConditions.push(`u.department_id = $${idx++}`);
      baseParams.push(deptId);
    }

    const where = `WHERE ${baseConditions.join(' AND ')} AND l.status NOT IN ('CANCELLED')`;

    // 1. Summary by leave type
    const summaryRes = await query(
      `SELECT l.leave_type,
              COUNT(*) FILTER (WHERE l.status = 'APPROVED')             AS approved,
              COUNT(*) FILTER (WHERE l.status = 'PENDING')              AS pending,
              COUNT(*) FILTER (WHERE l.status = 'REJECTED')             AS rejected,
              COUNT(*) FILTER (WHERE l.status = 'APPROVED_BY_MANAGER')  AS awaiting_hr,
              SUM(l.total_days) FILTER (WHERE l.status = 'APPROVED')    AS total_days_approved
       FROM leaves l
       JOIN users u ON u.id = l.user_id
       ${where}
       GROUP BY l.leave_type
       ORDER BY l.leave_type`,
      baseParams
    );

    // 2. Department breakdown
    const deptRes = await query(
      `SELECT d.name AS department,
              COUNT(*) FILTER (WHERE l.status = 'APPROVED') AS approved,
              SUM(l.total_days) FILTER (WHERE l.status = 'APPROVED') AS days_taken
       FROM leaves l
       JOIN users u ON u.id = l.user_id
       LEFT JOIN departments d ON d.id = u.department_id
       ${where}
       GROUP BY d.name
       ORDER BY days_taken DESC NULLS LAST`,
      baseParams
    );

    // 3. Top 10 leave takers (approved only)
    const topRes = await query(
      `SELECT u.name, u.email, d.name AS department,
              SUM(l.total_days) AS total_days,
              COUNT(*) AS applications
       FROM leaves l
       JOIN users u ON u.id = l.user_id
       LEFT JOIN departments d ON d.id = u.department_id
       ${where} AND l.status = 'APPROVED'
       GROUP BY u.name, u.email, d.name
       ORDER BY total_days DESC
       LIMIT 10`,
      baseParams
    );

    // 4. Month-by-month trend (always for the full year regardless of month filter)
    const trendParams = [year, ...(deptId ? [deptId] : [])];
    const trendWhere  = deptId
      ? `WHERE EXTRACT(YEAR FROM l.start_date) = $1 AND u.department_id = $2 AND l.status = 'APPROVED'`
      : `WHERE EXTRACT(YEAR FROM l.start_date) = $1 AND l.status = 'APPROVED'`;

    const trendRes = await query(
      `SELECT EXTRACT(MONTH FROM l.start_date)::int AS month,
              SUM(l.total_days) AS days_approved,
              COUNT(*) AS applications
       FROM leaves l
       JOIN users u ON u.id = l.user_id
       ${trendWhere}
       GROUP BY month
       ORDER BY month`,
      trendParams
    );

    // Fill all 12 months (including zeros)
    const trendMap = Object.fromEntries(trendRes.rows.map((r) => [r.month, r]));
    const trend = Array.from({ length: 12 }, (_, i) => ({
      month:        i + 1,
      daysApproved: trendMap[i + 1]?.days_approved || 0,
      applications: trendMap[i + 1]?.applications  || 0,
    }));

    const payload = {
      year,
      month:          month || null,
      department:     deptId || null,
      summary:        summaryRes.rows,
      byDepartment:   deptRes.rows,
      topLeaveTakers: topRes.rows,
      trend,
    };

    if (format === 'csv') {
      // Flatten top leave takers for CSV export
      const rows = [
        ['Name', 'Email', 'Department', 'Total Days', 'Applications'],
        ...topRes.rows.map((r) => [r.name, r.email, r.department, r.total_days, r.applications]),
      ];
      const csv = rows.map((r) => r.map((cell) => `"${cell ?? ''}"`).join(',')).join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', `attachment; filename="leave-report-${year}${month ? `-${month}` : ''}.csv"`);
      return res.send(csv);
    }

    res.json(payload);
  } catch (err) {
    next(err);
  }
};

/**
 * GET /api/leaves/reports/team
 * Manager: own team's leave summary for the given year.
 */
const getTeamReport = async (req, res, next) => {
  try {
    const year = parseInt(req.query.year || new Date().getFullYear(), 10);

    const result = await query(
      `SELECT u.name, u.email,
              l.leave_type,
              COUNT(*) FILTER (WHERE l.status = 'APPROVED') AS approved_count,
              SUM(l.total_days) FILTER (WHERE l.status = 'APPROVED') AS days_taken,
              COUNT(*) FILTER (WHERE l.status = 'PENDING') AS pending_count
       FROM users u
       LEFT JOIN leaves l ON l.user_id = u.id AND EXTRACT(YEAR FROM l.start_date) = $1
       WHERE u.manager_id = $2
       GROUP BY u.name, u.email, l.leave_type
       ORDER BY u.name, l.leave_type`,
      [year, req.user.id]
    );

    res.json({ year, managerId: req.user.id, report: result.rows });
  } catch (err) {
    next(err);
  }
};

module.exports = { getReports, getTeamReport };
