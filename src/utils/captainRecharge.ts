import {useEffect, useState} from 'react';
import {doc, getDoc, serverTimestamp, setDoc, updateDoc} from 'firebase/firestore';
import {db, OperationType, SSPART_PARTNERS_COLLECTION} from '../firebase';
import {playDutySound, playTripSound} from './audio';
import {
  CACHE_KEYS,
  readPersistentCache,
  STATIC_CACHE_TTL_MS,
  writePersistentCache,
} from './firestoreCache';

// ============================================================================
// 1. CAPTAIN ₹399 MONTHLY RECHARGE & UPI (9491954341@axl)
// ============================================================================
export const CAPTAIN_MONTHLY_PLAN = {
  planId: 'monthly_399',
  amountInr: 399,
  validityDays: 30,
  upiId: '9491954341@axl',
  payeeName: 'MitroSpot',
  note: 'MitroSpot Captain 1 Month Plan',
} as const;

export function readExpiryMs(val?: number | string | null): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    const parsed = Date.parse(val);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function getRechargeGateStatus(captain?: {
  approvalStatus?: string;
  status?: string;
  isApproved?: boolean;
  subscriptionActive?: boolean;
  subscriptionExpiresAt?: number | string | null;
  rechargeExpiry?: number | string | null;
  rechargeStatus?: string;
}) {
  const normalizedStatus = String(captain?.approvalStatus ?? captain?.status ?? '').toLowerCase();
  if (normalizedStatus !== 'approved' || captain?.isApproved === false) {
    return {
      canGoOnline: false,
      requiresRecharge: false,
      isExpired: false,
      reason: 'NOT_APPROVED' as const,
      messageTe: 'అడ్మిన్ అప్రూవల్ కోసం వేచి ఉంది.',
    };
  }
  const expiryMs = readExpiryMs(captain?.rechargeExpiry ?? captain?.subscriptionExpiresAt);
  const hasPriorExpiry = expiryMs > 0;
  const rechargeStatusOk =
    captain?.rechargeStatus === undefined || captain?.rechargeStatus === 'active';
  const isActive = Boolean(captain?.subscriptionActive) && rechargeStatusOk && expiryMs > Date.now();
  if (!isActive) {
    const isExpired =
      captain?.rechargeStatus === 'expired' || (hasPriorExpiry && expiryMs <= Date.now());
    return {
      canGoOnline: false,
      requiresRecharge: true,
      isExpired,
      reason: 'RECHARGE_REQUIRED' as const,
      plan: CAPTAIN_MONTHLY_PLAN,
      messageTe: isExpired
        ? 'మీ ₹399 నెలవారీ రీఛార్జ్ గడువు ముగిసింది. మళ్లీ ₹399 రీఛార్జ్ చేయండి.'
        : 'ఆన్‌లైన్‌లోకి వెళ్లడానికి ₹399 (1 నెల) రీఛార్జ్ చేయండి.',
    };
  }
  return {
    canGoOnline: true,
    requiresRecharge: false,
    isExpired: false,
    reason: 'ACTIVE' as const,
    daysLeft: Math.max(1, Math.ceil((expiryMs - Date.now()) / (1000 * 60 * 60 * 24))),
  };
}

export const DEV_TEST_PHONES = ['9491954341'] as const;

export function normalizePhoneDigits(phone?: string | null): string {
  return (phone || '').replace(/\D/g, '').slice(-10);
}

export function isDeveloperTestNumber(phone?: string | null): boolean {
  const digits = normalizePhoneDigits(phone);
  return DEV_TEST_PHONES.includes(digits as (typeof DEV_TEST_PHONES)[number]);
}

export function getCaptainDutyAccess(captain?: {
  phone?: string;
  approvalStatus?: string;
  status?: string;
  isApproved?: boolean;
  subscriptionActive?: boolean;
  subscriptionExpiresAt?: number | string | null;
  rechargeExpiry?: number | string | null;
  rechargeStatus?: string;
}) {
  if (isDeveloperTestNumber(captain?.phone)) {
    return {
      canGoOnline: true,
      requiresRecharge: false,
      isExpired: false,
      reason: 'DEV_TEST_BYPASS' as const,
      isTestMode: true,
      messageTe: 'టెస్టింగ్ నంబర్ (9491954341) — రీఛార్జ్ లేకుండా డైరెక్ట్ ఓపెన్.',
    };
  }
  const gate = getRechargeGateStatus(captain);
  return {
    ...gate,
    isTestMode: false,
  };
}

export function buildUpiIntentUrl(captainId: string): string {
  const query = new URLSearchParams({
    pa: CAPTAIN_MONTHLY_PLAN.upiId,
    pn: CAPTAIN_MONTHLY_PLAN.payeeName,
    am: String(CAPTAIN_MONTHLY_PLAN.amountInr),
    cu: 'INR',
    tn: `${CAPTAIN_MONTHLY_PLAN.note} (${captainId})`,
    tr: `SSPART399_${captainId}_${Date.now()}`,
  });
  return `upi://pay?${query.toString()}`;
}

