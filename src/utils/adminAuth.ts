import {GoogleAuthProvider, signInWithPopup, signOut, type User} from 'firebase/auth';
import {doc, getDoc, serverTimestamp, setDoc} from 'firebase/firestore';
import {CARE_PHONE} from '../constants';
import {auth, db, SETTINGS_COLLECTION} from '../firebase';
import {hashPartnerPassword, verifyPartnerPassword} from './crypto';

export const ADMIN_AUTH_DOC_ID = 'adminAuth';
export const ADMIN_VERIFIED_EMAIL = 'guddetisridhar817@gmail.com';

const PBKDF2_HASH_REGEX = /^pbkdf2\$[0-9a-f]{32}\$[0-9a-f]{64}$/;

function normalizePhone(phone: string): string {
  return (phone || '').replace(/\D/g, '').slice(-10);
}

export function isReadableAdminAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : '';
  const low = raw.toLowerCase();
  if (low.includes('permission-denied') || low.includes('permission denied')) {
    return 'Access denied. Please try again.';
  }
  if (low.includes('offline') || low.includes('unavailable') || low.includes('network')) {
    return 'Network unavailable. Please check your internet connection and try again.';
  }
  return raw || 'Invalid phone number or password.';
}

export async function getAdminAuthStatus(): Promise<{hasPassword: boolean}> {
  const authRef = doc(db, SETTINGS_COLLECTION, ADMIN_AUTH_DOC_ID);
  const snap = await getDoc(authRef);
  if (!snap.exists()) {
    return {hasPassword: false};
  }
  const data = snap.data() as Record<string, unknown>;
  const storedHash = typeof data.passwordHash === 'string' ? data.passwordHash : '';
  return {hasPassword: PBKDF2_HASH_REGEX.test(storedHash)};
}

export async function setupAdminPassword(phone: string, password: string): Promise<{ok: true}> {
  const digits = normalizePhone(phone);
  if (digits !== CARE_PHONE) {
    throw new Error('Invalid admin phone number.');
  }
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  const authRef = doc(db, SETTINGS_COLLECTION, ADMIN_AUTH_DOC_ID);
  const existing = await getDoc(authRef);
  if (existing.exists()) {
    throw new Error('Admin password is already configured. Please sign in.');
  }

  const passwordHash = await hashPartnerPassword(password);
  if (!PBKDF2_HASH_REGEX.test(passwordHash)) {
    throw new Error('Could not secure password. Please try again.');
  }

  await setDoc(authRef, {
    phone: CARE_PHONE,
    passwordHash,
    updatedAt: serverTimestamp(),
  });

  return {ok: true};
}

export async function verifyAdminLogin(phone: string, password: string): Promise<{ok: true}> {
  const digits = normalizePhone(phone);
  if (digits !== CARE_PHONE) {
    throw new Error('Invalid admin phone number.');
  }
  if (!password) {
    throw new Error('Please enter your password.');
  }

  const authRef = doc(db, SETTINGS_COLLECTION, ADMIN_AUTH_DOC_ID);
  const snap = await getDoc(authRef);
  if (!snap.exists()) {
    throw new Error('Admin password is not set yet.');
  }

  const data = snap.data() as Record<string, unknown>;
  const storedHash = typeof data.passwordHash === 'string' ? data.passwordHash : '';
  if (!PBKDF2_HASH_REGEX.test(storedHash)) {
    throw new Error('Admin password is not set yet.');
  }

  const valid = await verifyPartnerPassword(password, storedHash);
  if (!valid) {
    throw new Error('Invalid phone number or password.');
  }

  return {ok: true};
}

export function isVerifiedAdminFirebaseUser(user: User | null | undefined): boolean {
  if (!user || !user.emailVerified || !user.email) return false;
  return user.email.trim().toLowerCase() === ADMIN_VERIFIED_EMAIL;
}

export async function verifyAdminWithGoogle(): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({prompt: 'select_account', login_hint: ADMIN_VERIFIED_EMAIL});
  const credential = await signInWithPopup(auth, provider);
  const user = credential.user;
  if (!isVerifiedAdminFirebaseUser(user)) {
    await signOut(auth).catch(() => {});
    throw new Error(
      `Access denied. Please sign in with the authorized admin Google account (${ADMIN_VERIFIED_EMAIL}).`
    );
  }
  return user;
}

export async function signOutAdminGoogle(): Promise<void> {
  if (auth.currentUser) {
    await signOut(auth).catch(() => {});
  }
}
