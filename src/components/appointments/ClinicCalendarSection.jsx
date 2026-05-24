import { db } from "@/api/base44Client";

import React, { useState } from 'react';

import CalendarView from './CalendarView';
import AppointmentFormDialog from './AppointmentFormDialog';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, ChevronLeft, ChevronRight, Building2 } from 'lucide-react';
import { format, addDays, subDays, addWeeks, subWeeks } from 'date-fns';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { notifyAppointmentCreated, notifyRescheduleResponse, notifyAppointmentUpdated } from '@/lib/appointmentNotifications';

export default function ClinicCalendarSection({ clinic, appointments, adminName }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [view, setView] = useState('week');
  const [showForm, setShowForm] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState(null);
  const [prefillDateTime, setPrefillDateTime] = useState(null);
  const queryClient = useQueryClient();
  const { can } = useCurrentUser();

  const clinicAppointments = appointments; // already filtered by caller

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.Appointment.create(data),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      setShowForm(false);
      setPrefillDateTime(null);
      notifyAppointmentCreated(created).catch(console.warn);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data, prevStatus }) => db.entities.Appointment.update(id, data).then(updated => ({ updated, prevStatus })),
    onSuccess: ({ updated, prevStatus }) => {
      queryClient.invalidateQueries({ queryKey: ['appointments'] });
      setShowForm(false);
      setEditingAppointment(null);
      // Notify patient if staff responded to a reschedule request
      if (prevStatus === 'reschedule_pending_staff') {
        const responseType = updated.status === 'confirmed' ? 'accepted' : 'declined';
        notifyRescheduleResponse(updated, responseType).catch(console.warn);
      } else if (updated.doctor_response) {
        notifyAppointmentUpdated(updated).catch(console.warn);
      }
    },
  });

  const handleNav = (dir) => {
    if (view === 'week') setSelectedDate(d => dir === 'prev' ? subWeeks(d, 1) : addWeeks(d, 1));
    else setSelectedDate(d => dir === 'prev' ? subDays(d, 1) : addDays(d, 1));
  };

  const weekStart = new Date(selectedDate);
  weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
  const weekEnd = addDays(weekStart, 6);

  return (
    <div className="flex flex-col bg-card border border-border rounded-2xl overflow-hidden" style={{ height: '520px' }}>
      {/* Clinic header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
            <Building2 className="w-3.5 h-3.5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground leading-tight">{clinic.clinic_name || 'Clinic'}</p>
            {adminName && <p className="text-[10px] text-muted-foreground leading-tight">Admin: {adminName}</p>}
            {clinic.address && <p className="text-[10px] text-muted-foreground">{clinic.address}</p>}
          </div>
        </div>

        {/* Mini nav */}
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleNav('prev')}>
            <ChevronLeft className="w-3.5 h-3.5" />
          </Button>
          <span className="text-xs font-medium text-center min-w-[140px]">
            {view === 'week'
              ? `${format(weekStart, 'MMM d')} – ${format(weekEnd, 'MMM d')}`
              : format(selectedDate, 'EEE, MMM d')
            }
          </span>
          <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => handleNav('next')}>
            <ChevronRight className="w-3.5 h-3.5" />
          </Button>
          <Button variant="ghost" size="sm" className="text-xs h-7 px-2" onClick={() => setSelectedDate(new Date())}>Today</Button>
          <Select value={view} onValueChange={setView}>
            <SelectTrigger className="w-20 h-7 text-xs"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="day">Day</SelectItem>
              <SelectItem value="week">Week</SelectItem>
            </SelectContent>
          </Select>
          {can.editAppointments && (
            <Button size="sm" className="h-7 text-xs gap-1 px-2" onClick={() => { setPrefillDateTime(null); setShowForm(true); }}>
              <Plus className="w-3 h-3" /> New
            </Button>
          )}
        </div>
      </div>

      {/* Calendar */}
      <div className="flex-1 overflow-hidden">
        <CalendarView
          appointments={clinicAppointments}
          view={view}
          selectedDate={selectedDate}
          onDateChange={setSelectedDate}
          onAppointmentUpdate={can.editAppointments ? (id, data, prevStatus) => updateMutation.mutate({ id, data, prevStatus }) : null}
          onAppointmentClick={can.editAppointments ? (apt) => { setEditingAppointment(apt); setShowForm(true); } : null}
          onSlotClick={can.editAppointments ? (dt) => { setPrefillDateTime(dt); setShowForm(true); } : null}
        />
      </div>

      {showForm && can.editAppointments && (
        <AppointmentFormDialog
          open={showForm}
          onClose={() => { setShowForm(false); setEditingAppointment(null); setPrefillDateTime(null); }}
          onSave={(data, prevStatus) => {
            if (editingAppointment) {
              updateMutation.mutate({ id: editingAppointment.id, data, prevStatus });
            } else {
              createMutation.mutate(data);
            }
          }}
          appointment={editingAppointment}
          isSaving={createMutation.isPending || updateMutation.isPending}
          prefillDateTime={prefillDateTime}
        />
      )}
    </div>
  );
}