import { db } from "@/api/base44Client";

import React from 'react';
import { useQuery } from '@tanstack/react-query';

import TopBar from '../components/layout/TopBar';
import ClinicCalendarSection from '../components/appointments/ClinicCalendarSection';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';

export default function Appointments() {
  const { data: appointments = [] } = useQuery({
    queryKey: ['appointments'],
    queryFn: () => db.entities.Appointment.list('-date_time', 500),
  });

  const { data: clinics = [] } = useQuery({
    queryKey: ['clinic-settings'],
    queryFn: () => db.entities.ClinicSettings.list(),
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['team-users'],
    queryFn: () => db.entities.User.list(),
  });

  useRealtimeQuery('Appointment', 'appointments');

  const adminsByClinic = React.useMemo(() => {
    const admins = allUsers.filter(u => u.role === 'admin');
    if (admins.length === 0) return {};
    // Map clinic index → admin name (simple round-robin if multiple clinics)
    return clinics.reduce((acc, clinic, i) => {
      const admin = admins[i % admins.length];
      acc[clinic.id] = admin?.full_name || admin?.email || '';
      return acc;
    }, {});
  }, [clinics, allUsers]);

  const displayClinics = clinics.length > 0 ? clinics : [{ id: 'default', clinic_name: 'Clinic' }];

  return (
    <>
      <TopBar title="Appointments" subtitle="Calendar view by clinic" />
      <div className="flex-1 p-6 overflow-auto space-y-6">
        {displayClinics.map(clinic => (
          <ClinicCalendarSection
            key={clinic.id}
            clinic={clinic}
            appointments={appointments}
            adminName={adminsByClinic[clinic.id] || ''}
          />
        ))}
      </div>
    </>
  );
}