import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, User } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const typeLabels = {
  initial_evaluation: 'Initial Eval',
  follow_up: 'Follow-Up',
  hearing_aid_fitting: 'HA Fitting',
  hearing_aid_adjustment: 'HA Adjustment',
  tinnitus_consultation: 'Tinnitus',
  ear_cleaning: 'Ear Cleaning',
  hearing_test: 'Hearing Test',
  other: 'Other'
};

const statusColors = {
  scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  in_progress: 'bg-amber-50 text-amber-700 border-amber-200',
  completed: 'bg-muted text-muted-foreground border-border',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
  no_show: 'bg-muted text-muted-foreground border-border',
};

export default function TodaySchedule({ appointments, isLoading }) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Today's Schedule</CardTitle>
          <Link to="/appointments" className="text-xs text-primary font-medium hover:underline">View All</Link>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3].map(i => (
              <div key={i} className="h-16 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : appointments.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No appointments today</p>
        ) : (
          appointments.slice(0, 6).map((apt) => (
            <div key={apt.id} className="flex items-center gap-3 p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
              <div className="text-center min-w-[48px]">
                <p className="text-xs font-bold text-foreground">
                  {apt.date_time ? format(new Date(apt.date_time), 'h:mm') : '--'}
                </p>
                <p className="text-[10px] text-muted-foreground uppercase">
                  {apt.date_time ? format(new Date(apt.date_time), 'a') : ''}
                </p>
              </div>
              <div className="w-px h-10 bg-border" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{apt.patient_name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[11px] text-muted-foreground">{typeLabels[apt.type] || apt.type}</span>
                  {apt.room && <span className="text-[11px] text-muted-foreground">• {apt.room}</span>}
                </div>
              </div>
              <Badge variant="outline" className={`text-[10px] px-2 py-0.5 ${statusColors[apt.status] || ''}`}>
                {apt.status}
              </Badge>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}