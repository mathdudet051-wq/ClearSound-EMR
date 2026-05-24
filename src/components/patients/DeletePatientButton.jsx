import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Trash2, AlertTriangle, X } from 'lucide-react';

export default function DeletePatientButton({ onDelete, isDeleting, size = 'sm', className = '' }) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-destructive font-medium flex items-center gap-1">
          <AlertTriangle className="w-3 h-3" /> Delete?
        </span>
        <Button
          size={size}
          variant="destructive"
          className="h-8 text-xs px-2.5"
          disabled={isDeleting}
          onClick={() => { setConfirming(false); onDelete(); }}
        >
          {isDeleting ? 'Deleting…' : 'Yes, delete'}
        </Button>
        <Button
          size="icon"
          variant="ghost"
          className="h-8 w-8"
          onClick={() => setConfirming(false)}
        >
          <X className="w-3.5 h-3.5" />
        </Button>
      </div>
    );
  }

  return (
    <Button
      size={size}
      variant="outline"
      className={`text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5 ${className}`}
      onClick={() => setConfirming(true)}
    >
      <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Delete Patient
    </Button>
  );
}