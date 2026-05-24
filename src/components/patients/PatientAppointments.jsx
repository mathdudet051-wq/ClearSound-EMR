import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock } from 'lucide-react';
import { format } from 'date-fns';

const typeLabels = {
  initial_evaluation: 'Initial Eval', follow_up: 'Follow-Up',
  hearing_aid_fitting: 'HA Fitting', hearing_aid_adjustment: 'HA Adjust',
  tinnitus_consultation: 'Tinnitus', ear_cleaning: 'Ear Cleaning',
  hearing_test: 'Hearing Test', other: 'Other'
};

const statusColors = {
  scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-muted text-muted-foreground border-border',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  no_show: 'bg-muted text-muted-foreground border-border',
};

export default function PatientAppointments({ appointments, isLoading }) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Calendar className="w-4 h-4" /> Appointments
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-14 bg-muted animate-pulse rounded-lg" />)}</div>
        ) : appointments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No appointments</p>
        ) : (
          appointments.map(a => (
            <div key={a.id} className="flex items-center gap-3 p-3 border border-border rounded-lg">
              <div className="text-center min-w-[50px]">
                <p className="text-xs font-bold">{a.date_time ? format(new Date(a.date_time), 'MMM d') : ''}</p>
                <p className="text-[10px] text-muted-foreground">{a.date_time ? format(new Date(a.date_time), 'h:mm a') : ''}</p>
              </div>
              <div className="w-px h-8 bg-border" />
              <div className="flex-1">
                <p className="text-sm font-medium">{typeLabels[a.type] || a.type}</p>
                <p className="text-[11px] text-muted-foreground">{a.provider_name || 'Unassigned'}{a.room ? ` • ${a.room}` : ''}</p>
              </div>
              <Badge variant="outline" className={`text-[10px] ${statusColors[a.status] || ''}`}>{a.status}</Badge>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}