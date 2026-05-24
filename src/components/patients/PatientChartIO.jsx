import React, { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Download, Upload, Lock, Pencil, CheckCircle2, AlertCircle, FileText } from 'lucide-react';
import { format } from 'date-fns';
import jsPDF from 'jspdf';

// ─── PDF EXPORT ─────────────────────────────────────────────────────────────
function buildPDF(patient, notes, appointments, audiograms) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = doc.internal.pageSize.getWidth();
  let y = 15;

  const line = (text, x = 15, size = 10, style = 'normal', color = [30, 30, 30]) => {
    doc.setFontSize(size);
    doc.setFont('helvetica', style);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, W - x - 15);
    lines.forEach(l => {
      if (y > 275) { doc.addPage(); y = 15; }
      doc.text(l, x, y);
      y += size * 0.45;
    });
    y += 1;
  };

  const rule = (col = [200, 200, 200]) => {
    if (y > 275) { doc.addPage(); y = 15; }
    doc.setDrawColor(...col);
    doc.line(15, y, W - 15, y);
    y += 3;
  };

  // Header
  doc.setFillColor(15, 130, 175);
  doc.rect(0, 0, W, 22, 'F');
  doc.setFontSize(16); doc.setFont('helvetica', 'bold'); doc.setTextColor(255, 255, 255);
  doc.text('ClearSound Hearing — Patient Chart', 15, 14);
  doc.setFontSize(9); doc.setFont('helvetica', 'normal');
  doc.text(`Exported: ${format(new Date(), 'MMMM d, yyyy h:mm a')}`, W - 15, 14, { align: 'right' });
  y = 30;

  // Patient info
  line('PATIENT INFORMATION', 15, 12, 'bold', [15, 130, 175]);
  rule([15, 130, 175]);
  const info = [
    [`Name`, `${patient.first_name} ${patient.last_name}`],
    [`DOB`, patient.date_of_birth || '—'],
    [`Gender`, patient.gender || '—'],
    [`Phone`, patient.phone || '—'],
    [`Email`, patient.email || '—'],
    [`Address`, patient.address || '—'],
    [`Insurance`, patient.insurance_provider ? `${patient.insurance_provider} #${patient.insurance_id || ''}` : '—'],
    [`Status`, patient.status || '—'],
    [`Hearing Loss`, patient.hearing_loss_type || '—'],
    [`Hearing Aid`, patient.hearing_aid_brand ? `${patient.hearing_aid_brand} ${patient.hearing_aid_model || ''}` : '—'],
  ];
  info.forEach(([k, v]) => {
    line(`${k}: ${v}`, 15, 10);
  });
  if (patient.notes) { y += 2; line(`Notes: ${patient.notes}`, 15, 9, 'italic'); }
  y += 4;

  // Audiograms
  if (audiograms.length > 0) {
    if (y > 220) { doc.addPage(); y = 15; }
    line('AUDIOGRAM RESULTS', 15, 12, 'bold', [15, 130, 175]);
    rule([15, 130, 175]);
    const freqs = [250, 500, 1000, 2000, 4000, 8000];
    audiograms.forEach((a, idx) => {
      line(`Test ${idx + 1}: ${a.test_date ? format(new Date(a.test_date), 'MMMM d, yyyy') : 'Unknown'}${a.provider_name ? ` — ${a.provider_name}` : ''}`, 15, 10, 'bold');
      // Table header
      const cols = [40, 60, 75, 90, 105, 120, 135];
      doc.setFontSize(8); doc.setFont('helvetica', 'bold'); doc.setTextColor(80, 80, 80);
      doc.text('Ear', 15, y);
      freqs.forEach((f, i) => doc.text(f >= 1000 ? `${f / 1000}kHz` : `${f}Hz`, cols[i], y));
      y += 5;
      ['right_ear', 'left_ear'].forEach(ear => {
        doc.setFont('helvetica', 'normal'); doc.setTextColor(30, 30, 30);
        doc.text(ear === 'right_ear' ? 'Right (O)' : 'Left (X)', 15, y);
        freqs.forEach((f, i) => {
          const val = a[ear]?.[f];
          doc.text(val !== '' && val !== undefined ? `${val}dB` : '—', cols[i], y);
        });
        y += 5;
      });
      if (a.notes) line(`  Note: ${a.notes}`, 15, 8, 'italic', [100, 100, 100]);
      y += 3;
    });
    y += 2;
  }

  // Clinical Notes
  if (notes.length > 0) {
    if (y > 230) { doc.addPage(); y = 15; }
    line('CLINICAL NOTES', 15, 12, 'bold', [15, 130, 175]);
    rule([15, 130, 175]);
    notes.slice(0, 20).forEach(n => {
      line(`${n.note_type?.replace(/_/g, ' ')} — ${n.provider_name || ''}  [${n.created_date ? format(new Date(n.created_date), 'MMM d, yyyy') : ''}]${n.is_signed ? '  ✓ Signed' : ''}`, 15, 9, 'bold');
      line(n.content || '', 18, 9);
      y += 2;
    });
  }

  // Appointments
  if (appointments.length > 0) {
    if (y > 230) { doc.addPage(); y = 15; }
    line('APPOINTMENTS', 15, 12, 'bold', [15, 130, 175]);
    rule([15, 130, 175]);
    appointments.slice(0, 30).forEach(a => {
      line(`${a.date_time ? format(new Date(a.date_time), 'MMM d, yyyy h:mm a') : '—'}  |  ${a.type?.replace(/_/g, ' ')}  |  ${a.status}  |  ${a.provider_name || ''}`, 15, 9);
    });
  }

  // Embed raw JSON for reimport
  const jsonPayload = JSON.stringify({
    exportVersion: '2.0',
    exportDate: new Date().toISOString(),
    patient, notes, appointments, audiograms,
  });
  doc.addPage();
  y = 15;
  line('MACHINE-READABLE DATA (for import)', 15, 10, 'bold', [150, 150, 150]);
  line('Do not edit this section manually.', 15, 8, 'italic', [180, 180, 180]);
  y += 3;
  // Split json into lines that fit
  const jsonLines = doc.splitTextToSize(jsonPayload, W - 30);
  doc.setFontSize(5); doc.setFont('courier', 'normal'); doc.setTextColor(120, 120, 120);
  jsonLines.forEach(l => {
    if (y > 285) { doc.addPage(); y = 15; }
    doc.text(l, 15, y);
    y += 3.5;
  });

  return doc;
}

