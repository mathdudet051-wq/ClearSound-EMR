import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, CheckCircle2, Send, Mail } from 'lucide-react';
import { format, differenceInHours, isAfter, addHours } from 'date-fns';

const typeLabels = {
  initial_evaluation: 'Initial Eval', follow_up: 'Follow-Up',
  hearing_aid_fitting: 'HA Fitting', hearing_aid_adjustment: 'HA Adjust',
  tinnitus_consultation: 'Tinnitus', ear_cleaning: 'Ear Cleaning',
  hearing_test: 'Hearing Test', other: 'Other'
};

export default function AppointmentReminders() {
  const [sending, setSending] = useState({});
  const queryClient = useQueryClient();

  const { data: appointments = [] } = useQuery({
    queryKey: ['appointments'],
    queryFn: () => db.entities.Appointment.list('-date_time', 200),
  });

  // Appointments within the next 24-48 hours that haven't had a reminder sent
  const reminderCandidates = appointments.filter(a => {
    if (!a.date_time || a.status === 'cancelled' || a.status === 'completed') return false;
    const hoursUntil = differenceInHours(new Date(a.date_time), new Date());
    return hoursUntil > 0 && hoursUntil <= 48;
  });

  const sendReminder = async (apt) => {
    if (!apt.patient_email) {
      alert(`No email on file for ${apt.patient_name}. Add it in the patient record.`);
      return;
    }
    setSending(p => ({ ...p, [apt.id]: true }));

    const baseUrl = window.location.origin;
    const confirmUrl = `${baseUrl}/patient-portal/dashboard?action=confirm&apt=${apt.id}`;
    const cancelUrl  = `${baseUrl}/patient-portal/dashboard?action=cancel&apt=${apt.id}`;

    const emailBody = `Dear ${apt.patient_name},

This is a reminder from ClearSound Hearing Center about your upcoming appointment:

📅 Date: ${format(new Date(apt.date_time), 'EEEE, MMMM d, yyyy')}
🕐 Time: ${format(new Date(apt.date_time), 'h:mm a')}
👨⚕️ Provider: ${apt.provider_name || 'Your Audiologist'}
📋 Type: ${typeLabels[apt.type] || apt.type}
${apt.room ? `🚪 Room: ${apt.room}` : ''}

Please arrive 10 minutes early.

✅ Confirm your appointment: ${confirmUrl}
❌ Cancel your appointment:  ${cancelUrl}

Thank you,
ClearSound Hearing Center`;

    await db.integrations.Core.SendEmail({
      to: apt.patient_email,
      from_name: 'ClearSound Hearing Center',
      subject: `Appointment Reminder — ${format(new Date(apt.date_time), 'MMM d')} at ${format(new Date(apt.date_time), 'h:mm a')}`,
      body: emailBody,
    });

    await db.entities.Appointment.update(apt.id, { reminder_sent: true });
    queryClient.invalidateQueries({ queryKey: ['appointments'] });
    setSending(p => ({ ...p, [apt.id]: false }));
  };

  const sendAllReminders = async () => {
    const pending = reminderCandidates.filter(a => !a.reminder_sent && a.patient_email);
    for (const apt of pending) {
      await sendReminder(apt);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Bell className="w-4 h-4" /> Appointment Reminders
          </CardTitle>
          {reminderCandidates.filter(a => !a.reminder_sent && a.patient_email).length > 0 && (
            <Button size="sm" variant="outline" onClick={sendAllReminders}>
              <Send className="w-3.5 h-3.5 mr-1.5" /> Send All Pending
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {reminderCandidates.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No upcoming appointments in the next 48 hours</p>
        ) : (
          reminderCandidates.map(apt => {
            const hoursUntil = differenceInHours(new Date(apt.date_time), new Date());
            return (
              <div key={apt.id} className="flex items-center gap-3 p-3 border border-border rounded-lg">
                <div className="flex-1">
                  <p className="text-sm font-medium">{apt.patient_name}</p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(apt.date_time), 'MMM d h:mm a')} • in {hoursUntil}h • {typeLabels[apt.type]}
                  </p>
                  {!apt.patient_email && (
                    <p className="text-[11px] text-destructive">No email on file</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {apt.patient_confirmed && (
                    <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200">
                      <CheckCircle2 className="w-3 h-3 mr-1" /> Confirmed
                    </Badge>
                  )}
                  {apt.reminder_sent ? (
                    <Badge variant="outline" className="text-[10px] bg-muted text-muted-foreground">
                      <Mail className="w-3 h-3 mr-1" /> Sent
                    </Badge>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 text-xs"
                      disabled={!apt.patient_email || sending[apt.id]}
                      onClick={() => sendReminder(apt)}
                    >
                      {sending[apt.id] ? 'Sending...' : 'Send Reminder'}
                    </Button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </CardContent>
    </Card>
  );
}