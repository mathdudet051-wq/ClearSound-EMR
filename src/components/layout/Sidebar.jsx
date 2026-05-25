import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { LayoutDashboard, Users, Calendar, FileText, Settings, Ear, MessageSquare, Receipt } from 'lucide-react';
import { useCurrentUser } from '@/hooks/useCurrentUser';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'audiologist', 'front_desk', 'billing', 'staff'] },
  { path: '/patients', label: 'Patients', icon: Users, roles: ['admin', 'audiologist', 'front_desk', 'staff'] },
  { path: '/appointments', label: 'Appointments', icon: Calendar, roles: ['admin', 'audiologist', 'front_desk', 'staff'] },
  { path: '/clinical-notes', label: 'Clinical Notes', icon: FileText, roles: ['admin', 'audiologist', 'staff'] },
  { path: '/messages', label: 'Messages', icon: MessageSquare, roles: ['admin', 'audiologist', 'front_desk', 'billing', 'staff'] },
  { path: '/billing', label: 'Billing', icon: Receipt, roles: ['admin', 'billing', 'front_desk', 'staff'] },
  { path: '/settings', label: 'Settings', icon: Settings, roles: ['admin', 'staff'] },
];

export default function Sidebar() {
  const location = useLocation();
  const { user } = useCurrentUser();

  const visibleItems = navItems.filter(item =>
    !user?.role || item.roles.includes(user.role)
  );

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-sidebar flex flex-col z-40">
      {/* Logo */}
      <div className="h-16 flex items-center gap-3 px-5 border-b border-sidebar-border shrink-0">
        <div className="w-8 h-8 rounded-lg bg-sidebar-primary flex items-center justify-center">
          <Ear className="w-4 h-4 text-sidebar-primary-foreground" />
        </div>
        <div>
          <p className="text-sm font-bold text-sidebar-foreground leading-tight">ClearSound</p>
          <p className="text-[10px] text-sidebar-foreground/50 tracking-wider uppercase">Hearing EMR</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {visibleItems.map(({ path, label, icon: Icon }) => {
          const isActive = location.pathname === path || location.pathname.startsWith(path + '/');
          return (
            <Link
              key={path}
              to={path}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      {user && (
        <div className="px-4 py-3 border-t border-sidebar-border shrink-0">
          <p className="text-xs font-medium text-sidebar-foreground truncate">{user.full_name}</p>
          <p className="text-[10px] text-sidebar-foreground/50 truncate capitalize">{user.role || 'Staff'}</p>
        </div>
      )}
    </aside>
  );
}