import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shield, AlertTriangle } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/api/client';

const ROLES = [
  { id: 'admin',       label: 'Admin',       desc: 'Full access — settings, team, all records', color: 'border-purple-400 bg-purple-50 text-purple-700' },
  { id: 'audiologist', label: 'Audiologist',  desc: 'Patients, notes, audiograms, appointments',  color: 'border-cyan-400 bg-cyan-50 text-cyan-700' },
  { id: 'front_desk',  label: 'Front Desk',   desc: 'Scheduling, appointments & messages',         color: 'border-emerald-400 bg-emerald-50 text-emerald-700' },
  { id: 'billing',     label: 'Billing',      desc: 'Billing & insurance records only',            color: 'border-amber-400 bg-amber-50 text-amber-700' },
  { id: 'patient',     label: 'Patient',      desc: 'Patient portal access only',                  color: 'border-slate-400 bg-slate-50 text-slate-700' },
];

export default function ChangeRoleModal({ open, onClose, targetUser, onSuccess, isSelf = false }) {
  const [selectedRole, setSelectedRole] = useState(targetUser?.role || '');
  const [newAdminId, setNewAdminId] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const queryClient = useQueryClient();

  const needsAdminTransfer = isSelf && targetUser?.role === 'admin' && selectedRole !== 'admin';

  const { data: allUsers = [] } = useQuery({
    queryKey: ['team-users'],
    queryFn: () => api.entities.User.list(),
    enabled: needsAdminTransfer,
  });
  const otherStaff = allUsers.filter(u => u.id !== targetUser?.id && ['admin', 'audiologist', 'front_desk', 'billing'].includes(u.role));

  const handleSave = async () => {
    if (!selectedRole || selectedRole === targetUser?.role) { onClose(); return; }
    setError('');
    setSaving(true);
    try {
      if (needsAdminTransfer && newAdminId) {
        await api.auth.updateUserRole(newAdminId, 'admin');
      }
      await api.auth.updateUserRole(targetUser.id, selectedRole);
      queryClient.invalidateQueries({ queryKey: ['team-users'] });
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to update role');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-sm font-semibold">
            <Shield className="w-4 h-4" /> Change Role
          </DialogTitle>
          <p className="text-xs text-muted-foreground">
            Updating role for <span className="font-medium text-foreground">{targetUser?.full_name || targetUser?.email}</span>
          </p>
        </DialogHeader>

        <div className="space-y-2 py-2">
          {ROLES.map(role => (
            <button key={role.id} onClick={() => setSelectedRole(role.id)}
              className={`w-full p-3 rounded-xl border-2 text-left transition-all ${selectedRole === role.id ? role.color : 'border-border hover:bg-muted/40'}`}
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-semibold">{role.label}</p>
                {targetUser?.role === role.id && <Badge variant="outline" className="text-[10px]">Current</Badge>}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">{role.desc}</p>
            </button>
          ))}
        </div>

        {needsAdminTransfer && (
          <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-3 space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 font-medium">You are stepping down as Admin. Assign a new Admin first.</p>
            </div>
            <select value={newAdminId} onChange={e => setNewAdminId(e.target.value)}
              className="w-full rounded-lg border border-amber-300 bg-white text-sm px-3 py-2 focus:outline-none focus:border-amber-500">
              <option value="">— Select new Admin —</option>
              {otherStaff.map(u => <option key={u.id} value={u.id}>{u.full_name || u.email}</option>)}
            </select>
          </div>
        )}

        {error && <p className="text-xs text-destructive">{error}</p>}

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave}
            disabled={saving || !selectedRole || selectedRole === targetUser?.role || (needsAdminTransfer && !newAdminId)}>
            {saving ? 'Saving…' : 'Update Role'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
