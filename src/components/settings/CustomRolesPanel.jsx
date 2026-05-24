import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Shield, Plus, X, Save } from 'lucide-react';

import { useToast } from '@/components/ui/use-toast';

const BUILTIN_ROLES = [
  { id: 'admin', label: 'Admin', color: 'bg-purple-100 text-purple-700', desc: 'Full access — settings, team, all records' },
  { id: 'audiologist', label: 'Audiologist', color: 'bg-cyan-100 text-cyan-700', desc: 'Patients, notes, audiograms, appointments' },
  { id: 'front_desk', label: 'Front Desk', color: 'bg-emerald-100 text-emerald-700', desc: 'Scheduling, appointments, messages' },
  { id: 'billing', label: 'Billing', color: 'bg-amber-100 text-amber-700', desc: 'Billing & inventory records only' },
];

export default function CustomRolesPanel({ clinicSettingsId }) {
  const [customRoles, setCustomRoles] = useState([]);
  const [newRole, setNewRole] = useState('');
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!clinicSettingsId) return;
    db.entities.ClinicSettings.list().then(records => {
      const r = records.find(c => c.id === clinicSettingsId) || records[0];
      setCustomRoles(r?.custom_roles || []);
    });
  }, [clinicSettingsId]);

  const addRole = () => {
    const trimmed = newRole.trim();
    if (!trimmed || customRoles.includes(trimmed)) return;
    setCustomRoles(prev => [...prev, trimmed]);
    setNewRole('');
  };

  const removeRole = (role) => setCustomRoles(prev => prev.filter(r => r !== role));

  const handleSave = async () => {
    setSaving(true);
    if (clinicSettingsId) {
      await db.entities.ClinicSettings.update(clinicSettingsId, { custom_roles: customRoles });
    }
    setSaving(false);
    toast({ title: 'Custom roles saved!' });
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <Shield className="w-4 h-4" /> Staff Roles
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Built-in roles */}
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Built-in Roles</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {BUILTIN_ROLES.map(r => (
              <div key={r.id} className="flex items-start gap-2 p-3 rounded-lg bg-muted/30">
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${r.color} shrink-0`}>{r.label}</span>
                <p className="text-xs text-muted-foreground">{r.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Custom roles */}
        <div>
          <p className="text-xs font-medium text-muted-foreground mb-2">Custom Roles</p>
          {customRoles.length === 0 ? (
            <p className="text-xs text-muted-foreground italic">No custom roles yet.</p>
          ) : (
            <div className="flex flex-wrap gap-2 mb-2">
              {customRoles.map(role => (
                <Badge key={role} variant="outline" className="gap-1 pr-1 text-xs">
                  {role}
                  <button onClick={() => removeRole(role)} className="hover:text-destructive transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
          <div className="flex gap-2 mt-2">
            <Input
              value={newRole}
              onChange={e => setNewRole(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addRole()}
              placeholder="e.g. Receptionist, Technician…"
              className="h-9 flex-1"
            />
            <Button size="sm" variant="outline" onClick={addRole} disabled={!newRole.trim()}>
              <Plus className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        <Button size="sm" onClick={handleSave} disabled={saving || !clinicSettingsId} className="gap-1.5">
          <Save className="w-3.5 h-3.5" /> {saving ? 'Saving…' : 'Save Roles'}
        </Button>
      </CardContent>
    </Card>
  );
}