// ─── IMPORT DIALOG ───────────────────────────────────────────────────────────
const EDITABLE_PATIENT_FIELDS = ['notes', 'hearing_aid_brand', 'hearing_aid_model', 'hearing_loss_type', 'status', 'primary_provider'];
const READONLY_PATIENT_FIELDS = ['first_name', 'last_name', 'date_of_birth', 'gender', 'phone', 'email', 'address', 'insurance_provider', 'insurance_id'];

function ImportDialog({ open, onClose, onConfirm }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const fileRef = useRef();

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setData(null);

    if (!file.name.endsWith('.json')) {
      setError('Please select the .json data file (not the PDF). Both files are saved when you export — use the .json one for loading.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      let parsed = null;
      try {
        parsed = JSON.parse(ev.target.result);
      } catch {
        setError('File is not valid JSON. Please use the .json file exported from this system.');
        return;
      }
      if (!parsed?.patient) {
        setError('File is missing patient data. Please use the .json file exported from this system.');
        return;
      }
      setData(parsed);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirm = async () => {
    setImporting(true);
    await onConfirm(data);
    setImporting(false);
    setData(null);
    onClose();
  };

  const p = data?.patient;

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { onClose(); setData(null); setError(''); } }}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload className="w-4 h-4" /> Load Patient Chart
          </DialogTitle>
        </DialogHeader>

        {!data ? (
          <div className="space-y-4 py-4">
            <div className="border-2 border-dashed border-border rounded-xl p-8 text-center">
              <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
              <p className="text-sm font-medium mb-1">Select exported chart file</p>
              <p className="text-xs text-muted-foreground mb-1">Select the <strong>.json</strong> data file exported from this system</p>
              <p className="text-xs text-muted-foreground mb-4 opacity-70">Tip: exporting saves both a PDF report and a .json file — use the .json to load back</p>
              <Button variant="outline" onClick={() => fileRef.current?.click()}>
                <Upload className="w-3.5 h-3.5 mr-1.5" /> Choose .json File
              </Button>
              <input ref={fileRef} type="file" accept=".json" onChange={handleFile} className="hidden" />
            </div>
            {error && (
              <div className="flex gap-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20">
                <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                <p className="text-xs text-destructive">{error}</p>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-5 py-2">
            <div className="flex gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-semibold text-emerald-800">Chart loaded successfully</p>
                <p className="text-xs text-emerald-700">
                  {data.audiograms?.length || 0} audiogram(s) · {data.notes?.length || 0} note(s) · {data.appointments?.length || 0} appointment(s)
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">Patient Info</p>
              <div className="rounded-xl border border-border overflow-hidden text-xs">
                <div className="bg-muted/40 px-3 py-1.5 flex items-center gap-2 border-b border-border">
                  <Lock className="w-3 h-3 text-muted-foreground" />
                  <span className="text-muted-foreground font-medium">Read-only fields</span>
                  <span className="text-muted-foreground">— imported as-is, cannot be changed here</span>
                </div>
                <div className="divide-y divide-border">
                  {READONLY_PATIENT_FIELDS.map(k => p?.[k] ? (
                    <div key={k} className="flex items-center px-3 py-2 gap-2">
                      <Lock className="w-3 h-3 text-muted-foreground/50 shrink-0" />
                      <span className="text-muted-foreground w-32 shrink-0 capitalize">{k.replace(/_/g, ' ')}</span>
                      <span className="font-medium text-foreground">{String(p[k])}</span>
                    </div>
                  ) : null)}
                </div>
                <div className="bg-primary/5 px-3 py-1.5 flex items-center gap-2 border-t border-border">
                  <Pencil className="w-3 h-3 text-primary" />
                  <span className="text-primary font-medium">Editable fields</span>
                  <span className="text-muted-foreground">— you can modify these after import in Patient Settings</span>
                </div>
                <div className="divide-y divide-border">
                  {EDITABLE_PATIENT_FIELDS.map(k => (
                    <div key={k} className="flex items-center px-3 py-2 gap-2">
                      <Pencil className="w-3 h-3 text-primary/50 shrink-0" />
                      <span className="text-muted-foreground w-32 shrink-0 capitalize">{k.replace(/_/g, ' ')}</span>
                      <span className="font-medium text-foreground">{p?.[k] ? String(p[k]) : <span className="text-muted-foreground">—</span>}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {data.audiograms?.length > 0 && (
              <div>
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-2">
                  Audiograms ({data.audiograms.length})
                </p>
                <div className="space-y-1">
                  {data.audiograms.map((a, i) => (
                    <div key={i} className="flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/30 text-xs">
                      <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                      <span>{a.test_date ? format(new Date(a.test_date), 'MMM d, yyyy') : 'Unknown date'}</span>
                      {a.provider_name && <span className="text-muted-foreground">— {a.provider_name}</span>}
                      <Badge variant="outline" className="text-[10px] ml-auto">Will be imported</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-800">
                This will create a <strong>new patient record</strong> with all associated data. Existing records will not be modified.
              </p>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => { setData(null); setError(''); }}>Back</Button>
              <Button onClick={handleConfirm} disabled={importing}>
                {importing ? 'Importing...' : 'Confirm Import'}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// ─── EXPORTS ─────────────────────────────────────────────────────────────────
export function ChartExportButton({ patient, notes, appointments, audiograms }) {
  const handleExport = () => {
    const baseName = `chart_${patient.first_name}_${patient.last_name}_${format(new Date(), 'yyyy-MM-dd')}`;

    // 1. Save PDF (visual report)
    const doc = buildPDF(patient, notes, appointments, audiograms);
    doc.save(`${baseName}.pdf`);

    // 2. Save JSON data file (for reimport)
    const payload = JSON.stringify({
      exportVersion: '2.0',
      exportDate: new Date().toISOString(),
      patient, notes, appointments, audiograms,
    }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Button variant="outline" size="sm" onClick={handleExport} title="Downloads a PDF report + a .json data file (use the .json to reload)">
      <Download className="w-3.5 h-3.5 mr-1.5" /> Save Chart (PDF + JSON)
    </Button>
  );
}

export function ChartImportButton({ onImport }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Upload className="w-3.5 h-3.5 mr-1.5" /> Load Chart
      </Button>
      <ImportDialog open={open} onClose={() => setOpen(false)} onConfirm={onImport} />
    </>
  );
}