export function isValidUtr(utr: string): boolean {
  return /^[0-9]{12}$|^[A-Za-z0-9]{8,22}$/.test(utr.trim());
}

export async function activateCaptainMonthlyPlan(
  captainId: string,
  utr: string,
  collectionName = SSPART_PARTNERS_COLLECTION
) {
  const trimmedUtr = utr.trim();
  if (!isValidUtr(trimmedUtr)) {
    throw new Error('Invalid UTR number');
  }
  const expiresAt = Date.now() + CAPTAIN_MONTHLY_PLAN.validityDays * 24 * 60 * 60 * 1000;
  await updateDoc(doc(db, collectionName, captainId), {
    subscriptionActive: true,
    rechargeStatus: 'active',
    rechargePlan: '399_monthly',
    planId: CAPTAIN_MONTHLY_PLAN.planId,
    subscriptionAmount: CAPTAIN_MONTHLY_PLAN.amountInr,
    upiId: CAPTAIN_MONTHLY_PLAN.upiId,
    upiTxnRef: trimmedUtr,
    rechargePaidAt: serverTimestamp(),
    rechargeExpiry: expiresAt,
    subscriptionExpiresAt: expiresAt,
    isOnline: true,
    updatedAt: serverTimestamp(),
  });
  return expiresAt;
}

// Reuses shared AudioContext helpers in ./audio (no duplicate AudioContext leaks)
export function playSspartSound(
  type: 'DUTY_ON' | 'DUTY_OFF' | 'NEW_ORDER' | 'TRIP_START' | 'TRIP_COMPLETE'
) {
  if (type === 'DUTY_ON') {
    playDutySound('ON');
  } else if (type === 'DUTY_OFF') {
    playDutySound('OFF');
  } else if (type === 'NEW_ORDER') {
    playDutySound('NEW_ORDER');
  } else if (type === 'TRIP_START') {
    playTripSound('START');
  } else {
    playTripSound('COMPLETE');
  }
}

// ============================================================================
// 4-SERVICE DYNAMIC RATE CONFIG (Local, Delivery/Parcel, Domestic, International)
// ============================================================================
export type CourierServiceKey =
  | 'local_delivery'
  | 'delivery_parcel'
  | 'domestic_courier'
  | 'international_courier';

export interface CourierRateItem {
  key: CourierServiceKey;
  labelEn: string;
  labelTe: string;
  baseFareInr: number;
  baseKm: number;
  perKmInr: number;
  perKgInr?: number;
  showOnCard: boolean;
  active: boolean;
}

export interface CourierRatesDocument {
  local_delivery: CourierRateItem;
  delivery_parcel: CourierRateItem;
  domestic_courier: CourierRateItem;
  international_courier: CourierRateItem;
}

export const RATES_DOC_PATH = ['pricing_config', 'courier_rates'] as const;

export const DEFAULT_COURIER_RATES: CourierRatesDocument = {
  local_delivery: {
    key: 'local_delivery',
    labelEn: 'Local Delivery (Same-Day & Spot)',
    labelTe: 'లోకల్ డెలివరీ (హైదరాబాద్ సేమ్-డే)',
    baseFareInr: 30,
    baseKm: 3,
    perKmInr: 8,
    showOnCard: true,
    active: true,
  },
  delivery_parcel: {
    key: 'delivery_parcel',
    labelEn: 'Delivery & Parcel',
    labelTe: 'డెలివరీ & పార్సెల్',
    baseFareInr: 30,
    baseKm: 3,
    perKmInr: 8,
    showOnCard: false,
    active: true,
  },
  domestic_courier: {
    key: 'domestic_courier',
    labelEn: 'Domestic Courier',
    labelTe: 'డొమెస్టిక్ కొరియర్',
    baseFareInr: 50,
    baseKm: 3,
    perKmInr: 10,
    showOnCard: false,
    active: true,
  },
  international_courier: {
    key: 'international_courier',
    labelEn: 'International Courier',
    labelTe: 'ఇంటర్నేషనల్ కొరియర్',
    baseFareInr: 500,
    baseKm: 0,
    perKmInr: 0,
    perKgInr: 650,
    showOnCard: false,
    active: true,
  },
};

function sanitizeRateNum(value: unknown, fallback: number, min = 0, max = 100000): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

