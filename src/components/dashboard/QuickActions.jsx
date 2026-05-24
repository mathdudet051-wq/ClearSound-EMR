import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { UserPlus, CalendarPlus, FileText, MessageSquare } from 'lucide-react';
import { Link } from 'react-router-dom';

const actions = [
  { label: 'New Patient', icon: UserPlus, path: '/patients?new=true', color: 'bg-primary/10 text-primary' },
  { label: 'Schedule Appt', icon: CalendarPlus, path: '/appointments?new=true', color: 'bg-accent/10 text-accent' },
  { label: 'Clinical Note', icon: FileText, path: '/clinical-notes?new=true', color: 'bg-chart-3/10 text-chart-3' },
  { label: 'Send Message', icon: MessageSquare, path: '/messages?new=true', color: 'bg-chart-4/10 text-chart-4' },
];

export default function QuickActions() {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 gap-2">
          {actions.map((a) => (
            <Link
              key={a.label}
              to={a.path}
              className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:border-primary/30 hover:bg-muted/50 transition-all group"
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${a.color} group-hover:scale-110 transition-transform`}>
                <a.icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-foreground">{a.label}</span>
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}