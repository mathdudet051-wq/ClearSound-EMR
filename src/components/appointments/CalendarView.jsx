import React, { useRef, useState } from 'react';
import { format, addDays, startOfWeek, isSameDay } from 'date-fns';
import { Badge } from '@/components/ui/badge';

const HOUR_HEIGHT = 64; // px per hour
const START_HOUR = 7;
const END_HOUR = 19;
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

const statusColors = {
  scheduled: 'bg-blue-100 border-blue-400 text-blue-800',
  confirmed: 'bg-emerald-100 border-emerald-400 text-emerald-800',
  in_progress: 'bg-amber-100 border-amber-400 text-amber-800',
  completed: 'bg-slate-100 border-slate-400 text-slate-600',
  cancelled: 'bg-red-100 border-red-400 text-red-700 opacity-60',
  no_show: 'bg-slate-100 border-slate-300 text-slate-500 opacity-60',
};

const typeLabels = {
  initial_evaluation: 'Initial Eval', follow_up: 'Follow-Up',
  hearing_aid_fitting: 'HA Fitting', hearing_aid_adjustment: 'HA Adjust',
  tinnitus_consultation: 'Tinnitus', ear_cleaning: 'Ear Clean',
  hearing_test: 'Hearing Test', other: 'Other'
};

function getTopPercent(dateTime) {
  const d = new Date(dateTime);
  const mins = d.getHours() * 60 + d.getMinutes();
  const startMins = START_HOUR * 60;
  return Math.max(0, mins - startMins) * (HOUR_HEIGHT / 60);
}

function getHeight(durationMinutes) {
  return Math.max(30, (durationMinutes || 30) * (HOUR_HEIGHT / 60));
}

