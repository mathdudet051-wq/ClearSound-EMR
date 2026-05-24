import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import TopBar from '../components/layout/TopBar';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';

import { Building2, User, Bell, LayoutDashboard, LayoutGrid, Save, Users, Pencil, Check, X, CalendarDays } from 'lucide-react';
import TeamPanel from '../components/team/TeamPanel';
import InsuranceTypesPanel from '../components/settings/InsuranceTypesPanel';
import CustomRolesPanel from '../components/settings/CustomRolesPanel';
import PinManagementPanel from '../components/settings/PinManagementPanel';
import { useToast } from '@/components/ui/use-toast';

export default function Settings() {
  const [user, setUser] = useState(null);
  const [editingName, setEditingName] = useState(false);
  const [nameForm, setNameForm] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [dashLayout, setDashLayout] = useState(() => localStorage.getItem('dashboardLayout') || 'standard');
  const [clinicSettingsId, setClinicSettingsId] = useState(null);
  const [clinicForm, setClinicForm] = useState({ clinic_name: 'ClearSound Hearing Center', phone: '', address: '' });
  const [savingClinic, setSavingClinic] = useState(false);
  const [bookingForm, setBookingForm] = useState({ booking_open: true, slot_duration_minutes: 30, booking_days_ahead: 30, work_start_hour: 8, work_end_hour: 17, work_days: [1,2,3,4,5] });
  const [savingBooking, setSavingBooking] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    db.auth.me().then(u => { setUser(u); setNameForm(u?.full_name || ''); }).catch(() => {});
    db.entities.ClinicSettings.list().then(records => {
      if (records.length > 0) {
        const r = records[0];
        setClinicSettingsId(r.id);
        setClinicForm({ clinic_name: r.clinic_name || '', phone: r.phone || '', address: r.address || '' });
        setBookingForm({
          booking_open: r.booking_open !== false,
          slot_duration_minutes: r.slot_duration_minutes || 30,
          booking_days_ahead: r.booking_days_ahead || 30,
          work_start_hour: r.work_start_hour ?? 8,
          work_end_hour: r.work_end_hour ?? 17,
          work_days: r.work_days || [1,2,3,4,5],
        });
      }
    }).catch(() => {});
  }, []);

  const handleSaveClinic = async () => {
    if (!clinicForm.phone || !clinicForm.address) {
      toast({ title: 'Phone and address are required.', variant: 'destructive' });
      return;
    }
    setSavingClinic(true);
    if (clinicSettingsId) {
      await db.entities.ClinicSettings.update(clinicSettingsId, clinicForm);
    } else {
      const rec = await db.entities.ClinicSettings.create(clinicForm);
      setClinicSettingsId(rec.id);
    }
    setSavingClinic(false);
    toast({ title: 'Clinic info saved!' });
  };

  const handleSaveBooking = async () => {
    setSavingBooking(true);
    if (clinicSettingsId) {
      await db.entities.ClinicSettings.update(clinicSettingsId, bookingForm);
    } else {
      const rec = await db.entities.ClinicSettings.create({ ...clinicForm, ...bookingForm });
      setClinicSettingsId(rec.id);
    }
    setSavingBooking(false);
    toast({ title: 'Booking settings saved!' });
  };

  const toggleWorkDay = (day) => {
    setBookingForm(prev => ({
      ...prev,
      work_days: prev.work_days.includes(day)
        ? prev.work_days.filter(d => d !== day)
        : [...prev.work_days, day].sort(),
    }));
  };

  const handleSaveName = async () => {
    if (!nameForm.trim()) return;
    setSavingName(true);
    await db.auth.updateMe({ full_name: nameForm.trim() });
    setUser(prev => ({ ...prev, full_name: nameForm.trim() }));
    setSavingName(false);
    setEditingName(false);
    window.dispatchEvent(new Event('user-updated'));
    toast({ title: 'Name updated!' });
  };

  const handleLayoutChange = (val) => {
    setDashLayout(val);
    localStorage.setItem('dashboardLayout', val);
  };

  return (
    <>
      <TopBar title="Settings" subtitle="Clinic configuration" />
      <div className="flex-1 p-6 overflow-auto">
        <div className="max-w-2xl space-y-6">

          {/* Dashboard Layout */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4" /> Dashboard Layout
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-xs text-muted-foreground mb-4">Choose how the dashboard displays appointments and patients.</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => handleLayoutChange('standard')}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${dashLayout === 'standard' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}`}
                >
                  <LayoutDashboard className={`w-6 h-6 mb-2 ${dashLayout === 'standard' ? 'text-primary' : 'text-muted-foreground'}`} />
                  <p className="text-sm font-semibold">Standard View</p>
                  <p className="text-xs text-muted-foreground mt-1">List-based schedule with stats, quick actions, and recent patients.</p>
                </button>
                <button
                  onClick={() => handleLayoutChange('boxes')}
                  className={`p-4 rounded-xl border-2 text-left transition-all ${dashLayout === 'boxes' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}`}
                >
                  <LayoutGrid className={`w-6 h-6 mb-2 ${dashLayout === 'boxes' ? 'text-primary' : 'text-muted-foreground'}`} />
                  <p className="text-sm font-semibold">Box View</p>
                  <p className="text-xs text-muted-foreground mt-1">Dark blue cards per appointment, sorted by soonest. Click a card for details.</p>
                </button>
              </div>
            </CardContent>
          </Card>

          {/* Clinic Info */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Building2 className="w-4 h-4" /> Clinic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Clinic Name</Label>
                  <Input value={clinicForm.clinic_name} onChange={e => setClinicForm(p => ({ ...p, clinic_name: e.target.value }))} className="h-9" />
                </div>
                <div>
                  <Label className="text-xs">Phone</Label>
                  <Input value={clinicForm.phone} onChange={e => setClinicForm(p => ({ ...p, phone: e.target.value }))} placeholder="(555) 123-4567" className="h-9" />
                </div>
                <div className="sm:col-span-2">
                  <Label className="text-xs">Address</Label>
                  <Input value={clinicForm.address} onChange={e => setClinicForm(p => ({ ...p, address: e.target.value }))} placeholder="123 Hearing Lane, Suite 200" className="h-9" />
                </div>
              </div>
              <Button size="sm" onClick={handleSaveClinic} disabled={savingClinic} className="gap-1.5">
                <Save className="w-3.5 h-3.5" /> {savingClinic ? 'Saving…' : 'Save Clinic Info'}
              </Button>
            </CardContent>
          </Card>

          {/* Profile */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <User className="w-4 h-4" /> Your Profile
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Name</Label>
                  {editingName ? (
                    <div className="flex gap-1.5 mt-1">
                      <Input value={nameForm} onChange={e => setNameForm(e.target.value)} className="h-9 flex-1" autoFocus />
                      <Button size="icon" className="h-9 w-9" onClick={handleSaveName} disabled={savingName}>
                        <Check className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => { setEditingName(false); setNameForm(user?.full_name || ''); }}>
                        <X className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  ) : (
                    <div className="flex gap-1.5 mt-1">
                      <Input value={user?.full_name || ''} disabled className="h-9 flex-1" />
                      <Button size="icon" variant="ghost" className="h-9 w-9" onClick={() => setEditingName(true)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input value={user?.email || ''} disabled className="h-9" />
                </div>
                <div>
                  <Label className="text-xs">Role</Label>
                  <Input value={user?.role || ''} disabled className="h-9" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Online Booking Settings */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <CalendarDays className="w-4 h-4" /> Online Booking Settings
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Allow Online Booking</p>
                  <p className="text-xs text-muted-foreground">Patients can book appointments via the portal</p>
                </div>
                <Switch checked={bookingForm.booking_open} onCheckedChange={v => setBookingForm(p => ({ ...p, booking_open: v }))} />
              </div>
              <Separator />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Work Start Hour (24h)</Label>
                  <Input type="number" min={0} max={23} value={bookingForm.work_start_hour} onChange={e => setBookingForm(p => ({ ...p, work_start_hour: parseInt(e.target.value) }))} className="h-9" />
                </div>
                <div>
                  <Label className="text-xs">Work End Hour (24h)</Label>
                  <Input type="number" min={0} max={23} value={bookingForm.work_end_hour} onChange={e => setBookingForm(p => ({ ...p, work_end_hour: parseInt(e.target.value) }))} className="h-9" />
                </div>
                <div>
                  <Label className="text-xs">Slot Duration (minutes)</Label>
                  <Input type="number" min={10} max={120} step={5} value={bookingForm.slot_duration_minutes} onChange={e => setBookingForm(p => ({ ...p, slot_duration_minutes: parseInt(e.target.value) }))} className="h-9" />
                </div>
                <div>
                  <Label className="text-xs">Days Bookable Ahead</Label>
                  <Input type="number" min={1} max={180} value={bookingForm.booking_days_ahead} onChange={e => setBookingForm(p => ({ ...p, booking_days_ahead: parseInt(e.target.value) }))} className="h-9" />
                </div>
              </div>
              <div>
                <Label className="text-xs mb-2 block">Working Days</Label>
                <div className="flex gap-1.5">
                  {['Su','Mo','Tu','We','Th','Fr','Sa'].map((d, i) => (
                    <button
                      key={i}
                      onClick={() => toggleWorkDay(i)}
                      className={`w-9 h-9 rounded-lg text-xs font-semibold transition-all ${
                        bookingForm.work_days.includes(i) ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:bg-muted/80'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
              <Button size="sm" onClick={handleSaveBooking} disabled={savingBooking} className="gap-1.5">
                <Save className="w-3.5 h-3.5" /> {savingBooking ? 'Saving…' : 'Save Booking Settings'}
              </Button>
            </CardContent>
          </Card>

          {/* Accepted Insurance Types */}
          <InsuranceTypesPanel clinicSettingsId={clinicSettingsId} />

          {/* Staff Roles */}
          <CustomRolesPanel clinicSettingsId={clinicSettingsId} />

          {/* PIN Management */}
          <PinManagementPanel currentUser={user} />

          {/* Team Members */}
          <TeamPanel />

          {/* Notifications */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <Bell className="w-4 h-4" /> Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Appointment Reminders</p>
                  <p className="text-xs text-muted-foreground">Receive alerts before appointments</p>
                </div>
                <Switch defaultChecked />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">New Messages</p>
                  <p className="text-xs text-muted-foreground">Get notified for new messages</p>
                </div>
                <Switch defaultChecked />
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium">Patient Updates</p>
                  <p className="text-xs text-muted-foreground">Alerts when patient records are updated</p>
                </div>
                <Switch />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}