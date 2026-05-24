import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { MessageSquare, Clock, CheckCircle2, XCircle, CalendarClock } from 'lucide-react';
import { format } from 'date-fns';

import { useQueryClient } from '@tanstack/react-query';

const typeLabels = {
  initial_evaluation: 'Initial Evaluation', follow_up: 'Follow-Up',
  hearing_aid_fitting: 'HA Fitting', hearing_aid_adjustment: 'HA Adjustment',
  tinnitus_consultation: 'Tinnitus Consultation', ear_cleaning: 'Ear Cleaning',
  hearing_test: 'Hearing Test', other: 'Other'
};

const statusColors = {
  scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-muted text-muted-foreground border-border',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  pending_patient_acceptance: 'bg-amber-50 text-amber-700 border-amber-200',
  reschedule_requested: 'bg-purple-50 text-purple-700 border-purple-200',
  reschedule_pending_staff: 'bg-orange-50 text-orange-700 border-orange-200',
};

export default function AppointmentResponseCard({ appointment, patientId }) {
  const [showReschedule, setShowReschedule] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleReason, setRescheduleReason] = useState('');
  const [saving, setSaving] = useState(false);
  const queryClient = useQueryClient();

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['portal-appointments', patientId] });

  const handleAccept = async () => {
    setSaving(true);
    await db.entities.Appointment.update(appointment.id, {
      patient_confirmed: true,
      status: 'confirmed',
    });
    refresh();
    setSaving(false);
  };

  const handleDecline = () => {
    setShowReschedule(true);
  };

  const handleSubmitReschedule = async () => {
    if (!rescheduleDate) return;
    setSaving(true);
    await db.entities.Appointment.update(appointment.id, {
      status: 'reschedule_pending_staff',
      patient_requested_datetime: new Date(rescheduleDate).toISOString(),
      patient_reschedule_reason: rescheduleReason.trim() || null,
    });
    setShowReschedule(false);
    refresh();
    setSaving(false);
  };

  const handleAcceptSuggestedTime = async () => {
    setSaving(true);
    await db.entities.Appointment.update(appointment.id, {
      date_time: appointment.suggested_datetime,
      suggested_datetime: null,
      status: 'confirmed',
      patient_confirmed: true,
    });
    refresh();
    setSaving(false);
  };

  const needsPatientAction =
    appointment.status === 'pending_patient_acceptance' ||
    appointment.status === 'scheduled';

  const hasSuggestedTime = !!appointment.suggested_datetime && appointment.status !== 'confirmed';
  const patientRequestPending = appointment.status === 'reschedule_pending_staff';

  return (
    <Card className="p-4 space-y-3">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-4">
          <div className="text-center min-w-[56px] p-2 bg-primary/5 rounded-lg">
            <p className="text-xs font-bold text-primary">{format(new Date(appointment.date_time), 'MMM d')}</p>
            <p className="text-lg font-bold text-primary">{format(new Date(appointment.date_time), 'h:mm')}</p>
            <p className="text-[10px] text-primary/70">{format(new Date(appointment.date_time), 'a')}</p>
          </div>
          <div>
            <p className="text-sm font-semibold">{typeLabels[appointment.type] || appointment.type}</p>
            <p className="text-xs text-muted-foreground">{appointment.provider_name || 'ClearSound Clinic'}</p>
            {appointment.room && <p className="text-xs text-muted-foreground">{appointment.room}</p>}
          </div>
        </div>
        <Badge variant="outline" className={`text-[10px] ${statusColors[appointment.status] || ''}`}>
          {appointment.status?.replace(/_/g, ' ')}
        </Badge>
      </div>

      {/* Visit reason */}
      {appointment.visit_reason && (
        <div className="flex items-start gap-2 bg-muted/40 rounded-lg p-3">
          <p className="text-[10px] font-semibold text-muted-foreground shrink-0 mt-0.5">Reason:</p>
          <p className="text-xs text-foreground">{appointment.visit_reason}</p>
        </div>
      )}

      {/* Doctor's message */}
      {appointment.doctor_response && (
        <div className="flex items-start gap-2 bg-blue-50 rounded-lg p-3">
          <MessageSquare className="w-3.5 h-3.5 text-blue-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-[10px] font-semibold text-blue-600 mb-0.5">Message from clinic</p>
            <p className="text-xs text-blue-800">{appointment.doctor_response}</p>
          </div>
        </div>
      )}

      {/* Staff suggested a new time */}
      {hasSuggestedTime && (
        <div className="bg-amber-50 rounded-lg p-3 space-y-2">
          <div className="flex items-start gap-2">
            <Clock className="w-3.5 h-3.5 text-amber-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-[10px] font-semibold text-amber-600 mb-0.5">Clinic suggests a different time</p>
              <p className="text-xs text-amber-800 font-medium">
                {format(new Date(appointment.suggested_datetime), "EEEE, MMMM d 'at' h:mm a")}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700" onClick={handleAcceptSuggestedTime} disabled={saving}>
              <CheckCircle2 className="w-3 h-3" /> Accept New Time
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1 text-red-600 border-red-200 hover:bg-red-50" onClick={handleDecline} disabled={saving}>
              <XCircle className="w-3 h-3" /> Decline
            </Button>
          </div>
        </div>
      )}

      {/* Patient action needed — accept or decline */}
      {needsPatientAction && !hasSuggestedTime && !showReschedule && (
        <div className="border-t border-border pt-3 flex items-center justify-between">
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <Clock className="w-3 h-3" /> Please confirm your attendance
          </p>
          <div className="flex gap-2">
            <Button size="sm" className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700" onClick={handleAccept} disabled={saving}>
              <CheckCircle2 className="w-3 h-3" /> Accept
            </Button>
            <Button size="sm" variant="outline" className="h-7 text-xs gap-1 text-red-600 border-red-200 hover:bg-red-50" onClick={handleDecline} disabled={saving}>
              <XCircle className="w-3 h-3" /> Decline
            </Button>
          </div>
        </div>
      )}

      {/* Confirmed */}
      {appointment.status === 'confirmed' && appointment.patient_confirmed && !hasSuggestedTime && (
        <div className="border-t border-border pt-3">
          <p className="text-xs text-emerald-600 flex items-center gap-1">
            <CheckCircle2 className="w-3 h-3" /> You've confirmed this appointment
          </p>
        </div>
      )}

      {/* Patient requested reschedule — waiting on staff */}
      {patientRequestPending && (
        <div className="bg-orange-50 rounded-lg p-3 flex items-start gap-2">
          <CalendarClock className="w-3.5 h-3.5 text-orange-500 mt-0.5 shrink-0" />
          <div>
            <p className="text-[10px] font-semibold text-orange-600 mb-0.5">Reschedule request sent</p>
            <p className="text-xs text-orange-800">
              Requested: {appointment.patient_requested_datetime ? format(new Date(appointment.patient_requested_datetime), "EEEE, MMMM d 'at' h:mm a") : '—'}
            </p>
            {appointment.patient_reschedule_reason && (
              <p className="text-xs text-orange-700 mt-0.5 italic">"{appointment.patient_reschedule_reason}"</p>
            )}
            <p className="text-[10px] text-orange-600 mt-1">Waiting for clinic to approve</p>
          </div>
        </div>
      )}

      {/* Reschedule form */}
      {showReschedule && (
        <div className="border-t border-border pt-3 space-y-3">
          <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <CalendarClock className="w-3.5 h-3.5" /> Request a different time
          </p>
          <div>
            <Label className="text-xs">Preferred date & time</Label>
            <Input type="datetime-local" className="mt-1 h-8 text-xs" value={rescheduleDate} onChange={e => setRescheduleDate(e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Reason (optional)</Label>
            <Textarea className="mt-1 text-xs min-h-[60px]" placeholder="e.g. I have a conflict that day…" value={rescheduleReason} onChange={e => setRescheduleReason(e.target.value)} />
          </div>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setShowReschedule(false)}>Cancel</Button>
            <Button size="sm" className="h-7 text-xs gap-1" onClick={handleSubmitReschedule} disabled={!rescheduleDate || saving}>
              {saving ? 'Sending…' : 'Send Reschedule Request'}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}