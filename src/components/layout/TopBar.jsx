import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import { Bell, Search, ChevronDown, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

import {
  DropdownMenu, DropdownMenuContent, DropdownMenuTrigger, DropdownMenuSeparator
} from '@/components/ui/dropdown-menu';
import { format, isToday } from 'date-fns';
import { useQuery } from '@tanstack/react-query';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';

export default function TopBar({ title, subtitle, actions }) {
  const [user, setUser] = useState(null);
  const [dismissedIds, setDismissedIds] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('dismissed_notifications') || '[]'); } catch { return []; }
  });

  const loadUser = () => db.auth.me().then(setUser).catch(() => {});

  useEffect(() => {
    loadUser();
    // Re-load user when name is updated from Settings
    const handler = () => loadUser();
    window.addEventListener('user-updated', handler);
    return () => window.removeEventListener('user-updated', handler);
  }, []);

  const { data: appointments = [] } = useQuery({
    queryKey: ['appointments-notifications'],
    queryFn: () => db.entities.Appointment.list('-date_time', 100),
    refetchInterval: 60000,
  });

  const { data: messages = [] } = useQuery({
    queryKey: ['messages-notifications'],
    queryFn: () => db.entities.Message.list('-created_date', 50),
    refetchInterval: 30000,
  });

  useRealtimeQuery('Appointment', 'appointments-notifications');
  useRealtimeQuery('Message', 'messages-notifications');

  const todayApts = appointments.filter(a =>
    a.date_time && isToday(new Date(a.date_time)) &&
    a.status !== 'cancelled' && a.status !== 'completed' &&
    !dismissedIds.includes(`apt-${a.id}`)
  );
  const unreadMessages = messages.filter(m =>
    !m.is_read && m.recipient_email === user?.email && !dismissedIds.includes(`msg-${m.id}`)
  );
  const totalNotifications = todayApts.length + unreadMessages.length;

  const dismiss = (key) => {
    const updated = [...dismissedIds, key];
    setDismissedIds(updated);
    sessionStorage.setItem('dismissed_notifications', JSON.stringify(updated));
  };

  const initials = user?.full_name
    ? user.full_name.split(' ').map(n => n[0]).join('').toUpperCase()
    : 'U';

  return (
    <header className="h-16 border-b border-border bg-card flex items-center justify-between px-6 shrink-0">
      <div>
        <h2 className="text-lg font-semibold text-foreground">{title}</h2>
        {subtitle && <p className="text-xs text-muted-foreground">{subtitle}</p>}
      </div>

      <div className="flex items-center gap-3">
        {actions && <div className="flex items-center gap-2">{actions}</div>}

        <div className="relative hidden md:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search patients, appointments..." className="pl-9 w-72 h-9 text-sm bg-muted/50" />
        </div>

        {/* Notifications Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative h-9 w-9">
              <Bell className="w-[18px] h-[18px] text-muted-foreground" />
              {totalNotifications > 0 && (
                <span className="absolute top-1 right-1 min-w-[16px] h-4 bg-destructive text-destructive-foreground text-[9px] font-bold rounded-full flex items-center justify-center px-0.5">
                  {totalNotifications}
                </span>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="px-3 py-2 border-b border-border">
              <p className="text-sm font-semibold">Notifications</p>
              {totalNotifications === 0 && <p className="text-xs text-muted-foreground">All caught up!</p>}
            </div>

            {todayApts.length > 0 && (
              <>
                <div className="px-3 pt-2 pb-1">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Today's Appointments ({todayApts.length})</p>
                </div>
                {todayApts.slice(0, 4).map(a => (
                  <div key={a.id} className="flex items-center gap-1 px-2 hover:bg-muted/50">
                    <div className="flex-1 py-2 px-1">
                      <p className="text-sm font-medium">{a.patient_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.date_time ? format(new Date(a.date_time), 'h:mm a') : ''} • {a.type?.replace(/_/g, ' ')}
                      </p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); dismiss(`apt-${a.id}`); }}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {todayApts.length > 4 && (
                  <div className="px-3 py-1">
                    <p className="text-xs text-muted-foreground">+{todayApts.length - 4} more</p>
                  </div>
                )}
              </>
            )}

            {unreadMessages.length > 0 && (
              <>
                <DropdownMenuSeparator />
                <div className="px-3 pt-2 pb-1">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Unread Messages ({unreadMessages.length})</p>
                </div>
                {unreadMessages.slice(0, 3).map(m => (
                  <div key={m.id} className="flex items-center gap-1 px-2 hover:bg-muted/50">
                    <div className="flex-1 py-2 px-1">
                      <p className="text-sm font-medium">{m.sender_name || m.sender_email}</p>
                      <p className="text-xs text-muted-foreground truncate max-w-[210px]">{m.subject || m.content}</p>
                    </div>
                    <button
                      onClick={(e) => { e.stopPropagation(); dismiss(`msg-${m.id}`); }}
                      className="p-1 rounded hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </>
            )}

            {totalNotifications === 0 && (
              <div className="px-3 py-4 text-center text-sm text-muted-foreground">
                No new notifications
              </div>
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-2 pl-3 pr-2 py-1.5 rounded-lg hover:bg-muted transition-colors">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-primary text-primary-foreground text-xs font-medium">
                  {initials}
                </AvatarFallback>
              </Avatar>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium leading-tight">{user?.full_name || 'User'}</p>
                <p className="text-[11px] text-muted-foreground capitalize">{user?.role || 'Staff'}</p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <div className="px-3 py-2 text-xs text-muted-foreground border-b border-border mb-1">
              {user?.email}
            </div>
            <button className="w-full text-left px-3 py-1.5 text-sm hover:bg-muted rounded transition-colors" onClick={() => db.auth.logout()}>
              Sign Out
            </button>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}