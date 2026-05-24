import { db } from "@/api/base44Client";

import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ReferenceLine
} from 'recharts';
import { Plus, Activity, Pencil, Trash2, ChevronLeft, ChevronRight } from 'lucide-react';
import AudiogramInteractiveChart from './AudiogramInteractiveChart';
import { format } from 'date-fns';

const FREQUENCIES = [250, 500, 1000, 2000, 4000, 8000];
const defaultEar = () => ({ 250: '', 500: '', 1000: '', 2000: '', 4000: '', 8000: '' });

const HEARING_BANDS = [
  { range: [0, 25], label: 'Normal', color: '#22c55e' },
  { range: [26, 40], label: 'Mild', color: '#84cc16' },
  { range: [41, 55], label: 'Moderate', color: '#eab308' },
  { range: [56, 70], label: 'Mod-Severe', color: '#f97316' },
  { range: [71, 90], label: 'Severe', color: '#ef4444' },
  { range: [91, 120], label: 'Profound', color: '#7f1d1d' },
];

function HearingBadge({ dbValues }) {
  const vals = dbValues.filter(v => v !== null && v !== '');
  if (!vals.length) return null;
  const avg = vals.reduce((a, b) => a + Number(b), 0) / vals.length;
  const band = HEARING_BANDS.find(b => avg >= b.range[0] && avg <= b.range[1]) || HEARING_BANDS[5];
  return (
    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full text-white" style={{ background: band.color }}>
      {band.label}
    </span>
  );
}

const CustomDot = ({ cx, cy, payload, dataKey }) => {
  if (cy == null) return null;
  const color = dataKey === 'Right' ? '#ef4444' : '#3b82f6';
  const symbol = dataKey === 'Right' ? 'O' : 'X';
  return (
    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle" fontSize={11} fontWeight="bold" fill={color}>
      {symbol}
    </text>
  );
};

function AudiogramForm({ initial, onSave, onCancel, isSaving }) {
  const [form, setForm] = useState(initial || {
    test_date: '', right_ear: defaultEar(), left_ear: defaultEar(), notes: '', masked: false
  });
  const [activeEar, setActiveEar] = useState('right_ear');

  const handleChartChange = (ear, freq, db) => {
    setForm(prev => ({ ...prev, [ear]: { ...prev[ear], [freq]: db } }));
  };

  const clearEar = (ear) => {
    setForm(prev => ({ ...prev, [ear]: defaultEar() }));
  };

  return (
    <div className="space-y-4 py-2">
      <div className="flex gap-4 items-end">
        <div className="w-44">
          <Label className="text-xs">Test Date *</Label>
          <Input type="date" value={form.test_date} onChange={e => setForm(p => ({ ...p, test_date: e.target.value }))} className="h-9" />
        </div>
      </div>

      {/* Ear toggle */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground font-medium">Plotting ear:</span>
        <button
          onClick={() => setActiveEar('right_ear')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all ${
            activeEar === 'right_ear' ? 'border-red-400 bg-red-50 text-red-700' : 'border-border text-muted-foreground hover:bg-muted'
          }`}
        >
          🔴 Right Ear (O)
        </button>
        <button
          onClick={() => setActiveEar('left_ear')}
          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border-2 transition-all ${
            activeEar === 'left_ear' ? 'border-blue-400 bg-blue-50 text-blue-700' : 'border-border text-muted-foreground hover:bg-muted'
          }`}
        >
          🔵 Left Ear (X)
        </button>
        <button
          onClick={() => clearEar(activeEar)}
          className="ml-auto text-xs text-muted-foreground hover:text-destructive underline"
        >
          Clear {activeEar === 'right_ear' ? 'right' : 'left'}
        </button>
      </div>

      {/* Interactive chart */}
      <AudiogramInteractiveChart
        rightEar={form.right_ear}
        leftEar={form.left_ear}
        activeEar={activeEar}
        onChange={handleChartChange}
      />

      <div>
        <Label className="text-xs">Clinical Notes</Label>
        <Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))}
          placeholder="e.g. bilateral sensorineural loss, flat configuration..." className="h-9" />
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onCancel}>Cancel</Button>
        <Button onClick={() => onSave(form)} disabled={!form.test_date || isSaving}>
          {isSaving ? 'Saving...' : 'Save Audiogram'}
        </Button>
      </DialogFooter>
    </div>
  );
}

