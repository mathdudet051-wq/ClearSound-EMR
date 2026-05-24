import React from 'react';
import { useCurrentUser } from '@/hooks/useCurrentUser';
import { ShieldOff } from 'lucide-react';

/**
 * Renders children only if the condition is met.
 * Otherwise shows an "Access Restricted" notice.
 * @param {boolean} allow - if true, render children
 * @param {string} message - optional custom message
 */
export default function RoleGate({ allow, message, children }) {
  const { user } = useCurrentUser();

  // Still loading user
  if (!user) return null;

  if (!allow) {
    return (
      <div className="flex-1 flex items-center justify-center p-12">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
            <ShieldOff className="w-8 h-8 text-muted-foreground" />
          </div>
          <h3 className="text-base font-semibold text-foreground mb-2">Access Restricted</h3>
          <p className="text-sm text-muted-foreground">
            {message || `Your role (${user.role || 'staff'}) does not have permission to view this page. Please contact your administrator.`}
          </p>
        </div>
      </div>
    );
  }

  return children;
}