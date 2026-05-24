import React from 'react';
import { Button } from '@/components/ui/button';
import { Download, Upload } from 'lucide-react';
import { format } from 'date-fns';

export function exportPatientPDF(patient, notes, appointments, audiograms) {
  const content = {
    exportVersion: '1.0',
    exportDate: new Date().toISOString(),
    patient,
    notes,
    appointments,
    audiograms,
  };

  const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `patient_${patient.first_name}_${patient.last_name}_${format(new Date(), 'yyyy-MM-dd')}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export function PatientExportButton({ patient, notes, appointments, audiograms }) {
  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => exportPatientPDF(patient, notes, appointments, audiograms)}
    >
      <Download className="w-3.5 h-3.5 mr-1.5" /> Export Chart
    </Button>
  );
}

export function PatientImportButton({ onImport }) {
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const data = JSON.parse(ev.target.result);
      onImport(data);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <label>
      <Button variant="outline" size="sm" asChild>
        <span className="cursor-pointer">
          <Upload className="w-3.5 h-3.5 mr-1.5" /> Import Chart
        </span>
      </Button>
      <input type="file" accept=".json" onChange={handleFile} className="hidden" />
    </label>
  );
}