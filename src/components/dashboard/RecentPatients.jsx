import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';

const statusColors = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-muted text-muted-foreground border-border',
  new: 'bg-blue-50 text-blue-700 border-blue-200',
};

export default function RecentPatients({ patients, isLoading }) {
  return (
    <Card className="h-full">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold">Recent Patients</CardTitle>
          <Link to="/patients" className="text-xs text-primary font-medium hover:underline">View All</Link>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-3">
            {[1,2,3,4].map(i => (
              <div key={i} className="h-12 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : patients.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No patients yet</p>
        ) : (
          <div className="space-y-1">
            {patients.slice(0, 8).map((p) => {
              const initials = `${(p.first_name?.[0] || '')}${(p.last_name?.[0] || '')}`.toUpperCase();
              return (
                <Link
                  key={p.id}
                  to={`/patients/${p.id}`}
                  className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{p.first_name} {p.last_name}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {p.last_visit_date ? `Last visit: ${format(new Date(p.last_visit_date), 'MMM d')}` : 'No visits'}
                    </p>
                  </div>
                  <Badge variant="outline" className={`text-[10px] px-2 py-0.5 ${statusColors[p.status] || ''}`}>
                    {p.status}
                  </Badge>
                </Link>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}