import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, CheckCircle2, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, addDays, startOfDay, isBefore, isToday, getDay } from 'date-fns';

const APPOINTMENT_TYPES = [
  { id: 'initial_evaluation', label: 'Initial Evaluation', duration: 60, desc: 'First-time comprehensive hearing assessment' },
  { id: 'follow_up', label: 'Follow-Up', duration: 30, desc: 'Check-in on your hearing progress' },
  { id: 'hearing_test', label: 'Hearing Test', duration: 45, desc: 'Full audiometric evaluation' },
  { id: 'hearing_aid_fitting', label: 'Hearing Aid Fitting', duration: 60, desc: 'Fit and program your new hearing aids' },
  { id: 'hearing_aid_adjustment', label: 'Hearing Aid Adjustment', duration: 30, desc: 'Fine-tune your hearing aid settings' },
  { id: 'tinnitus_consultation', label: 'Tinnitus Consultation', duration: 45, desc: 'Evaluation and management of tinnitus' },
  { id: 'ear_cleaning', label: 'Ear Cleaning', duration: 20, desc: 'Professional ear wax removal' },
];

export default function PatientBooking({ patient, onBooked }) {
  const [step, setStep] = useState('type'); // type | date | confirm
  const [selectedType, setSelectedType] = useState(null);
  const [selectedDate, setSelectedDate] = useState(null);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [weekOffset, setWeekOffset] = useState(0);
  const queryClient = useQueryClient();

  const { data: clinicSettings } = useQuery({
    queryKey: ['clinic-settings'],
    queryFn: () => db.entities.ClinicSettings.list(),
    select: d => d[0],
  });

  const { data: existingAppointments = [] } = useQuery({
    queryKey: ['all-appointments-for-booking'],
    queryFn: () => db.entities.Appointment.list('-date_time', 1000),
  });

  const bookMutation = useMutation({
    mutationFn: (data) => db.entities.Appointment.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portal-appointments'] });
      queryClient.invalidateQueries({ queryKey: ['all-appointments-for-booking'] });
      setStep('success');
      if (onBooked) onBooked();
    },
  });

  const settings = {
    workStart: clinicSettings?.work_start_hour ?? 8,
    workEnd: clinicSettings?.work_end_hour ?? 17,
    slotDuration: clinicSettings?.slot_duration_minutes ?? 30,
    workDays: clinicSettings?.work_days ?? [1, 2, 3, 4, 5],
    daysAhead: clinicSettings?.booking_days_ahead ?? 30,
    bookingOpen: clinicSettings?.booking_open !== false,
  };

  // Build available days for week view
  const today = startOfDay(new Date());
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(today, weekOffset * 7 + i)).filter(d => {
    const dayOfWeek = getDay(d);
    return settings.workDays.includes(dayOfWeek) && !isBefore(d, today);
  });

  // Build time slots for selected date
  const getSlots = (date) => {
    if (!date) return [];
    const slots = [];
    const appointmentType = APPOINTMENT_TYPES.find(t => t.id === selectedType);
    const slotDuration = appointmentType?.duration || settings.slotDuration;

    for (let hour = settings.workStart; hour < settings.workEnd; hour++) {
      for (let min = 0; min < 60; min += settings.slotDuration) {
        const slotStart = new Date(date);
        slotStart.setHours(hour, min, 0, 0);
        const slotEnd = new Date(slotStart.getTime() + slotDuration * 60000);

        if (slotEnd.getHours() > settings.workEnd || (slotEnd.getHours() === settings.workEnd && slotEnd.getMinutes() > 0)) continue;
        if (isBefore(slotStart, new Date())) continue;

        // Check if slot is already booked
        const isBooked = existingAppointments.some(a => {
          if (a.status === 'cancelled') return false;
          const aStart = new Date(a.date_time);
          const aEnd = new Date(aStart.getTime() + (a.duration_minutes || 30) * 60000);
          return slotStart < aEnd && slotEnd > aStart;
        });

        slots.push({ time: slotStart, available: !isBooked, label: format(slotStart, 'h:mm a') });
      }
    }
    return slots;
  };

  const slots = getSlots(selectedDate);

  const handleBook = () => {
    const typeInfo = APPOINTMENT_TYPES.find(t => t.id === selectedType);
    bookMutation.mutate({
      patient_id: patient.id,
      patient_name: `${patient.first_name} ${patient.last_name}`,
      patient_email: patient.email,
      date_time: selectedSlot.time.toISOString(),
      duration_minutes: typeInfo?.duration || 30,
      type: selectedType,
      status: 'scheduled',
      notes: 'Booked via patient portal',
    });
  };

  if (!settings.bookingOpen) {
    return (
      <Card className="p-8 text-center">
        <Calendar className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
        <p className="text-sm font-medium">Online booking is currently closed</p>
        <p className="text-xs text-muted-foreground mt-1">Please call the clinic to schedule an appointment.</p>
      </Card>
    );
  }

  if (step === 'success') {
    return (
      <Card className="p-10 text-center">
        <div className="w-16 h-16 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="w-8 h-8 text-emerald-600" />
        </div>
        <p className="text-lg font-bold mb-1">Appointment Booked!</p>
        <p className="text-sm text-muted-foreground mb-1">
          {APPOINTMENT_TYPES.find(t => t.id === selectedType)?.label}
        </p>
        <p className="text-sm font-medium text-primary">
          {selectedSlot && format(selectedSlot.time, 'EEEE, MMMM d \'at\' h:mm a')}
        </p>
        <p className="text-xs text-muted-foreground mt-3">The clinic will confirm your appointment shortly.</p>
        <Button className="mt-5" variant="outline" onClick={() => { setStep('type'); setSelectedType(null); setSelectedDate(null); setSelectedSlot(null); }}>
          Book Another
        </Button>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Step: Type */}
      {step === 'type' && (
        <div>
          <h3 className="text-sm font-semibold mb-3">Select Appointment Type</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {APPOINTMENT_TYPES.map(type => (
              <button
                key={type.id}
                onClick={() => { setSelectedType(type.id); setStep('date'); }}
                className="p-4 rounded-xl border-2 text-left transition-all border-border hover:border-primary hover:bg-primary/5"
              >
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-semibold">{type.label}</p>
                  <Badge variant="outline" className="text-[10px]">
                    <Clock className="w-2.5 h-2.5 mr-1" />{type.duration}min
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">{type.desc}</p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Step: Date + Time */}
      {step === 'date' && (
        <div>
          <button onClick={() => setStep('type')} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3 transition-colors">
            <ChevronLeft className="w-3.5 h-3.5" /> Back to appointment types
          </button>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Pick a Date & Time</h3>
            <Badge variant="outline" className="text-xs">{APPOINTMENT_TYPES.find(t => t.id === selectedType)?.label}</Badge>
          </div>

          {/* Week navigation */}
          <div className="flex items-center gap-2 mb-3">
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setWeekOffset(w => Math.max(0, w - 1))} disabled={weekOffset === 0}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <div className="flex-1 grid grid-cols-7 gap-1">
              {Array.from({ length: 7 }, (_, i) => addDays(today, weekOffset * 7 + i)).map(d => {
                const dayOfWeek = getDay(d);
                const isWorkDay = settings.workDays.includes(dayOfWeek);
                const isPast = isBefore(d, today);
                const isSelected = selectedDate && format(d, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
                return (
                  <button
                    key={d.toISOString()}
                    disabled={!isWorkDay || isPast}
                    onClick={() => { setSelectedDate(d); setSelectedSlot(null); }}
                    className={`flex flex-col items-center p-2 rounded-lg text-xs transition-all ${
                      isSelected ? 'bg-primary text-primary-foreground' :
                      (!isWorkDay || isPast) ? 'opacity-30 cursor-not-allowed' :
                      'hover:bg-muted border border-border'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-medium">{format(d, 'EEE')}</span>
                    <span className="font-bold text-sm mt-0.5">{format(d, 'd')}</span>
                    {isToday(d) && <span className="text-[8px] mt-0.5 opacity-70">Today</span>}
                  </button>
                );
              })}
            </div>
            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => setWeekOffset(w => w + 1)} disabled={weekOffset >= Math.ceil(settings.daysAhead / 7)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          {/* Time slots */}
          {selectedDate && (
            <div>
              <p className="text-xs font-medium text-muted-foreground mb-2">{format(selectedDate, 'EEEE, MMMM d')}</p>
              {slots.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-6">No available slots on this day.</p>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {slots.map((slot, i) => (
                    <button
                      key={i}
                      disabled={!slot.available}
                      onClick={() => setSelectedSlot(slot)}
                      className={`py-2 px-3 rounded-lg text-xs font-medium transition-all border ${
                        selectedSlot?.label === slot.label && selectedSlot?.time?.getTime() === slot.time.getTime()
                          ? 'bg-primary text-primary-foreground border-primary'
                          : slot.available
                          ? 'border-border hover:border-primary hover:bg-primary/5'
                          : 'border-border bg-muted/30 text-muted-foreground opacity-50 cursor-not-allowed line-through'
                      }`}
                    >
                      {slot.label}
                    </button>
                  ))}
                </div>
              )}

              {selectedSlot && (
                <div className="mt-4 p-4 rounded-xl bg-primary/5 border border-primary/20">
                  <p className="text-xs text-muted-foreground mb-1">Selected appointment</p>
                  <p className="text-sm font-semibold">{APPOINTMENT_TYPES.find(t => t.id === selectedType)?.label}</p>
                  <p className="text-sm text-primary font-medium">{format(selectedSlot.time, 'EEEE, MMMM d \'at\' h:mm a')}</p>
                  <Button className="w-full mt-3" onClick={handleBook} disabled={bookMutation.isPending}>
                    {bookMutation.isPending ? 'Booking…' : 'Confirm Appointment'}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}