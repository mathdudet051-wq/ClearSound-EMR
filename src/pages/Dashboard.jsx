import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';
import { useQuery } from '@tanstack/react-query';

import TopBar from '../components/layout/TopBar';
import StatCard from '../components/dashboard/StatCard';
import TodaySchedule from '../components/dashboard/TodaySchedule';
import RecentPatients from '../components/dashboard/RecentPatients';
import QuickActions from '../components/dashboard/QuickActions';
import PatientBoxView from '../components/dashboard/PatientBoxView';
import { Users, Calendar, Activity, Ear, LayoutGrid, LayoutDashboard } from 'lucide-react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/button';

export default function Dashboard() {
  const [layout, setLayout] = React.useState(() => localStorage.getItem('dashboardLayout') || 'standard');

  // Create pending clinic and make user admin (set before login on PatientPortalLogin page)
  React.useEffect(() => {
    const pending = sessionStorage.getItem('pending_clinic');
    if (pending) {
      sessionStorage.removeItem('pending_clinic');
      db.entities.ClinicSettings.create(JSON.parse(pending)).catch(() => {});
      db.auth.updateMe({ role: 'admin' }).catch(() => {});
    }
  }, []);

  const toggleLayout = () => {
    const next = layout === 'standard' ? 'boxes' : 'standard';
    setLayout(next);
    localStorage.setItem('dashboardLayout', next);
  };

  useRealtimeQuery('Patient', 'patients');
  useRealtimeQuery('Appointment', 'appointments');

  const { data: patients = [], isLoading: pLoading } = useQuery({
    queryKey: ['patients'],
    queryFn: () => db.entities.Patient.list('-created_date', 50),
  });

  const { data: appointments = [], isLoading: aLoading } = useQuery({
    queryKey: ['appointments'],
    queryFn: () => db.entities.Appointment.list('-date_time', 200),
  });

  const todayStr = format(new Date(), 'yyyy-MM-dd');
  const todayAppointments = appointments
    .filter(a => a.date_time && a.date_time.startsWith(todayStr))
    .sort((a, b) => new Date(a.date_time) - new Date(b.date_time));

  const activePatients = patients.filter(p => p.status === 'active').length;
  const newThisMonth = patients.filter(p => {
    if (!p.created_date) return false;
    const d = new Date(p.created_date);
    const now = new Date();
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  }).length;

  return (
    <>
      <TopBar
        title="Dashboard"
        subtitle={format(new Date(), 'EEEE, MMMM d, yyyy')}
        actions={
          <Button variant="outline" size="sm" onClick={toggleLayout} className="h-8 gap-1.5">
            {layout === 'standard'
              ? <><LayoutGrid className="w-3.5 h-3.5" /> Box View</>
              : <><LayoutDashboard className="w-3.5 h-3.5" /> Standard View</>
            }
          </Button>
        }
      />
      <div className="flex-1 p-6 overflow-auto">
        {/* Stats Row — always shown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <StatCard title="Total Patients" value={patients.length} change={`+${newThisMonth} new`} icon={Users} iconBg="bg-primary/10" iconColor="text-primary" />
          <StatCard title="Today's Appointments" value={todayAppointments.length} icon={Calendar} iconBg="bg-accent/10" iconColor="text-accent" />
          <StatCard title="Active Patients" value={activePatients} icon={Activity} iconBg="bg-chart-3/10" iconColor="text-chart-3" />
          <StatCard title="Hearing Aids Fitted" value={appointments.filter(a => a.type === 'hearing_aid_fitting' && a.status === 'completed').length} icon={Ear} iconBg="bg-chart-4/10" iconColor="text-chart-4" />
        </div>

        {layout === 'boxes' ? (
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-foreground">Upcoming Appointments — Box View</h3>
              <p className="text-xs text-muted-foreground">Sorted by soonest first • darker = further away</p>
            </div>
            <PatientBoxView appointments={appointments} patients={patients} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <TodaySchedule appointments={todayAppointments} isLoading={aLoading} />
            </div>
            <div className="space-y-6">
              <QuickActions />
              <RecentPatients patients={patients} isLoading={pLoading} />
            </div>
          </div>
        )}
      </div>
    </>
  );
}