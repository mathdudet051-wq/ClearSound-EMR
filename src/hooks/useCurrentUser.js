import { db } from "@/api/base44Client";

import { useState, useEffect } from 'react';

let cachedUser = null;
const listeners = new Set();

export function useCurrentUser() {
  const [user, setUser] = useState(cachedUser);

  useEffect(() => {
    const update = (u) => setUser(u);
    listeners.add(update);

    if (!cachedUser) {
      db.auth.me().then(u => {
        cachedUser = u;
        listeners.forEach(fn => fn(u));
      }).catch(() => {});
    }

    return () => listeners.delete(update);
  }, []);

  const isAdmin = user?.role === 'admin';
  const isAudiologist = user?.role === 'audiologist' || user?.role === 'admin';
  const isFrontDesk = user?.role === 'front_desk' || user?.role === 'admin';
  const isBilling = user?.role === 'billing' || user?.role === 'admin';
  // 'user' role = default Base44 role assigned to newly registered users (patients logging in via portal)
  const isPatient = user?.role === 'patient' || user?.role === 'user';
  const isStaff = !isPatient && !!user;

  // What each role can do
  const can = {
    viewPatients:     isAdmin || isAudiologist || isFrontDesk,
    editPatients:     isAdmin || isAudiologist,
    viewNotes:        isAdmin || isAudiologist,
    editNotes:        isAdmin || isAudiologist,
    viewAppointments: isAdmin || isAudiologist || isFrontDesk,
    editAppointments: isAdmin || isFrontDesk,   // audiologists view-only
    viewMessages:     true,                      // all staff can message
    viewInventory:    isAdmin || isAudiologist || isBilling,
    viewBilling:      isAdmin || isBilling,
    viewSettings:     isAdmin,
    inviteUsers:      isAdmin,
    viewAudiograms:   isAdmin || isAudiologist,
  };

  return { user, isAdmin, isAudiologist, isFrontDesk, isBilling, isPatient, isStaff, can };
}