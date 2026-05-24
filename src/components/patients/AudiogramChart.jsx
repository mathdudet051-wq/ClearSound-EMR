import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Plus, Activity } from 'lucide-react';
import { format } from 'date-fns';

const FREQUENCIES = [250, 500, 1000, 2000, 4000, 8000];

const defaultEar = () => ({ 250: '', 500: '', 1000: '', 2000: '', 4000: '', 8000: '' });

export default function AudiogramChart({ patientId }) {
  const [showAdd, setShowAdd] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [form, setForm] = useState({ test_date: '', right_ear: defaultEar(), left_ear: defaultEar(), notes: '' });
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
      setForm({ test_date: '', right_ear: defaultEar(), left_ear: defaultEar(), notes: '' });
    },
  });

  const selected = audiograms[selectedIdx];

  const chartData = selected
    ? FREQUENCIES.map(f => ({
        hz: f >= 1000 ? `${f / 1000}k` : `${f}`,
        Right: selected.right_ear?.[f] !== undefined && selected.right_ear?.[f] !== '' ? Number(selected.right_ear[f]) : null,
        Left: selected.left_ear?.[f] !== undefined && selected.left_ear?.[f] !== '' ? Number(selected.left_ear[f]) : null,
      }))
    : [];

  const setEar = (ear, freq, val) => {
    setForm(prev => ({ ...prev, [ear]: { ...prev[ear], [freq]: val } }));
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <Activity className="w-4 h-4" /> Audiograms
          </CardTitle>
          <Button size="sm" variant="outline" onClick={() => setShowAdd(true)}>
            <Plus className="w-3.5 h-3.5 mr-1" /> New Test
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="h-48 bg-muted animate-pulse rounded-lg" />
        ) : audiograms.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No audiogram data yet</p>
        ) : (
          <>
            {/* Test selector */}
            {audiograms.length > 1 && (
              <div className="flex gap-2 mb-4 flex-wrap">
                {audiograms.map((a, i) => (
                  <button
                    key={a.id}
                    onClick={() => setSelectedIdx(i)}
                    className={`text-xs px-3 py-1 rounded-full border transition-all ${
                      i === selectedIdx ? 'bg-primary text-primary-foreground border-primary' : 'border-border hover:bg-muted'
                    }`}
                  >
                    {a.test_date ? format(new Date(a.test_date), 'MMM d, yyyy') : 'Unknown'}
                  </button>
                ))}
              </div>
            )}

            {/* Chart — note: Y axis inverted (0 top, 120 bottom) per audiogram convention */}
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 5, right: 10, left: -10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="hz" tick={{ fontSize: 11 }} label={{ value: 'Frequency (Hz)', position: 'insideBottom', offset: -2, fontSize: 10 }} />
                  <YAxis reversed domain={[0, 120]} tick={{ fontSize: 11 }} label={{ value: 'dB HL', angle: -90, position: 'insideLeft', fontSize: 10 }} />
                  <Tooltip formatter={(v) => `${v} dB`} />
                  <Legend iconSize={10} wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="Right" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} connectNulls />
                  <Line type="monotone" dataKey="Left" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4, symbol: 'cross' }} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            </div>
            {selected?.notes && <p className="text-xs text-muted-foreground mt-2 italic">{selected.notes}</p>}
          </>
        )}
      </CardContent>

      {/* Add Audiogram Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>New Audiogram</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="w-48">
              <Label className="text-xs">Test Date</Label>
              <Input type="date" value={form.test_date} onChange={e => setForm(p => ({ ...p, test_date: e.target.value }))} />
            </div>
            {['right_ear', 'left_ear'].map(ear => (
              <div key={ear}>
                <p className={`text-xs font-semibold mb-2 ${ear === 'right_ear' ? 'text-red-500' : 'text-blue-500'}`}>
                  {ear === 'right_ear' ? 'Right Ear (dB HL)' : 'Left Ear (dB HL)'}
                </p>
                <div className="grid grid-cols-6 gap-2">
                  {FREQUENCIES.map(f => (
                    <div key={f}>
                      <Label className="text-[10px] text-muted-foreground">{f >= 1000 ? `${f/1000}kHz` : `${f}Hz`}</Label>
                      <Input
                        type="number"
                        min={-10} max={120}
                        value={form[ear][f]}
                        onChange={e => setEar(ear, f, e.target.value)}
                        className="h-8 text-xs text-center"
                        placeholder="—"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div>
              <Label className="text-xs">Notes</Label>
              <Input value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
            <Button onClick={() => createMutation.mutate(form)} disabled={!form.test_date || createMutation.isPending}>
              {createMutation.isPending ? 'Saving...' : 'Save Audiogram'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}