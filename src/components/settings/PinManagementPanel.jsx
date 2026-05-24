import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { KeyRound, Check, Eye, EyeOff, ShieldCheck, AlertCircle } from 'lucide-react';

import { hashPin } from '@/lib/pinUtils';
import { useToast } from '@/components/ui/use-toast';

export default function PinManagementPanel({ currentUser }) {
  const [staffList, setStaffList] = useState([]);
  const [existingPins, setExistingPins] = useState({});
  const [pinInputs, setPinInputs] = useState({});
  const [showPin, setShowPin] = useState({});
  const [saving, setSaving] = useState({});
  const [adminPinRequired, setAdminPinRequired] = useState(false);
  const [clinicSettingsId, setClinicSettingsId] = useState(null);
  const { toast } = useToast();

  const isAdmin = currentUser?.role === 'admin';

  useEffect(() => {
    db.entities.User.list().then(users => {
      setStaffList(users.filter(u => u.role !== 'patient'));
    });
    db.entities.StaffPin.list().then(pins => {
      const map = {};
      pins.forEach(p => { map[p.user_email] = p; });
      setExistingPins(map);
    });
    db.entities.ClinicSettings.list().then(records => {
      if (records[0]) {
        setClinicSettingsId(records[0].id);
        setAdminPinRequired(records[0].admin_pin_required === true);
      }
    });
  }, []);

  const handleAdminPinToggle = async (val) => {
    setAdminPinRequired(val);
    if (clinicSettingsId) {
      await db.entities.ClinicSettings.update(clinicSettingsId, { admin_pin_required: val });
      toast({ title: val ? 'PIN required for admins.' : 'Admins skip PIN lock.' });
    }
  };

  const handleSetPin = async (email) => {
    const pin = pinInputs[email] || '';
    if (!/^\d{4}$/.test(pin)) {
      toast({ title: 'PIN must be exactly 4 digits.', variant: 'destructive' });
      return;
    }
    setSaving(prev => ({ ...prev, [email]: true }));
    const hashed = await hashPin(pin);
    const existing = existingPins[email];
    let record;
    if (existing) {
      record = await db.entities.StaffPin.update(existing.id, { pin_hash: hashed, set_by: currentUser.email });
    } else {
      record = await db.entities.StaffPin.create({ user_email: email, pin_hash: hashed, set_by: currentUser.email });
    }
    setExistingPins(prev => ({ ...prev, [email]: record }));
    setPinInputs(prev => ({ ...prev, [email]: '' }));
    setSaving(prev => ({ ...prev, [email]: false }));
    toast({ title: `PIN set for ${email}` });
  };

  if (!isAdmin) {
    return (
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <KeyRound className="w-4 h-4" /> PIN Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <AlertCircle className="w-4 h-4" />
            Only admins can manage staff PINs.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-semibold flex items-center gap-2">
          <KeyRound className="w-4 h-4" /> PIN Management
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Set a 4-digit PIN for staff members. They'll need to enter it when opening the staff app (session lasts 8 hours).
        </p>

        {/* Admin PIN toggle */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border">
          <div>
            <p className="text-sm font-medium">Require PIN for Admins</p>
            <p className="text-xs text-muted-foreground">By default admins skip the PIN screen</p>
          </div>
          <Switch checked={adminPinRequired} onCheckedChange={handleAdminPinToggle} />
        </div>

        <Separator />

        <div className="space-y-3">
          {staffList.map(member => {
            const hasPinSet = !!existingPins[member.email];
            const inputVal = pinInputs[member.email] || '';
            const visible = showPin[member.email];
            return (
              <div key={member.email} className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 border border-border">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{member.full_name || member.email}</p>
                  <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                </div>
                {hasPinSet ? (
                  <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-200 gap-1 shrink-0">
                    <ShieldCheck className="w-3 h-3" /> PIN Set
                  </Badge>
                ) : (
                  <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-200 shrink-0">
                    No PIN
                  </Badge>
                )}
                <div className="flex gap-1.5 items-center shrink-0">
                  <div className="relative">
                    <Input
                      type={visible ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="0000"
                      value={inputVal}
                      onChange={e => {
                        const v = e.target.value.replace(/\D/g, '').slice(0, 4);
                        setPinInputs(prev => ({ ...prev, [member.email]: v }));
                      }}
                      className="h-8 w-20 text-center text-sm pr-7"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPin(prev => ({ ...prev, [member.email]: !visible }))}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {visible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                  <Button
                    size="sm"
                    className="h-8 px-3"
                    disabled={saving[member.email] || inputVal.length < 4}
                    onClick={() => handleSetPin(member.email)}
                  >
                    {saving[member.email] ? '…' : <Check className="w-3.5 h-3.5" />}
                  </Button>
                </div>
              </div>
            );
          })}
          {staffList.length === 0 && (
            <p className="text-xs text-muted-foreground italic">No staff members found.</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}