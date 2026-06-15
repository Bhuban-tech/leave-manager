'use strict';

const nodemailer = require('nodemailer');
const { query } = require('../config/db');
const logger = require('../config/logger');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT, 10),
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

const STATUS_LABELS = {
  PENDING: 'Submitted',
  APPROVED_BY_MANAGER: 'Approved by Manager',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

const STATUS_COLORS = {
  PENDING: '#F59E0B',
  APPROVED_BY_MANAGER: '#6366F1',
  APPROVED: '#10B981',
  REJECTED: '#F43F5E',
  CANCELLED: '#6B7280',
};

const buildTemplate = (leave, recipientName, comment = null) => {
  const statusLabel = STATUS_LABELS[leave.status];
  const color = STATUS_COLORS[leave.status];

  return `
    <div style="font-family:Inter,Arial,sans-serif;background:#0B1120;padding:40px;min-height:100vh">
      <div style="max-width:520px;margin:0 auto;background:#111827;border-radius:12px;overflow:hidden;border:1px solid #1F2937">
        <div style="background:${color};padding:24px 32px">
          <h1 style="color:#fff;margin:0;font-size:20px;font-weight:700">LeaveManager</h1>
          <p style="color:rgba(255,255,255,0.85);margin:4px 0 0;font-size:14px">Leave Request Update</p>
        </div>
        <div style="padding:32px">
          <p style="color:#E5E7EB;font-size:16px;margin:0 0 24px">Hi ${recipientName},</p>
          <p style="color:#9CA3AF;font-size:14px;margin:0 0 24px">
            Your leave request status has been updated.
          </p>
          <div style="background:#1F2937;border-radius:8px;padding:20px;margin-bottom:24px">
            <table style="width:100%;border-collapse:collapse">
              <tr><td style="color:#6B7280;font-size:13px;padding:6px 0">Type</td>
                  <td style="color:#E5E7EB;font-size:13px;padding:6px 0;text-align:right">${leave.leave_type}</td></tr>
              <tr><td style="color:#6B7280;font-size:13px;padding:6px 0">From</td>
                  <td style="color:#E5E7EB;font-size:13px;padding:6px 0;text-align:right">${leave.start_date}</td></tr>
              <tr><td style="color:#6B7280;font-size:13px;padding:6px 0">To</td>
                  <td style="color:#E5E7EB;font-size:13px;padding:6px 0;text-align:right">${leave.end_date}</td></tr>
              <tr><td style="color:#6B7280;font-size:13px;padding:6px 0">Days</td>
                  <td style="color:#E5E7EB;font-size:13px;padding:6px 0;text-align:right">${leave.total_days}</td></tr>
              <tr>
                <td style="color:#6B7280;font-size:13px;padding:6px 0">Status</td>
                <td style="padding:6px 0;text-align:right">
                  <span style="background:${color}22;color:${color};padding:2px 10px;border-radius:99px;font-size:12px;font-weight:600">
                    ${statusLabel}
                  </span>
                </td>
              </tr>
            </table>
          </div>
          ${comment ? `<div style="background:#1F2937;border-left:3px solid ${color};padding:12px 16px;border-radius:4px;margin-bottom:24px">
            <p style="color:#9CA3AF;font-size:12px;margin:0 0 4px">Comment</p>
            <p style="color:#E5E7EB;font-size:14px;margin:0">${comment}</p>
          </div>` : ''}
          <p style="color:#4B5563;font-size:12px;margin:24px 0 0">
            This is an automated notification from LeaveManager. Do not reply to this email.
          </p>
        </div>
      </div>
    </div>
  `;
};

/**
 * Send a leave status notification and log it to the DB.
 * @param {Object} opts
 * @param {number} opts.userId      — recipient user ID
 * @param {string} opts.toEmail
 * @param {string} opts.toName
 * @param {Object} opts.leave       — leave row
 * @param {string} [opts.comment]
 */
const sendLeaveStatusEmail = async ({ userId, toEmail, toName, leave, comment }) => {
  const subject = `Leave Request ${STATUS_LABELS[leave.status]} — ${leave.leave_type} (${leave.start_date} to ${leave.end_date})`;
  const html = buildTemplate(leave, toName, comment);

  let success = true;
  let errorMsg = null;

  try {
    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: toEmail,
      subject,
      html,
    });
    logger.info('Leave status email sent', { to: toEmail, status: leave.status });
  } catch (err) {
    success = false;
    errorMsg = err.message;
    logger.error('Failed to send leave status email', { to: toEmail, error: err.message });
  }

  await query(
    `INSERT INTO notifications (user_id, type, subject, body, success, error_msg)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [userId, 'LEAVE_STATUS', subject, html, success, errorMsg]
  );
};

/**
 * Send new leave application notification to manager.
 */
const sendNewLeaveNotification = async ({ managerEmail, managerName, employeeName, leave }) => {
  const subject = `New Leave Request from ${employeeName} — ${leave.leave_type}`;
  const html = buildTemplate(
    { ...leave, status: 'PENDING' },
    managerName,
    `${employeeName} has submitted a new leave request. Please review it in LeaveManager.`
  );

  try {
    await transporter.sendMail({ from: process.env.MAIL_FROM, to: managerEmail, subject, html });
  } catch (err) {
    logger.error('Failed to send new leave notification to manager', { error: err.message });
  }
};

module.exports = { sendLeaveStatusEmail, sendNewLeaveNotification };
