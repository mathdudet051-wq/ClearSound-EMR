import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import TopBar from '../components/layout/TopBar';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Search, Plus, Send, Mail, AlertCircle, Inbox, Loader2 } from 'lucide-react';
import { format } from 'date-fns';

export default function Messages() {
  const [search, setSearch] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [showCompose, setShowCompose] = useState(false);
  const [composeForm, setComposeForm] = useState({ recipient_email: '', subject: '', content: '', is_urgent: false });
  const [isSendingEmail, setIsSendingEmail] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    db.auth.me().then(setCurrentUser).catch(() => {});
    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('new') === 'true') setShowCompose(true);
  }, []);

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ['messages'],
    queryFn: () => db.entities.Message.list('-created_date', 200),
  });

  useRealtimeQuery('Message', 'messages');

  const createMutation = useMutation({
    mutationFn: async (data) => {
      const user = await db.auth.me();
      // Save to in-app messages
      return db.entities.Message.create({
        ...data,
        sender_email: user.email,
        sender_name: user.full_name,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['messages'] });
    },
  });

  const markRead = useMutation({
    mutationFn: (id) => db.entities.Message.update(id, { is_read: true }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['messages'] }),
  });

  const handleSend = async () => {
    if (!composeForm.recipient_email || !composeForm.content) return;
    setIsSendingEmail(true);
    try {
      const user = await db.auth.me();
      // Save to in-app message log
      await createMutation.mutateAsync(composeForm);

      // Send real email via backend
      const senderName = user?.full_name || user?.email || 'ClearSound Clinic';
      const html = `
        <div style="font-family:Inter,sans-serif;max-width:560px;margin:0 auto;background:#ffffff;">
          <div style="background:linear-gradient(135deg,#0891b2,#0e7490);padding:28px 24px;border-radius:12px 12px 0 0;">
            <h1 style="color:#fff;margin:0;font-size:18px;font-weight:700;">ClearSound Hearing Center</h1>
            <p style="color:#cffafe;margin:4px 0 0;font-size:12px;">Secure Message</p>
          </div>
          <div style="padding:24px;">
            <p style="color:#475569;font-size:13px;margin:0 0 4px;">Message from <strong style="color:#0f172a;">${senderName}</strong>:</p>
            ${composeForm.subject ? `<h2 style="font-size:16px;color:#0f172a;margin:12px 0 8px;">${composeForm.subject}</h2>` : ''}
            <div style="background:#f8fafc;border-left:3px solid #0891b2;padding:14px 16px;border-radius:0 8px 8px 0;margin:12px 0;">
              <p style="font-size:14px;color:#0f172a;margin:0;white-space:pre-wrap;">${composeForm.content}</p>
            </div>
            ${composeForm.is_urgent ? '<p style="color:#dc2626;font-size:12px;font-weight:600;margin-top:12px;">⚠ This message is marked URGENT</p>' : ''}
          </div>
          <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 24px;border-radius:0 0 12px 12px;text-align:center;">
            <p style="color:#94a3b8;font-size:11px;margin:0;">ClearSound Hearing Center · Secure Patient Communication</p>
          </div>
        </div>`;

      await fetch('/api/email/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('auth_token')}`,
        },
        body: JSON.stringify({
          to: composeForm.recipient_email,
          subject: composeForm.subject || `Message from ${senderName} – ClearSound Hearing`,
          html,
        }),
      });
    } catch (err) {
      console.warn('[Messages] Send error:', err.message);
    }
    setIsSendingEmail(false);
    setShowCompose(false);
    setComposeForm({ recipient_email: '', subject: '', content: '', is_urgent: false });
  };

  const myMessages = messages.filter(m =>
    m.recipient_email === currentUser?.email || m.sender_email === currentUser?.email
  );

  const filtered = myMessages.filter(m =>
    !search || m.subject?.toLowerCase().includes(search.toLowerCase()) ||
    m.content?.toLowerCase().includes(search.toLowerCase()) ||
    m.sender_name?.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = (msg) => {
    setSelectedMessage(msg);
    if (!msg.is_read && msg.recipient_email === currentUser?.email) {
      markRead.mutate(msg.id);
    }
  };

  return (
    <>
      <TopBar title="Messages" subtitle="Team collaboration" />
      <div className="flex-1 flex overflow-hidden">
        {/* Message List */}
        <div className="w-96 border-r border-border flex flex-col bg-card">
          <div className="p-3 border-b border-border">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted-foreground" />
                <Input placeholder="Search messages..." value={search} onChange={e => setSearch(e.target.value)} className="pl-8 h-8 text-xs" />
              </div>
              <Button size="sm" className="h-8" onClick={() => setShowCompose(true)}>
                <Plus className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-3 space-y-2">{[1,2,3].map(i => <div key={i} className="h-16 bg-muted animate-pulse rounded-lg" />)}</div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-12">
                <Inbox className="w-10 h-10 text-muted-foreground mb-2" />
                <p className="text-sm text-muted-foreground">No messages</p>
              </div>
            ) : (
              filtered.map(msg => {
                const isSelected = selectedMessage?.id === msg.id;
                const isUnread = !msg.is_read && msg.recipient_email === currentUser?.email;
                const senderInitials = msg.sender_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?';
                return (
                  <button
                    key={msg.id}
                    onClick={() => handleSelect(msg)}
                    className={`w-full text-left px-3 py-3 border-b border-border transition-colors ${
                      isSelected ? 'bg-primary/5 border-l-2 border-l-primary' : 'hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <Avatar className="h-8 w-8 mt-0.5">
                        <AvatarFallback className="bg-primary/10 text-primary text-[10px] font-medium">{senderInitials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <p className={`text-xs truncate ${isUnread ? 'font-bold text-foreground' : 'font-medium text-foreground/80'}`}>
                            {msg.sender_name || msg.sender_email}
                          </p>
                          <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                            {msg.created_date ? format(new Date(msg.created_date), 'MMM d') : ''}
                          </span>
                        </div>
                        <p className={`text-[11px] truncate ${isUnread ? 'font-semibold' : 'text-muted-foreground'}`}>{msg.subject || '(No subject)'}</p>
                        <p className="text-[10px] text-muted-foreground truncate mt-0.5">{msg.content}</p>
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        {isUnread && <div className="w-2 h-2 rounded-full bg-primary" />}
                        {msg.is_urgent && <AlertCircle className="w-3 h-3 text-destructive" />}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Message Detail */}
        <div className="flex-1 flex flex-col">
          {selectedMessage ? (
            <div className="flex-1 overflow-y-auto p-6">
              <div className="max-w-2xl">
                {selectedMessage.is_urgent && <Badge variant="destructive" className="text-[10px] mb-2">Urgent</Badge>}
                <h3 className="text-lg font-semibold mb-4">{selectedMessage.subject || '(No subject)'}</h3>
                <div className="flex items-center gap-3 mb-6 pb-4 border-b border-border">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                      {selectedMessage.sender_name?.split(' ').map(n => n[0]).join('').toUpperCase() || '?'}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium">{selectedMessage.sender_name}</p>
                    <p className="text-xs text-muted-foreground">
                      To: {selectedMessage.recipient_name || selectedMessage.recipient_email} • {selectedMessage.created_date ? format(new Date(selectedMessage.created_date), 'MMM d, yyyy h:mm a') : ''}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{selectedMessage.content}</p>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Mail className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">Select a message to view</p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compose Dialog */}
      <Dialog open={showCompose} onOpenChange={v => { if (!isSendingEmail) setShowCompose(v); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="w-4 h-4" /> New Message
            </DialogTitle>
            {currentUser && (
              <p className="text-xs text-muted-foreground pt-1">
                Sending as <span className="font-medium text-foreground">{currentUser.full_name}</span>
              </p>
            )}
          </DialogHeader>
          <div className="space-y-3 py-3">
            <div>
              <Label className="text-xs">To (email address)</Label>
              <Input
                value={composeForm.recipient_email}
                onChange={e => setComposeForm(p => ({ ...p, recipient_email: e.target.value }))}
                placeholder="recipient@example.com"
              />
            </div>
            <div>
              <Label className="text-xs">Subject <span className="text-muted-foreground">(optional)</span></Label>
              <Input
                value={composeForm.subject}
                onChange={e => setComposeForm(p => ({ ...p, subject: e.target.value }))}
                placeholder="e.g. Your upcoming appointment"
              />
            </div>
            <div>
              <Label className="text-xs">Message</Label>
              <Textarea
                value={composeForm.content}
                onChange={e => setComposeForm(p => ({ ...p, content: e.target.value }))}
                rows={6}
                placeholder="Type your message here..."
              />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={composeForm.is_urgent}
                onCheckedChange={v => setComposeForm(p => ({ ...p, is_urgent: v }))}
              />
              <Label className="text-xs text-muted-foreground">Mark as urgent</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCompose(false)} disabled={isSendingEmail}>Cancel</Button>
            <Button
              onClick={handleSend}
              disabled={!composeForm.recipient_email || !composeForm.content || isSendingEmail}
            >
              <><Send className="w-3.5 h-3.5 mr-1.5" /> Send</>

            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}