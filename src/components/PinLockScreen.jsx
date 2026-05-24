import { db } from "@/api/base44Client";

import React, { useState, useEffect, useRef } from 'react';

import { hashPin, markPinVerified } from '@/lib/pinUtils';
import { Ear, AlertCircle } from 'lucide-react';

export default function PinLockScreen({ onUnlocked, onNoPinSet }) {
  const [pin, setPin] = useState(['', '', '', '']);
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [userEmail, setUserEmail] = useState('');
  const [hasPin, setHasPin] = useState(null); // null=loading
  const inputRefs = [useRef(), useRef(), useRef(), useRef()];

  useEffect(() => {
    const init = async () => {
      const u = await db.auth.me();

      // Patients never go through PIN
      if (u.role === 'patient') {
        markPinVerified();
        onNoPinSet?.();
        return;
      }

      // Admins: check if clinic requires PIN for them
      if (u.role === 'admin') {
        const settings = await db.entities.ClinicSettings.list().catch(() => []);
        const adminPinRequired = settings[0]?.admin_pin_required === true;
        if (!adminPinRequired) {
          markPinVerified();
          onNoPinSet?.();
          return;
        }
      }

      setUserEmail(u.email);
      const records = await db.entities.StaffPin.filter({ user_email: u.email });
      if (records.length === 0) {
        markPinVerified();
        onNoPinSet?.();
      } else {
        setHasPin(true);
      }
    };
    init();
  }, []);

  const handleDigit = (idx, val) => {
    if (!/^\d?$/.test(val)) return;
    const next = [...pin];
    next[idx] = val;
    setPin(next);
    setError('');
    if (val && idx < 3) inputRefs[idx + 1].current?.focus();
    if (val && idx === 3) submitPin([...next]);
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !pin[idx] && idx > 0) {
      inputRefs[idx - 1].current?.focus();
    }
  };

  const submitPin = async (digits) => {
    const fullPin = digits.join('');
    if (fullPin.length < 4) return;
    setChecking(true);
    const hashed = await hashPin(fullPin);
    const records = await db.entities.StaffPin.filter({ user_email: userEmail });
    if (records.length > 0 && records[0].pin_hash === hashed) {
      markPinVerified();
      onUnlocked();
    } else {
      setError('Incorrect PIN. Please try again.');
      setPin(['', '', '', '']);
      setChecking(false);
      setTimeout(() => inputRefs[0].current?.focus(), 50);
    }
  };

  if (hasPin === null) {
    return (
      <div className="fixed inset-0 bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-background flex items-center justify-center p-4">
      <div className="text-center w-full max-w-xs">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
          <Ear className="w-8 h-8 text-primary" />
        </div>
        <h1 className="text-2xl font-bold text-foreground mb-1">ClearSound</h1>
        <p className="text-sm text-muted-foreground mb-8">Enter your 4-digit PIN to continue</p>

        <div className="flex justify-center gap-3 mb-6">
          {pin.map((digit, idx) => (
            <input
              key={idx}
              ref={inputRefs[idx]}
              type="password"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={e => handleDigit(idx, e.target.value)}
              onKeyDown={e => handleKeyDown(idx, e)}
              autoFocus={idx === 0}
              className={`w-14 h-14 text-center text-2xl font-bold rounded-xl border-2 bg-card outline-none transition-all
                ${digit ? 'border-primary bg-primary/5' : 'border-border'}
                ${error ? 'border-destructive' : ''}
                focus:border-primary focus:ring-2 focus:ring-primary/20`}
            />
          ))}
        </div>

        {error && (
          <div className="flex items-center justify-center gap-1.5 text-destructive text-sm mb-4">
            <AlertCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        {checking && (
          <div className="flex justify-center">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        <button
          className="mt-6 text-xs text-muted-foreground hover:text-foreground underline"
          onClick={() => db.auth.logout()}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}