import {useCallback, useEffect, useRef, useState} from 'react';
import {doc, onSnapshot, serverTimestamp, updateDoc} from 'firebase/firestore';
import {auth, BOOKINGS_COLLECTION, db, OperationType} from '../firebase';
import {playDutySound} from '../utils/audio';

export type LiveOrderStatus =
  | 'pending'
  | 'accepted'
  | 'assigned'
  | 'picked_up'
  | 'out_for_delivery'
  | 'in_transit'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | string;

export interface LiveOrderDoc {
  id: string;
  status: LiveOrderStatus;
  otp?: string;
  pickupOtp?: string;
  captainName?: string;
  captainPhone?: string;
  captainPartnerId?: string;
  vehicleNumber?: string;
  serviceRoleKey?: string;
  vehicleModelKey?: string;
  vehicleCategory?: string;
  driverDetails?: {
    name?: string;
    phone?: string;
    vehicleNumber?: string;
    vehicleCategory?: string;
  };
  cancelledBy?: string;
  cancellationReason?: string;
  // Raw Sspart Courier booking fields kept optional for direct UI compatibility
  acceptedByName?: string;
  acceptedByPhone?: string;
  acceptedByPartnerId?: string;
  acceptedByBikeNumber?: string;
}

const VALID_DOC_ID_RE = /^[a-zA-Z0-9_\-]{1,128}$/;

function isTerminalStatus(status: string | undefined): boolean {
  if (!status) return false;
  const s = status.toLowerCase();
  return s === 'delivered' || s === 'completed' || s === 'cancelled';
}

function logSnapshotError(error: unknown, operationType: OperationType, path: string): void {
  const u = auth.currentUser;
  const info = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(info));
}

function normalizeLiveOrderDoc(id: string, raw: Record<string, unknown>): LiveOrderDoc {
  const driverObj =
    raw.driverDetails && typeof raw.driverDetails === 'object'
      ? (raw.driverDetails as Record<string, unknown>)
      : undefined;

  const str = (val: unknown): string | undefined =>
    typeof val === 'string' && val.trim().length > 0 ? val.trim() : undefined;

  const acceptedByName = str(raw.acceptedByName);
  const acceptedByPhone = str(raw.acceptedByPhone);
  const acceptedByPartnerId = str(raw.acceptedByPartnerId);
  const acceptedByBikeNumber = str(raw.acceptedByBikeNumber);
  const pickupOtp = str(raw.pickupOtp);
  const vehicleCategory = str(raw.vehicleCategory) ?? str(driverObj?.vehicleCategory);

  const captainName = str(raw.captainName) ?? str(driverObj?.name) ?? acceptedByName;
  const captainPhone = str(raw.captainPhone) ?? str(driverObj?.phone) ?? acceptedByPhone;
  const vehicleNumber =
    str(raw.vehicleNumber) ?? str(driverObj?.vehicleNumber) ?? acceptedByBikeNumber;
  const otp = str(raw.otp) ?? pickupOtp;

  return {
    id,
    status: str(raw.status) ?? 'pending',
    otp,
    pickupOtp: pickupOtp ?? otp,
    captainName,
    captainPhone,
    captainPartnerId: acceptedByPartnerId,
    vehicleNumber,
    serviceRoleKey: str(raw.serviceRoleKey),
    vehicleModelKey: str(raw.vehicleModelKey),
    vehicleCategory,
    driverDetails:
      captainName || captainPhone || vehicleNumber || vehicleCategory
        ? {
            name: captainName,
            phone: captainPhone,
            vehicleNumber,
            vehicleCategory,
          }
        : undefined,
    cancelledBy: str(raw.cancelledBy),
    cancellationReason: str(raw.cancellationReason) ?? str(raw.cancelReason),
    acceptedByName: acceptedByName ?? captainName,
    acceptedByPhone: acceptedByPhone ?? captainPhone,
    acceptedByPartnerId,
    acceptedByBikeNumber: acceptedByBikeNumber ?? vehicleNumber,
  };
}

export function useOrderLiveSync(
  orderId: string | null | undefined,
  collectionName: string = BOOKINGS_COLLECTION
) {
  const [order, setOrder] = useState<LiveOrderDoc | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(orderId));
  const lastAlertedOrderRef = useRef<string | null>(null);

  const cleanOrderId =
    typeof orderId === 'string' && VALID_DOC_ID_RE.test(orderId.trim()) ? orderId.trim() : null;
  const targetCollection =
    typeof collectionName === 'string' && collectionName.trim().length > 0
      ? collectionName.trim()
      : BOOKINGS_COLLECTION;

  useEffect(() => {
    if (!cleanOrderId) {
      setOrder(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const ref = doc(db, targetCollection, cleanOrderId);
    const docPath = `${targetCollection}/${cleanOrderId}`;
    let stopped = false;

    const unsubscribe = onSnapshot(
      ref,
      (snap) => {
        if (stopped) return;
        if (!snap.exists()) {
          setOrder(null);
          setLoading(false);
          return;
        }
        const data = (snap.data() ?? {}) as Record<string, unknown>;
        const normalized = normalizeLiveOrderDoc(snap.id, data);
        setOrder(normalized);
        setLoading(false);

        const alertKey = `${snap.id}:${normalized.status}`;
        if (normalized.status === 'accepted' && lastAlertedOrderRef.current !== alertKey) {
          lastAlertedOrderRef.current = alertKey;
          playDutySound('ON');
        }

        // Detach automatically once order reaches a terminal state to conserve Firestore quota
        if (isTerminalStatus(normalized.status)) {
          stopped = true;
          unsubscribe();
        }
      },
      (error) => {
        if (stopped) return;
        logSnapshotError(error, OperationType.GET, docPath);
        setLoading(false);
      }
    );

    return () => {
      stopped = true;
      unsubscribe();
    };
  }, [cleanOrderId, targetCollection]);

  const cancelOrderByCustomer = useCallback(
    async (reason = 'Cancelled by customer') => {
      if (!cleanOrderId) return;
      const docPath = `${targetCollection}/${cleanOrderId}`;
      const cleanReason = reason.trim().slice(0, 400) || 'Cancelled by customer';
      try {
        await updateDoc(doc(db, targetCollection, cleanOrderId), {
          status: 'cancelled',
          cancelledBy: 'customer',
          cancellationReason: cleanReason,
          cancelledAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        logSnapshotError(error, OperationType.UPDATE, docPath);
        throw error;
      }
    },
    [cleanOrderId, targetCollection]
  );

  return {order, loading, cancelOrderByCustomer};
}
