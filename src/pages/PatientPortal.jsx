import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/AuthContext';
import { db } from '@/api/base44Client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Calendar, Activity, FileText, Download, LogOut, Ear, Plus, AlertCircle } from 'lucide-react';
import AppointmentResponseCard from '@/components/portal/AppointmentResponseCard';
import { format, isPast } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import PatientBooking from '@/components/portal/PatientBooking';

const typeLabels = {
  initial_evaluation: 'Initial Evaluation', follow_up: 'Follow-Up',
  hearing_aid_fitting: 'HA Fitting', hearing_aid_adjustment: 'HA Adjustment',
  tinnitus_consultation: 'Tinnitus Consultation', ear_cleaning: 'Ear Cleaning',
  hearing_test: 'Hearing Test', other: 'Other'
};

const statusColors = {
  scheduled: 'bg-blue-50 text-blue-700 border-blue-200',
  confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  completed: 'bg-muted text-muted-foreground border-border',
  cancelled: 'bg-red-50 text-red-700 border-red-200',
};

const FREQUENCIES = [250, 500, 1000, 2000, 4000, 8000];

export default function PatientPortal() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState('appointments');
  const [actionMsg, setActionMsg] = useState(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const action = params.get('action');
    const aptId = params.get('apt');
    if (action && aptId) {
      if (action === 'confirm') {
        db.entities.Appointment.update(aptId, { patient_confirmed: true, status: 'confirmed' })
          .then(() => setActionMsg({ type: 'success', text: 'Your appointment has been confirmed. See you soon!' }))
          .catch(() => {});
      } else if (action === 'cancel') {
        db.entities.Appointment.update(aptId, { status: 'cancelled' })
          .then(() => setActionMsg({ type: 'info', text: 'Your appointment has been cancelled. Please contact us to reschedule.' }))
          .catch(() => {});
      }
      window.history.replaceState({}, '', '/patient-portal/dashboard');
    }
  }, []);

  // Find patient record by logged-in user's email
  const { data: matchedPatients = [], isLoading: patientLoading } = useQuery({
    queryKey: ['portal-patient', user?.email],
    queryFn: () => db.entities.Patient.filter({ email: user.email }),
    enabled: !!user?.email,
  });
  const patient = matchedPatients[0];

  const { data: appointments = [] } = useQuery({
    queryKey: ['portal-appointments', patient?.id],
    queryFn: () => db.entities.Appointment.filter({ patient_id: patient.id }, '-date_time'),
    enabled: !!patient?.id,
  });

  const { data: notes = [], isLoading: nLoading } = useQuery({
    queryKey: ['portal-notes', patient?.id],
    queryFn: () => db.entities.ClinicalNote.filter({ patient_id: patient.id }, '-created_date'),
    enabled: !!patient?.id,
  });

  const { data: audiograms = [] } = useQuery({
    queryKey: ['portal-audiograms', patient?.id],
    queryFn: () => db.entities.Audiogram.filter({ patient_id: patient.id }, 'test_date'),
    enabled: !!patient?.id,
  });

  const upcoming = appointments.filter(a => a.date_time && !isPast(new Date(a.date_time)) && a.status !== 'cancelled');
  const past = appointments.filter(a => a.date_time && (isPast(new Date(a.date_time)) || a.status === 'completed'));

  const audiogramTrend = audiograms.map(a => ({
    date: a.test_date ? format(new Date(a.test_date), 'MMM yy') : '',
    'Right Avg': a.right_ear ? Math.round(FREQUENCIES.reduce((s, f) => s + (Number(a.right_ear[f]) || 0), 0) / FREQUENCIES.length) : null,
    'Left Avg': a.left_ear ? Math.round(FREQUENCIES.reduce((s, f) => s + (Number(a.left_ear[f]) || 0), 0) / FREQUENCIES.length) : null,
  }));

  const downloadSummary = () => {
    if (!patient) return;
    const summary = {
      patient: { name: `${patient.first_name} ${patient.last_name}`, dob: patient.date_of_birth, phone: patient.phone, email: patient.email },
      appointments: appointments.map(a => ({ date: a.date_time, type: typeLabels[a.type], status: a.status, provider: a.provider_name })),
      clinicalNotes: notes.map(n => ({ date: n.created_date, type: n.note_type, provider: n.provider_name, content: n.content })),
      audiograms: audiograms.map(a => ({ date: a.test_date, rightEar: a.right_ear, leftEar: a.left_ear, notes: a.notes })),
    };
    const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `my_hearing_summary_${format(new Date(), 'yyyy-MM-dd')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const displayName = patient ? `${patient.first_name} ${patient.last_name}` : (user?.full_name || user?.email || '');
  const initials = displayName.split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2) || '?';

  return (
    <div className="min-h-screen bg-background">
      <header className="h-16 bg-card border-b border-border flex items-center justify-between px-6">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <Ear className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-foreground">ClearSound Hearing</h1>
            <p className="text-[10px] text-muted-foreground">Patient Portal</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Avatar className="h-8 w-8">
            <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">{initials}</AvatarFallback>
          </Avatar>
          <span className="text-sm font-medium hidden md:block">{displayName}</span>
          <Button variant="ghost" size="sm" onClick={logout} className="gap-1.5">
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </Button>
        </div>
      </header>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {actionMsg && (
          <div className={`p-4 rounded-xl border text-sm font-medium ${actionMsg.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
            {actionMsg.text}
          </div>
        )}

        {/* Loading state */}
        {patientLoading && (
          <div className="flex items-center justify-center py-16">
            <div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin" />
          </div>
        )}

        {/* No patient record found */}
        {!patientLoading && !patient && (
          <Card className="p-10 text-center">
            <AlertCircle className="w-12 h-12 text-muted-foreground/30 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-foreground mb-2">No Patient Record Found</h3>
            <p className="text-sm text-muted-foreground max-w-md mx-auto">
              We couldn't find a patient record linked to <span className="font-medium text-foreground">{user?.email}</span>.
              Please contact your clinic to ensure your email address is registered in the system.
            </p>
            <p className="text-xs text-muted-foreground mt-4">If you believe this is an error, ask your audiologist to add your email to your patient profile.</p>
            <Button variant="outline" className="mt-6" onClick={logout}>
              <LogOut className="w-3.5 h-3.5 mr-2" /> Sign Out
            </Button>
          </Card>
        )}

        {!patientLoading && patient && (
          <>
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Welcome, {patient.first_name}!</h2>
                <p className="text-sm text-muted-foreground">Your hearing health summary</p>
              </div>
              <Button variant="outline" size="sm" onClick={downloadSummary}>
                <Download className="w-3.5 h-3.5 mr-1.5" /> Download My Summary
              </Button>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 border-b border-border overflow-x-auto">
              {[
                { id: 'appointments', label: 'Appointments', icon: Calendar },
                { id: 'book', label: 'Book Appointment', icon: Plus },
                { id: 'audiograms', label: 'Hearing Results', icon: Activity },
                { id: 'notes', label: 'Clinical Notes', icon: FileText },
              ].map(t => (
                <button key={t.id} onClick={() => setTab(t.id)}
                  className={`flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap ${tab === t.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'}`}
                >
                  <t.icon className="w-4 h-4" /> {t.label}
                </button>
              ))}
            </div>

            {tab === 'book' && <PatientBooking patient={patient} onBooked={() => setTab('appointments')} />}

            {tab === 'appointments' && (
              <div className="space-y-4">
                {upcoming.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3">Upcoming Appointments</h3>
                    <div className="space-y-2">
                      {upcoming.map(a => <AppointmentResponseCard key={a.id} appointment={a} patientId={patient?.id} />)}
                    </div>
                  </div>
                )}
                {past.length > 0 && (
                  <div>
                    <h3 className="text-sm font-semibold mb-3 text-muted-foreground">Past Appointments</h3>
                    <div className="space-y-2">
                      {past.slice(0, 5).map(a => (
                        <Card key={a.id} className="p-3 opacity-70">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-sm font-medium">{typeLabels[a.type] || a.type}</p>
                              <p className="text-xs text-muted-foreground">{format(new Date(a.date_time), 'MMM d, yyyy')} • {a.provider_name}</p>
                            </div>
                            <Badge variant="outline" className={`text-[10px] ${statusColors[a.status] || ''}`}>{a.status}</Badge>
                          </div>
                        </Card>
                      ))}
                    </div>
                  </div>
                )}
                {upcoming.length === 0 && past.length === 0 && (
                  <Card className="p-10 text-center">
                    <Calendar className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm font-medium text-foreground">No appointments yet</p>
                    <p className="text-xs text-muted-foreground mt-1">Use the "Book Appointment" tab to schedule a visit.</p>
                  </Card>
                )}
              </div>
            )}

            {tab === 'audiograms' && (
              <div className="space-y-4">
                {audiograms.length === 0 ? (
                  <Card className="p-10 text-center">
                    <Activity className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm font-medium">No audiogram results on file</p>
                    <p className="text-xs text-muted-foreground mt-1">Your hearing test results will appear here once recorded by your audiologist.</p>
                  </Card>
                ) : (
                  <>
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold">Average Hearing Threshold Over Time</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="h-56">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={audiogramTrend}>
                              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                              <YAxis reversed domain={[0, 100]} tick={{ fontSize: 11 }} label={{ value: 'dB HL', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                              <Tooltip formatter={(v) => `${v} dB avg`} />
                              <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                              <Line type="monotone" dataKey="Right Avg" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} connectNulls />
                              <Line type="monotone" dataKey="Left Avg" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} connectNulls />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2 text-center">Lower dB = better hearing · Red = right ear · Blue = left ear</p>
                      </CardContent>
                    </Card>
                    <div className="space-y-3">
                      {[...audiograms].reverse().map(a => (
                        <Card key={a.id} className="p-4">
                          <p className="text-sm font-semibold mb-0.5">{a.test_date ? format(new Date(a.test_date), 'MMMM d, yyyy') : 'Unknown date'}</p>
                          <p className="text-xs text-muted-foreground mb-3">Conducted by {a.provider_name || 'ClearSound Clinic'}</p>
                          {(a.right_ear || a.left_ear) && (
                            <div className="overflow-x-auto">
                              <table className="w-full text-xs border-collapse">
                                <thead>
                                  <tr className="border-b border-border">
                                    <th className="text-left py-1 pr-3 text-muted-foreground font-medium">Ear</th>
                                    {FREQUENCIES.map(f => <th key={f} className="text-center py-1 px-2 text-muted-foreground font-medium">{f >= 1000 ? `${f/1000}k` : f}</th>)}
                                  </tr>
                                </thead>
                                <tbody>
                                  {a.right_ear && (
                                    <tr className="border-b border-border/50">
                                      <td className="py-1.5 pr-3 font-medium text-red-600">Right</td>
                                      {FREQUENCIES.map(f => <td key={f} className="text-center py-1.5 px-2">{a.right_ear[f] ?? a.right_ear[String(f)] ?? '—'} dB</td>)}
                                    </tr>
                                  )}
                                  {a.left_ear && (
                                    <tr>
                                      <td className="py-1.5 pr-3 font-medium text-blue-600">Left</td>
                                      {FREQUENCIES.map(f => <td key={f} className="text-center py-1.5 px-2">{a.left_ear[f] ?? a.left_ear[String(f)] ?? '—'} dB</td>)}
                                    </tr>
                                  )}
                                </tbody>
                              </table>
                            </div>
                          )}
                          {a.notes && <p className="text-xs text-muted-foreground mt-2 italic">{a.notes}</p>}
                        </Card>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {tab === 'notes' && (
              <div className="space-y-3">
                {nLoading ? (
                  <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-xl" />)}</div>
                ) : notes.filter(n => n.is_signed).length === 0 ? (
                  <Card className="p-10 text-center">
                    <FileText className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm font-medium">No signed notes available</p>
                    <p className="text-xs text-muted-foreground mt-1">Signed clinical notes from your visits will appear here.</p>
                  </Card>
                ) : (
                  notes.filter(n => n.is_signed).map(note => (
                    <Card key={note.id} className="p-4">
                      <div className="flex justify-between items-start mb-2">
                        <p className="text-xs font-semibold text-muted-foreground capitalize">{note.note_type?.replace('_', ' ')}</p>
                        <p className="text-[11px] text-muted-foreground">{note.created_date ? format(new Date(note.created_date), 'MMM d, yyyy') : ''}</p>
                      </div>
                      <p className="text-sm text-foreground">{note.content}</p>
                      <p className="text-xs text-muted-foreground mt-2">— {note.provider_name}</p>
                    </Card>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
