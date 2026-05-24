import { format } from 'date-fns';
import { db } from '@/api/base44Client';

const TYPE_LABELS = {
  initial_evaluation: 'Initial Evaluation',
  follow_up: 'Follow-Up',
  hearing_aid_fitting: 'Hearing Aid Fitting',
  hearing_aid_adjustment: 'Hearing Aid Adjustment',
  tinnitus_consultation: 'Tinnitus Consultation',
  ear_cleaning: 'Ear Cleaning',
  hearing_test: 'Hearing Test',
  other: 'Appointment',
};

async function getClinic() {
  try {
    const clinics = await db.entities.ClinicSettings.list();
    return clinics[0] || {};
  } catch {
    return {};
  }
}

function getPortalUrl() {
  return `${window.location.origin}/patient-portal/dashboard`;
}

async function sendAppointmentEmail(appointment) {
  if (!appointment?.patient_email) return;
  try {
    const clinic = await getClinic();
    const res = await fetch('/api/email/appointment-notification', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      },
      body: JSON.stringify({
        to: appointment.patient_email,
        appointment,
        clinicName: clinic.clinic_name || 'ClearSound Hearing Center',
        clinicPhone: clinic.phone || '',
        portalUrl: getPortalUrl(),
      }),
    });
    const data = await res.json();
    if (data.ok) {
      console.log('[Email] Sent appointment notification to', appointment.patient_email);
    } else if (data.reason === 'no_api_key') {
      console.log('[Email] RESEND_API_KEY not configured — set it in Replit Secrets to enable real email');
    } else {
      console.warn('[Email] Send failed:', data.reason);
    }
  } catch (err) {
    console.warn('[Email] Could not send notification:', err.message);
  }
}

export async function notifyAppointmentCreated(appointment) {
  await sendAppointmentEmail(appointment);
}

export async function notifyAppointmentUpdated(appointment) {
  await sendAppointmentEmail(appointment);
}

export async function notifyRescheduleResponse(appointment, responseType) {
  if (!appointment?.patient_email) return;
  try {
    const clinic = await getClinic();
    const typeLabel = TYPE_LABELS[appointment.type] || 'Appointment';
    let dateStr = '';
    try {
      const d = new Date(appointment.date_time);
      dateStr = d.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
        + ' at ' + d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    } catch {}

    const clinicName = clinic.clinic_name || 'ClearSound Hearing Center';
    const portalUrl = getPortalUrl();

    let subject, html;
    if (responseType === 'approved') {
      subject = `Reschedule Approved – ${typeLabel}`;
      html = `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
        <h2 style="color:#059669;">Reschedule Approved ✓</h2>
        <p>Your reschedule request has been approved. Your new appointment time is:</p>
        <p style="font-size:16px;font-weight:600;color:#0f172a;">${dateStr}</p>
        <a href="${portalUrl}" style="display:inline-block;background:#0891b2;color:#fff;padding:10px 24px;border-radius:8px;text-decoration:none;margin-top:16px;">View in Portal</a>
        <p style="color:#94a3b8;font-size:12px;margin-top:24px;">${clinicName}</p>
      </div>`;
    } else {
      subject = `Reschedule Request Declined – ${typeLabel}`;
      html = `<div style="font-family:sans-serif;max-width:520px;margin:0 auto;padding:24px;">
        <h2 style="color:#dc2626;">Reschedule Request Declined</h2>
        <p>Unfortunately we couldn't accommodate your reschedule request. Your original appointment remains scheduled for:</p>
        <p style="font-size:16px;font-weight:600;color:#0f172a;">${dateStr}</p>
        <p>Please contact us if you need to make other arrangements.</p>
        <a href="${portalUrl}" style="display:inline-block;background:#0891b2;color:#fff;padding:10px 24px;border-radius:8px;text-decoration:none;margin-top:16px;">View in Portal</a>
        <p style="color:#94a3b8;font-size:12px;margin-top:24px;">${clinicName}</p>
      </div>`;
    }

    await fetch('/api/email/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
      },
      body: JSON.stringify({ to: appointment.patient_email, subject, html }),
    });
  } catch (err) {
    console.warn('[Email] Reschedule response email failed:', err.message);
  }
}
