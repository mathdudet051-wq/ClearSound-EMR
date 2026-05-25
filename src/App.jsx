import React from 'react';
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import AppLayout from './components/layout/AppLayout';
import PinLockScreen from './components/PinLockScreen';
import { isPinSessionValid } from './lib/pinUtils';
import PatientPortalLogin from './pages/PatientPortalLogin';
import Login from './pages/Login';
import PatientPortal from './pages/PatientPortal';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import PatientDetail from './pages/PatientDetail';
import Appointments from './pages/Appointments';
import ClinicalNotes from './pages/ClinicalNotes';
import Messages from './pages/Messages';
import Settings from './pages/Settings';
import Billing from './pages/Billing';

const STAFF_ROLES = ['admin', 'audiologist', 'front_desk', 'billing', 'staff'];

const AppRoutes = () => {
  const { isLoadingAuth, isAuthenticated, user } = useAuth();
  const location = useLocation();
  const [pinVerified, setPinVerified] = React.useState(() => isPinSessionValid());

  if (isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-slate-900">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-cyan-400 rounded-full animate-spin" />
      </div>
    );
  }

  const isStaff = isAuthenticated && STAFF_ROLES.includes(user?.role);
  const isPatient = isAuthenticated && user?.role === 'patient';

  return (
    <Routes>
      {/* Public landing — staff/patient chooser */}
      <Route path="/" element={
        !isAuthenticated ? <PatientPortalLogin /> :
        isStaff ? <Navigate to="/dashboard" replace /> :
        <Navigate to="/patient-portal/dashboard" replace />
      } />

      {/* Login page (reached from PatientPortalLogin with ?redirect=&role=) */}
      <Route path="/login" element={
        !isAuthenticated ? <Login /> :
        isStaff ? <Navigate to="/dashboard" replace /> :
        <Navigate to="/patient-portal/dashboard" replace />
      } />

      {/* Patient portal */}
      <Route path="/patient-portal/dashboard" element={
        !isAuthenticated
          ? <Navigate to="/login?redirect=/patient-portal/dashboard&role=patient" replace />
          : isStaff
          ? <Navigate to="/dashboard" replace />
          : !pinVerified
          ? <PinLockScreen onUnlocked={() => setPinVerified(true)} onNoPinSet={() => setPinVerified(true)} />
          : <PatientPortal />
      } />

      {/* Staff routes */}
      <Route element={
        !isAuthenticated
          ? <Navigate to={`/login?redirect=${location.pathname}`} replace />
          : isPatient
          ? <Navigate to="/patient-portal/dashboard" replace />
          : !pinVerified
          ? <PinLockScreen onUnlocked={() => setPinVerified(true)} onNoPinSet={() => setPinVerified(true)} />
          : <AppLayout />
      }>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/patients" element={<Patients />} />
        <Route path="/patients/:id" element={<PatientDetail />} />
        <Route path="/appointments" element={<Appointments />} />
        <Route path="/clinical-notes" element={<ClinicalNotes />} />
        <Route path="/messages" element={<Messages />} />
        <Route path="/billing" element={<Billing />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={
        !isAuthenticated ? <Navigate to="/" replace /> :
        isStaff ? <Navigate to="/dashboard" replace /> :
        <Navigate to="/patient-portal/dashboard" replace />
      } />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <AppRoutes />
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  );
}

export default App;
