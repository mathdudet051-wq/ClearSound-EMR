import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

import { Plus, Trash2 } from 'lucide-react';
import { format, addDays } from 'date-fns';

const TAX_RATE = 0;

export default function InvoiceFormDialog({ open, onClose, onSave, isSaving }) {
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [form, setForm] = useState({
    patient_id: '', patient_name: '', appointment_id: '', appointment_type: '',
    appointment_date: '', provider_name: '', due_date: format(addDays(new Date(), 30), 'yyyy-MM-dd'),
    notes: '', status: 'draft', payment_method: '',
    line_items: [{ description: '', quantity: 1, unit_price: 0 }],
  });

  useEffect(() => {
    db.entities.Patient.list('first_name', 200).then(setPatients).catch(() => {});
  }, []);

  useEffect(() => {
    if (form.patient_id) {
      db.entities.Appointment.filter({ patient_id: form.patient_id }, '-date_time', 20)
        .then(setAppointments).catch(() => {});
    }
  }, [form.patient_id]);

  const set = (field, val) => setForm(p => ({ ...p, [field]: val }));

  const selectPatient = (id) => {
    const p = patients.find(x => x.id === id);
    set('patient_id', id);
    set('patient_name', p ? `${p.first_name} ${p.last_name}` : '');
    setAppointments([]);
    set('appointment_id', '');
  };

  const selectAppointment = (id) => {
    const apt = appointments.find(x => x.id === id);
    set('appointment_id', id);
    if (apt) {
      set('appointment_type', apt.type || '');
      set('appointment_date', apt.date_time || '');
      set('provider_name', apt.provider_name || '');
    }
  };

  const updateItem = (i, field, val) => {
    const items = [...form.line_items];
    items[i] = { ...items[i], [field]: field === 'description' ? val : parseFloat(val) || 0 };
    set('line_items', items);
  };

  const addItem = () => set('line_items', [...form.line_items, { description: '', quantity: 1, unit_price: 0 }]);
  const removeItem = (i) => set('line_items', form.line_items.filter((_, idx) => idx !== i));

  const subtotal = form.line_items.reduce((s, item) => s + (item.quantity * item.unit_price), 0);
  const tax = subtotal * TAX_RATE;
  const total = subtotal + tax;

  const invNum = `INV-${Date.now().toString().slice(-8)}`;

  const handleSave = () => {
    if (!form.patient_id || !form.patient_name) return;
    onSave({ ...form, subtotal, tax, total, invoice_number: invNum });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>New Invoice</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          {/* Patient */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs">Patient *</Label>
              <Select value={form.patient_id} onValueChange={selectPatient}>
                <SelectTrigger><SelectValue placeholder="Select patient" /></SelectTrigger>
                <SelectContent>
                  {patients.map(p => <SelectItem key={p.id} value={p.id}>{p.first_name} {p.last_name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Linked Appointment</Label>
              <Select value={form.appointment_id} onValueChange={selectAppointment} disabled={!form.patient_id}>
                <SelectTrigger><SelectValue placeholder="Select appointment" /></SelectTrigger>
                <SelectContent>
                  {appointments.map(a => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.date_time ? format(new Date(a.date_time), 'MMM d, yyyy h:mm a') : 'Unknown'} — {a.type?.replace(/_/g, ' ')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-xs">Due Date</Label>
              <Input type="date" value={form.due_date} onChange={e => set('due_date', e.target.value)} />
            </div>
            <div>
              <Label className="text-xs">Status</Label>
              <Select value={form.status} onValueChange={v => set('status', v)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Line Items */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <Label className="text-xs">Line Items</Label>
              <Button type="button" size="sm" variant="outline" className="h-7 text-xs" onClick={addItem}>
                <Plus className="w-3 h-3 mr-1" /> Add Line
              </Button>
            </div>
            <div className="space-y-2">
              {form.line_items.map((item, i) => (
                <div key={i} className="grid grid-cols-12 gap-2 items-center">
                  <div className="col-span-6">
                    <Input placeholder="Description" value={item.description} onChange={e => updateItem(i, 'description', e.target.value)} className="text-sm" />
                  </div>
                  <div className="col-span-2">
                    <Input type="number" placeholder="Qty" value={item.quantity} onChange={e => updateItem(i, 'quantity', e.target.value)} className="text-sm" />
                  </div>
                  <div className="col-span-3">
                    <Input type="number" placeholder="Price $" value={item.unit_price} onChange={e => updateItem(i, 'unit_price', e.target.value)} className="text-sm" />
                  </div>
                  <div className="col-span-1 flex justify-end">
                    {form.line_items.length > 1 && (
                      <button onClick={() => removeItem(i)} className="text-muted-foreground hover:text-destructive">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="border-t border-border pt-3 flex flex-col items-end gap-1 text-sm">
            <div className="flex gap-8 text-muted-foreground"><span>Subtotal</span><span>${subtotal.toFixed(2)}</span></div>
            <div className="flex gap-8 font-bold text-foreground text-base"><span>Total</span><span>${total.toFixed(2)}</span></div>
          </div>

          <div>
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2} placeholder="Payment instructions, notes..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={isSaving || !form.patient_id}>
            {isSaving ? 'Saving...' : 'Create Invoice'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}