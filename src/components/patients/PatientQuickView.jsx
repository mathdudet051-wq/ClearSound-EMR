import React, { useState } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Phone, Mail, MapPin, Calendar, FileText, Shield, Activity, FolderOpen, ExternalLink, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

const statusColors = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-muted text-muted-foreground border-border',
  new: 'bg-blue-50 text-blue-700 border-blue-200',
};

const TABS = [
  { id: 'overview', label: 'Overview', icon: Activity },
  { id: 'insurance', label: 'Insurance', icon: Shield },
  { id: 'contact', label: 'Contact', icon: Phone },
  { id: 'records', label: 'Records', icon: FileText },
];

export default function PatientQuickView({ patient, open, onClose }) {
  const [tab, setTab] = useState('overview');
  if (!patient) return null;

  const initials = `${patient.first_name?.[0] || ''}${patient.last_name?.[0] || ''}`.toUpperCase();
  const age = patient.date_of_birth
    ? Math.floor((new Date() - new Date(patient.date_of_birth)) / 31557600000)
    : null;

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl">
        {/* Header */}
        <div className="bg-gradient-to-br from-primary/10 to-accent/10 px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-start gap-4">
            <Avatar className="h-14 w-14">
              <AvatarFallback className="bg-primary text-primary-foreground text-lg font-bold">{initials}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <h2 className="text-lg font-bold text-foreground">{patient.first_name} {patient.last_name}</h2>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <Badge variant="outline" className={`text-[10px] ${statusColors[patient.status] || ''}`}>{patient.status}</Badge>
                {age !== null && <span className="text-xs text-muted-foreground">{age} yrs • {patient.gender}</span>}
                {patient.date_of_birth && (
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    {format(new Date(patient.date_of_birth), 'MMM d, yyyy')}
                  </span>
                )}
              </div>
            </div>
            <Link to={`/patients/${patient.id}`} onClick={onClose}>
              <Button size="sm" className="gap-1.5 text-xs h-8">
                <ExternalLink className="w-3 h-3" /> Full Chart
              </Button>
            </Link>
          </div>

          {/* Tabs */}
          <div className="flex gap-0.5 mt-4 -mb-4">
            {TABS.map(t => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-t-lg border-b-2 transition-colors ${
                  tab === t.id
                    ? 'border-primary text-primary bg-background'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <t.icon className="w-3.5 h-3.5" /> {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="p-6 max-h-[50vh] overflow-y-auto">

          {tab === 'overview' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <InfoBlock label="Primary Provider" value={patient.primary_provider || '—'} />
                <InfoBlock label="Last Visit" value={patient.last_visit_date ? format(new Date(patient.last_visit_date), 'MMM d, yyyy') : '—'} />
                <InfoBlock label="Hearing Loss Type" value={patient.hearing_loss_type?.replace(/_/g, ' ') || '—'} capitalize />
                <InfoBlock label="Hearing Aid" value={patient.hearing_aid_brand ? `${patient.hearing_aid_brand} ${patient.hearing_aid_model || ''}`.trim() : '—'} />
              </div>
              {patient.notes && (
                <div className="p-3 bg-muted/40 rounded-xl">
                  <p className="text-xs font-semibold text-muted-foreground mb-1">Notes</p>
                  <p className="text-sm">{patient.notes}</p>
                </div>
              )}
              {patient.next_appointment && (
                <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl flex items-center gap-3">
                  <Clock className="w-4 h-4 text-primary" />
                  <div>
                    <p className="text-xs font-semibold text-primary">Next Appointment</p>
                    <p className="text-sm font-medium">{format(new Date(patient.next_appointment), 'EEEE, MMM d, yyyy · h:mm a')}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === 'insurance' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <InfoBlock label="Insurance Provider" value={patient.insurance_provider || '—'} />
                <InfoBlock label="Insurance ID" value={patient.insurance_id || '—'} />
              </div>
              {!patient.insurance_provider && (
                <p className="text-sm text-muted-foreground text-center py-4">No insurance on file. Edit the patient record to add insurance info.</p>
              )}
            </div>
          )}

          {tab === 'contact' && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 gap-3">
                {patient.phone && (
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                    <Phone className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold">Phone</p>
                      <p className="text-sm font-medium">{patient.phone}</p>
                    </div>
                  </div>
                )}
                {patient.email && (
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                    <Mail className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold">Email</p>
                      <p className="text-sm font-medium">{patient.email}</p>
                    </div>
                  </div>
                )}
                {patient.address && (
                  <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                    <MapPin className="w-4 h-4 text-primary" />
                    <div>
                      <p className="text-[10px] text-muted-foreground uppercase font-semibold">Address</p>
                      <p className="text-sm font-medium">{patient.address}</p>
                    </div>
                  </div>
                )}
              </div>
              {patient.emergency_contact_name && (
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
                  <p className="text-[10px] text-amber-700 uppercase font-semibold mb-1">Emergency Contact</p>
                  <p className="text-sm font-medium">{patient.emergency_contact_name}</p>
                  {patient.emergency_contact_phone && <p className="text-xs text-muted-foreground">{patient.emergency_contact_phone}</p>}
                </div>
              )}
            </div>
          )}

          {tab === 'records' && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground mb-3">Quick links to this patient's records.</p>
              {[
                { label: 'Full Patient Chart', desc: 'All records, notes, audiograms', icon: FileText },
                { label: 'Files & Documents', desc: 'Uploaded files and folders', icon: FolderOpen },
                { label: 'Audiograms', desc: 'Hearing test history', icon: Activity },
              ].map(item => (
                <Link key={item.label} to={`/patients/${patient.id}`} onClick={onClose}>
                  <div className="flex items-center gap-3 p-3 rounded-xl border border-border hover:bg-muted/40 transition-colors cursor-pointer">
                    <item.icon className="w-4 h-4 text-primary" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.label}</p>
                      <p className="text-xs text-muted-foreground">{item.desc}</p>
                    </div>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function InfoBlock({ label, value, capitalize }) {
  return (
    <div className="p-3 bg-muted/30 rounded-xl">
      <p className="text-[10px] text-muted-foreground uppercase font-semibold mb-0.5">{label}</p>
      <p className={`text-sm font-medium ${capitalize ? 'capitalize' : ''}`}>{value}</p>
    </div>
  );
}