import React, { useState } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { Ear, Shield, Lock, Activity } from 'lucide-react';

export default function Login({ onLoginSuccess }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        if (!fullName.trim()) { setError('Full name is required'); setLoading(false); return; }
        await register(email, password, fullName);
      }
      if (onLoginSuccess) onLoginSuccess();
    } catch (err) {
      setError(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-cyan-950 flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      <div className="absolute top-[-120px] right-[-80px] w-[500px] h-[500px] rounded-full bg-cyan-500/8 blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-100px] left-[-60px] w-[400px] h-[400px] rounded-full bg-blue-700/8 blur-3xl pointer-events-none" />

      <div className="flex flex-col items-center mb-8 z-10">
        <div className="relative mb-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-2xl shadow-cyan-500/40">
            <Ear className="w-8 h-8 text-white" />
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-emerald-500 flex items-center justify-center border-2 border-slate-900">
            <Shield className="w-3 h-3 text-white" />
          </div>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">ClearSound EMR</h1>
        <p className="text-xs text-slate-400 mt-1.5 tracking-[0.2em] uppercase font-medium">Hearing Care Management</p>
      </div>

      <div className="w-full max-w-md z-10">
        <div className="bg-white/[0.06] backdrop-blur-2xl border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-2xl">
          <div className="flex rounded-xl bg-white/5 p-1 mb-6">
            <button
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${mode === 'login' ? 'bg-cyan-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >Sign In</button>
            <button
              onClick={() => { setMode('register'); setError(''); }}
              className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${mode === 'register' ? 'bg-cyan-500 text-white shadow' : 'text-slate-400 hover:text-white'}`}
            >Create Account</button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="text-xs font-medium text-slate-300 mb-1.5 block">Full Name</label>
                <input
                  type="text"
                  value={fullName}
                  onChange={e => setFullName(e.target.value)}
                  placeholder="Dr. Jane Smith"
                  className="w-full rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-500 px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                  required
                />
              </div>
            )}

            <div>
              <label className="text-xs font-medium text-slate-300 mb-1.5 block">Email</label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="you@clinic.com"
                className="w-full rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-500 px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                required
              />
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 mb-1.5 block">Password</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl bg-white/10 border border-white/20 text-white placeholder:text-slate-500 px-4 py-2.5 text-sm focus:outline-none focus:border-cyan-400 transition-colors"
                required
                minLength={6}
              />
            </div>

            {error && (
              <div className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-4 py-2.5">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-2xl font-semibold text-sm transition-all shadow-lg text-white bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 disabled:opacity-60 mt-2"
            >
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign In →' : 'Create Account →'}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-white/[0.06] grid grid-cols-3 gap-3">
            {[
              { icon: Shield, label: 'HIPAA', sub: 'Compliant' },
              { icon: Lock, label: 'Encrypted', sub: 'Passwords' },
              { icon: Activity, label: 'Real-time', sub: 'Data' },
            ].map(({ icon: Icon, label, sub }) => (
              <div key={label} className="flex flex-col items-center gap-1">
                <Icon className="w-4 h-4 text-cyan-500/70" />
                <p className="text-[10px] font-semibold text-slate-400">{label}</p>
                <p className="text-[9px] text-slate-600">{sub}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-8 text-xs text-slate-600 text-center z-10">
        Protected by secure authentication · Your health data is encrypted
      </p>
    </div>
  );
}
