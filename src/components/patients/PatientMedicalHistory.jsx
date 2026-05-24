import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ClipboardList, Plus, Pencil, Trash2, AlertTriangle, HeartPulse, Scissors } from 'lucide-react';

const SEVERITY_COLORS = {
  mild: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  moderate: 'bg-orange-50 text-orange-700 border-orange-200',
  severe: 'bg-red-50 text-red-700 border-red-200',
};

function SectionBlock({ title, icon: IconComponent, color, children, onAdd }) {
  const Icon = IconComponent;
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${color}`} />
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
        </div>
        <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={onAdd}>
          <Plus className="w-3 h-3" /> Add
        </Button>
      </div>
      {children}
    </div>
  );
}

// ── Surgery Dialog ──────────────────────────────────────────────
function SurgeryDialog({ open, onClose, onSave, initial }) {
  const [form, setForm] = useState(initial || { name: '', year: '', notes: '' });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{initial ? 'Edit' : 'Add'} Surgery</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div><Label className="text-xs">Procedure Name</Label><Input value={form.name} onChange={e => set('name', e.target.value)} placeholder="e.g. Tympanoplasty" /></div>
          <div><Label className="text-xs">Year</Label><Input value={form.year} onChange={e => set('year', e.target.value)} placeholder="e.g. 2018" /></div>
          <div><Label className="text-xs">Notes</Label><Textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} placeholder="Additional details..." /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave(form)} disabled={!form.name}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Allergy Dialog ──────────────────────────────────────────────
function AllergyDialog({ open, onClose, onSave, initial }) {
  const [form, setForm] = useState(initial || { allergen: '', reaction: '', severity: 'mild' });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{initial ? 'Edit' : 'Add'} Allergy</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div><Label className="text-xs">Allergen</Label><Input value={form.allergen} onChange={e => set('allergen', e.target.value)} placeholder="e.g. Penicillin, Latex" /></div>
          <div><Label className="text-xs">Reaction</Label><Input value={form.reaction} onChange={e => set('reaction', e.target.value)} placeholder="e.g. Hives, Anaphylaxis" /></div>
          <div>
            <Label className="text-xs">Severity</Label>
            <Select value={form.severity} onValueChange={v => set('severity', v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="mild">Mild</SelectItem>
                <SelectItem value="moderate">Moderate</SelectItem>
                <SelectItem value="severe">Severe</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave(form)} disabled={!form.allergen}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Condition Dialog ────────────────────────────────────────────
function ConditionDialog({ open, onClose, onSave, initial }) {
  const [form, setForm] = useState(initial || { condition: '', diagnosed_year: '', notes: '' });
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>{initial ? 'Edit' : 'Add'} Chronic Condition</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2">
          <div><Label className="text-xs">Condition</Label><Input value={form.condition} onChange={e => set('condition', e.target.value)} placeholder="e.g. Type 2 Diabetes, Hypertension" /></div>
          <div><Label className="text-xs">Year Diagnosed</Label><Input value={form.diagnosed_year} onChange={e => set('diagnosed_year', e.target.value)} placeholder="e.g. 2015" /></div>
          <div><Label className="text-xs">Notes</Label><Textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={3} placeholder="Management or additional details..." /></div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave(form)} disabled={!form.condition}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Main Component ──────────────────────────────────────────────
export default function PatientMedicalHistory({ patientId }) {
  const queryClient = useQueryClient();
  const [dialog, setDialog] = useState(null); // { type, editIndex }

  const { data: records = [], isLoading } = useQuery({
    queryKey: ['medical-history', patientId],
    queryFn: () => db.entities.MedicalHistory.filter({ patient_id: patientId }),
    enabled: !!patientId,
  });

  const history = records[0];

  const saveMutation = useMutation({
    mutationFn: (data) =>
      history
        ? db.entities.MedicalHistory.update(history.id, data)
        : db.entities.MedicalHistory.create({ patient_id: patientId, ...data }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['medical-history', patientId] });
      setDialog(null);
    },
  });

  const getSection = (key) => history?.[key] || [];

  const saveItem = async (sectionKey, item) => {
    const current = getSection(sectionKey);
    let updated;
    if (dialog?.editIndex !== undefined) {
      updated = current.map((x, i) => (i === dialog.editIndex ? item : x));
    } else {
      updated = [...current, item];
    }
    saveMutation.mutate({ [sectionKey]: updated });
  };

  const deleteItem = (sectionKey, index) => {
    const updated = getSection(sectionKey).filter((_, i) => i !== index);
    saveMutation.mutate({ [sectionKey]: updated });
  };

  if (isLoading) return null;

  const surgeries = getSection('surgeries');
  const allergies = getSection('allergies');
  const conditions = getSection('chronic_conditions');

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <ClipboardList className="w-4 h-4" /> Medical History
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">

        {/* Surgeries */}
        <SectionBlock title="Previous Surgeries" icon={Scissors} color="text-blue-500" onAdd={() => setDialog({ type: 'surgery' })}>
          {surgeries.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">None recorded</p>
          ) : (
            <div className="space-y-2">
              {surgeries.map((s, i) => (
                <div key={i} className="flex items-start justify-between bg-muted/30 rounded-lg px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">{s.name}</p>
                    {s.year && <p className="text-xs text-muted-foreground">{s.year}</p>}
                    {s.notes && <p className="text-xs text-muted-foreground mt-0.5 italic">{s.notes}</p>}
                  </div>
                  <div className="flex gap-1 ml-2 shrink-0">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setDialog({ type: 'surgery', editIndex: i, initial: s })}><Pencil className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteItem('surgeries', i)}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionBlock>

        {/* Allergies */}
        <SectionBlock title="Allergies" icon={AlertTriangle} color="text-orange-500" onAdd={() => setDialog({ type: 'allergy' })}>
          {allergies.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">None recorded</p>
          ) : (
            <div className="space-y-2">
              {allergies.map((a, i) => (
                <div key={i} className="flex items-start justify-between bg-muted/30 rounded-lg px-3 py-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium">{a.allergen}</p>
                      {a.severity && <Badge variant="outline" className={`text-[10px] ${SEVERITY_COLORS[a.severity]}`}>{a.severity}</Badge>}
                    </div>
                    {a.reaction && <p className="text-xs text-muted-foreground mt-0.5">Reaction: {a.reaction}</p>}
                  </div>
                  <div className="flex gap-1 ml-2 shrink-0">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setDialog({ type: 'allergy', editIndex: i, initial: a })}><Pencil className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteItem('allergies', i)}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionBlock>

        {/* Chronic Conditions */}
        <SectionBlock title="Chronic Conditions" icon={HeartPulse} color="text-rose-500" onAdd={() => setDialog({ type: 'condition' })}>
          {conditions.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">None recorded</p>
          ) : (
            <div className="space-y-2">
              {conditions.map((c, i) => (
                <div key={i} className="flex items-start justify-between bg-muted/30 rounded-lg px-3 py-2">
                  <div>
                    <p className="text-sm font-medium">{c.condition}</p>
                    {c.diagnosed_year && <p className="text-xs text-muted-foreground">Diagnosed: {c.diagnosed_year}</p>}
                    {c.notes && <p className="text-xs text-muted-foreground mt-0.5 italic">{c.notes}</p>}
                  </div>
                  <div className="flex gap-1 ml-2 shrink-0">
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setDialog({ type: 'condition', editIndex: i, initial: c })}><Pencil className="w-3 h-3" /></Button>
                    <Button variant="ghost" size="icon" className="h-6 w-6 text-destructive" onClick={() => deleteItem('chronic_conditions', i)}><Trash2 className="w-3 h-3" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </SectionBlock>
      </CardContent>

      {/* Dialogs */}
      <SurgeryDialog
        open={dialog?.type === 'surgery'}
        onClose={() => setDialog(null)}
        onSave={(item) => saveItem('surgeries', item)}
        initial={dialog?.initial}
      />
      <AllergyDialog
        open={dialog?.type === 'allergy'}
        onClose={() => setDialog(null)}
        onSave={(item) => saveItem('allergies', item)}
        initial={dialog?.initial}
      />
      <ConditionDialog
        open={dialog?.type === 'condition'}
        onClose={() => setDialog(null)}
        onSave={(item) => saveItem('chronic_conditions', item)}
        initial={dialog?.initial}
      />
    </Card>
  );
}