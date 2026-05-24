import express from 'express';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const RESEND_API_KEY = process.env.RESEND_API_KEY;
const FROM_EMAIL = process.env.FROM_EMAIL || 'ClearSound Hearing <noreply@clearsound.care>';

async function sendEmail({ to, subject, html }) {
  if (!RESEND_API_KEY) {
    console.log(`[Email] No RESEND_API_KEY — would send to ${to}: ${subject}`);
    return { ok: false, reason: 'no_api_key' };
  }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from: FROM_EMAIL, to: [to], subject, html }),
    });
    const data = await res.json();
    if (!res.ok) {
      console.error('[Email] Resend error:', data);
      return { ok: false, reason: data.message || 'send_failed' };
    }
    console.log(`[Email] Sent to ${to}: ${subject} (id: ${data.id})`);
    return { ok: true, id: data.id };
  } catch (err) {
    console.error('[Email] Fetch error:', err.message);
    return { ok: false, reason: err.message };
  }
}

function appointmentHtml({ type, dateStr, providerName, clinicName, clinicPhone, aptId, portalUrl }) {
  const typeLabel = type || 'Appointment';
  const confirmUrl = `${portalUrl}?action=confirm&apt=${aptId}`;
  const cancelUrl = `${portalUrl}?action=cancel&apt=${aptId}`;
  return `
    <div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;background:#ffffff;">
      <div style="background:linear-gradient(135deg,#0891b2,#0e7490);padding:32px 24px;text-align:center;border-radius:12px 12px 0 0;">
        <h1 style="color:#ffffff;margin:0;font-size:22px;font-weight:700;">🩺 ${clinicName || 'ClearSound Hearing'}</h1>
        <p style="color:#cffafe;margin:6px 0 0;font-size:13px;">Appointment Notification</p>
      </div>
      <div style="padding:28px 24px;">
        <h2 style="font-size:18px;font-weight:600;color:#0f172a;margin:0 0 8px;">Your appointment is scheduled</h2>
        <p style="color:#475569;font-size:14px;margin:0 0 20px;">Here are your appointment details:</p>
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:16px 20px;margin-bottom:24px;">
          <table style="width:100%;border-collapse:collapse;">
            <tr><td style="padding:6px 0;color:#64748b;font-size:13px;width:110px;">Type</td><td style="padding:6px 0;color:#0f172a;font-size:13px;font-weight:500;">${typeLabel}</td></tr>
            <tr><td style="padding:6px 0;color:#64748b;font-size:13px;">Date & Time</td><td style="padding:6px 0;color:#0f172a;font-size:13px;font-weight:500;">${dateStr}</td></tr>
            ${providerName ? `<tr><td style="padding:6px 0;color:#64748b;font-size:13px;">Provider</td><td style="padding:6px 0;color:#0f172a;font-size:13px;font-weight:500;">${providerName}</td></tr>` : ''}
          </table>
        </div>
        <p style="font-size:14px;color:#475569;margin:0 0 16px;">Please confirm or request changes:</p>
        <div style="text-align:center;margin-bottom:24px;">
          <a href="${confirmUrl}" style="display:inline-block;background:#059669;color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;margin:0 6px;">✓ Confirm Appointment</a>
          <a href="${cancelUrl}" style="display:inline-block;background:#f1f5f9;color:#dc2626;text-decoration:none;padding:12px 28px;border-radius:8px;font-size:14px;font-weight:600;border:1px solid #fecaca;margin:0 6px;">✗ Cancel</a>
        </div>
        <p style="color:#94a3b8;font-size:12px;text-align:center;">Or visit your <a href="${portalUrl}" style="color:#0891b2;">patient portal</a> to manage your appointment.</p>
        ${clinicPhone ? `<p style="color:#94a3b8;font-size:12px;text-align:center;margin-top:8px;">Questions? Call us at ${clinicPhone}</p>` : ''}
      </div>
      <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 24px;text-align:center;border-radius:0 0 12px 12px;">
        <p style="color:#94a3b8;font-size:11px;margin:0;">${clinicName || 'ClearSound Hearing Center'} · Secure Patient Communication</p>
      </div>
    </div>
  `;
}

// POST /api/email/appointment-notification
router.post('/appointment-notification', requireAuth, async (req, res) => {
  const { to, appointment, clinicName, clinicPhone, portalUrl } = req.body;
  if (!to || !appointment) return res.status(400).json({ error: 'Missing required fields' });

  const TYPE_LABELS = {
    initial_evaluation: 'Initial Evaluation', follow_up: 'Follow-Up',
    hearing_aid_fitting: 'Hearing Aid Fitting', hearing_aid_adjustment: 'Hearing Aid Adjustment',
    tinnitus_consultation: 'Tinnitus Consultation', ear_cleaning: 'Ear Cleaning',
    hearing_test: 'Hearing Test', other: 'Appointment',
  };

  let dateStr = appointment.date_time || '';
  try {
    const d = new Date(appointment.date_time);
    dateStr = d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
      + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  } catch {}

  const html = appointmentHtml({
    type: TYPE_LABELS[appointment.type] || appointment.type,
    dateStr,
    providerName: appointment.provider_name,
    clinicName,
    clinicPhone,
    aptId: appointment.id,
    portalUrl: portalUrl || 'https://clearsound.care/patient-portal/dashboard',
  });

  const result = await sendEmail({
    to,
    subject: `Your ${TYPE_LABELS[appointment.type] || 'Appointment'} – ${dateStr}`,
    html,
  });

  res.json(result);
});

// POST /api/email/send (generic)
router.post('/send', requireAuth, async (req, res) => {
  const { to, subject, html } = req.body;
  if (!to || !subject || !html) return res.status(400).json({ error: 'Missing fields' });
  const result = await sendEmail({ to, subject, html });
  res.json(result);
});

export default router;
