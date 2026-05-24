import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import TopBar from '../components/layout/TopBar';
import RoleGate from '../components/layout/RoleGate';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Plus, Search, DollarSign, Clock, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { format } from 'date-fns';
import InvoiceFormDialog from '../components/billing/InvoiceFormDialog';
import InvoiceDetailDialog from '../components/billing/InvoiceDetailDialog';

const STATUS_STYLES = {
  draft:     'bg-muted text-muted-foreground',
  sent:      'bg-blue-100 text-blue-700',
  paid:      'bg-emerald-100 text-emerald-700',
  overdue:   'bg-red-100 text-red-700',
  cancelled: 'bg-gray-100 text-gray-500',
};

export default function Billing() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const queryClient = useQueryClient();
  const { can } = useCurrentUser();

  const { data: invoices = [], isLoading } = useQuery({
    queryKey: ['invoices'],
    queryFn: () => db.entities.Invoice.list('-created_date', 200),
  });
  useRealtimeQuery('Invoice', 'invoices');

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.Invoice.create(data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ['invoices'] }); setShowForm(false); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => db.entities.Invoice.update(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['invoices'] }),
  });

  const filtered = invoices.filter(inv => {
    const matchSearch = !search || inv.patient_name?.toLowerCase().includes(search.toLowerCase()) || inv.invoice_number?.includes(search);
    const matchStatus = statusFilter === 'all' || inv.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const stats = {
    total: invoices.reduce((s, i) => s + (i.total || 0), 0),
    paid: invoices.filter(i => i.status === 'paid').reduce((s, i) => s + (i.total || 0), 0),
    outstanding: invoices.filter(i => ['sent', 'overdue'].includes(i.status)).reduce((s, i) => s + (i.total || 0), 0),
    overdue: invoices.filter(i => i.status === 'overdue').length,
  };

  const markPaid = (invoice) => {
    updateMutation.mutate({ id: invoice.id, data: { status: 'paid', paid_date: format(new Date(), 'yyyy-MM-dd') } });
  };

  return (
    <RoleGate allow={true}>
      <TopBar title="Billing & Invoices" subtitle={`${invoices.length} invoices`} />
      <div className="flex-1 p-6 overflow-auto">
        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {[
            { label: 'Total Invoiced', value: `$${stats.total.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: FileText, color: 'text-primary' },
            { label: 'Paid', value: `$${stats.paid.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: CheckCircle2, color: 'text-emerald-600' },
            { label: 'Outstanding', value: `$${stats.outstanding.toLocaleString('en-US', { minimumFractionDigits: 2 })}`, icon: Clock, color: 'text-amber-600' },
            { label: 'Overdue', value: stats.overdue, icon: AlertCircle, color: 'text-destructive' },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-card border border-border rounded-xl p-4 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                <Icon className={`w-5 h-5 ${color}`} />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className="text-lg font-bold text-foreground">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search by patient or invoice #..." className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex gap-1">
            {['all', 'draft', 'sent', 'paid', 'overdue', 'cancelled'].map(s => (
              <button key={s} onClick={() => setStatusFilter(s)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors ${statusFilter === s ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'}`}>
                {s}
              </button>
            ))}
          </div>
          {can.editPatients && (
            <Button size="sm" onClick={() => setShowForm(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" /> New Invoice
            </Button>
          )}
        </div>

        {/* Table */}
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="p-12 flex justify-center"><div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" /></div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              <DollarSign className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p className="font-medium">No invoices found</p>
            </div>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  {['Invoice #', 'Patient', 'Date', 'Appointment', 'Total', 'Due Date', 'Status', ''].map(h => (
                    <th key={h} className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-4 py-3">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map(inv => (
                  <tr key={inv.id} className="hover:bg-muted/20 transition-colors cursor-pointer" onClick={() => setSelectedInvoice(inv)}>
                    <td className="px-4 py-3 text-sm font-mono text-foreground">{inv.invoice_number || `INV-${inv.id?.slice(-6).toUpperCase()}`}</td>
                    <td className="px-4 py-3 text-sm font-medium text-foreground">{inv.patient_name}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{inv.created_date ? format(new Date(inv.created_date), 'MMM d, yyyy') : '—'}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground capitalize">{inv.appointment_type?.replace(/_/g, ' ') || '—'}</td>
                    <td className="px-4 py-3 text-sm font-semibold text-foreground">${(inv.total || 0).toFixed(2)}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">{inv.due_date ? format(new Date(inv.due_date), 'MMM d, yyyy') : '—'}</td>
                    <td className="px-4 py-3">
                      <Badge className={STATUS_STYLES[inv.status] || STATUS_STYLES.draft}>{inv.status}</Badge>
                    </td>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      {inv.status !== 'paid' && inv.status !== 'cancelled' && can.editPatients && (
                        <Button size="sm" variant="outline" className="h-7 text-xs text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                          onClick={() => markPaid(inv)}>
                          Mark Paid
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showForm && (
        <InvoiceFormDialog
          open={showForm}
          onClose={() => setShowForm(false)}
          onSave={(data) => createMutation.mutate(data)}
          isSaving={createMutation.isPending}
        />
      )}
      {selectedInvoice && (
        <InvoiceDetailDialog
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
          onMarkPaid={() => { markPaid(selectedInvoice); setSelectedInvoice(null); }}
          onStatusChange={(status) => { updateMutation.mutate({ id: selectedInvoice.id, data: { status } }); setSelectedInvoice(null); }}
          canEdit={can.editPatients}
        />
      )}
    </RoleGate>
  );
}