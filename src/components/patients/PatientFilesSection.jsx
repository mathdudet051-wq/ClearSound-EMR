import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  FolderOpen, Plus, Upload, Trash2, FileImage, File, ExternalLink,
  FolderPlus, ChevronRight, X, Download, FileText, Image, FilePlus
} from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';

function FileIcon({ type }) {
  if (!type) return <File className="w-5 h-5 text-primary shrink-0" />;
  if (type.includes('image')) return <FileImage className="w-5 h-5 text-pink-500 shrink-0" />;
  if (type === 'text/plain' || type === 'text') return <FileText className="w-5 h-5 text-blue-500 shrink-0" />;
  return <File className="w-5 h-5 text-primary shrink-0" />;
}

export default function PatientFilesSection({ patientId }) {
  const [viewingFile, setViewingFile] = useState(null);
  const [selectedFolder, setSelectedFolder] = useState(null); // null = root view
  const [showNewFolder, setShowNewFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [uploading, setUploading] = useState(false);

  // Add file dialog
  const [showAddFile, setShowAddFile] = useState(false);
  const [addFileType, setAddFileType] = useState(null); // 'upload' | 'image' | 'text'
  const [addFileName, setAddFileName] = useState('');
  const [addFileFolder, setAddFileFolder] = useState(''); // optional folder
  const [addFileFile, setAddFileFile] = useState(null);
  const [addFileText, setAddFileText] = useState('');

  const queryClient = useQueryClient();
  const { can } = useCurrentUser();

  const { data: files = [] } = useQuery({
    queryKey: ['patient-files', patientId],
    queryFn: () => db.entities.PatientFile.filter({ patient_id: patientId }),
    enabled: !!patientId,
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.PatientFile.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['patient-files', patientId] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.PatientFile.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['patient-files', patientId] }),
  });

  // Files with no folder_name go to root
  const folders = [...new Set(files.filter(f => f.folder_name).map(f => f.folder_name))].sort();
  const rootFiles = files.filter(f => !f.folder_name);
  const filesInFolder = files.filter(f => f.folder_name === selectedFolder);

  const handleCreateFolder = () => {
    if (!newFolderName.trim()) return;
    setSelectedFolder(newFolderName.trim());
    setNewFolderName('');
    setShowNewFolder(false);
  };

  const openAddFile = (type) => {
    setAddFileType(type);
    setAddFileName('');
    setAddFileFolder(selectedFolder || '');
    setAddFileFile(null);
    setAddFileText('');
    setShowAddFile(true);
  };

  const handleAddFile = async () => {
    if (!addFileName.trim()) return;
    setUploading(true);

    let file_url = '';
    let file_type = '';

    if (addFileType === 'text') {
      // Store as a data URI directly — no upload needed
      file_url = `data:text/plain;charset=utf-8,${encodeURIComponent(addFileText)}`;
      file_type = 'text/plain';
    } else if (addFileFile) {
      const uploadResult = await db.integrations.Core.UploadFile({ file: addFileFile });
      file_url = uploadResult.file_url;
      file_type = addFileFile.type;
    }

    await createMutation.mutateAsync({
      patient_id: patientId,
      folder_name: addFileFolder.trim() || null,
      file_url,
      file_name: addFileName.trim(),
      file_type,
    });

    setUploading(false);
    setShowAddFile(false);
  };

  const displayFiles = selectedFolder ? filesInFolder : rootFiles;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-sm font-semibold flex items-center gap-2">
            <FolderOpen className="w-4 h-4" />
            {selectedFolder ? (
              <span className="flex items-center gap-1">
                <button onClick={() => setSelectedFolder(null)} className="text-muted-foreground hover:text-foreground transition-colors">Files</button>
                <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
                {selectedFolder}
              </span>
            ) : 'Files & Documents'}
          </CardTitle>

          {can.editPatients && (
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => openAddFile('upload')}>
                <FilePlus className="w-3 h-3" /> Add File
              </Button>
              {!selectedFolder && (
                <Button size="sm" variant="outline" className="h-7 text-xs gap-1" onClick={() => setShowNewFolder(true)}>
                  <FolderPlus className="w-3 h-3" /> Add Folder
                </Button>
              )}
            </div>
          )}
        </div>
      </CardHeader>

      <CardContent>
        {!selectedFolder ? (
          <div className="space-y-1.5">
            {/* Folders */}
            {folders.map(folder => {
              const count = files.filter(f => f.folder_name === folder).length;
              return (
                <button
                  key={folder}
                  onClick={() => setSelectedFolder(folder)}
                  className="w-full flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/60 transition-colors text-left"
                >
                  <FolderOpen className="w-5 h-5 text-amber-500 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium">{folder}</p>
                    <p className="text-xs text-muted-foreground">{count} file{count !== 1 ? 's' : ''}</p>
                  </div>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </button>
              );
            })}

            {/* Root files */}
            {rootFiles.map(f => (
              <FileRow key={f.id} f={f} onView={setViewingFile} onDelete={() => deleteMutation.mutate(f.id)} canEdit={can.editPatients} />
            ))}

            {folders.length === 0 && rootFiles.length === 0 && (
              <div className="text-center py-6">
                <FolderOpen className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No files yet</p>
                {can.editPatients && (
                  <div className="flex gap-2 justify-center mt-3">
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => openAddFile('upload')}>
                      <FilePlus className="w-3.5 h-3.5" /> Add File
                    </Button>
                    <Button variant="outline" size="sm" className="gap-1" onClick={() => setShowNewFolder(true)}>
                      <FolderPlus className="w-3.5 h-3.5" /> Add Folder
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-1.5">
            {filesInFolder.length === 0 ? (
              <div className="text-center py-6">
                <File className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
                <p className="text-sm text-muted-foreground">No files in this folder</p>
                {can.editPatients && (
                  <Button size="sm" className="mt-3 gap-1" onClick={() => openAddFile('upload')}>
                    <FilePlus className="w-3.5 h-3.5" /> Add File
                  </Button>
                )}
              </div>
            ) : (
              filesInFolder.map(f => (
                <FileRow key={f.id} f={f} onView={setViewingFile} onDelete={() => deleteMutation.mutate(f.id)} canEdit={can.editPatients} />
              ))
            )}
          </div>
        )}
      </CardContent>

      {/* File Viewer */}
      <Dialog open={!!viewingFile} onOpenChange={() => setViewingFile(null)}>
        <DialogContent className="max-w-4xl w-full p-0 overflow-hidden" style={{ maxHeight: '90vh' }}>
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-muted/30">
            <p className="text-sm font-semibold truncate max-w-[70%]">{viewingFile?.file_name}</p>
            <div className="flex items-center gap-1.5">
              <a href={viewingFile?.file_url} download={viewingFile?.file_name} target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="icon" className="h-8 w-8"><Download className="w-4 h-4" /></Button>
              </a>
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => setViewingFile(null)}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
          <div className="overflow-auto" style={{ maxHeight: 'calc(90vh - 56px)' }}>
            {viewingFile?.file_type?.includes('image') ? (
              <img src={viewingFile.file_url} alt={viewingFile.file_name} className="w-full h-auto object-contain" />
            ) : (
              <iframe src={viewingFile?.file_url} title={viewingFile?.file_name} className="w-full border-0" style={{ height: 'calc(90vh - 56px)' }} />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* New Folder Dialog */}
      <Dialog open={showNewFolder} onOpenChange={setShowNewFolder}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle className="text-sm font-semibold flex items-center gap-2"><FolderPlus className="w-4 h-4" /> New Folder</DialogTitle></DialogHeader>
          <div>
            <Label className="text-xs">Folder Name</Label>
            <Input
              className="mt-1.5 h-9"
              placeholder="e.g. X-Rays, Consent Forms"
              value={newFolderName}
              onChange={e => setNewFolderName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleCreateFolder()}
              autoFocus
            />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowNewFolder(false)}>Cancel</Button>
            <Button size="sm" onClick={handleCreateFolder} disabled={!newFolderName.trim()}>Create Folder</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add File Dialog */}
      <Dialog open={showAddFile} onOpenChange={setShowAddFile}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <FilePlus className="w-4 h-4" /> Add File
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            {/* File type selector */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { type: 'upload', icon: Upload, label: 'Upload File' },
                { type: 'image', icon: Image, label: 'Image' },
                { type: 'text', icon: FileText, label: 'Text Note' },
              ].map(({ type, icon: Icon, label }) => (
                <button
                  key={type}
                  onClick={() => setAddFileType(type)}
                  className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border-2 text-xs font-medium transition-all ${
                    addFileType === type ? 'border-primary bg-primary/5 text-primary' : 'border-border text-muted-foreground hover:border-primary/40'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              ))}
            </div>

            <div>
              <Label className="text-xs">File Name</Label>
              <Input
                className="mt-1.5 h-9"
                placeholder="e.g. Left Ear Audiogram"
                value={addFileName}
                onChange={e => setAddFileName(e.target.value)}
                autoFocus
              />
            </div>

            <div>
              <Label className="text-xs">Folder <span className="text-muted-foreground">(optional)</span></Label>
              <Input
                className="mt-1.5 h-9"
                placeholder="Leave blank to keep at root"
                value={addFileFolder}
                onChange={e => setAddFileFolder(e.target.value)}
                list="folder-options"
              />
              <datalist id="folder-options">
                {folders.map(f => <option key={f} value={f} />)}
              </datalist>
            </div>

            {addFileType === 'text' ? (
              <div>
                <Label className="text-xs">Content</Label>
                <Textarea
                  className="mt-1.5 min-h-[100px] text-sm"
                  placeholder="Write your note here…"
                  value={addFileText}
                  onChange={e => setAddFileText(e.target.value)}
                />
              </div>
            ) : (
              <div>
                <Label className="text-xs">File</Label>
                <input
                  type="file"
                  accept={addFileType === 'image' ? 'image/*' : 'image/*,.pdf,.doc,.docx,.txt'}
                  className="mt-1.5 w-full text-sm text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 cursor-pointer"
                  onChange={e => setAddFileFile(e.target.files[0])}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setShowAddFile(false)}>Cancel</Button>
            <Button
              size="sm"
              onClick={handleAddFile}
              disabled={uploading || !addFileName.trim() || (addFileType !== 'text' && !addFileFile) || (addFileType === 'text' && !addFileText.trim())}
            >
              {uploading ? 'Saving…' : 'Save'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function FileRow({ f, onView, onDelete, canEdit }) {
  return (
    <div className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
      <FileIcon type={f.file_type} />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{f.file_name}</p>
        <p className="text-xs text-muted-foreground">{f.file_type || 'file'}</p>
      </div>
      <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-primary" onClick={() => onView(f)} title="View">
        <ExternalLink className="w-3.5 h-3.5" />
      </Button>
      {canEdit && (
        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive" onClick={onDelete}>
          <Trash2 className="w-3.5 h-3.5" />
        </Button>
      )}
    </div>
  );
}