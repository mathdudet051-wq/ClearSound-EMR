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
  try { return format(new Date(dt), "EEEE, MMMM d, yyyy 'at' h:mm a"); } catch { return dt; }
}

// Email notifications require a backend email service (e.g. SendGrid, Resend).
// These are stub functions that log intent — wire up a real email provider when ready.

export async function notifyAppointmentCreated(appointment) {
  console.log('[Email] New appointment notification would be sent to:', appointment.patient_email);
}

export async function notifyRescheduleResponse(appointment, responseType) {
  console.log('[Email] Reschedule response notification would be sent to:', appointment.patient_email, responseType);
}

export async function notifyAppointmentUpdated(appointment) {
  console.log('[Email] Appointment update notification would be sent to:', appointment.patient_email);
}
