import React from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Phone, Mail, MapPin, Pencil, Calendar } from 'lucide-react';
import { format } from 'date-fns';

const statusColors = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-muted text-muted-foreground border-border',
  new: 'bg-blue-50 text-blue-700 border-blue-200',
};

export default function PatientHeader({ patient, onEdit }) {
  const initials = `${(patient.first_name?.[0] || '')}${(patient.last_name?.[0] || '')}`.toUpperCase();
  const age = patient.date_of_birth
    ? Math.floor((new Date() - new Date(patient.date_of_birth)) / 31557600000)
    : null;

  return (
    <div className="bg-card border-b border-border px-6 py-5">
      <div className="flex items-start gap-5">
        <Avatar className="h-16 w-16">
          <AvatarFallback className="bg-primary/10 text-primary text-lg font-semibold">{initials}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold text-foreground">{patient.first_name} {patient.last_name}</h2>
            <Badge variant="outline" className={statusColors[patient.status] || ''}>{patient.status}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-4 mt-2 text-sm text-muted-foreground">
            {age !== null && <span>{age} yrs • {patient.gender}</span>}
            {patient.date_of_birth && (
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                DOB: {format(new Date(patient.date_of_birth), 'MMM d, yyyy')}
              </span>
            )}
            {patient.phone && <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{patient.phone}</span>}
            {patient.email && <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{patient.email}</span>}
            {patient.address && <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{patient.address}</span>}
          </div>
          <div className="flex flex-wrap gap-2 mt-3 text-xs text-muted-foreground">
            {patient.insurance_provider && <span>Insurance: {patient.insurance_provider} ({patient.insurance_id})</span>}
            {patient.hearing_loss_type && patient.hearing_loss_type !== 'unknown' && (
              <span>• Hearing Loss: <span className="capitalize">{patient.hearing_loss_type}</span></span>
            )}
            {patient.hearing_aid_brand && <span>• HA: {patient.hearing_aid_brand} {patient.hearing_aid_model}</span>}
          </div>
        </div>
        <Button variant="outline" size="sm" onClick={onEdit}>
          <Pencil className="w-3.5 h-3.5 mr-1.5" /> Edit
        </Button>
      </div>
    </div>
  );
}