import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Phone, Mail, Calendar, Clock } from 'lucide-react';
import { format, formatDistanceToNow, isPast, differenceInHours } from 'date-fns';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

function getUrgencyColor(dateTime) {
  if (!dateTime) return 'bg-[#1e3a5f]';
  const hoursUntil = differenceInHours(new Date(dateTime), new Date());
  if (hoursUntil < 0) return 'bg-[#1a2a3a]'; // past
  if (hoursUntil < 2) return 'bg-[#1a4a7a]'; // very soon
  if (hoursUntil < 8) return 'bg-[#1e5a8e]';
  if (hoursUntil < 24) return 'bg-[#1e4a7a]';
  return 'bg-[#1e3a5f]';
}

const typeLabels = {
  initial_evaluation: 'Initial Eval', follow_up: 'Follow-Up',
  hearing_aid_fitting: 'HA Fitting', hearing_aid_adjustment: 'HA Adjust',
  tinnitus_consultation: 'Tinnitus', ear_cleaning: 'Ear Cleaning',
  hearing_test: 'Hearing Test', other: 'Other'
};

export default function PatientBoxView({ appointments, patients }) {
  const [selected, setSelected] = useState(null);

  // Only show upcoming + today appointments, sorted by soonest
  const upcomingApts = appointments
    .filter(a => a.date_time && a.status !== 'cancelled' && a.status !== 'completed')
    .sort((a, b) => new Date(a.date_time) - new Date(b.date_time));

  const getPatient = (apt) => patients.find(p => p.id === apt.patient_id);

  if (upcomingApts.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-muted-foreground text-sm">
        No upcoming appointments to display
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
        {upcomingApts.map((apt) => {
          const patient = getPatient(apt);
          const initials = patient
            ? `${patient.first_name?.[0] || ''}${patient.last_name?.[0] || ''}`.toUpperCase()
            : apt.patient_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
          const bgColor = getUrgencyColor(apt.date_time);
          const isPastApt = apt.date_time && isPast(new Date(apt.date_time));

          return (
            <button
              key={apt.id}
              onClick={() => setSelected({ apt, patient })}
              className={`${bgColor} rounded-xl p-4 text-left text-white transition-all hover:opacity-90 hover:scale-[1.02] hover:shadow-lg border border-white/10 cursor-pointer`}
            >
              <div className="flex items-center gap-2 mb-2">
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                  {initials}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold truncate">{apt.patient_name}</p>
                  <p className="text-[10px] opacity-70 truncate">{typeLabels[apt.type] || apt.type}</p>
                </div>
              </div>
              <div className="space-y-1">
                <p className="text-[11px] font-semibold opacity-90">
                  {apt.date_time ? format(new Date(apt.date_time), 'MMM d') : ''}
                </p>
                <p className="text-[11px] opacity-80">
                  {apt.date_time ? format(new Date(apt.date_time), 'h:mm a') : ''}
                </p>
                <p className={`text-[10px] font-medium ${isPastApt ? 'opacity-50' : 'opacity-90'}`}>
                  {apt.date_time
                    ? isPastApt
                      ? 'Past'
                      : formatDistanceToNow(new Date(apt.date_time), { addSuffix: true })
                    : ''}
                </p>
              </div>
              {apt.room && <p className="text-[10px] opacity-60 mt-1">{apt.room}</p>}
            </button>
          );
        })}
      </div>

      {/* Detail Modal */}
      <Dialog open={!!selected} onOpenChange={() => setSelected(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                  {selected?.apt.patient_name?.split(' ').map(n => n[0]).join('').toUpperCase()}
                </AvatarFallback>
              </Avatar>
              {selected?.apt.patient_name}
            </DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4">
              {/* Appointment Info */}
              <div className="p-3 rounded-lg bg-muted/50 space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Appointment</p>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-primary" />
                  {selected.apt.date_time ? format(new Date(selected.apt.date_time), 'EEEE, MMMM d, yyyy') : ''}
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-primary" />
                  {selected.apt.date_time ? format(new Date(selected.apt.date_time), 'h:mm a') : ''} • {selected.apt.duration_minutes || 30} min
                </div>
                <p className="text-sm"><span className="text-muted-foreground">Type:</span> {typeLabels[selected.apt.type] || selected.apt.type}</p>
                {selected.apt.room && <p className="text-sm"><span className="text-muted-foreground">Room:</span> {selected.apt.room}</p>}
                {selected.apt.provider_name && <p className="text-sm"><span className="text-muted-foreground">Provider:</span> {selected.apt.provider_name}</p>}
                {selected.apt.notes && <p className="text-sm italic text-muted-foreground">{selected.apt.notes}</p>}
              </div>

              {/* Patient Info */}
              {selected.patient && (
                <div className="p-3 rounded-lg bg-muted/50 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Patient Info</p>
                  {selected.patient.phone && (
                    <div className="flex items-center gap-2 text-sm"><Phone className="w-4 h-4 text-muted-foreground" />{selected.patient.phone}</div>
                  )}
                  {selected.patient.email && (
                    <div className="flex items-center gap-2 text-sm"><Mail className="w-4 h-4 text-muted-foreground" />{selected.patient.email}</div>
                  )}
                  {selected.patient.insurance_provider && (
                    <p className="text-sm"><span className="text-muted-foreground">Insurance:</span> {selected.patient.insurance_provider}</p>
                  )}
                  {selected.patient.hearing_loss_type && selected.patient.hearing_loss_type !== 'unknown' && (
                    <p className="text-sm"><span className="text-muted-foreground">Hearing Loss:</span> <span className="capitalize">{selected.patient.hearing_loss_type}</span></p>
                  )}
                  {selected.patient.hearing_aid_brand && (
                    <p className="text-sm"><span className="text-muted-foreground">Hearing Aid:</span> {selected.patient.hearing_aid_brand} {selected.patient.hearing_aid_model}</p>
                  )}
                </div>
              )}

              <Link to={`/patients/${selected.apt.patient_id}`} onClick={() => setSelected(null)}>
                <Button className="w-full">View Full Patient Chart</Button>
              </Link>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}