import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import RoleGate from '../components/layout/RoleGate';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';
import { useQuery } from '@tanstack/react-query';

import TopBar from '../components/layout/TopBar';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Search, FileText, CheckCircle2 } from 'lucide-react';
import { format } from 'date-fns';
import { Link } from 'react-router-dom';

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

export default function ClinicalNotes() {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const { can } = useCurrentUser();

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ['all-clinical-notes'],
    queryFn: () => db.entities.ClinicalNote.list('-created_date', 200),
  });

  useRealtimeQuery('ClinicalNote', 'all-clinical-notes');

  const filtered = notes.filter(n => {
    const matchSearch = !search || n.content?.toLowerCase().includes(search.toLowerCase()) || n.provider_name?.toLowerCase().includes(search.toLowerCase());
    const matchType = typeFilter === 'all' || n.note_type === typeFilter;
    return matchSearch && matchType;
  });

  return (
    <RoleGate allow={can.viewNotes}>
      <TopBar title="Clinical Notes" subtitle={`${notes.length} total notes`} />
      <div className="flex-1 p-6 overflow-auto">
        <div className="flex items-center gap-3 mb-6">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search notes..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 h-9 text-sm" />
          </div>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-36 h-9"><SelectValue placeholder="Type" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              {Object.entries(noteTypeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3">
          {isLoading ? (
            Array(4).fill(0).map((_, i) => <div key={i} className="h-24 bg-muted animate-pulse rounded-xl" />)
          ) : filtered.length === 0 ? (
            <Card className="p-12 text-center">
              <FileText className="w-10 h-10 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">No clinical notes found</p>
            </Card>
          ) : (
            filtered.map(note => (
              <Card key={note.id} className="p-4 hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className={`text-[10px] ${noteTypeColors[note.note_type] || ''}`}>
                      {noteTypeLabels[note.note_type] || note.note_type}
                    </Badge>
                    {note.is_signed && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    {note.created_date ? format(new Date(note.created_date), 'MMM d, yyyy h:mm a') : ''}
                  </span>
                </div>
                <p className="text-sm text-foreground line-clamp-3 mb-2">{note.content}</p>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-muted-foreground">By {note.provider_name || 'Unknown'}</span>
                  {note.patient_id && (
                    <Link to={`/patients/${note.patient_id}`} className="text-[11px] text-primary hover:underline">
                      View Patient →
                    </Link>
                  )}
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </RoleGate>
  );
}