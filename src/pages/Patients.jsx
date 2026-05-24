import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import TopBar from '../components/layout/TopBar';
import PatientFormDialog from '../components/patients/PatientFormDialog';
import RoleGate from '../components/layout/RoleGate';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, Plus, Filter, Phone, Mail } from 'lucide-react';
import DeletePatientButton from '../components/patients/DeletePatientButton';
import PatientQuickView from '../components/patients/PatientQuickView';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';

const statusColors = {
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  inactive: 'bg-muted text-muted-foreground border-border',
  new: 'bg-blue-50 text-blue-700 border-blue-200',
};

export default function Patients() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [quickViewPatient, setQuickViewPatient] = useState(null);
  const queryClient = useQueryClient();
  const { can } = useCurrentUser();

  const urlParams = new URLSearchParams(window.location.search);
  React.useEffect(() => {
    if (urlParams.get('new') === 'true') setShowForm(true);
  }, []);

  const { data: patients = [], isLoading } = useQuery({
    queryKey: ['patients'],
    queryFn: () => db.entities.Patient.list('-created_date', 200),
  });

  useRealtimeQuery('Patient', 'patients');

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.Patient.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      setShowForm(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.Patient.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['patients'] }),
  });

  const filtered = patients.filter(p => {
    const matchSearch = !search || 
      `${p.first_name} ${p.last_name}`.toLowerCase().includes(search.toLowerCase()) ||
      p.phone?.includes(search) || p.email?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === 'all' || p.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <RoleGate allow={can.viewPatients}>
      <TopBar title="Patients" subtitle={`${patients.length} total patients`} />
      <div className="flex-1 p-6 overflow-auto">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3 flex-1 w-full sm:w-auto">
            <div className="relative flex-1 sm:max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search patients..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-9 h-9 text-sm"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-32 h-9">
                <Filter className="w-3.5 h-3.5 mr-1.5 text-muted-foreground" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => setShowForm(true)} size="sm" className="h-9">
            <Plus className="w-4 h-4 mr-1.5" /> New Patient
          </Button>
        </div>

        {/* Patient Table */}
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Patient</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3 hidden md:table-cell">Contact</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3 hidden lg:table-cell">Insurance</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3 hidden lg:table-cell">Hearing Loss</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">Status</th>
                  <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3 hidden md:table-cell">Last Visit</th>
                  <th className="px-4 py-3 w-10"></th>
                  </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {isLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <tr key={i}><td colSpan={6} className="px-4 py-4"><div className="h-10 bg-muted animate-pulse rounded" /></td></tr>
                  ))
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={6} className="text-center text-sm text-muted-foreground py-12">No patients found</td></tr>
                ) : (
                  filtered.map(p => {
                    const initials = `${(p.first_name?.[0] || '')}${(p.last_name?.[0] || '')}`.toUpperCase();
                    return (
                      <tr key={p.id} className="hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setQuickViewPatient(p)}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Avatar className="h-9 w-9">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">{initials}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium text-foreground">{p.first_name} {p.last_name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {p.date_of_birth ? format(new Date(p.date_of_birth), 'MMM d, yyyy') : 'No DOB'}
                                {p.gender ? ` • ${p.gender}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <div className="space-y-0.5">
                            {p.phone && <p className="text-xs text-muted-foreground flex items-center gap-1"><Phone className="w-3 h-3" />{p.phone}</p>}
                            {p.email && <p className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="w-3 h-3" />{p.email}</p>}
                          </div>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <p className="text-xs text-muted-foreground">{p.insurance_provider || '—'}</p>
                        </td>
                        <td className="px-4 py-3 hidden lg:table-cell">
                          <p className="text-xs text-muted-foreground capitalize">{p.hearing_loss_type?.replace('_', ' ') || '—'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant="outline" className={`text-[10px] ${statusColors[p.status] || ''}`}>{p.status}</Badge>
                        </td>
                        <td className="px-4 py-3 hidden md:table-cell">
                          <p className="text-xs text-muted-foreground">
                            {p.last_visit_date ? format(new Date(p.last_visit_date), 'MMM d, yyyy') : '—'}
                          </p>
                        </td>
                        {can.editPatients && (
                          <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                            <DeletePatientButton
                              onDelete={() => deleteMutation.mutate(p.id)}
                              isDeleting={deleteMutation.isPending}
                              size="sm"
                              className="h-7 text-xs px-2"
                            />
                          </td>
                        )}
                        </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <PatientFormDialog
        open={showForm}
        onClose={() => setShowForm(false)}
        onSave={(data) => createMutation.mutate(data)}
        isSaving={createMutation.isPending}
      />

      <PatientQuickView
        patient={quickViewPatient}
        open={!!quickViewPatient}
        onClose={() => setQuickViewPatient(null)}
      />
    </RoleGate>
  );
}