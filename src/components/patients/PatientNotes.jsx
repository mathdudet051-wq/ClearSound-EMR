import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, FileText, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';

import { useMutation, useQueryClient } from '@tanstack/react-query';

const noteTypeLabels = {
  progress: 'Progress', evaluation: 'Evaluation', fitting: 'Fitting',
  adjustment: 'Adjustment', phone_call: 'Phone Call', general: 'General'
};

const noteTypeColors = {
  progress: 'bg-blue-50 text-blue-700 border-blue-200',
  evaluation: 'bg-purple-50 text-purple-700 border-purple-200',
  fitting: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  adjustment: 'bg-amber-50 text-amber-700 border-amber-200',
  phone_call: 'bg-muted text-muted-foreground border-border',
  general: 'bg-muted text-muted-foreground border-border',
};

export default function PatientNotes({ notes, patientId, isLoading }) {
  const [showAdd, setShowAdd] = useState(false);
  const [content, setContent] = useState('');
  const [noteType, setNoteType] = useState('general');
  const queryClient = useQueryClient();

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const user = await db.auth.me();
      return db.entities.ClinicalNote.create({
        ...data,
        provider_email: user.email,
        provider_name: user.full_name
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clinical-notes', patientId] });
      setShowAdd(false);
      setContent('');
      setNoteType('general');
    },
  });

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FileText className="w-4 h-4" /> Clinical Notes
          </CardTitle>
          <Button size="sm" variant="outline" onClick={() => setShowAdd(!showAdd)}>
            <Plus className="w-3.5 h-3.5 mr-1" /> Add Note
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {showAdd && (
          <div className="p-4 border border-border rounded-lg bg-muted/30 space-y-3">
            <Select value={noteType} onValueChange={setNoteType}>
              <SelectTrigger className="w-40 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(noteTypeLabels).map(([k, v]) => (
                  <SelectItem key={k} value={k}>{v}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Textarea
              placeholder="Enter clinical note..."
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={4}
            />
            <div className="flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
              <Button size="sm" onClick={() => createMutation.mutate({ patient_id: patientId, content, note_type: noteType })}
                disabled={!content.trim() || createMutation.isPending}>
                {createMutation.isPending ? 'Saving...' : 'Save Note'}
              </Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-2">{[1,2].map(i => <div key={i} className="h-20 bg-muted animate-pulse rounded-lg" />)}</div>
        ) : notes.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">No clinical notes yet</p>
        ) : (
          notes.map(note => (
            <div key={note.id} className="p-4 border border-border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={`text-[10px] ${noteTypeColors[note.note_type] || ''}`}>
                    {noteTypeLabels[note.note_type] || note.note_type}
                  </Badge>
                  {note.is_signed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {note.provider_name} • {note.created_date ? format(new Date(note.created_date), 'MMM d, yyyy h:mm a') : ''}
                </span>
              </div>
              <p className="text-sm text-foreground whitespace-pre-wrap">{note.content}</p>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}