export function normalizeCourierRatesDocument(
  raw?: Partial<CourierRatesDocument> | null
): CourierRatesDocument {
  const d = raw ?? {};
  const normalizeItem = (
    key: CourierServiceKey,
    fallback: CourierRateItem
  ): CourierRateItem => {
    const src = d[key];
    return {
      key,
      labelEn: typeof src?.labelEn === 'string' && src.labelEn.trim() ? src.labelEn : fallback.labelEn,
      labelTe: typeof src?.labelTe === 'string' && src.labelTe.trim() ? src.labelTe : fallback.labelTe,
      baseFareInr: sanitizeRateNum(src?.baseFareInr, fallback.baseFareInr, 0, 100000),
      baseKm: sanitizeRateNum(src?.baseKm, fallback.baseKm, 0, 500),
      perKmInr: sanitizeRateNum(src?.perKmInr, fallback.perKmInr, 0, 5000),
      ...(key === 'international_courier'
        ? {perKgInr: sanitizeRateNum(src?.perKgInr, fallback.perKgInr ?? 650, 0, 20000)}
        : {}),
      showOnCard: typeof src?.showOnCard === 'boolean' ? src.showOnCard : fallback.showOnCard,
      active: typeof src?.active === 'boolean' ? src.active : fallback.active,
    };
  };

  return {
    local_delivery: normalizeItem('local_delivery', DEFAULT_COURIER_RATES.local_delivery),
    delivery_parcel: normalizeItem('delivery_parcel', DEFAULT_COURIER_RATES.delivery_parcel),
    domestic_courier: normalizeItem('domestic_courier', DEFAULT_COURIER_RATES.domestic_courier),
    international_courier: normalizeItem(
      'international_courier',
      DEFAULT_COURIER_RATES.international_courier
    ),
  };
}

export async function saveCourierRatesToAdmin(rates: CourierRatesDocument) {
  const sanitized = normalizeCourierRatesDocument(rates);
  await setDoc(
    doc(db, RATES_DOC_PATH[0], RATES_DOC_PATH[1]),
    {...sanitized, updatedAt: serverTimestamp()},
    {merge: true}
  );
  writePersistentCache(CACHE_KEYS.liveCourierRates(), sanitized);
  return sanitized;
}

export function useLiveCourierRates() {
  const cached = readPersistentCache<CourierRatesDocument>(
    CACHE_KEYS.liveCourierRates(),
    STATIC_CACHE_TTL_MS
  );
  const [rates, setRates] = useState<CourierRatesDocument>(
    cached?.data ? normalizeCourierRatesDocument(cached.data) : DEFAULT_COURIER_RATES
  );
  const [loading, setLoading] = useState(!cached);

  useEffect(() => {
    const freshCache = readPersistentCache<CourierRatesDocument>(
      CACHE_KEYS.liveCourierRates(),
      STATIC_CACHE_TTL_MS
    );
    if (freshCache?.data) {
      setRates(normalizeCourierRatesDocument(freshCache.data));
      setLoading(false);
      return;
    }

    let cancelled = false;
    void getDoc(doc(db, RATES_DOC_PATH[0], RATES_DOC_PATH[1]))
      .then((snap) => {
        if (cancelled) return;
        const normalized = snap.exists()
          ? normalizeCourierRatesDocument(snap.data() as Partial<CourierRatesDocument>)
          : DEFAULT_COURIER_RATES;
        setRates(normalized);
        writePersistentCache(CACHE_KEYS.liveCourierRates(), normalized);
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('Firestore Error:', {
          operationType: OperationType.GET,
          path: `${RATES_DOC_PATH[0]}/${RATES_DOC_PATH[1]}`,
          error: err instanceof Error ? err.message : String(err),
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return {rates, loading};
}

export function calculateCourierEstimate(
  item: CourierRateItem,
  distanceKm = 0,
  weightKg = 0
): number {
  if (!item.active) return 0;
  if (item.key === 'international_courier') {
    return Math.round(item.baseFareInr + Math.max(0.5, weightKg || 1) * (item.perKgInr || 0));
  }
  return Math.round(item.baseFareInr + Math.max(0, distanceKm - item.baseKm) * item.perKmInr);
}

export function getActiveDeliveryRateItem(
  rates: CourierRatesDocument,
  mode: string = 'SpotDelivery'
): CourierRateItem {
  if (mode === 'Courier') return rates.domestic_courier;
  if (mode === 'DeliveryBoy' || mode === 'Parcel') return rates.delivery_parcel;
  return rates.local_delivery;
}

export function calculateCourierFareFromRates(
  distanceKm: number,
  rates: CourierRatesDocument,
  mode: string = 'SpotDelivery'
): number {
  const item = getActiveDeliveryRateItem(rates, mode);
  if (!Number.isFinite(distanceKm) || distanceKm <= item.baseKm) {
    return item.baseFareInr;
  }
  const extraKm = Math.ceil(distanceKm - item.baseKm);
  return Math.round(item.baseFareInr + extraKm * item.perKmInr);
}
