import React from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import AppLayout from './components/layout/AppLayout';
import PinLockScreen from './components/PinLockScreen';
import { isPinSessionValid, clearPinSession } from './lib/pinUtils';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetail from './pages/PatientDetail';
import Appointments from './pages/Appointments';
import ClinicalNotes from './pages/ClinicalNotes';
import Messages from './pages/Messages';
import Settings from './pages/Settings';
import PatientPortal from './pages/PatientPortal';
import PatientPortalLogin from './pages/PatientPortalLogin';
import Billing from './pages/Billing';

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin, user: authUser } = useAuth();
  const [pinVerified, setPinVerified] = React.useState(() => isPinSessionValid());

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // If a patient (role='patient') somehow lands on the staff app, redirect them to the portal
  if (authUser && authUser.role === 'patient') {
    window.location.href = '/patient-portal/dashboard';
    return null;
  }

  // PIN lock for staff — only enforce if user has a PIN set
  if (!pinVerified && authUser) {
    return <PinLockScreen onUnlocked={() => setPinVerified(true)} onNoPinSet={() => setPinVerified(true)} />;
  }

  // Render the main app
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/patients/:id" element={<PatientDetail />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/clinical-notes" element={<ClinicalNotes />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};

const PublicRoutes = () => (
  <Routes>
    <Route path="/" element={<PatientPortalLogin />} />
    <Route path="/patient-portal/dashboard" element={<PatientPortal />} />
    <Route path="*" element={<AuthenticatedApp />} />
  </Routes>
);

function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <PublicRoutes />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App