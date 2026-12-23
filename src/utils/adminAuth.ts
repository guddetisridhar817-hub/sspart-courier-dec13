import {
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {auth} from '../firebase';

export const DEFAULT_ADMIN_EMAIL = 'Admin@sspartcourier.online';
export const ADMIN_AUTH_EMAIL = 'admin@sspartcourier.online';
export const ADMIN_VERIFIED_EMAIL = 'guddetisridhar817@gmail.com';

function extractAuthErrorCode(err: unknown): string {
  if (err && typeof err === 'object' && 'code' in err && typeof err.code === 'string') {
    return err.code.toLowerCase();
  }
  const msg = err instanceof Error ? err.message.toLowerCase() : '';
  const match = msg.match(/auth\/[a-z0-9-]+/);
  return match ? match[0] : '';
}

export function isReadableAdminAuthError(err: unknown, lang: 'te' | 'en' = 'en'): string {
  const code = extractAuthErrorCode(err);
  const raw = err instanceof Error ? err.message : '';
  const low = raw.toLowerCase();

  if (
    code === 'auth/invalid-credential' ||
    code === 'auth/wrong-password' ||
    code === 'auth/user-not-found' ||
    low.includes('invalid-credential') ||
    low.includes('wrong-password') ||
    low.includes('user-not-found')
  ) {
    return lang === 'te'
      ? 'తప్పు అడ్మిన్ ఈమెయిల్ లేదా పాస్‌వర్డ్. దయచేసి మళ్లీ ప్రయత్నించండి.'
      : 'Invalid admin email or password. Please try again.';
  }

  if (code === 'auth/invalid-email' || low.includes('invalid-email')) {
    return lang === 'te'
      ? 'దయచేసి సరైన ఈమెయిల్ అడ్రస్ నమోదు చేయండి.'
      : 'Please enter a valid admin email address.';
  }

  if (code === 'auth/operation-not-allowed' || low.includes('operation-not-allowed')) {
    return lang === 'te'
      ? 'Firebase Console లో Email/Password లాగిన్ ఇంకా ఎనేబుల్ చేయలేదు.'
      : 'Email/Password sign-in is not enabled yet in Firebase Console.';
  }

  if (code === 'auth/user-disabled' || low.includes('user-disabled')) {
    return lang === 'te'
      ? 'ఈ అడ్మిన్ ఖాతా డిసేబుల్ చేయబడింది.'
      : 'This admin account has been disabled.';
  }

  if (code === 'auth/too-many-requests' || low.includes('too-many-requests')) {
    return lang === 'te'
      ? 'చాలాసార్లు తప్పు ప్రయత్నాలు జరిగాయి. కొద్దిసేపు ఆగి మళ్లీ ప్రయత్నించండి.'
      : 'Too many failed attempts. Please wait a moment and try again.';
  }

  if (
    code === 'auth/network-request-failed' ||
    low.includes('offline') ||
    low.includes('unavailable') ||
    low.includes('network')
  ) {
    return lang === 'te'
      ? 'ఇంటర్నెట్ కనెక్షన్ లేదు. దయచేసి మీ నెట్‌వర్క్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.'
      : 'Network unavailable. Please check your internet connection and try again.';
  }

  if (low.includes('permission-denied') || low.includes('permission denied')) {
    return lang === 'te'
      ? 'అనుమతి నిరాకరించబడింది. దయచేసి మళ్లీ ప్రయత్నించండి.'
      : 'Access denied. Please try again.';
  }

  if (low.includes('not authorized')) {
    return lang === 'te'
      ? 'ఈ ఈమెయిల్‌కు అడ్మిన్ అనుమతి లేదు.'
      : 'Access denied. This email is not authorized as an admin.';
  }

  return (
    raw ||
    (lang === 'te'
      ? 'తప్పు అడ్మిన్ ఈమెయిల్ లేదా పాస్‌వర్డ్.'
      : 'Invalid admin email or password.')
  );
}

export function isVerifiedAdminFirebaseUser(user: User | null | undefined): boolean {
  if (!user || !user.email) return false;
  const email = user.email.trim().toLowerCase();
  if (email === ADMIN_AUTH_EMAIL) {
    return true;
  }
  return Boolean(user.emailVerified && email === ADMIN_VERIFIED_EMAIL);
}

export async function signInAdminWithEmail(email: string, password: string): Promise<User> {
  const cleanEmail = email.trim();
  if (!cleanEmail) {
    throw new Error('Please enter your admin email.');
  }
  if (!password) {
    throw new Error('Please enter your password.');
  }

  const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
  const user = credential.user;
  if (!isVerifiedAdminFirebaseUser(user)) {
    await signOut(auth).catch(() => {});
    throw new Error(
      `Access denied. This email is not authorized for the Admin Panel (${DEFAULT_ADMIN_EMAIL}).`
    );
  }
  return user;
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
