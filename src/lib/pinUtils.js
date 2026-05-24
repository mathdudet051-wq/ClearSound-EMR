// Simple deterministic hash for PIN storage (not cryptographic, but obfuscated)
export async function hashPin(pin) {
  const msgBuffer = new TextEncoder().encode('clearsound_' + pin);
  const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

const PIN_SESSION_KEY = 'staff_pin_verified';
const PIN_SESSION_EXPIRY_KEY = 'staff_pin_expiry';
const SESSION_DURATION_MS = 8 * 60 * 60 * 1000; // 8 hours

export function isPinSessionValid() {
  const expiry = localStorage.getItem(PIN_SESSION_EXPIRY_KEY);
  if (!expiry) return false;
  return Date.now() < parseInt(expiry, 10);
}

export function markPinVerified() {
  localStorage.setItem(PIN_SESSION_KEY, 'true');
  localStorage.setItem(PIN_SESSION_EXPIRY_KEY, (Date.now() + SESSION_DURATION_MS).toString());
}

export function clearPinSession() {
  localStorage.removeItem(PIN_SESSION_KEY);
  localStorage.removeItem(PIN_SESSION_EXPIRY_KEY);
}