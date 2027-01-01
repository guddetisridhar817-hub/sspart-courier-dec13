import {doc, serverTimestamp, setDoc, updateDoc, type Firestore} from 'firebase/firestore';

export interface CancelSarathiBookingInput {
  db: Firestore;
  booking: {
    id?: string;
    collectionName?: string;
  } | null | undefined;
  driverId?: string | null;
  reason?: string;
  clearActiveBooking?: () => void;
  onToast?: (message: string) => void;
  /** Optional override (e.g. App's multi-collection commitLifecycleUpdate) for cancelling across synced collections. */
  cancelFn?: () => Promise<void>;
  /** Opt-in update for /drivers/{driverId} (admin-only under current firestore.rules). Defaults to false. */
  syncDriverDoc?: boolean;
}

export async function cancelSarathiBooking({
  db,
  booking,
  driverId,
  reason,
  clearActiveBooking,
  onToast,
  cancelFn,
  syncDriverDoc = false,
}: CancelSarathiBookingInput): Promise<void> {
  if (!booking?.id) {
    clearActiveBooking?.();
    return;
  }

  const bookingId = booking.id;
  const collectionName = booking.collectionName || 'bookings';
  const cleanReason = (reason || 'Driver cancelled').trim().slice(0, 400);

  try {
    if (cancelFn) {
      await cancelFn();
    } else {
      await updateDoc(doc(db, collectionName, bookingId), {
        status: 'cancelled',
        cancelledBy: 'rider',
        cancellationReason: cleanReason,
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (syncDriverDoc && driverId) {
      try {
        await setDoc(
          doc(db, 'drivers', driverId),
          {
            activeBookingId: null,
            tripStage: 'IDLE',
            updatedAt: serverTimestamp(),
          },
          {merge: true}
        );
      } catch (driverErr) {
        console.error('Driver active booking clear skipped:', driverErr);
      }
    }

    clearActiveBooking?.();
    onToast?.('Ride cancelled. Cancellation reason recorded.');
  } catch (err) {
    console.error('Cancel sync error:', err);
    // Guarantee the ride is never stuck on the driver UI even if Firestore sync fails
    clearActiveBooking?.();
    onToast?.('Cancelled locally; syncing reason...');
  }
}

export const BLOCKED_STATUSES = new Set([
  'cancelled',
  'completed',
  'rejected',
  'expired',
]);

export interface ActiveBookingCandidate {
  id?: string;
  bookingId?: string;
  docId?: string;
  status?: string;
}

export function pickNextActiveBooking<T extends ActiveBookingCandidate>(
  bookings: T[] = [],
  dismissedIds: Set<string> = new Set()
): T | null {
  const activeList = bookings.filter((b) => {
    const key = b?.id || b?.bookingId || b?.docId || '';
    if (!key) return false;
    if (dismissedIds.has(key)) return false;
    const status = String(b?.status || '').toLowerCase();
    return !BLOCKED_STATUSES.has(status);
  });

  // Only show a booking genuinely accepted / in progress by the driver
  return (
    activeList.find((b) => {
      const status = String(b?.status || '').toLowerCase();
      return (
        status === 'accepted' ||
        status === 'in_trip' ||
        status === 'picked_up' ||
        status === 'out_for_delivery'
      );
    }) || null
  );
}