export default function CalendarView({ appointments, view, selectedDate, onDateChange, onAppointmentUpdate, onSlotClick, onAppointmentClick }) {
  const [dragging, setDragging] = useState(null);
  const [dragOver, setDragOver] = useState(null);
  const gridRef = useRef(null);

  const weekStart = startOfWeek(selectedDate, { weekStartsOn: 1 });
  const days = view === 'week'
    ? Array.from({ length: 7 }, (_, i) => addDays(weekStart, i))
    : [selectedDate];

  const getAptsForDay = (day) =>
    appointments.filter(a => a.date_time && isSameDay(new Date(a.date_time), day))
      .sort((a, b) => new Date(a.date_time) - new Date(b.date_time));

  const handleDragStart = (e, apt) => {
    setDragging(apt);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (e, day, hour) => {
    e.preventDefault();
    if (!dragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const extraMins = Math.round((y / HOUR_HEIGHT) * 60 / 15) * 15;
    const newDate = new Date(day);
    newDate.setHours(hour, extraMins < 60 ? extraMins : 59, 0, 0);
    onAppointmentUpdate(dragging.id, { date_time: newDate.toISOString() });
    setDragging(null);
    setDragOver(null);
  };

  const handleSlotClick = (e, day, hour) => {
    if (dragging) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const y = e.clientY - rect.top;
    const mins = Math.round((y / HOUR_HEIGHT) * 60 / 15) * 15;
    const dt = new Date(day);
    dt.setHours(hour, mins < 60 ? mins : 0, 0, 0);
    onSlotClick(dt);
  };

  const colWidth = view === 'week' ? `${100 / 7}%` : '100%';

  return (
    <div className="flex flex-col h-full overflow-hidden border border-border rounded-xl bg-card">
      {/* Day Headers */}
      <div className="flex border-b border-border bg-muted/30 shrink-0">
        <div className="w-14 shrink-0" />
        {days.map(day => {
          const isToday = isSameDay(day, new Date());
          const isSelected = isSameDay(day, selectedDate);
          return (
            <div
              key={day.toISOString()}
              className="flex-1 text-center py-2 cursor-pointer hover:bg-muted/50 transition-colors border-l border-border"
              onClick={() => onDateChange(day)}
            >
              <p className="text-[10px] uppercase text-muted-foreground font-medium">{format(day, 'EEE')}</p>
              <div className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-sm font-bold mt-0.5 ${
                isToday ? 'bg-primary text-primary-foreground' : isSelected && view === 'day' ? 'bg-primary/10 text-primary' : 'text-foreground'
              }`}>
                {format(day, 'd')}
              </div>
            </div>
          );
        })}
      </div>

      {/* Grid */}
      <div className="flex flex-1 overflow-y-auto" ref={gridRef}>
        {/* Time Labels */}
        <div className="w-14 shrink-0 border-r border-border">
          {HOURS.map(h => (
            <div key={h} className="relative" style={{ height: HOUR_HEIGHT }}>
              <span className="absolute -top-2.5 right-2 text-[10px] text-muted-foreground">{format(new Date(2000, 0, 1, h), 'h a')}</span>
            </div>
          ))}
        </div>

        {/* Day Columns */}
        {days.map(day => {
          const dayApts = getAptsForDay(day);
          return (
            <div key={day.toISOString()} className="flex-1 relative border-l border-border" style={{ minWidth: 0 }}>
              {/* Hour slots */}
              {HOURS.map(h => (
                <div
                  key={h}
                  className={`border-b border-border/50 cursor-pointer transition-colors ${dragOver?.day === day.toISOString() && dragOver?.hour === h ? 'bg-primary/5' : 'hover:bg-muted/20'}`}
                  style={{ height: HOUR_HEIGHT }}
                  onDragOver={e => { e.preventDefault(); setDragOver({ day: day.toISOString(), hour: h }); }}
                  onDragLeave={() => setDragOver(null)}
                  onDrop={e => handleDrop(e, day, h)}
                  onClick={e => handleSlotClick(e, day, h)}
                />
              ))}

              {/* Appointments */}
              {dayApts.map(apt => {
                const top = getTopPercent(apt.date_time);
                const height = getHeight(apt.duration_minutes);
                const inRange = top >= 0 && top < HOURS.length * HOUR_HEIGHT;
                if (!inRange) return null;
                return (
                  <div
                    key={apt.id}
                    draggable
                    onDragStart={e => handleDragStart(e, apt)}
                    onDragEnd={() => { setDragging(null); setDragOver(null); }}
                    onClick={e => { e.stopPropagation(); if (onAppointmentClick) onAppointmentClick(apt); }}
                    className={`absolute left-1 right-1 rounded-md border-l-4 px-1.5 py-1 cursor-pointer overflow-hidden select-none shadow-sm ${statusColors[apt.status] || statusColors.scheduled}`}
                    style={{ top, height: Math.max(height, 28), zIndex: dragging?.id === apt.id ? 50 : 10 }}
                    title={`${apt.patient_name} — ${typeLabels[apt.type] || apt.type}`}
                  >
                    <p className="text-[10px] font-bold leading-tight truncate">{apt.patient_name}</p>
                    {height > 36 && <p className="text-[9px] opacity-70 truncate">{typeLabels[apt.type] || apt.type}</p>}
                    {height > 50 && <p className="text-[9px] opacity-60">{format(new Date(apt.date_time), 'h:mm a')}</p>}
                  </div>
                );
              })}

              {/* Current time line */}
              {isSameDay(day, new Date()) && (() => {
                const now = new Date();
                const top = (now.getHours() * 60 + now.getMinutes() - START_HOUR * 60) * (HOUR_HEIGHT / 60);
                if (top < 0 || top > HOURS.length * HOUR_HEIGHT) return null;
                return (
                  <div className="absolute left-0 right-0 flex items-center pointer-events-none" style={{ top, zIndex: 20 }}>
                    <div className="w-2 h-2 rounded-full bg-red-500 -ml-1 shrink-0" />
                    <div className="flex-1 h-px bg-red-500" />
                  </div>
                );
              })()}
            </div>
          );
        })}
      </div>
    </div>
  );
}