import { useAuth } from '@/lib/AuthContext';

export function useCurrentUser() {
  const { user } = useAuth();

  const isAdmin = user?.role === 'admin';
  const isAudiologist = user?.role === 'audiologist' || user?.role === 'admin';
  const isFrontDesk = user?.role === 'front_desk' || user?.role === 'admin';
  const isBilling = user?.role === 'billing' || user?.role === 'admin';
  const isPatient = user?.role === 'patient';
  const isStaff = !isPatient && !!user;

  const can = {
    viewPatients:     isAdmin || isAudiologist || isFrontDesk,
    editPatients:     isAdmin || isAudiologist,
    viewNotes:        isAdmin || isAudiologist,
    editNotes:        isAdmin || isAudiologist,
    viewAppointments: isAdmin || isAudiologist || isFrontDesk,
    editAppointments: isAdmin || isFrontDesk,
    viewMessages:     true,
    viewInventory:    isAdmin || isAudiologist || isBilling,
    viewBilling:      isAdmin || isBilling,
    viewSettings:     isAdmin,
    inviteUsers:      isAdmin,
    viewAudiograms:   isAdmin || isAudiologist,
  };

  return { user, isAdmin, isAudiologist, isFrontDesk, isBilling, isPatient, isStaff, can };
}
