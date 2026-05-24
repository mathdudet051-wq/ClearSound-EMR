import { db } from "@/api/base44Client";


import { format } from 'date-fns';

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

function formatDt(dt) {
  try {
    return format(new Date(dt), "EEEE, MMMM d, yyyy 'at' h:mm a");
  } catch {
    return dt;
  }
}

/**
 * Send an email notification to the patient when a new appointment is created by staff.
 */
export async function notifyAppointmentCreated(appointment) {
  const { patient_email, patient_name, date_time, type, provider_name, room, visit_reason, doctor_response } = appointment;
  if (!patient_email) return;

  const typeLabel = TYPE_LABELS[type] || 'Appointment';
  const dateStr = formatDt(date_time);
  const portalUrl = `${window.location.origin}/patient-portal/dashboard`;

  const body = `
Hi ${patient_name || 'there'},

A new appointment has been scheduled for you at ClearSound Hearing Center.

📅 ${typeLabel}
🗓  ${dateStr}
👨⚕️ Provider: ${provider_name || 'Your audiologist'}
${room ? `🚪 Room: ${room}` : ''}
${visit_reason ? `📝 Reason: ${visit_reason}` : ''}
${doctor_response ? `\n💬 Note from your provider:\n"${doctor_response}"\n` : ''}

Please log in to your patient portal to confirm or request a different time:
${portalUrl}

If you have any questions, please don't hesitate to contact us.

— The ClearSound Team
`.trim();

  await db.integrations.Core.SendEmail({
    to: patient_email,
    subject: `New Appointment Scheduled: ${typeLabel} on ${format(new Date(date_time), 'MMM d, yyyy')}`,
    body,
  });
}

/**
 * Send an email notification to the patient when staff responds to their reschedule request.
 * @param {object} appointment - the updated appointment object
 * @param {'accepted'|'declined'} responseType
 */
export async function notifyRescheduleResponse(appointment, responseType) {
  const { patient_email, patient_name, date_time, type, provider_name, doctor_response } = appointment;
  if (!patient_email) return;

  const typeLabel = TYPE_LABELS[type] || 'Appointment';
  const dateStr = formatDt(date_time);
  const portalUrl = `${window.location.origin}/patient-portal/dashboard`;

  let subject, intro;
  if (responseType === 'accepted') {
    subject = `Reschedule Confirmed: ${typeLabel} on ${format(new Date(date_time), 'MMM d, yyyy')}`;
    intro = `Great news! Your reschedule request has been accepted. Your appointment has been updated to the new time.`;
  } else {
    subject = `Reschedule Request Update: ${typeLabel}`;
    intro = `We've reviewed your reschedule request. Unfortunately, we were unable to accommodate the requested time. Your appointment remains as originally scheduled.`;
  }

  const body = `
Hi ${patient_name || 'there'},

${intro}

📅 ${typeLabel}
🗓  ${dateStr}
👨⚕️ Provider: ${provider_name || 'Your audiologist'}
${doctor_response ? `\n💬 Note from your provider:\n"${doctor_response}"\n` : ''}

View your appointment details in the patient portal:
${portalUrl}

— The ClearSound Team
`.trim();

  await db.integrations.Core.SendEmail({
    to: patient_email,
    subject,
    body,
  });
}

/**
 * Send an email notification when a staff member updates the appointment with a message or suggested time.
 */
export async function notifyAppointmentUpdated(appointment) {
  const { patient_email, patient_name, date_time, type, provider_name, doctor_response, suggested_datetime } = appointment;
  if (!patient_email || !doctor_response) return;

  const typeLabel = TYPE_LABELS[type] || 'Appointment';
  const portalUrl = `${window.location.origin}/patient-portal/dashboard`;

  const body = `
Hi ${patient_name || 'there'},

Your provider has sent you a message regarding your upcoming ${typeLabel}.

💬 Message from ${provider_name || 'your provider'}:
"${doctor_response}"

${suggested_datetime ? `🗓  Suggested alternative time: ${formatDt(suggested_datetime)}\n\nPlease log in to your portal to accept or decline this suggestion.` : `Current appointment: ${formatDt(date_time)}`}

${portalUrl}

— The ClearSound Team
`.trim();

  await db.integrations.Core.SendEmail({
    to: patient_email,
    subject: `Message from your provider about your ${typeLabel}`,
    body,
  });
}