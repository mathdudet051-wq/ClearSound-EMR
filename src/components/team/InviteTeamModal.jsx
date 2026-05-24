import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

import { Mail, CheckCircle2 } from 'lucide-react';

const BUILTIN_ROLES = [
  { id: 'admin',       label: 'Admin',       desc: 'Full access to all features & settings',    color: 'border-purple-400 bg-purple-500/10 text-purple-300', authRole: 'admin'  },
  { id: 'audiologist', label: 'Audiologist',  desc: 'Patient care, notes & audiograms',          color: 'border-cyan-400 bg-cyan-500/10 text-cyan-300',       authRole: 'audiologist' },
  { id: 'front_desk',  label: 'Front Desk',   desc: 'Scheduling, appointments & messages',       color: 'border-emerald-400 bg-emerald-500/10 text-emerald-300', authRole: 'front_desk' },
  { id: 'billing',     label: 'Billing',      desc: 'Billing records & insurance info',          color: 'border-amber-400 bg-amber-500/10 text-amber-300',    authRole: 'billing' },
];

export default function InviteTeamModal({ open, onClose }) {
  const [email, setEmail] = useState('');
  const [selectedRole, setSelectedRole] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');
  const [customRoles, setCustomRoles] = useState([]);

  useEffect(() => {
    if (!open) return;
    db.entities.ClinicSettings.list().then(records => {
      const clinic = records[0];
      setCustomRoles(clinic?.custom_roles || []);
    }).catch(() => {});
  }, [open]);

  const allRoles = [
    ...BUILTIN_ROLES,
    ...customRoles.map(r => ({
      id: r, label: r, desc: 'Custom clinic role', color: 'border-slate-400 bg-slate-500/10 text-slate-300', authRole: r,
    })),
  ];

  const handleInvite = async () => {
    if (!email || !selectedRole) { setError('Please enter an email and select a role.'); return; }
    setError('');
    setLoading(true);
    const role = allRoles.find(r => r.id === selectedRole);
    await db.users.inviteUser(email, role?.authRole || 'user');
    setLoading(false);
    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      setEmail('');
      setSelectedRole('');
      onClose();
    }, 2000);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden border-border">
        <div className="bg-sidebar p-6 border-b border-sidebar-border">
          <DialogHeader>
            <DialogTitle className="text-sidebar-primary-foreground text-base font-semibold">Invite to your team</DialogTitle>
            <p className="text-xs text-sidebar-foreground/60 mt-1">They'll receive an email to join ClearSound EMR</p>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-5">
          {success ? (
            <div className="flex flex-col items-center justify-center py-8 gap-3">
              <div className="w-14 h-14 rounded-full bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 className="w-7 h-7 text-emerald-600" />
              </div>
              <p className="text-sm font-semibold text-foreground">Invitation sent!</p>
              <p className="text-xs text-muted-foreground">{email} will get an invite to join.</p>
            </div>
          ) : (
            <>
              <div>
                <Label className="text-xs font-medium mb-1.5 block">Email address</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input type="email" placeholder="colleague@clinic.com" value={email} onChange={e => setEmail(e.target.value)} className="pl-9 h-10" />
                </div>
              </div>

              <div>
                <Label className="text-xs font-medium mb-2 block">Select their role</Label>
                <div className="grid grid-cols-2 gap-2">
                  {allRoles.map(role => (
                    <button
                      key={role.id}
                      onClick={() => setSelectedRole(role.id)}
                      className={`p-3 rounded-xl border-2 text-left transition-all ${
                        selectedRole === role.id ? role.color : 'border-border bg-muted/30 hover:bg-muted/60'
                      }`}
                    >
                      <p className="text-xs font-semibold">{role.label}</p>
                      <p className={`text-[10px] mt-0.5 ${selectedRole === role.id ? 'opacity-80' : 'text-muted-foreground'}`}>{role.desc}</p>
                    </button>
                  ))}
                </div>

                {/* Role permissions summary */}
                {selectedRole && (
                  <div className="mt-3 p-3 rounded-lg bg-muted/40 text-xs text-muted-foreground space-y-1">
                    <p className="font-semibold text-foreground mb-1">Access for {allRoles.find(r => r.id === selectedRole)?.label}:</p>
                    {selectedRole === 'admin' && <p>✓ Full access to all pages, settings, and team management</p>}
                    {selectedRole === 'audiologist' && <>
                      <p>✓ Patients, appointments, notes, audiograms, messages</p>
                      <p>✗ Settings, team management, billing</p>
                    </>}
                    {selectedRole === 'front_desk' && <>
                      <p>✓ Patients (view), appointments, messages</p>
                      <p>✗ Clinical notes, audiograms, settings, billing</p>
                    </>}
                    {selectedRole === 'billing' && <>
                      <p>✓ Patients (view), inventory/billing records</p>
                      <p>✗ Clinical notes, audiograms, messages, settings</p>
                    </>}
                    {customRoles.includes(selectedRole) && <p>✓ Custom role — same access as standard staff</p>}
                  </div>
                )}
              </div>

              {error && <p className="text-xs text-destructive">{error}</p>}

              <div className="flex gap-2 pt-1">
                <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
                <Button className="flex-1 bg-primary hover:bg-primary/90" onClick={handleInvite} disabled={loading}>
                  {loading ? 'Sending…' : 'Send Invite'}
                </Button>
              </div>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}