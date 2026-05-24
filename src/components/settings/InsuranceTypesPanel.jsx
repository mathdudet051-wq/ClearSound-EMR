import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Shield, Plus, Trash2, X } from 'lucide-react';

export default function InsuranceTypesPanel({ clinicSettingsId }) {
  const [newName, setNewName] = useState('');
  const [newPlan, setNewPlan] = useState('');
  const [adding, setAdding] = useState(false);
  const queryClient = useQueryClient();

  const { data: insurances = [] } = useQuery({
    queryKey: ['insurance-types'],
    queryFn: () => db.entities.InsuranceType.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.InsuranceType.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['insurance-types'] });
      setNewName('');
      setNewPlan('');
      setAdding(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.InsuranceType.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['insurance-types'] }),
  });

  const handleAdd = () => {
    if (!newName.trim()) return;
    createMutation.mutate({
      name: newName.trim(),
      plan_types: newPlan.trim() ? newPlan.split(',').map(s => s.trim()).filter(Boolean) : [],
      clinic_id: clinicSettingsId || '',
      active: true,
    });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Shield className="w-4 h-4" /> Accepted Insurance Types
          </CardTitle>
          {!adding && (
            <Button size="sm" className="h-8 gap-1 text-xs" onClick={() => setAdding(true)}>
              <Plus className="w-3.5 h-3.5" /> Add Insurance
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">Insurance providers your clinic accepts.</p>
      </CardHeader>
      <CardContent className="space-y-3">
        {adding && (
          <div className="p-4 bg-muted/30 rounded-xl border border-border space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Insurance Name <span className="text-destructive">*</span></Label>
                <Input className="mt-1 h-9" placeholder="e.g. Blue Cross" value={newName} onChange={e => setNewName(e.target.value)} autoFocus />
              </div>
              <div>
                <Label className="text-xs">Plan Types <span className="text-muted-foreground">(comma separated)</span></Label>
                <Input className="mt-1 h-9" placeholder="HMO, PPO, EPO" value={newPlan} onChange={e => setNewPlan(e.target.value)} />
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={handleAdd} disabled={!newName.trim() || createMutation.isPending}>
                {createMutation.isPending ? 'Adding…' : 'Add'}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => { setAdding(false); setNewName(''); setNewPlan(''); }}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {insurances.length === 0 && !adding ? (
          <div className="text-center py-6">
            <Shield className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
            <p className="text-sm text-muted-foreground">No insurance types added yet</p>
          </div>
        ) : (
          <div className="space-y-2">
            {insurances.map(ins => (
              <div key={ins.id} className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl">
                <Shield className="w-4 h-4 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">{ins.name}</p>
                  {ins.plan_types?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1">
                      {ins.plan_types.map(pt => (
                        <Badge key={pt} variant="outline" className="text-[10px] h-4 px-1.5">{pt}</Badge>
                      ))}
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground hover:text-destructive"
                  onClick={() => deleteMutation.mutate(ins.id)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}