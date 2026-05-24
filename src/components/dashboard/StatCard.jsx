import React from 'react';
import { Card } from '@/components/ui/card';

export default function StatCard({ title, value, change, icon: Icon, iconBg, iconColor }) {
  const isPositive = change && change.startsWith('+');
  return (
    <Card className="p-5 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{title}</p>
          <p className="text-2xl font-bold text-foreground mt-1">{value}</p>
          {change && (
            <p className={`text-xs mt-2 font-medium ${isPositive ? 'text-accent' : 'text-destructive'}`}>
              {change} from last month
            </p>
          )}
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBg}`}>
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
      </div>
    </Card>
  );
}