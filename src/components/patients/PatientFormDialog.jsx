import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useQuery } from '@tanstack/react-query';

const HEARING_LOSS_TYPES = ['unknown', 'sensorineural', 'conductive', 'mixed', 'none', 'other'];

const emptyForm = {
  first_name: '', last_name: '', date_of_birth: '', gender: 'male',
  phone: '', email: '', address: '', insurance_provider: '', insurance_id: '',
  emergency_contact_name: '', emergency_contact_phone: '',
  hearing_loss_type: 'unknown', hearing_loss_other: '', status: 'new', notes: ''
};

export default function PatientFormDialog({ open, onClose, onSave, patient, isSaving }) {
  const [form, setForm] = useState(patient || emptyForm);

  const { data: insuranceTypes = [] } = useQuery({
    queryKey: ['insurance-types'],
    queryFn: () => db.entities.InsuranceType.list(),
  });

  const set = (field, value) => setForm(prev => ({ ...prev, [field]: value }));

  const handleSaveWithOther = () => {
    if (!form.first_name || !form.last_name) return;
    const saveData = { ...form };
    if (form.hearing_loss_type === 'other' && form.hearing_loss_other) {
      saveData.hearing_loss_type = form.hearing_loss_other;
    }
    delete saveData.hearing_loss_other;
    onSave(saveData);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{patient ? 'Edit Patient' : 'New Patient'}</DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-4">
          <div>
            <Label className="text-xs">First Name *</Label>
            <Input value={form.first_name} onChange={e => set('first_name', e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Last Name *</Label>
            <Input value={form.last_name} onChange={e => set('last_name', e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Date of Birth</Label>
            <Input type="date" value={form.date_of_birth} onChange={e => set('date_of_birth', e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Gender</Label>
            <Select value={form.gender} onValueChange={v => set('gender', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="male">Male</SelectItem>
                <SelectItem value="female">Female</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs">Phone</Label>
            <Input value={form.phone} onChange={e => set('phone', e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Email</Label>
            <Input value={form.email} onChange={e => set('email', e.target.value)} />
          </div>
          <div className="col-span-2">
            <Label className="text-xs">Address</Label>
            <Input value={form.address} onChange={e => set('address', e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Insurance Provider</Label>
            {insuranceTypes.length > 0 ? (
              <Select value={form.insurance_provider} onValueChange={v => set('insurance_provider', v)}>
                <SelectTrigger><SelectValue placeholder="Select insurance…" /></SelectTrigger>
                <SelectContent>
                  {insuranceTypes.map(ins => (
                    <SelectItem key={ins.id} value={ins.name}>{ins.name}</SelectItem>
                  ))}
                  <SelectItem value="__other__">Other / Not Listed</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <Input value={form.insurance_provider} onChange={e => set('insurance_provider', e.target.value)} placeholder="e.g. Blue Cross" />
            )}
            {form.insurance_provider === '__other__' && (
              <Input className="mt-2" placeholder="Enter insurance provider name" onChange={e => set('insurance_provider', e.target.value)} />
            )}
          </div>
          <div>
            <Label className="text-xs">Insurance ID</Label>
            <Input value={form.insurance_id} onChange={e => set('insurance_id', e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Emergency Contact</Label>
            <Input value={form.emergency_contact_name} onChange={e => set('emergency_contact_name', e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Emergency Phone</Label>
            <Input value={form.emergency_contact_phone} onChange={e => set('emergency_contact_phone', e.target.value)} />
          </div>
          <div>
            <Label className="text-xs">Hearing Loss Type</Label>
            <Select value={HEARING_LOSS_TYPES.includes(form.hearing_loss_type) ? form.hearing_loss_type : 'other'} onValueChange={v => set('hearing_loss_type', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="unknown">Unknown</SelectItem>
                <SelectItem value="sensorineural">Sensorineural</SelectItem>
                <SelectItem value="conductive">Conductive</SelectItem>
                <SelectItem value="mixed">Mixed</SelectItem>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="other">Other…</SelectItem>
              </SelectContent>
            </Select>
            {form.hearing_loss_type === 'other' && (
              <Input
                className="mt-2"
                placeholder="Describe hearing loss type"
                value={form.hearing_loss_other || ''}
                onChange={e => set('hearing_loss_other', e.target.value)}
              />
            )}
          </div>

          <div className="col-span-2">
            <Label className="text-xs">Notes</Label>
            <Textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSaveWithOther} disabled={isSaving}>
            {isSaving ? 'Saving...' : patient ? 'Update Patient' : 'Add Patient'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}