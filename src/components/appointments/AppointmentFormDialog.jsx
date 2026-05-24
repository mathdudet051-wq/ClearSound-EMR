import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { CalendarClock, CheckCircle2, XCircle } from 'lucide-react';

export default function AppointmentFormDialog({ open, onClose, onSave, appointment, isSaving, prefillDateTime, prevStatus }) {
  const [form, setForm] = useState(appointment || {
    patient_id: '', patient_name: '',
    date_time: prefillDateTime ? prefillDateTime.toISOString().slice(0, 16) : '',
    duration_minutes: 30,
    type: 'follow_up', status: 'pending_patient_acceptance', notes: '', room: '',
    provider_name: '', provider_email: '', visit_reason: ''
  });

  const { data: patients = [] } = useQuery({
    queryKey: ['patients-list'],
    queryFn: () => db.entities.Patient.list('last_name', 500),
  });

  useEffect(() => {
    const loadUser = async () => {
      const user = await db.auth.me();
      if (!form.provider_email) {
        setForm(prev => ({ ...prev, provider_email: user.email, provider_name: user.full_name }));
      }
    };
    loadUser();
  }, []);

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handlePatientSelect = (patientId) => {
    const p = patients.find(pt => pt.id === patientId);
    if (p) {
      set('patient_id', p.id);
      set('patient_name', `${p.first_name} ${p.last_name}`);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{appointment ? 'Edit Appointment' : 'New Appointment'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <Label className="text-xs">Patient</Label>
            <Select value={form.patient_id} onValueChange={handlePatientSelect}>
              <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
              <SelectContent>
                {patients.map(p => (
                  <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Date & Time</Label>
              <Input type="datetime-local" value={form.date_time?.slice(0, 16) || ''} onChange={e => set('date_time', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Duration (min)</Label>
              <Input type="number" value={form.duration_minutes} onChange={e => set('duration_minutes', parseInt(e.target.value))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Type</Label>
              <Select value={form.type} onValueChange={v => set('type', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="initial_evaluation">Initial Evaluation</SelectItem>
                  <SelectItem value="follow_up">Follow-Up</SelectItem>
                  <SelectItem value="hearing_aid_fitting">HA Fitting</SelectItem>
                  <SelectItem value="hearing_aid_adjustment">HA Adjustment</SelectItem>
                  <SelectItem value="tinnitus_consultation">Tinnitus Consult</SelectItem>
                  <SelectItem value="ear_cleaning">Ear Cleaning</SelectItem>
                  <SelectItem value="hearing_test">Hearing Test</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Room</Label>
              <Input value={form.room} onChange={e => set('room', e.target.value)} placeholder="e.g. Room 1" />
            </div>
          </div>
          <div>
            <Label className="text-xs">Visit Reason (patient's reason for coming)</Label>
            <Textarea value={form.visit_reason || ''} onChange={e => set('visit_reason', e.target.value)} rows={2} placeholder="e.g. Routine check-up, new hearing aid fitting, follow-up on tinnitus…" />
          </div>
          <div>
            <Label className="text-xs">Staff Notes (internal)</Label>
            <Textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} />
          </div>
          {/* Patient reschedule request — review panel */}
          {appointment?.status === 'reschedule_pending_staff' && appointment?.patient_requested_datetime && (
            <div className="border border-orange-200 bg-orange-50 rounded-xl p-3 space-y-2">
              <p className="text-xs font-semibold text-orange-700 flex items-center gap-1.5">
                <CalendarClock className="w-3.5 h-3.5" /> Patient requested a reschedule
              </p>
              <p className="text-xs text-orange-800">
                Requested time: <span className="font-medium">{format(new Date(appointment.patient_requested_datetime), "EEEE, MMMM d 'at' h:mm a")}</span>
              </p>
              {appointment.patient_reschedule_reason && (
                <p className="text-xs text-orange-700 italic">"{appointment.patient_reschedule_reason}"</p>
              )}
              <div className="flex gap-2 pt-1">
                <Button
                  size="sm" type="button"
                  className="h-7 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700"
                  onClick={() => {
                    set('date_time', appointment.patient_requested_datetime.slice(0, 16));
                    set('status', 'confirmed');
                    set('patient_confirmed', true);
                    set('patient_requested_datetime', null);
                    set('patient_reschedule_reason', null);
                  }}
                >
                  <CheckCircle2 className="w-3 h-3" /> Accept & Use This Time
                </Button>
                <Button
                  size="sm" variant="outline" type="button"
                  className="h-7 text-xs gap-1 text-red-600 border-red-200 hover:bg-red-50"
                  onClick={() => {
                    set('status', 'scheduled');
                    set('patient_requested_datetime', null);
                    set('patient_reschedule_reason', null);
                  }}
                >
                  <XCircle className="w-3 h-3" /> Decline Request
                </Button>
              </div>
            </div>
          )}

          <div className="border-t border-border pt-4 space-y-3">
            <p className="text-xs font-semibold text-muted-foreground">Patient Response (visible in portal)</p>
            <div>
              <Label className="text-xs">Message to patient</Label>
              <Textarea
                value={form.doctor_response || ''}
                onChange={e => set('doctor_response', e.target.value)}
                rows={2}
                placeholder="e.g. Confirmed! See you then. / Please bring your hearing aids."
              />
            </div>
            <div>
              <Label className="text-xs">Suggest alternative time (optional)</Label>
              <Input
                type="datetime-local"
                value={form.suggested_datetime?.slice(0, 16) || ''}
                onChange={e => set('suggested_datetime', e.target.value || null)}
              />
            </div>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave(form, prevStatus || appointment?.status)} disabled={!form.patient_id || !form.date_time || isSaving}>
            {isSaving ? 'Saving...' : appointment ? 'Update' : 'Schedule'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}