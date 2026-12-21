import {doc, getDoc, serverTimestamp, setDoc} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from './firebase';

const ADMIN_PHONE = '9491954341';
const CUSTOMERS_COL = 'customers';

export interface CustomerAuthInput {
  name?: string;
  phone: string;
}

export interface CustomerAuthRecord {
  id?: string;
  name: string;
  phone: string;
  role: 'admin' | 'customer';
  isDirectDeveloper?: boolean;
  isNewAccount?: boolean;
  createdAt?: unknown;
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

  const userRef = doc(db, CUSTOMERS_COL, cleanPhone);
  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `${CUSTOMERS_COL}/${cleanPhone}`);
    throw err;
  }

  // Existing customer login
  if (snap.exists()) {
    const data = snap.data() as Record<string, unknown>;
    return {
      id: snap.id,
      name: typeof data.name === 'string' && data.name.trim() ? data.name : 'Customer',
      phone: cleanPhone,
      role: data.role === 'admin' ? 'admin' : 'customer',
      isNewAccount: false,
      createdAt: data.createdAt,
    };
  }

  // New customer registration
  const cleanName = (name || '').trim().slice(0, 100) || 'Customer';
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

  return {
    id: cleanPhone,
    ...newCustomer,
    isNewAccount: true,
  };
}
