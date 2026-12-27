import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOKINGS_COLLECTION,
  db,
  OperationType,
  SSPART_BOOKINGS_COLLECTION,
  SSPART_COURIER_DISPATCH_COLLECTION,
} from '../firebase';

export const TEST_DRIVER_PHONE = '9491954341';

export const APP_BOOKING_COLLECTIONS = [
  SSPART_BOOKINGS_COLLECTION,
  BOOKINGS_COLLECTION,
  SSPART_COURIER_DISPATCH_COLLECTION,
] as const;

export interface PurgeTestBookingsResult {
  collectionName: string;
  matchedCount: number;
  deletedCount: number;
  ids: string[];
  errors: string[];
}

export interface PurgeAllTestBookingsResult {
  phone: string;
  dryRun: boolean;
  totalMatched: number;
  totalDeleted: number;
  results: PurgeTestBookingsResult[];
}

/**
 * 9491954341 టెస్టింగ్ నంబర్‌కు సంబంధించిన orders / bookings ను తొలగిస్తుంది.
 * (మొదట dryRun: true తో ఎన్ని డాక్యుమెంట్లు ఉన్నాయో చెక్ చేసుకోవడం మంచిది)
 */
export async function purgeTestPhoneBookings(options?: {
  collectionName?: string;
  phone?: string;
  dryRun?: boolean;
}): Promise<PurgeTestBookingsResult> {
  const collectionName = options?.collectionName || SSPART_BOOKINGS_COLLECTION;
  const phone = (options?.phone || TEST_DRIVER_PHONE).replace(/\D/g, '').slice(-10);
  const dryRun = options?.dryRun ?? false;

  const colRef = collection(db, collectionName);
  const fieldsToCheck = [
    'captainPhone',
    'driverPhone',
    'customerPhone',
    'phone',
    'testPhone',
    'acceptedByPhone',
    'partnerPhone',
    'riderPhone',
    'senderPhone',
    'receiverPhone',
  ];

  const matchedIds = new Set<string>();
  const errors: string[] = [];

  for (const field of fieldsToCheck) {
    try {
      const snap = await getDocs(query(colRef, where(field, '==', phone), limit(500)));
      snap.forEach((d) => matchedIds.add(d.id));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.warn('Firestore purge scan warning:', {
        operationType: OperationType.LIST,
        path: `${collectionName} (${field}==${phone})`,
        error: message,
      });
      errors.push(`${field}: ${message}`);
    }
  }

  // టెస్ట్ ఫ్లాగ్ ఉన్న బుకింగ్స్ కూడా ఉంటే
  try {
    const testSnap = await getDocs(query(colRef, where('isTestBooking', '==', true), limit(500)));
    testSnap.forEach((d) => matchedIds.add(d.id));
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn('Firestore purge test-flag scan warning:', {
      operationType: OperationType.LIST,
      path: `${collectionName} (isTestBooking==true)`,
      error: message,
    });
    errors.push(`isTestBooking: ${message}`);
  }

  const ids = Array.from(matchedIds);

  if (dryRun || ids.length === 0) {
    return {
      collectionName,
      matchedCount: ids.length,
      deletedCount: 0,
      ids,
      errors,
    };
  }

  // Firestore batch limit (500) కి లోబడి డిలీట్
  let deletedCount = 0;
  for (let i = 0; i < ids.length; i += 400) {
    const chunk = ids.slice(i, i + 400);
    const batch = writeBatch(db);
    chunk.forEach((id) => batch.delete(doc(db, collectionName, id)));
    try {
      await batch.commit();
      deletedCount += chunk.length;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Firestore purge batch delete error:', {
        operationType: OperationType.DELETE,
        path: collectionName,
        error: message,
      });
      errors.push(`deleteBatch: ${message}`);
      throw err;
    }
  }

  return {
    collectionName,
    matchedCount: ids.length,
    deletedCount,
    ids,
    errors,
  };
}

export async function purgeAllTestPhoneBookingsAcrossCollections(options?: {
  phone?: string;
  dryRun?: boolean;
}): Promise<PurgeAllTestBookingsResult> {
  const phone = (options?.phone || TEST_DRIVER_PHONE).replace(/\D/g, '').slice(-10);
  const dryRun = options?.dryRun ?? false;

  const results: PurgeTestBookingsResult[] = [];
  for (const collectionName of APP_BOOKING_COLLECTIONS) {
    const res = await purgeTestPhoneBookings({collectionName, phone, dryRun});
    results.push(res);
  }

  return {
    phone,
    dryRun,
    totalMatched: results.reduce((sum, r) => sum + r.matchedCount, 0),
    totalDeleted: results.reduce((sum, r) => sum + r.deletedCount, 0),
    results,
  };
}
