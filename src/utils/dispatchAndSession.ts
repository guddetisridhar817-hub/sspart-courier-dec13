import {useCallback, useState} from 'react';
import {doc, serverTimestamp, updateDoc} from 'firebase/firestore';
import {db, SERVICE_CAPTAINS_COLLECTION} from '../firebase';
import {playDutySound} from './audio';

export {playDutySound} from './audio';
export {
  useOrderLiveSync,
  type LiveOrderDoc,
  type LiveOrderStatus,
} from '../hooks/useOrderLiveSync';

// ============================================================================
// 1. VEHICLE ROLE & MODEL MATCHING (Customer <-> Captain Same Keys)
// ============================================================================

export type CanonicalRoleKey =
  | 'delivery_unified'
  | 'auto_trolley'
  | 'big_truck'
  | 'general';

export type CanonicalVehicleModelKey =
  | 'delivery_unified'
  | 'bajaj'
  | 'tata_ace'
  | 'mahindra_jeeto'
  | 'dost'
  | 'dost_plus'
  | 'ashok_leyland'
  | 'mahindra_bolero'
  | 'dcm'
  | 'eicher'
  | 'tata'
  | 'general';

function cleanToken(raw?: string | null): string {
  return (raw || '')
    .toLowerCase()
    .trim()
    .replace(/\(.*?\)/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function normalizeRoleKey(rawRole?: string | null): CanonicalRoleKey {
  const t = cleanToken(rawRole);
  if (!t) return 'general';
  if (
    t.includes('trolley') ||
    t.includes('bajaj') ||
    t.includes('jeeto') ||
    t.includes('ace')
  ) {
    return 'auto_trolley';
  }
  if (
    t.includes('truck') ||
    t.includes('dost') ||
    t.includes('leyland') ||
    t.includes('bolero') ||
    t.includes('dcm') ||
    t.includes('eicher')
  ) {
    return 'big_truck';
  }
  if (t.includes('delivery') || t.includes('courier') || t.includes('bike')) {
    return 'delivery_unified';
  }
  return 'general';
}

export function normalizeVehicleModelKey(
  rawModel?: string | null
): CanonicalVehicleModelKey {
  const t = cleanToken(rawModel);
  if (!t) return 'general';
  if (t.includes('dost_plus')) return 'dost_plus';
  if (t === 'dost' || t.startsWith('dost_')) return 'dost';
  if (t.includes('ashok') || t.includes('leyland')) return 'ashok_leyland';
  if (t.includes('bolero')) return 'mahindra_bolero';
  if (t === 'dcm' || t.includes('dcm')) return 'dcm';
  if (t.includes('eicher')) return 'eicher';
  if (t.includes('jeeto')) return 'mahindra_jeeto';
  if (t.includes('ace')) return 'tata_ace';
  if (t.includes('bajaj')) return 'bajaj';
  if (t === 'tata' || t.startsWith('tata_')) return 'tata';
  if (
    t.includes('delivery') ||
    t.includes('courier') ||
    t.includes('unified')
  ) {
    return 'delivery_unified';
  }
  return 'general';
}

export interface DispatchMatchInput {
  driverRole?: string | null;
  driverModel?: string | null;
  orderRole?: string | null;
  orderModel?: string | null;
  isDualRoleTest?: boolean;
}

export function isVehicleMatch(input: DispatchMatchInput): boolean {
  if (input.isDualRoleTest) return true;
  const dRole = normalizeRoleKey(input.driverRole);
  const oRole = normalizeRoleKey(input.orderRole);
  if (oRole !== 'general' && dRole !== 'general' && dRole !== oRole) {
    return false;
  }
  const dModel = normalizeVehicleModelKey(input.driverModel);
  const oModel = normalizeVehicleModelKey(input.orderModel);
  if (oModel !== 'general' && oModel !== 'delivery_unified') {
    return dModel === oModel;
  }
  return true;
}

// ============================================================================
// 2. PERSISTENT CAPTAIN SESSION & DUTY TOGGLE (Rule-Compliant Fields Only)
// ============================================================================

const SESSION_STORAGE_KEY = 'sspart_captain_session_v1';

export interface CaptainSession {
  captainId: string;
  name?: string;
  phone?: string;
  photoUrl?: string;
  vehicleModel?: string;
  vehicleNumber?: string;
  serviceRoleKey: CanonicalRoleKey;
  vehicleModelKey: CanonicalVehicleModelKey;
  isDutyOn: boolean;
  loggedInAt: number;
}

export function useCaptainDutySession(
  collectionName: string = SERVICE_CAPTAINS_COLLECTION
) {
  const [session, setSession] = useState<CaptainSession | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CaptainSession) : null;
    } catch {
      return null;
    }
  });

  const saveSession = useCallback((next: CaptainSession | null) => {
    setSession(next);
    if (typeof window === 'undefined') return;
    try {
      if (next) {
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(next));
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const loginCaptain = useCallback(
    async (params: {
      captainId: string;
      name?: string;
      phone?: string;
      photoUrl?: string;
      vehicleModel?: string;
      vehicleNumber?: string;
      role: string;
      initialDutyOn?: boolean;
    }) => {
      const isDutyOn = params.initialDutyOn ?? true;
      const next: CaptainSession = {
        captainId: params.captainId,
        name: params.name,
        phone: params.phone,
        photoUrl: params.photoUrl,
        vehicleModel: params.vehicleModel,
        vehicleNumber: (params.vehicleNumber || '').toUpperCase().trim(),
        serviceRoleKey: normalizeRoleKey(params.role),
        vehicleModelKey: normalizeVehicleModelKey(params.vehicleModel),
        isDutyOn,
        loggedInAt: Date.now(),
      };
      saveSession(next);
      playDutySound(isDutyOn ? 'ON' : 'OFF');
      try {
        // Write only fields allowed by firestore.rules for captain/partner collections
        await updateDoc(doc(db, collectionName, params.captainId), {
          isOnline: isDutyOn,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Firestore doc may be created elsewhere or pending approval
      }
      return next;
    },
    [collectionName, saveSession]
  );

  const toggleDuty = useCallback(async () => {
    if (!session) return;
    const nextDuty = !session.isDutyOn;
    const updated: CaptainSession = {...session, isDutyOn: nextDuty};
    saveSession(updated);
    playDutySound(nextDuty ? 'ON' : 'OFF');
    try {
      await updateDoc(doc(db, collectionName, session.captainId), {
        isOnline: nextDuty,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // ignore sync error
    }
  }, [collectionName, saveSession, session]);

  const logoutCaptain = useCallback(async () => {
    const currentId = session?.captainId;
    saveSession(null);
    playDutySound('OFF');
    if (currentId) {
      try {
        await updateDoc(doc(db, collectionName, currentId), {
          isOnline: false,
          updatedAt: serverTimestamp(),
        });
      } catch {
        // ignore sync error
      }
    }
  }, [collectionName, saveSession, session]);

  return {session, loginCaptain, toggleDuty, logoutCaptain};
}

// ============================================================================
// 3. KYC APPROVAL 5-COLUMN VIEW (Backend Papers Kept Intact, UI Shows 5 Only)
// ============================================================================

export interface BackendDriverRecord {
  id: string;
  name?: string;
  phone?: string;
  vehicleModel?: string;
  vehicleNumber?: string;
  // Backend-only papers (kept stored in DB, excluded from the 5-column approval view)
  rcUrl?: string;
  permitUrl?: string;
  insuranceUrl?: string;
  fitnessUrl?: string;
  // 5 Approval documents
  selfieUrl?: string;
  aadhaarFrontUrl?: string;
  aadhaarBackUrl?: string;
  dlFrontUrl?: string;
  dlBackUrl?: string;
  documents?: {
    selfieUrl?: string;
    aadhaarFrontUrl?: string;
    aadhaarBackUrl?: string;
    dlFrontUrl?: string;
    dlBackUrl?: string;
  };
}

export const APPROVAL_FIVE_COLUMNS = [
  {key: 'selfie', label: 'Selfie'},
  {key: 'aadhaarFront', label: 'Aadhaar Front'},
  {key: 'aadhaarBack', label: 'Aadhaar Back'},
  {key: 'dlFront', label: 'DL Front'},
  {key: 'dlBack', label: 'DL Back'},
] as const;

export function getApprovalFiveDocs(driver: BackendDriverRecord) {
  const d = driver.documents || {};
  const docs = {
    selfie: driver.selfieUrl || d.selfieUrl || '',
    aadhaarFront: driver.aadhaarFrontUrl || d.aadhaarFrontUrl || '',
    aadhaarBack: driver.aadhaarBackUrl || d.aadhaarBackUrl || '',
    dlFront: driver.dlFrontUrl || d.dlFrontUrl || '',
    dlBack: driver.dlBackUrl || d.dlBackUrl || '',
  };
  const missing = APPROVAL_FIVE_COLUMNS.filter((c) => !docs[c.key]).map((c) => c.label);
  return {docs, isComplete: missing.length === 0, missing};
}

// ============================================================================
// 4. MOBILE HORIZONTAL LOCK HELPER (No Left-Right Shift)
// ============================================================================

export const MOBILE_LOCK_CLASSES =
  'w-full max-w-full min-w-0 overflow-x-clip box-border break-words';

export function applyMobileViewportLock(): void {
  if (typeof document === 'undefined') return;
  document.documentElement.style.overflowX = 'clip';
  document.documentElement.style.maxWidth = '100%';
  document.body.style.overflowX = 'clip';
  document.body.style.maxWidth = '100%';
}
