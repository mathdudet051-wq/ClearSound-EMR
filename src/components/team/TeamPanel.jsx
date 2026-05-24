import { db } from "@/api/base44Client";

import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

import { Users, UserPlus, Trash2, Shield, ChevronDown } from 'lucide-react';
import InviteTeamModal from './InviteTeamModal';
import ChangeRoleModal from './ChangeRoleModal';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useRealtimeQuery } from '@/hooks/useRealtimeQuery';

const ROLE_COLORS = {
  admin:      'bg-purple-100 text-purple-700 border-purple-200',
  audiologist:'bg-cyan-100 text-cyan-700 border-cyan-200',
  front_desk: 'bg-emerald-100 text-emerald-700 border-emerald-200',
  billing:    'bg-amber-100 text-amber-700 border-amber-200',
  user:       'bg-slate-100 text-slate-600 border-slate-200',
};

const ROLE_LABELS = {
  admin:      'Admin',
  audiologist:'Audiologist',
  front_desk: 'Front Desk',
  billing:    'Billing',
  user:       'Patient',
};

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export default function TeamPanel() {
  const [showInvite, setShowInvite] = useState(false);
  const [changeRoleTarget, setChangeRoleTarget] = useState(null);
  const [showSelfRole, setShowSelfRole] = useState(false);
  const { user: currentUser, isAdmin } = useCurrentUser();
  const queryClient = useQueryClient();

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.User.delete(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['team-users'] }),
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['team-users'],
    queryFn: () => db.entities.User.list(),
  });

  // Only show staff (not patients — patients have role='user', the Base44 default)
  const STAFF_ROLES = ['admin', 'audiologist', 'front_desk', 'billing'];
  const users = allUsers.filter(u => STAFF_ROLES.includes(u.role));

  useRealtimeQuery('User', 'team-users');

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <Users className="w-4 h-4" /> Team Members
            </CardTitle>
            {isAdmin && (
              <Button size="sm" className="h-8 gap-1.5 text-xs" onClick={() => setShowInvite(true)}>
                <UserPlus className="w-3.5 h-3.5" /> Invite
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {isAdmin ? 'Manage your clinic team.' : 'Your clinic\'s active team members.'}
          </p>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <div className="text-center py-8">
              <Users className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No team members yet</p>
              {isAdmin && (
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setShowInvite(true)}>
                  <UserPlus className="w-3.5 h-3.5 mr-1.5" /> Invite your first team member
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-2">
              {users.map(u => (
                <div key={u.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/30 hover:bg-muted/50 transition-colors">
                  <Avatar className="h-9 w-9 flex-shrink-0">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                      {getInitials(u.full_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {u.full_name || 'Pending invite'}
                      {u.id === currentUser?.id && (
                        <span className="ml-1.5 text-[10px] text-muted-foreground font-normal">(you)</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">{u.email}</p>
                  </div>
                  <Badge variant="outline" className={`text-[10px] flex-shrink-0 ${ROLE_COLORS[u.role] || ROLE_COLORS.user}`}>
                    {ROLE_LABELS[u.role] || u.role || 'Staff'}
                  </Badge>
                  {isAdmin && (
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {u.id === currentUser?.id ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs text-muted-foreground hover:text-primary gap-1 px-2"
                          onClick={() => setShowSelfRole(true)}
                        >
                          <Shield className="w-3 h-3" /> My Role
                        </Button>
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-primary"
                            title="Change role"
                            onClick={() => setChangeRoleTarget(u)}
                          >
                            <Shield className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-destructive"
                            onClick={() => { if (window.confirm(`Remove ${u.full_name || u.email} from the team?`)) deleteMutation.mutate(u.id); }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <InviteTeamModal open={showInvite} onClose={() => setShowInvite(false)} />
      {changeRoleTarget && (
        <ChangeRoleModal
          open={!!changeRoleTarget}
          onClose={() => setChangeRoleTarget(null)}
          targetUser={changeRoleTarget}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['team-users'] })}
        />
      )}
      {showSelfRole && currentUser && (
        <ChangeRoleModal
          open={showSelfRole}
          onClose={() => setShowSelfRole(false)}
          targetUser={currentUser}
          isSelf={true}
          onSuccess={() => queryClient.invalidateQueries({ queryKey: ['team-users'] })}
        />
      )}
    </>
  );
}