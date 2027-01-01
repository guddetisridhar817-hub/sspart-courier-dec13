import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
  type Firestore,
} from 'firebase/firestore';

export const normalizePhone10 = (v: unknown = ''): string =>
  String(v ?? '')
    .replace(/\D/g, '')
    .slice(-10);

const DRIVER_COLLECTIONS = [
  'drivers',
  'sspart_partners',
  'service_captains',
  'sspart_technicians',
  'captains',
  'driverApplications',
  'pendingDrivers',
] as const;

const PHONE_FIELDS = ['phone', 'mobile', 'whatsappNumber', 'phone10'] as const;

// Admin లో Delete నొక్కినప్పుడు అన్ని collections + phone variants నుండి పూర్తిగా తొలగించేది
export async function hardDeleteDriverByPhone(
  db: Firestore,
  rawPhone: string,
  docId: string | null = null,
  extraDocIds: Array<string | null | undefined> = []
): Promise<number> {
  const phone10 = normalizePhone10(rawPhone);
  const variants = Array.from(
    new Set(
      [rawPhone?.trim(), phone10, phone10 ? `+91${phone10}` : '', phone10 ? `91${phone10}` : '']
        .filter((v): v is string => Boolean(v && v.length > 0))
    )
  ).slice(0, 10);
  const idsToDelete = Array.from(
    new Set([docId, ...extraDocIds].filter((id): id is string => Boolean(id && id.trim().length > 0)))
  );

  let deletedCount = 0;

  for (const colName of DRIVER_COLLECTIONS) {
    for (const id of idsToDelete) {
      try {
        await deleteDoc(doc(db, colName, id));
        deletedCount += 1;
      } catch {
        // Doc may not exist in this collection or optional legacy collection may be denied
      }
    }

    if (variants.length === 0) continue;

    for (const field of PHONE_FIELDS) {
      try {
        const snap = await getDocs(
          query(collection(db, colName), where(field, 'in', variants), limit(50))
        );
        if (!snap.empty) {
          const batch = writeBatch(db);
          snap.forEach((d) => batch.delete(d.ref));
          await batch.commit();
          deletedCount += snap.size;
        }
      } catch {
        // Skip optional/legacy collection queries that fail index or rule checks
      }
    }
  }

  return deletedCount;
}

// Re-registration ముందు active (non-deleted, non-rejected) రికార్డు మాత్రమే చెక్ చేసేది
export async function isPhoneAlreadyActiveDriver(
  db: Firestore,
  rawPhone: string
): Promise<boolean> {
  const phone10 = normalizePhone10(rawPhone);
  if (phone10.length !== 10) return false;

  const isActiveDoc = (data: Record<string, unknown>): boolean => {
    const s = String(data.status ?? data.approvalStatus ?? '').trim().toLowerCase();
    return data.deleted !== true && s !== 'deleted' && s !== 'rejected';
  };

  // Check primary partner registration collection (public-list safe via status filter)
  try {
    const partnerSnap = await getDocs(
      query(
        collection(db, 'sspart_partners'),
        where('status', 'in', ['pending', 'approved', 'rejected']),
        limit(200)
      )
    );
    const hasActivePartner = partnerSnap.docs.some((d) => {
      const data = (d.data() ?? {}) as Record<string, unknown>;
      const matchesPhone =
        normalizePhone10(data.phone) === phone10 ||
        normalizePhone10(data.mobile) === phone10 ||
        normalizePhone10(data.whatsappNumber) === phone10 ||
        normalizePhone10(data.phone10) === phone10;
      return matchesPhone && isActiveDoc(data);
    });
    if (hasActivePartner) return true;
  } catch {
    // Fall through to drivers collection check
  }

  // Check drivers collection by normalized phone10 (and phone fallback)
  try {
    const snap = await getDocs(
      query(collection(db, 'drivers'), where('phone10', '==', phone10), limit(25))
    );
    if (snap.docs.some((d) => isActiveDoc((d.data() ?? {}) as Record<string, unknown>))) {
      return true;
    }
  } catch {
    // Non-admin clients cannot list /drivers per security rules; sspart_partners already checked
  }

  return false;
}

export interface ApproveDriverInput {
  name?: string;
  phone?: string;
  phone10?: string;
  selfieUrl?: string;
  selfie?: string;
  vehiclePhotoUrl?: string;
  vehiclePhoto?: string;
  partnerDocId?: string | null;
}

// Admin Approval: ఎర్రర్ లేకుండా unified flags + auto booking eligibility సెట్ చేస్తుంది
export async function approveDriverAndActivateBooking(
  db: Firestore,
  driverId: string,
  driverData: ApproveDriverInput = {}
): Promise<Record<string, unknown>> {
  const phone10 = normalizePhone10(driverData.phone10 || driverData.phone || driverId);
  const cleanName = typeof driverData.name === 'string' ? driverData.name.trim() : '';
  const cleanSelfie =
    (typeof driverData.selfieUrl === 'string' && driverData.selfieUrl.trim()) ||
    (typeof driverData.selfie === 'string' && driverData.selfie.trim()) ||
    '';
  const cleanVehiclePhoto =
    (typeof driverData.vehiclePhotoUrl === 'string' && driverData.vehiclePhotoUrl.trim()) ||
    (typeof driverData.vehiclePhoto === 'string' && driverData.vehiclePhoto.trim()) ||
    '';

  const payload: Record<string, unknown> = {
    ...(cleanName ? {name: cleanName} : {}),
    ...(phone10.length === 10 ? {phone: phone10, phone10} : {}),
    ...(cleanSelfie ? {selfieUrl: cleanSelfie} : {}),
    ...(cleanVehiclePhoto ? {vehiclePhotoUrl: cleanVehiclePhoto} : {}),
    status: 'approved',
    approvalStatus: 'approved',
    isApproved: true,
    approved: true,
    verified: true,
    deleted: false,
    isOnline: true,
    dutyStatus: 'ONLINE',
    canReceiveBookings: true,
    bookingEligible: true,
    approvedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (driverId) {
    try {
      await setDoc(doc(db, 'drivers', driverId), payload, {merge: true});
    } catch {
      // Driver doc may not exist if partner registered only under sspart_partners
    }
    try {
      await setDoc(doc(db, 'captains', driverId), payload, {merge: true});
    } catch {
      // Optional mirror collection
    }
  }

  if (driverData.partnerDocId) {
    try {
      await setDoc(
        doc(db, 'sspart_partners', driverData.partnerDocId),
        {
          status: 'approved',
          approvalStatus: 'approved',
          isApproved: true,
          approved: true,
          verified: true,
          deleted: false,
          isOnline: true,
          dutyStatus: 'ONLINE',
          canReceiveBookings: true,
          bookingEligible: true,
          ...(phone10.length === 10 ? {phone10} : {}),
          approvedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        {merge: true}
      );
    } catch {
      // Keep approval resilient if partner mirror already updated in transaction
    }
  }

  return payload;
}
