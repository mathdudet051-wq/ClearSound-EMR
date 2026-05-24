import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';

import TopBar from '../components/layout/TopBar';
import PatientHeader from '../components/patients/PatientHeader';
import PatientNotes from '../components/patients/PatientNotes';
import PatientAppointments from '../components/patients/PatientAppointments';
import PatientFormDialog from '../components/patients/PatientFormDialog';
import AudiogramSection from '../components/patients/AudiogramSection';
import PatientMedicalHistory from '../components/patients/PatientMedicalHistory';
import PatientFilesSection from '../components/patients/PatientFilesSection';
import { ChartExportButton, ChartImportButton } from '../components/patients/PatientChartIO';
import DeletePatientButton from '../components/patients/DeletePatientButton';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useToast } from '@/components/ui/use-toast';
import { useCurrentUser } from '@/hooks/useCurrentUser';

export default function PatientDetail() {
  const patientId = window.location.pathname.split('/').pop();
  const [showEdit, setShowEdit] = useState(false);
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { can } = useCurrentUser();

  const { data: patients = [] } = useQuery({
    queryKey: ['patient', patientId],
    queryFn: () => db.entities.Patient.filter({ id: patientId }),
  });
  const patient = patients[0];

  const { data: notes = [], isLoading: notesLoading } = useQuery({
    queryKey: ['clinical-notes', patientId],
    queryFn: () => db.entities.ClinicalNote.filter({ patient_id: patientId }, '-created_date'),
    enabled: !!patientId,
  });

  const { data: appointments = [], isLoading: aptsLoading } = useQuery({
    queryKey: ['appointments', patientId],
    queryFn: () => db.entities.Appointment.filter({ patient_id: patientId }, '-date_time'),
    enabled: !!patientId,
  });

  const { data: audiograms = [] } = useQuery({
    queryKey: ['audiograms', patientId],
    queryFn: () => db.entities.Audiogram.filter({ patient_id: patientId }, '-test_date'),
    enabled: !!patientId,
  });

  useRealtimeQuery('ClinicalNote', ['clinical-notes', patientId]);
  useRealtimeQuery('Appointment', ['appointments', patientId]);
  useRealtimeQuery('Audiogram', ['audiograms', patientId]);
  useRealtimeQuery('MedicalHistory', ['medical-history', patientId]);

  const updateMutation = useMutation({
    mutationFn: (data) => db.entities.Patient.update(patientId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patient', patientId] });
      setShowEdit(false);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => db.entities.Patient.delete(patientId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['patients'] });
      navigate('/patients');
    },
  });

  const handleDelete = () => {
    if (!patient) return;
    deleteMutation.mutate();
  };

  const handleImport = async (data) => {
    if (!data?.patient) { toast({ title: 'Invalid file', variant: 'destructive' }); return; }
    const { patient: p, notes: n = [], audiograms: a = [] } = data;
    // Create new patient (strip id)
    const { id, created_date, updated_date, created_by, ...patientData } = p;
    const newPatient = await db.entities.Patient.create(patientData);
    for (const note of n) {
      const { id: nid, created_date: nc, updated_date: nu, created_by: ncb, ...noteData } = note;
      await db.entities.ClinicalNote.create({ ...noteData, patient_id: newPatient.id });
    }
    for (const aud of a) {
      const { id: aid, created_date: ac, updated_date: au, created_by: acb, ...audData } = aud;
      await db.entities.Audiogram.create({ ...audData, patient_id: newPatient.id });
    }
    queryClient.invalidateQueries({ queryKey: ['patients'] });
    toast({ title: 'Patient imported successfully!' });
  };

  if (!patient) {
    return (
      <>
        <TopBar title="Patient" />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-muted border-t-primary rounded-full animate-spin" />
        </div>
      </>
    );
  }

  return (
    <>
      <TopBar
        title={
          <div className="flex items-center gap-2">
            <Link to="/patients"><Button variant="ghost" size="icon" className="h-8 w-8"><ArrowLeft className="w-4 h-4" /></Button></Link>
            Patient Chart
          </div>
        }
        actions={
          <div className="flex items-center gap-2">
            <ChartExportButton patient={patient} notes={notes} appointments={appointments} audiograms={audiograms} />
            <ChartImportButton onImport={handleImport} />
            {can.editPatients && (
              <DeletePatientButton onDelete={handleDelete} isDeleting={deleteMutation.isPending} />
            )}
          </div>
        }
      />
      <PatientHeader patient={patient} onEdit={() => setShowEdit(true)} />
      <div className="flex-1 p-6 overflow-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <AudiogramSection patientId={patientId} />
            <PatientNotes notes={notes} patientId={patientId} isLoading={notesLoading} />
          </div>
          <div className="space-y-6">
            <PatientMedicalHistory patientId={patientId} />
            <PatientFilesSection patientId={patientId} />
            <PatientAppointments appointments={appointments} isLoading={aptsLoading} />
          </div>
        </div>
      </div>

      {showEdit && (
        <PatientFormDialog
          open={showEdit}
          onClose={() => setShowEdit(false)}
          onSave={(data) => updateMutation.mutate(data)}
          patient={patient}
          isSaving={updateMutation.isPending}
        />
      )}
    </>
  );
}