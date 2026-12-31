import {doc, getDoc, serverTimestamp, setDoc} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from './firebase';

const ADMIN_PHONE = '9491954341';
const CUSTOMERS_COL = 'customers';
export const CUSTOMER_PROFILE_CACHE_KEY = 'mitrospot_user_profile';

export interface CustomerAuthInput {
  name?: string;
  phone: string;
}

export interface CustomerAuthRecord {
  id?: string;
  name: string;
  phone: string;
  role: 'admin' | 'customer';
  customerId?: string;
  isDirectDeveloper?: boolean;
  isNewAccount?: boolean;
  createdAt?: unknown;
  cachedAt?: number;
}

export function getCachedCustomerProfile(): CustomerAuthRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CUSTOMER_PROFILE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CustomerAuthRecord> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const cleanPhone = String(parsed.phone || '').replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) return null;
    return {
      id: parsed.id || cleanPhone,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Customer',
      phone: cleanPhone,
      role: parsed.role === 'admin' ? 'admin' : 'customer',
      customerId: parsed.customerId || `CUS-${cleanPhone.slice(-6)}`,
      isNewAccount: false,
      cachedAt: typeof parsed.cachedAt === 'number' ? parsed.cachedAt : undefined,
    };
  } catch {
    return null;
  }
}

export function saveCachedCustomerProfile(record: CustomerAuthRecord): void {
  if (typeof window === 'undefined') return;
  try {
    const cleanPhone = record.phone.replace(/\D/g, '').slice(-10);
    if (cleanPhone.length !== 10) return;
    window.localStorage.setItem(
      CUSTOMER_PROFILE_CACHE_KEY,
      JSON.stringify({
        id: cleanPhone,
        name: record.name.trim() || 'Customer',
        phone: cleanPhone,
        role: record.role,
        customerId: record.customerId || `CUS-${cleanPhone.slice(-6)}`,
        cachedAt: Date.now(),
      })
    );
  } catch {
    // Ignore storage quota/access errors
  }
}

export function clearCachedCustomerProfile(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(CUSTOMER_PROFILE_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export async function registerOrSignInCustomer({
  name,
  phone,
}: CustomerAuthInput): Promise<CustomerAuthRecord> {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    throw new Error('దయచేసి సరైన 10 అంకెల ఫోన్ నంబర్ ఇవ్వండి.');
  }

  // Admin number must always authenticate via the password-protected Admin Login (/care)
  if (cleanPhone === ADMIN_PHONE) {
    throw new Error('Please sign in with your password on the Admin Login page.');
  }

  const cleanName = (name || '').trim().slice(0, 100) || 'Customer';

  // Fast path: return cached localStorage profile for the exact same phone with 0 Firestore reads
  const cached = getCachedCustomerProfile();
  if (cached && cached.phone === cleanPhone) {
    const resolved: CustomerAuthRecord = {
      ...cached,
      name: cleanName && cleanName !== 'Customer' ? cleanName : cached.name,
      isNewAccount: false,
    };
    saveCachedCustomerProfile(resolved);
    return resolved;
  }

  // Single direct document lookup by phone ID — never queries the whole collection
  const userRef = doc(db, CUSTOMERS_COL, cleanPhone);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `${CUSTOMERS_COL}/${cleanPhone}`);
    throw err;
  }

  // Existing customer login: persist to localStorage so future opens never re-read Firestore
  if (snap.exists()) {
    const data = snap.data() as Record<string, unknown>;
    const existingRecord: CustomerAuthRecord = {
      id: snap.id,
      name:
        typeof data.name === 'string' && data.name.trim()
          ? data.name.trim()
          : cleanName,
      phone: cleanPhone,
      role: data.role === 'admin' ? 'admin' : 'customer',
      customerId:
        typeof data.customerId === 'string' && data.customerId.trim()
          ? data.customerId
          : `CUS-${cleanPhone.slice(-6)}`,
      isNewAccount: false,
      createdAt: data.createdAt,
    };
    saveCachedCustomerProfile(existingRecord);
    return existingRecord;
  }

  // New customer registration keyed strictly by 10-digit phone document ID
  const newCustomer = {
    name: cleanName,
    phone: cleanPhone,
    role: 'customer' as const,
    source: 'login' as const,
    status: 'active' as const,
    customerId: `CUS-${cleanPhone.slice(-6)}`,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    lastActive: serverTimestamp(),
  };

  try {
    await setDoc(userRef, newCustomer);
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `${CUSTOMERS_COL}/${cleanPhone}`);
    throw err;
  }

  const createdRecord: CustomerAuthRecord = {
    id: cleanPhone,
    name: cleanName,
    phone: cleanPhone,
    role: 'customer',
    customerId: newCustomer.customerId,
    isNewAccount: true,
  };
  saveCachedCustomerProfile(createdRecord);
  return createdRecord;
}
