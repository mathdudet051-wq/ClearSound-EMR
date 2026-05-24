import { db } from "@/api/base44Client";

import React, { useState, useEffect } from 'react';
import { Ear, ArrowRight, Lock, Stethoscope, Building2, ChevronLeft, MapPin, Shield, Users, Activity, Plus, CheckCircle2, AlertCircle } from 'lucide-react';

import { Label } from '@/components/ui/label';

export default function PatientPortalLogin() {
  const [step, setStep] = useState('choose');
  const [hovering, setHovering] = useState(null);
  const [loginType, setLoginType] = useState(null); // 'staff' | 'patient'
  const [allClinics, setAllClinics] = useState([]);
  const [selectedClinic, setSelectedClinic] = useState(null);
  const [clinicsLoaded, setClinicsLoaded] = useState(false);

  // New clinic form state
  const [newClinicName, setNewClinicName] = useState('');
  const [newClinicAddress, setNewClinicAddress] = useState('');
  const [newClinicPhone, setNewClinicPhone] = useState('');
  const [addressError, setAddressError] = useState('');
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(false);

  useEffect(() => {
    db.entities.ClinicSettings.list().then(r => {
      setAllClinics(r);
      if (r[0]) setSelectedClinic(r[0]);
      setClinicsLoaded(true);
    }).catch(() => setClinicsLoaded(true));
  }, []);

  const clinicName = selectedClinic?.clinic_name || 'ClearSound Hearing Center';
  const clinicAddress = selectedClinic?.address || '';
  const clinicPhone = selectedClinic?.phone || '';
  const mapQuery = encodeURIComponent(clinicAddress || clinicName);
  const hasExistingClinics = allClinics.length > 0;

  const handleStaffLogin = () => db.auth.redirectToLogin(window.location.origin + '/dashboard');
  const handlePatientLogin = () => db.auth.redirectToLogin(window.location.origin + '/patient-portal/dashboard');

  const goStaff = () => {
    setLoginType('staff');
    if (hasExistingClinics) {
      // Show clinic picker / existing flow
      setStep('staff-existing');
    } else {
      // No clinic exists — go straight to create
      setStep('staff-new');
    }
  };

  const goPatient = () => {
    setLoginType('patient');
    setStep('clinic');
  };

  const handleCreateClinic = async () => {
    setAddressError('');
    if (!newClinicName.trim()) {
      setAddressError('Clinic name is required.');
      return;
    }
    // Store pending clinic info in sessionStorage so Dashboard can pick it up after login
    sessionStorage.setItem('pending_clinic', JSON.stringify({
      clinic_name: newClinicName.trim(),
      address: newClinicAddress.trim(),
      phone: newClinicPhone.trim(),
      booking_open: true,
    }));
    setCreated(true);
    setTimeout(() => {
      handleStaffLogin();
    }, 1500);
  };

  if (!clinicsLoaded) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Background glows */}
      <div className="absolute top-[-120px] right-[-80px] w-[500px] h-[500px] rounded-full bg-cyan-500/8 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-100px] left-[-60px] w-[400px] h-[400px] rounded-full bg-blue-700/8 blur-3xl pointer-events-none" />

      {/* Logo */}
      <div className="flex flex-col items-center mb-8 z-10">
        <div className="relative mb-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-2xl shadow-cyan-500/40">
            <Ear className="w-8 h-8 text-white" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center border-2 border-slate-900">
            <Shield className="w-3 h-3 text-white" />
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
          {hasExistingClinics ? clinicName : 'Hearing Care EMR'}
        </h1>
        <p className="text-xs text-slate-400 mt-1.5 tracking-[0.2em] uppercase font-medium">Hearing Care EMR</p>
      </div>

      <div className="w-full max-w-md z-10">

        {/* STEP 1: Choose Role */}
        {step === 'choose' && (
          <div className="bg-white/[0.06] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl">
            <h2 className="text-xl font-semibold text-white text-center mb-1">
              {hasExistingClinics ? 'Welcome back' : 'Get Started'}
            </h2>
            <p className="text-sm text-slate-400 text-center mb-8">
              {hasExistingClinics ? 'How would you like to sign in?' : 'Set up your clinic or sign in as a patient'}
            </p>

            {/* Staff */}
            <button
              onClick={goStaff}
              onMouseEnter={() => setHovering('staff')}
              onMouseLeave={() => setHovering(null)}
              className={`w-full p-5 rounded-2xl border-2 text-left flex items-center gap-4 transition-all duration-200 mb-3 ${
                hovering === 'staff' ? 'border-cyan-400 bg-cyan-500/15 shadow-lg shadow-cyan-500/10' : 'border-white/10 bg-white/5 hover:border-cyan-400/50'
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${hovering === 'staff' ? 'bg-cyan-500 shadow-lg shadow-cyan-500/30' : 'bg-white/10'}`}>
                <Stethoscope className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">Staff / Clinician</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {hasExistingClinics ? 'Sign in to the existing clinic' : 'Create your clinic & sign in'}
                </p>
              </div>
              <div className={`flex items-center gap-1 transition-all ${hovering === 'staff' ? 'translate-x-0.5' : ''}`}>
                <Lock className={`w-3.5 h-3.5 ${hovering === 'staff' ? 'text-cyan-400' : 'text-slate-500'}`} />
                <ArrowRight className={`w-4 h-4 ${hovering === 'staff' ? 'text-cyan-400' : 'text-slate-500'}`} />
              </div>
            </button>

            <div className="flex items-center gap-3 my-4">
              <div className="flex-1 h-px bg-white/[0.06]" />
              <span className="text-[11px] text-slate-600 font-medium uppercase tracking-wider">or</span>
              <div className="flex-1 h-px bg-white/[0.06]" />
            </div>

            {/* Patient */}
            <button
              onClick={goPatient}
              onMouseEnter={() => setHovering('patient')}
              onMouseLeave={() => setHovering(null)}
              className={`w-full p-5 rounded-2xl border-2 text-left flex items-center gap-4 transition-all duration-200 ${
                hovering === 'patient' ? 'border-blue-400 bg-blue-500/15 shadow-lg shadow-blue-500/10' : 'border-white/10 bg-white/5 hover:border-blue-400/50'
              }`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-all ${hovering === 'patient' ? 'bg-blue-500 shadow-lg shadow-blue-500/30' : 'bg-white/10'}`}>
                <Users className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-white">Patient Portal</p>
                <p className="text-xs text-slate-400 mt-0.5">View appointments, audiograms & results</p>
              </div>
              <ArrowRight className={`w-4 h-4 transition-all ${hovering === 'patient' ? 'text-blue-400 translate-x-0.5' : 'text-slate-500'}`} />
            </button>

            {/* Trust strip */}
            <div className="mt-6 pt-5 border-t border-white/[0.06] grid grid-cols-3 gap-3">
              {[
                { icon: Shield, label: 'HIPAA', sub: 'Compliant' },
                { icon: Lock, label: 'Encrypted', sub: 'Data' },
                { icon: Activity, label: 'Real-time', sub: 'Sync' },
              ].map(({ icon: Icon, label, sub }) => (
                <div key={label} className="flex flex-col items-center gap-1">
                  <Icon className="w-4 h-4 text-cyan-500/70" />
                  <p className="text-[10px] font-semibold text-slate-400">{label}</p>
                  <p className="text-[9px] text-slate-600">{sub}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP: Staff — existing clinic(s) — pick or create new */}
        {step === 'staff-existing' && (
          <div className="bg-white/[0.06] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl">
            <button onClick={() => setStep('choose')} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white mb-6 transition-colors">
              <ChevronLeft className="w-3.5 h-3.5" /> Back
            </button>
            <h2 className="text-lg font-semibold text-white mb-1">Staff Sign In</h2>
            <p className="text-sm text-slate-400 mb-4">Select your clinic to continue</p>

            {/* Clinic list */}
            <div className="space-y-2 mb-4">
              {allClinics.map(c => (
                <button
                  key={c.id}
                  onClick={() => setSelectedClinic(c)}
                  className={`w-full p-4 rounded-2xl border-2 text-left flex items-center gap-3 transition-all ${
                    selectedClinic?.id === c.id ? 'border-cyan-400 bg-cyan-500/15' : 'border-white/10 bg-white/5 hover:border-cyan-400/50'
                  }`}
                >
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center flex-shrink-0">
                    <Stethoscope className="w-4 h-4 text-white" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{c.clinic_name}</p>
                    {c.address && <p className="text-xs text-slate-400 truncate flex items-center gap-1"><MapPin className="w-3 h-3 flex-shrink-0" />{c.address}</p>}
                  </div>
                  {selectedClinic?.id === c.id && <CheckCircle2 className="w-4 h-4 text-cyan-400 flex-shrink-0" />}
                </button>
              ))}
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setStep('staff-new')}
                className="flex-1 py-2.5 rounded-2xl border border-white/20 text-slate-300 text-xs font-medium hover:bg-white/5 transition-colors flex items-center justify-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> New clinic
              </button>
              <button
                onClick={handleStaffLogin}
                disabled={!selectedClinic}
                className="flex-1 py-2.5 rounded-2xl font-semibold text-sm transition-all text-white bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 disabled:opacity-40 shadow-lg shadow-cyan-500/20"
              >
                Sign In →
              </button>
            </div>

            {selectedClinic?.address && (
              <div className="mt-4 h-36 w-full rounded-2xl overflow-hidden border border-white/10">
                <iframe title="Clinic Location" width="100%" height="100%" style={{ border: 0 }} loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://maps.google.com/maps?q=${encodeURIComponent(selectedClinic.address)}&output=embed&z=15`} />
              </div>
            )}
          </div>
        )}

        {/* STEP: Staff — create new clinic */}
        {step === 'staff-new' && (
          <div className="bg-white/[0.06] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl">
            <button onClick={() => setStep(hasExistingClinics ? 'staff-existing' : 'choose')} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white mb-6 transition-colors">
              <ChevronLeft className="w-3.5 h-3.5" /> Back
            </button>
            <h2 className="text-lg font-semibold text-white mb-1">
              {hasExistingClinics ? 'New Clinic Setup' : 'Set Up Your Clinic'}
            </h2>
            <p className="text-sm text-slate-400 mb-6">
              {hasExistingClinics
                ? 'Create a new team at a different address.'
                : "No clinic exists yet. Create yours and you'll be the admin."}
            </p>

            {created ? (
              <div className="flex flex-col items-center py-8 gap-3">
                <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center">
                  <CheckCircle2 className="w-7 h-7 text-emerald-400" />
                </div>
                <p className="text-sm font-semibold text-white">Clinic info saved!</p>
                <p className="text-xs text-slate-400 text-center">Redirecting to sign in. Your clinic will be created after login…</p>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <Label className="text-xs font-medium text-slate-300 mb-1.5 block">
                    Clinic Name <span className="text-red-400">*</span>
                  </Label>
                  <input
                    type="text"
                    placeholder="e.g. Westside Hearing Clinic"
                    value={newClinicName}
                    onChange={e => { setNewClinicName(e.target.value); setAddressError(''); }}
                    className={`w-full rounded-xl bg-white/10 border text-white placeholder:text-slate-500 px-4 py-2.5 text-sm focus:outline-none transition-colors ${
                      addressError ? 'border-red-400 focus:border-red-400' : 'border-white/20 focus:border-cyan-400'
                    }`}
                  />
                  {addressError && (
                    <p className="text-xs text-red-400 mt-1.5 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> {addressError}
                    </p>
                  )}
                </div>

                <div>
                  <Label className="text-xs font-medium text-slate-300 mb-1.5 block">Clinic Address</Label>
                  <input
                    type="text"
                    placeholder="123 Main St, City, State"
                    value={newClinicAddress}
                    onChange={e => setNewClinicAddress(e.target.value)}
                    className="w-full rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-500 px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>

                <div>
                  <Label className="text-xs font-medium text-slate-300 mb-1.5 block">Phone Number</Label>
                  <input
                    type="tel"
                    placeholder="+1 (555) 000-0000"
                    value={newClinicPhone}
                    onChange={e => setNewClinicPhone(e.target.value)}
                    className="w-full rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-500 px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                  />
                </div>

                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => setStep(hasExistingClinics ? 'staff-existing' : 'choose')}
                    className="flex-1 py-3 rounded-2xl border border-white/20 text-slate-300 text-sm font-medium hover:bg-white/5 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateClinic}
                    disabled={creating}
                    className="flex-1 py-3 rounded-2xl font-semibold text-sm transition-all shadow-lg text-white bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-400 hover:to-purple-500 disabled:opacity-60"
                  >
                    {creating ? 'Creating…' : 'Create & Sign In →'}
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP: Patient — confirm clinic */}
        {step === 'clinic' && loginType === 'patient' && (
          <div className="bg-white/[0.06] backdrop-blur-2xl border border-white/[0.08] rounded-3xl overflow-hidden shadow-2xl">
            <div className="p-6 sm:p-8">
              <button onClick={() => setStep('choose')} className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white mb-6 transition-colors">
                <ChevronLeft className="w-3.5 h-3.5" /> Back
              </button>
              <h2 className="text-lg font-semibold text-white mb-1">Your clinic</h2>
              <p className="text-sm text-slate-400 mb-5">Sign in to access your hearing care records</p>

              {hasExistingClinics ? (
                <>
                  <div className="p-4 rounded-2xl border border-white/10 bg-white/5 flex items-start gap-3 mb-5">
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br from-blue-400 to-blue-600">
                      <Building2 className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{clinicName}</p>
                      {clinicAddress && <p className="text-xs text-slate-300 mt-0.5 flex items-center gap-1"><MapPin className="w-3 h-3" />{clinicAddress}</p>}
                      {clinicPhone && <p className="text-xs text-slate-400 mt-0.5">{clinicPhone}</p>}
                    </div>
                  </div>
                  <p className="text-xs text-slate-400 text-center mb-4">After signing in, your provider will be automatically detected from your records.</p>
                </>
              ) : (
                <div className="p-5 rounded-2xl border border-white/10 bg-white/5 text-center mb-5">
                  <p className="text-sm text-slate-300">No clinic has been set up yet.</p>
                  <p className="text-xs text-slate-500 mt-1">Ask your clinic admin to set up the system first.</p>
                </div>
              )}
            </div>

            {clinicAddress && (
              <div className="h-40 w-full border-t border-white/10">
                <iframe title="Clinic Location" width="100%" height="100%" style={{ border: 0 }} loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://maps.google.com/maps?q=${mapQuery}&output=embed&z=15`} />
              </div>
            )}

            <div className="p-5 pt-4 flex gap-2">
              <button onClick={() => setStep('choose')} className="flex-1 py-3 rounded-2xl border border-white/20 text-slate-300 text-sm font-medium hover:bg-white/5 transition-colors">
                Back
              </button>
              <button
                onClick={handlePatientLogin}
                className="flex-1 py-3 rounded-2xl font-semibold text-sm transition-all shadow-lg text-white bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-400 hover:to-blue-500 shadow-blue-500/20"
              >
                Sign In →
              </button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-8 text-xs text-slate-600 text-center z-10">
        Protected by secure authentication · Your health data is encrypted
      </p>
    </div>
  );
}