export default function AudiogramSection({ patientId }) {
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [editingAudiogram, setEditingAudiogram] = useState(null);
  const queryClient = useQueryClient();

  const { data: audiograms = [], isLoading } = useQuery({
    queryKey: ['audiograms', patientId],
    queryFn: () => db.entities.Audiogram.filter({ patient_id: patientId }, '-test_date'),
    enabled: !!patientId,
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const user = await db.auth.me();
      return db.entities.Audiogram.create({ ...data, patient_id: patientId, provider_name: user.full_name });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audiograms', patientId] });
      setShowAdd(false);
      setSelectedIdx(0);
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => db.entities.Audiogram.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audiograms', patientId] });
      setEditingAudiogram(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.Audiogram.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audiograms', patientId] });
      setSelectedIdx(0);
    },
  });

  const selected = audiograms[selectedIdx] || null;

  const chartData = selected
    ? FREQUENCIES.map(f => ({
        hz: f >= 1000 ? `${f / 1000}k` : `${f}`,
        Right: selected.right_ear?.[f] !== '' && selected.right_ear?.[f] !== undefined ? Number(selected.right_ear[f]) : null,
        Left: selected.left_ear?.[f] !== '' && selected.left_ear?.[f] !== undefined ? Number(selected.left_ear[f]) : null,
      }))
    : [];

  const rightVals = selected ? FREQUENCIES.map(f => selected.right_ear?.[f]).filter(v => v !== '' && v !== undefined) : [];
  const leftVals = selected ? FREQUENCIES.map(f => selected.left_ear?.[f]).filter(v => v !== '' && v !== undefined) : [];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4" /> Audiogram Results
          </CardTitle>
          <Button size="sm" onClick={() => setShowAdd(true)}>
            <Plus className="w-3.5 h-3.5 mr-1" /> New Test
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="h-64 bg-muted animate-pulse rounded-xl" />
        ) : audiograms.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="w-10 h-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">No audiogram tests recorded yet.</p>
            <Button size="sm" variant="outline" className="mt-3" onClick={() => setShowAdd(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" /> Add First Test
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Test navigation */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  disabled={selectedIdx === 0}
                  onClick={() => setSelectedIdx(i => i - 1)}
                  className="p-1 rounded hover:bg-muted disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm font-semibold">
                  {selected?.test_date ? format(new Date(selected.test_date), 'MMMM d, yyyy') : 'Unknown Date'}
                </span>
                <button
                  disabled={selectedIdx >= audiograms.length - 1}
                  onClick={() => setSelectedIdx(i => i + 1)}
                  className="p-1 rounded hover:bg-muted disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-muted-foreground">({selectedIdx + 1} of {audiograms.length})</span>
                {selected?.provider_name && (
                  <span className="text-xs text-muted-foreground">— by {selected.provider_name}</span>
                )}
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setEditingAudiogram(selected)}>
                  <Pencil className="w-3.5 h-3.5" />
                </Button>
                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive"
                  onClick={() => {
                    if (window.confirm('Delete this audiogram test?')) deleteMutation.mutate(selected.id);
                  }}>
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Hearing level badges */}
            <div className="flex gap-3 flex-wrap">
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-red-600">Right:</span>
                <HearingBadge dbValues={rightVals} />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium text-blue-600">Left:</span>
                <HearingBadge dbValues={leftVals} />
              </div>
            </div>

            {/* Audiogram Chart */}
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 10, right: 20, left: 0, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="hz"
                    tick={{ fontSize: 11 }}
                    label={{ value: 'Frequency (Hz)', position: 'insideBottom', offset: -10, fontSize: 11 }}
                  />
                  <YAxis
                    reversed domain={[-10, 120]} ticks={[-10, 0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100, 110, 120]}
                    tick={{ fontSize: 10 }}
                    label={{ value: 'dB HL', angle: -90, position: 'insideLeft', fontSize: 11, offset: 10 }}
                  />
                  <Tooltip formatter={(v, name) => [`${v} dB HL`, name]} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }}
                    formatter={(val) => val === 'Right' ? '🔴 Right Ear (O)' : '🔵 Left Ear (X)'} />
                  {/* Shading reference lines for severity bands */}
                  <ReferenceLine y={25} stroke="#22c55e" strokeDasharray="4 4" strokeOpacity={0.5} />
                  <ReferenceLine y={40} stroke="#eab308" strokeDasharray="4 4" strokeOpacity={0.5} />
                  <ReferenceLine y={55} stroke="#f97316" strokeDasharray="4 4" strokeOpacity={0.5} />
                  <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="4 4" strokeOpacity={0.5} />
                  <ReferenceLine y={90} stroke="#7c3aed" strokeDasharray="4 4" strokeOpacity={0.5} />
                  <Line type="monotone" dataKey="Right" stroke="#ef4444" strokeWidth={2}
                    dot={<CustomDot />} activeDot={{ r: 6 }} connectNulls />
                  <Line type="monotone" dataKey="Left" stroke="#3b82f6" strokeWidth={2}
                    dot={<CustomDot />} activeDot={{ r: 6 }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>

            {/* Threshold table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-muted/50">
                    <th className="text-left px-3 py-2 font-semibold text-muted-foreground">Ear</th>
                    {FREQUENCIES.map(f => (
                      <th key={f} className="px-3 py-2 font-semibold text-center text-muted-foreground">
                        {f >= 1000 ? `${f / 1000}kHz` : `${f}Hz`}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-t border-border">
                    <td className="px-3 py-2 font-semibold text-red-600">Right (O)</td>
                    {FREQUENCIES.map(f => (
                      <td key={f} className="px-3 py-2 text-center">
                        {selected?.right_ear?.[f] !== '' && selected?.right_ear?.[f] !== undefined
                          ? `${selected.right_ear[f]} dB` : '—'}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-t border-border">
                    <td className="px-3 py-2 font-semibold text-blue-600">Left (X)</td>
                    {FREQUENCIES.map(f => (
                      <td key={f} className="px-3 py-2 text-center">
                        {selected?.left_ear?.[f] !== '' && selected?.left_ear?.[f] !== undefined
                          ? `${selected.left_ear[f]} dB` : '—'}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>

            {selected?.notes && (
              <p className="text-xs text-muted-foreground bg-muted/30 rounded-lg px-3 py-2 italic">
                📝 {selected.notes}
              </p>
            )}

            {/* All tests mini-list */}
            {audiograms.length > 1 && (
              <div>
                <p className="text-xs font-semibold text-muted-foreground mb-2">All Tests</p>
                <div className="flex gap-2 flex-wrap">
                  {audiograms.map((a, i) => (
                    <button key={a.id} onClick={() => setSelectedIdx(i)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                        i === selectedIdx
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'border-border hover:bg-muted text-muted-foreground'
                      }`}>
                      {a.test_date ? format(new Date(a.test_date), 'MMM d, yyyy') : 'Unknown'}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </CardContent>

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>New Audiogram Test</DialogTitle></DialogHeader>
          <AudiogramForm
            onSave={(data) => createMutation.mutate(data)}
            onCancel={() => setShowAdd(false)}
            isSaving={createMutation.isPending}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editingAudiogram} onOpenChange={(o) => { if (!o) setEditingAudiogram(null); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Audiogram Test</DialogTitle></DialogHeader>
          {editingAudiogram && (
            <AudiogramForm
              initial={{
                test_date: editingAudiogram.test_date || '',
                right_ear: editingAudiogram.right_ear || defaultEar(),
                left_ear: editingAudiogram.left_ear || defaultEar(),
                notes: editingAudiogram.notes || '',
              }}
              onSave={(data) => updateMutation.mutate({ id: editingAudiogram.id, data })}
              onCancel={() => setEditingAudiogram(null)}
              isSaving={updateMutation.isPending}
            />
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}