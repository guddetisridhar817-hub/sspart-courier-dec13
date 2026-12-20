import {doc, getDoc, increment, serverTimestamp, setDoc} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from './firebase';

const ADMIN_PHONE = '9491954341';
const CUSTOMERS_COL = 'customers';

export const WELCOME_COINS_AMOUNT = 20;

export interface CustomerAuthInput {
  name?: string;
  phone: string;
  referralCode?: string;
}

export interface CustomerAuthRecord {
  id?: string;
  name: string;
  phone: string;
  referralCode?: string;
  role: 'admin' | 'customer';
  coins?: number;
  welcomeCoinsGranted?: boolean;
  isDirectDeveloper?: boolean;
  isNewAccount?: boolean;
  createdAt?: unknown;
}

export async function registerOrSignInCustomer({
  name,
  phone,
  referralCode = '',
}: CustomerAuthInput): Promise<CustomerAuthRecord> {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    throw new Error('దయచేసి సరైన 10 అంకెల ఫోన్ నంబర్ ఇవ్వండి.');
  }

  // Developer / Admin Direct Login (no sign-in block or OTP API dependency)
  if (cleanPhone === ADMIN_PHONE) {
    return {
      phone: cleanPhone,
      name: (name || '').trim().slice(0, 100) || 'Admin / Developer',
      role: 'admin',
      isDirectDeveloper: true,
      isNewAccount: false,
    };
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
      referralCode: typeof data.referralCode === 'string' ? data.referralCode : '',
      role: data.role === 'admin' ? 'admin' : 'customer',
      coins: typeof data.coins === 'number' && Number.isFinite(data.coins) ? data.coins : 0,
      welcomeCoinsGranted: Boolean(data.welcomeCoinsGranted),
      isNewAccount: false,
      createdAt: data.createdAt,
    };
  }

  // New customer registration (with 20 Welcome Coins, zero OTP/405 API dependency)
  const cleanName = (name || '').trim().slice(0, 100) || 'Customer';
  const cleanReferral = (referralCode || '').trim().toUpperCase().slice(0, 24);
  const newCustomer = {
    name: cleanName,
    phone: cleanPhone,
    referralCode: cleanReferral,
    role: 'customer' as const,
    coins: WELCOME_COINS_AMOUNT,
    welcomeCoinsGranted: true,
    createdAt: serverTimestamp(),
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

export async function addCustomerCoins(phone: string, amount: number): Promise<void> {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    throw new Error('దయచేసి సరైన 10 అంకెల ఫోన్ నంబర్ ఇవ్వండి.');
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount === 0) {
    throw new Error('Invalid coin adjustment amount.');
  }
  const safeAmount = Math.round(amount);
  const userRef = doc(db, CUSTOMERS_COL, cleanPhone);
  try {
    await setDoc(userRef, {coins: increment(safeAmount)}, {merge: true});
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `${CUSTOMERS_COL}/${cleanPhone}`);
    throw err;
  }
}

export async function getCustomerCoinsBalance(phone: string): Promise<number | null> {
  const cleanPhone = (phone || '').replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10 || cleanPhone === ADMIN_PHONE) return null;
  const userRef = doc(db, CUSTOMERS_COL, cleanPhone);
  try {
    const snap = await getDoc(userRef);
    if (!snap.exists()) return null;
    const coins = snap.data()?.coins;
    return typeof coins === 'number' && Number.isFinite(coins) ? coins : 0;
  } catch {
    return null;
  }
}
