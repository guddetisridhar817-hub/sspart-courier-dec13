import { doc, getDoc, runTransaction, serverTimestamp } from "firebase/firestore";
import { db } from "../firebase";

export const WALLETS_COLLECTION = "wallets";
export const WALLET_TRANSACTIONS_SUBCOLLECTION = "transactions";
export const WELCOME_BONUS_CLAIMS_COLLECTION = "welcome_bonus_claims";
export const SETTINGS_COLLECTION = "settings";
export const PROMO_CONFIG_DOC_ID = "promoConfig";

export const WELCOME_BONUS_INR = 100;
export const MAX_PROMO_PER_ORDER_INR = 25; // ప్రతి ఆర్డర్‌లో గరిష్ఠంగా కట్ అయ్యే బోనస్

const VALID_ID_RE = /^[a-zA-Z0-9_-]{1,128}$/;

function assertValidId(value: string, label: string): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!VALID_ID_RE.test(trimmed)) {
    throw new Error(`Invalid ${label}`);
  }
  return trimmed;
}

export interface PromoWalletSnapshot {
  promoBalance: number;
  withdrawableBalance: number;
  transferBlocked: boolean;
  exists: boolean;
}

export interface PromoConfig {
  maxPromoPerOrderInr: number;
  enabled: boolean;
}

export interface GrantWelcomeBonusResult {
  granted: boolean;
  reason?: "already_claimed_on_device";
  credited?: number;
}

export interface ApplyPromoResult {
  promoUsed: number;
  payableByCustomer: number;
  alreadyApplied?: boolean;
}

export async function fetchPromoConfig(): Promise<PromoConfig> {
  try {
    const snap = await getDoc(doc(db, SETTINGS_COLLECTION, PROMO_CONFIG_DOC_ID));
    if (!snap.exists()) {
      return { maxPromoPerOrderInr: MAX_PROMO_PER_ORDER_INR, enabled: true };
    }
    const data = snap.data();
    const rawMax = Number(data.maxPromoPerOrderInr);
    const maxPromoPerOrderInr = Number.isFinite(rawMax)
      ? Math.max(0, Math.min(100, Math.round(rawMax)))
      : MAX_PROMO_PER_ORDER_INR;
    const enabled = typeof data.enabled === "boolean" ? data.enabled : true;
    return { maxPromoPerOrderInr: enabled ? maxPromoPerOrderInr : 0, enabled };
  } catch {
    return { maxPromoPerOrderInr: MAX_PROMO_PER_ORDER_INR, enabled: true };
  }
}

export async function getPromoWallet(uid: string): Promise<PromoWalletSnapshot> {
  const safeUid = assertValidId(uid, "uid");
  const snap = await getDoc(doc(db, WALLETS_COLLECTION, safeUid));
  if (!snap.exists()) {
    return {
      promoBalance: 0,
      withdrawableBalance: 0,
      transferBlocked: true,
      exists: false,
    };
  }
  const data = snap.data();
  const promoRaw = Number(data.promoBalance || 0);
  const withdrawableRaw = Number(data.withdrawableBalance || 0);
  return {
    promoBalance: Number.isFinite(promoRaw) ? Math.max(0, Math.floor(promoRaw)) : 0,
    withdrawableBalance: Number.isFinite(withdrawableRaw)
      ? Math.max(0, Math.floor(withdrawableRaw))
      : 0,
    transferBlocked: data.transferBlocked !== false,
    exists: true,
  };
}

export async function grantWelcomeBonusOnce(
  uid: string,
  deviceId: string
): Promise<GrantWelcomeBonusResult> {
  const safeUid = assertValidId(uid, "uid");
  const safeDeviceId = assertValidId(deviceId, "deviceId");

  const walletRef = doc(db, WALLETS_COLLECTION, safeUid);
  const claimRef = doc(db, WELCOME_BONUS_CLAIMS_COLLECTION, safeDeviceId);

  return runTransaction(db, async (tx) => {
    const claimSnap = await tx.get(claimRef);
    if (claimSnap.exists()) {
      return { granted: false, reason: "already_claimed_on_device" };
    }

    const walletSnap = await tx.get(walletRef);
    const currentPromo = walletSnap.exists()
      ? Math.max(0, Math.round(Number(walletSnap.data().promoBalance || 0)))
      : 0;
    const currentWithdrawable = walletSnap.exists()
      ? Math.max(0, Math.round(Number(walletSnap.data().withdrawableBalance || 0)))
      : 0;

    tx.set(claimRef, {
      uid: safeUid,
      deviceId: safeDeviceId,
      amount: WELCOME_BONUS_INR,
      createdAt: serverTimestamp(),
    });

    tx.set(
      walletRef,
      {
        promoBalance: currentPromo + WELCOME_BONUS_INR,
        withdrawableBalance: currentWithdrawable,
        transferBlocked: true,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    return { granted: true, credited: WELCOME_BONUS_INR };
  });
}

export async function applyPromoToBooking(
  uid: string,
  orderId: string,
  orderTotal: number,
  maxPromoPerOrder: number = MAX_PROMO_PER_ORDER_INR
): Promise<ApplyPromoResult> {
  const safeUid = assertValidId(uid, "uid");
  const safeOrderId = assertValidId(orderId, "orderId");
  const normalizedTotal = Number.isFinite(orderTotal) ? Math.max(0, Math.round(orderTotal)) : 0;
  const safeCap = Number.isFinite(maxPromoPerOrder)
    ? Math.max(0, Math.min(100, Math.round(maxPromoPerOrder)))
    : MAX_PROMO_PER_ORDER_INR;

  if (normalizedTotal === 0 || safeCap === 0) {
    return { promoUsed: 0, payableByCustomer: normalizedTotal };
  }

  const txDocId = `promo_${safeOrderId}`;
  if (!VALID_ID_RE.test(txDocId)) {
    throw new Error("Invalid orderId length");
  }

  const walletRef = doc(db, WALLETS_COLLECTION, safeUid);
  const ledgerRef = doc(
    db,
    WALLETS_COLLECTION,
    safeUid,
    WALLET_TRANSACTIONS_SUBCOLLECTION,
    txDocId
  );

  return runTransaction(db, async (tx) => {
    // Idempotency guard: prevent double-deduction if retried for the same orderId.
    const ledgerSnap = await tx.get(ledgerRef);
    if (ledgerSnap.exists()) {
      const priorAmount = Math.abs(Math.round(Number(ledgerSnap.data().amount || 0)));
      const priorUsed = Math.min(priorAmount, normalizedTotal);
      return {
        promoUsed: priorUsed,
        payableByCustomer: Math.max(0, normalizedTotal - priorUsed),
        alreadyApplied: true,
      };
    }

    const walletSnap = await tx.get(walletRef);
    const promoBalance = walletSnap.exists()
      ? Math.max(0, Math.floor(Number(walletSnap.data().promoBalance || 0)))
      : 0;
    const promoUsed = Math.min(promoBalance, safeCap, normalizedTotal);

    if (promoUsed <= 0) {
      return { promoUsed: 0, payableByCustomer: normalizedTotal };
    }

    tx.update(walletRef, {
      promoBalance: promoBalance - promoUsed,
      transferBlocked: true,
      updatedAt: serverTimestamp(),
    });

    tx.set(ledgerRef, {
      orderId: safeOrderId,
      type: "service_redemption_only",
      amount: -promoUsed,
      withdrawable: false,
      createdAt: serverTimestamp(),
    });

    return { promoUsed, payableByCustomer: Math.max(0, normalizedTotal - promoUsed) };
  });
}
