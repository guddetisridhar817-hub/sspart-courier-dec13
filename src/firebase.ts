import {getApp, getApps, initializeApp} from 'firebase/app';
import {getAuth} from 'firebase/auth';
import {getDownloadURL, getStorage, ref as storageRef, uploadBytes} from 'firebase/storage';
import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  onSnapshot,
  orderBy,
  persistentLocalCache,
  persistentMultipleTabManager,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import type {DocumentSnapshot, Firestore, FirestoreSettings} from 'firebase/firestore';
import firebaseConfig from '@/firebase-applet-config.json';
import type {
  Booking,
  BookingStatus,
  CourierDispatch,
  CourierMode,
  CustomerRecord,
  PartnerProfile,
  ServiceCaptain,
  ServiceCaptainType,
} from './types';
import {
  applyRetroactiveRechargeGate,
  getCaptainDisplayLabels,
  isValidBookingVehicleCategory,
  resolveBookingVehicleCategory,
  resolveCaptainType,
  resolveCaptainVehicleCategory,
} from './utils/captainTypes';
import type {PreparedKycDocument} from './utils/imageCompress';
import {uploadDriverDocumentAuto} from './services/driverDocUpload';

export const BOOKINGS_COLLECTION = 'bookings';
export const SSPART_BOOKINGS_COLLECTION = 'sspart_bookings';
export const SSPART_PARTNERS_COLLECTION = 'sspart_partners';
export const SSPART_TECHNICIANS_COLLECTION = 'sspart_technicians';
export const SERVICE_CAPTAINS_COLLECTION = 'service_captains';
export const DRIVERS_COLLECTION = 'drivers';
export const COUNTERS_COLLECTION = 'counters';
export const SSPART_COURIER_DISPATCH_COLLECTION = 'sspart_courier_dispatch';
export const CUSTOMERS_COLLECTION = 'customers';
export const SETTINGS_COLLECTION = 'settings';
export const APP_CONFIG_DOC_ID = 'appConfig';
export const RATE_CARD_DOC_ID = 'rateCard';
export const BOOKING_EPOCH = 3;

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

function createDb(): Firestore {
  const baseSettings: FirestoreSettings = {
    experimentalAutoDetectLongPolling: true,
    ignoreUndefinedProperties: true,
  };

  try {
    return initializeFirestore(
      app,
      {
        ...baseSettings,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    try {
      return initializeFirestore(app, baseSettings, firebaseConfig.firestoreDatabaseId);
    } catch {
      return getFirestore(app, firebaseConfig.firestoreDatabaseId);
    }
  }
}

export const db = createDb();
export const auth = getAuth(app);
export const storage = getStorage(app);

export const FIELD_LIMITS = {
  ownerUidPattern: /^cust_[a-zA-Z0-9_\-]+$/,
  ownerUidMax: 128,
  serviceIdPattern: /^[a-zA-Z0-9_\-]+$/,
  serviceIdMax: 40,
  serviceTitleMax: 120,
  customerMax: 100,
  emailMax: 160,
  phonePattern: /^[0-9]{10,15}$/,
  phoneMax: 15,
  addressMax: 400,
  localityMax: 120,
  notesMax: 400,
  timeSlotMax: 40,
  createdAtLabelMax: 60,
} as const;

export const PARTNER_LIMITS = {
  uidPattern: /^(rider|tech)_[0-9]{10}$/,
  uidMax: 128,
  partnerIdPattern: /^(SSP|TECH)-[0-9]{4}$/,
  nameMax: 100,
  phonePattern: /^[0-9]{10,15}$/,
  areaMax: 120,
  bikeNumberMax: 30,
  specialtyMax: 120,
  houseAddressMax: 400,
  rejectionReasonMax: 400,
  docMax: 380000,
  passwordHashPattern: /^pbkdf2\$[0-9a-f]{32}\$[0-9a-f]{64}$/,
  passwordHashMax: 140,
} as const;

export type PartnerKycDocKind =
  | 'aadhaar'
  | 'aadhaarBack'
  | 'license'
  | 'licenseBack'
  | 'rc'
  | 'insurance'
  | 'fitness'
  | 'vehiclePhoto'
  | 'selfiePhoto';

export function isValidDocUrl(val: string): boolean {
  const trimmed = val.trim();
  if (trimmed.length < 10 || trimmed.length > PARTNER_LIMITS.docMax) return false;
  if (trimmed.startsWith('https://')) return trimmed.length <= 2048;
  return (
    trimmed.startsWith('data:image/') || trimmed.startsWith('data:application/pdf;base64,')
  );
}

export async function uploadKycDocument(
  folder: 'partners' | 'technicians',
  uid: string,
  kind: PartnerKycDocKind,
  prepared: PreparedKycDocument
): Promise<{url: string; docType: 'image' | 'pdf'; storedInCloudStorage: boolean}> {
  const safeUid = uid.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64) || 'applicant';
  const docType: 'image' | 'pdf' = prepared.isPdf ? 'pdf' : 'image';
  const driverKey = `${folder}_${safeUid}`;

  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const uploaded = await uploadDriverDocumentAuto({
        driverKey,
        docType: kind,
        file: prepared.blob,
        contentType: prepared.contentType,
        fileName: prepared.fileName || `${kind}.${prepared.extension}`,
        timeoutMs: 15000,
      });
      if (uploaded.url.startsWith('https://') && isValidDocUrl(uploaded.url)) {
        return {url: uploaded.url, docType, storedInCloudStorage: true};
      }
    } catch (err) {
      lastErr = err;
      console.warn(`Firebase Storage upload attempt ${attempt} failed (${driverKey}/${kind}):`, err);
    }
  }

  if (lastErr instanceof Error && lastErr.message.includes('bucket=')) {
    throw lastErr;
  }

  const errObj = lastErr as {
    code?: string;
    message?: string;
    customData?: {serverResponse?: string | null; status?: number | null};
  } | null;
  const bucket = storage.app.options.storageBucket || 'missing-bucket';
  const authUid = auth.currentUser?.uid || null;
  const details = {
    code: errObj?.code || 'storage/unknown',
    message: errObj?.message || 'network error',
    serverResponse: errObj?.customData?.serverResponse || null,
    status: errObj?.customData?.status || null,
    bucket,
    authUid,
    path: `driver_docs/${driverKey}/${kind}`,
  };
  console.error('[STORAGE_DIAG]', details);
  throw new Error(
    `Cloud Storage upload failed (${details.code} | bucket=${bucket} | uid=${authUid ?? 'anon'} | serverResponse=${
      details.serverResponse || details.message
    })`
  );
}

export const DISPATCH_LIMITS = {
  localityMax: 120,
  itemSummaryMax: 200,
  createdAtLabelMax: 60,
} as const;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const u = auth.currentUser;
  const info = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: u?.uid ?? null,
      email: u?.email ?? null,
      emailVerified: u?.emailVerified ?? null,
      isAnonymous: u?.isAnonymous ?? null,
      tenantId: u?.tenantId ?? null,
      providerInfo:
        u?.providerData.map((p) => ({
          providerId: p.providerId,
          email: p.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(info));
  throw new Error(JSON.stringify(info));
}

async function testConnection() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  const hasValidConfig = Boolean(
    firebaseConfig?.projectId && firebaseConfig?.firestoreDatabaseId
  );
  if (!hasValidConfig) {
    console.error('Please check your Firebase configuration.');
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const msg = error instanceof Error ? error.message : String(error);
    const isTransient =
      msg.includes('the client is offline') ||
      msg.includes('unavailable') ||
      msg.includes('Failed to get document') ||
      msg.includes('Could not reach Cloud Firestore');
    if (isTransient) {
      console.warn('Firestore connection check deferred (operating in cached/offline mode until backend responds).');
    }
  }
}
void testConnection();

function clampStr(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export interface BookingCreateInput {
  orderNumber: number;
  bookingId?: string;
  trackingId?: string;
  serviceId: string;
  serviceTe: string;
  serviceEn: string;
  customer: string;
  phone: string;
  address: string;
  pickupLocality?: string;
  dropLocality?: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  pickupOtp?: string;
  courierMode?: CourierMode;
  distanceKm?: number;
  estimatedAmount: number;
  originalAmount?: number;
  coinsRedeemed?: number;
  coinDiscountInr?: number;
  timeSlot: string;
  notes?: string;
  type: 'courier' | 'service';
  createdAtLabel: string;
  serviceType?: string;
  goodsCategory?: string;
  loadSize?: 'small' | 'medium' | 'full';
  truckSize?: '10-16 ft' | '16-20 ft';
  helperNeeded?: boolean;
  scheduleMode?: 'now' | 'scheduled';
  scheduledAt?: string;
  senderName?: string;
  senderPhone?: string;
  senderEmail?: string;
  pickupAddress?: string;
  receiverName?: string;
  receiverPhone?: string;
  dropAddress?: string;
  isSelfBooking?: boolean;
  vehicleCategory?: 'delivery_courier' | 'auto_trolley' | 'big_truck' | 'technician';
  pickupCoords?: {lat: number; lng: number};
  dropCoords?: {lat: number; lng: number};
  assignedCaptainId?: string | null;
  fareBreakdown?: {
    baseFare: number;
    baseKm?: number;
    includedKm: number;
    distanceKm: number;
    extraKm: number;
    perKmRate: number;
    distanceCharge: number;
    loadSurcharge: number;
    helperCharge: number;
    extraHours?: number;
    extraPerHour?: number;
    extraHourAmount?: number;
    routeSource?: 'osrm' | 'haversine' | 'default';
    totalFare: number;
    isEstimatedDistance: boolean;
  };
}

export function buildBookingPayload(input: BookingCreateInput, ownerUid: string): Record<string, unknown> {
  const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
  if (!FIELD_LIMITS.phonePattern.test(cleanPhone)) {
    throw new Error('Invalid customer phone number format.');
  }
  if (!FIELD_LIMITS.serviceIdPattern.test(input.serviceId)) {
    throw new Error('Invalid service identifier.');
  }
  const cleanOwnerUid = clampStr(ownerUid, FIELD_LIMITS.ownerUidMax);
  if (!FIELD_LIMITS.ownerUidPattern.test(cleanOwnerUid)) {
    throw new Error('Invalid customer device identifier.');
  }

  const orderNumber = Math.max(1000, Math.min(99999999, Math.round(input.orderNumber)));
  const cleanCustomer = clampStr(input.customer, FIELD_LIMITS.customerMax) || 'Customer';
  const cleanAddress = clampStr(input.address, FIELD_LIMITS.addressMax) || 'Hyderabad';
  const cleanPickup =
    clampStr(input.pickupLocality?.trim() || cleanAddress, FIELD_LIMITS.addressMax) || 'Hyderabad';
  const cleanDrop =
    clampStr(
      input.dropLocality?.trim() || (input.type === 'courier' ? cleanAddress : 'Home Service Visit'),
      FIELD_LIMITS.addressMax
    ) || 'Hyderabad';
  const fareAmount = Math.max(0, Math.min(100000, Math.round(input.estimatedAmount)));
  const trackingId = clampStr(input.trackingId?.trim() || `SSP-${orderNumber}`, 64);

  const cleanBookingId = input.bookingId?.trim()
    ? clampStr(input.bookingId.trim(), FIELD_LIMITS.ownerUidMax)
    : undefined;

  const rawSenderPhone = (input.senderPhone || input.phone).replace(/\D/g, '').slice(-10);
  const effectiveSenderPhone = FIELD_LIMITS.phonePattern.test(rawSenderPhone)
    ? rawSenderPhone
    : cleanPhone;
  const cleanSenderName =
    clampStr(input.senderName?.trim() || cleanCustomer, FIELD_LIMITS.customerMax) || 'Customer';
  const cleanSenderEmail = input.senderEmail?.trim()
    ? clampStr(input.senderEmail.trim(), FIELD_LIMITS.emailMax)
    : undefined;
  const cleanPickupAddress =
    clampStr(input.pickupAddress?.trim() || cleanPickup, FIELD_LIMITS.addressMax) || cleanPickup;
  const cleanDropAddress =
    clampStr(input.dropAddress?.trim() || cleanDrop, FIELD_LIMITS.addressMax) || cleanDrop;
  const isSelf = typeof input.isSelfBooking === 'boolean' ? input.isSelfBooking : undefined;
  const rawReceiverPhone = input.receiverPhone?.replace(/\D/g, '').slice(-10) ?? '';
  const cleanReceiverName =
    isSelf === true
      ? cleanSenderName
      : input.receiverName?.trim()
        ? clampStr(input.receiverName.trim(), FIELD_LIMITS.customerMax)
        : undefined;
  const cleanReceiverPhone =
    isSelf === true
      ? effectiveSenderPhone
      : rawReceiverPhone.length === 10
        ? rawReceiverPhone
        : undefined;

  const payload: Record<string, unknown> = {
    id: orderNumber,
    orderNumber,
    trackingId,
    ownerUid: cleanOwnerUid,
    serviceId: clampStr(input.serviceId, FIELD_LIMITS.serviceIdMax),
    serviceTe: clampStr(input.serviceTe, FIELD_LIMITS.serviceTitleMax) || 'Service',
    serviceEn: clampStr(input.serviceEn, FIELD_LIMITS.serviceTitleMax) || 'Service',
    customer: cleanSenderName,
    customerName: cleanSenderName,
    phone: effectiveSenderPhone,
    customerPhone: effectiveSenderPhone,
    senderName: cleanSenderName,
    senderPhone: effectiveSenderPhone,
    ...(cleanSenderEmail ? {senderEmail: cleanSenderEmail} : {}),
    pickupAddress: cleanPickupAddress,
    dropAddress: cleanDropAddress,
    ...(cleanReceiverName ? {receiverName: cleanReceiverName} : {}),
    ...(cleanReceiverPhone ? {receiverPhone: cleanReceiverPhone} : {}),
    ...(typeof isSelf === 'boolean' ? {isSelfBooking: isSelf} : {}),
    address: cleanAddress,
    pickup: cleanPickup,
    drop: cleanDrop,
    estimatedAmount: fareAmount,
    ...(typeof input.originalAmount === 'number' && input.originalAmount > 0
      ? {originalAmount: Math.round(input.originalAmount)}
      : {}),
    ...(typeof input.coinsRedeemed === 'number' && input.coinsRedeemed > 0
      ? {coinsRedeemed: Math.round(input.coinsRedeemed)}
      : {}),
    ...(typeof input.coinDiscountInr === 'number' && input.coinDiscountInr > 0
      ? {coinDiscountInr: Math.round(input.coinDiscountInr)}
      : {}),
    fare: fareAmount,
    timeSlot: clampStr(input.timeSlot, FIELD_LIMITS.timeSlotMax) || 'asap',
    type: input.type,
    status: 'pending',
    createdAtLabel: clampStr(input.createdAtLabel, FIELD_LIMITS.createdAtLabelMax),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    bookingEpoch: BOOKING_EPOCH,
  };

  if (cleanBookingId) {
    payload.bookingId = cleanBookingId;
  }
  if (input.pickupLocality?.trim()) {
    payload.pickupLocality = clampStr(input.pickupLocality, FIELD_LIMITS.localityMax);
  }
  if (input.dropLocality?.trim()) {
    payload.dropLocality = clampStr(input.dropLocality, FIELD_LIMITS.localityMax);
  }
  if (
    typeof input.pickupLat === 'number' &&
    !Number.isNaN(input.pickupLat) &&
    input.pickupLat >= -90 &&
    input.pickupLat <= 90
  ) {
    payload.pickupLat = Number(input.pickupLat.toFixed(6));
  }
  if (
    typeof input.pickupLng === 'number' &&
    !Number.isNaN(input.pickupLng) &&
    input.pickupLng >= -180 &&
    input.pickupLng <= 180
  ) {
    payload.pickupLng = Number(input.pickupLng.toFixed(6));
  }
  if (
    typeof input.dropLat === 'number' &&
    !Number.isNaN(input.dropLat) &&
    input.dropLat >= -90 &&
    input.dropLat <= 90
  ) {
    payload.dropLat = Number(input.dropLat.toFixed(6));
  }
  if (
    typeof input.dropLng === 'number' &&
    !Number.isNaN(input.dropLng) &&
    input.dropLng >= -180 &&
    input.dropLng <= 180
  ) {
    payload.dropLng = Number(input.dropLng.toFixed(6));
  }
  if (input.pickupOtp && /^[0-9]{4}$/.test(input.pickupOtp.trim())) {
    payload.pickupOtp = input.pickupOtp.trim();
  }
  if (input.courierMode) {
    payload.courierMode = input.courierMode;
  }
  if (typeof input.distanceKm === 'number' && !Number.isNaN(input.distanceKm)) {
    payload.distanceKm = Math.max(1, Math.min(1500, Math.round(input.distanceKm * 10) / 10));
  }
  if (input.notes?.trim()) {
    payload.notes = clampStr(input.notes, FIELD_LIMITS.notesMax);
  }
  if (input.serviceType?.trim()) {
    payload.serviceType = clampStr(input.serviceType, 40);
  }
  if (input.goodsCategory?.trim()) {
    payload.goodsCategory = clampStr(input.goodsCategory, 80);
  }
  if (input.loadSize === 'small' || input.loadSize === 'medium' || input.loadSize === 'full') {
    payload.loadSize = input.loadSize;
  }
  if (input.truckSize === '10-16 ft' || input.truckSize === '16-20 ft') {
    payload.truckSize = input.truckSize;
  }
  if (typeof input.helperNeeded === 'boolean') {
    payload.helperNeeded = input.helperNeeded;
  }
  if (input.scheduleMode === 'now' || input.scheduleMode === 'scheduled') {
    payload.scheduleMode = input.scheduleMode;
  }
  if (input.scheduledAt?.trim()) {
    payload.scheduledAt = clampStr(input.scheduledAt, 60);
  }
  payload.vehicleCategory = resolveBookingVehicleCategory(input);
  payload.assignedCaptainId = input.assignedCaptainId ?? null;
  if (
    input.pickupCoords &&
    typeof input.pickupCoords.lat === 'number' &&
    typeof input.pickupCoords.lng === 'number' &&
    Number.isFinite(input.pickupCoords.lat) &&
    Number.isFinite(input.pickupCoords.lng)
  ) {
    payload.pickupCoords = {
      lat: Number(input.pickupCoords.lat.toFixed(6)),
      lng: Number(input.pickupCoords.lng.toFixed(6)),
    };
  }
  if (
    input.dropCoords &&
    typeof input.dropCoords.lat === 'number' &&
    typeof input.dropCoords.lng === 'number' &&
    Number.isFinite(input.dropCoords.lat) &&
    Number.isFinite(input.dropCoords.lng)
  ) {
    payload.dropCoords = {
      lat: Number(input.dropCoords.lat.toFixed(6)),
      lng: Number(input.dropCoords.lng.toFixed(6)),
    };
  }
  // senderPhone and receiverPhone are normalized above in buildBookingPayload
  if (input.fareBreakdown && typeof input.fareBreakdown === 'object') {
    payload.fareBreakdown = {
      baseFare: Math.round(input.fareBreakdown.baseFare),
      baseKm: Math.round(input.fareBreakdown.baseKm ?? input.fareBreakdown.includedKm),
      includedKm: Math.round(input.fareBreakdown.includedKm),
      distanceKm: Number(input.fareBreakdown.distanceKm.toFixed(1)),
      extraKm: Math.round(input.fareBreakdown.extraKm),
      perKmRate: Math.round(input.fareBreakdown.perKmRate),
      distanceCharge: Math.round(input.fareBreakdown.distanceCharge),
      loadSurcharge: Math.round(input.fareBreakdown.loadSurcharge),
      helperCharge: Math.round(input.fareBreakdown.helperCharge),
      ...(typeof input.fareBreakdown.extraHours === 'number'
        ? {extraHours: Number(input.fareBreakdown.extraHours.toFixed(1))}
        : {}),
      ...(typeof input.fareBreakdown.extraPerHour === 'number'
        ? {extraPerHour: Math.round(input.fareBreakdown.extraPerHour)}
        : {}),
      ...(typeof input.fareBreakdown.extraHourAmount === 'number'
        ? {extraHourAmount: Math.round(input.fareBreakdown.extraHourAmount)}
        : {}),
      ...(input.fareBreakdown.routeSource ? {routeSource: input.fareBreakdown.routeSource} : {}),
      totalFare: Math.round(input.fareBreakdown.totalFare),
      isEstimatedDistance: Boolean(input.fareBreakdown.isEstimatedDistance),
    };
  }

  return payload;
}

export function buildLegacyBookingPayload(
  bookingId: string,
  input: BookingCreateInput,
  ownerUid: string
): Record<string, unknown> {
  const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
  if (!FIELD_LIMITS.phonePattern.test(cleanPhone)) {
    throw new Error('Invalid customer phone number format.');
  }
  const cleanOwnerUid = clampStr(ownerUid, FIELD_LIMITS.ownerUidMax);
  const orderNumber = Math.max(1000, Math.min(99999999, Math.round(input.orderNumber)));
  const trackingId = clampStr(input.trackingId?.trim() || `SSP-${orderNumber}`, 64);
  const cleanCustomer = clampStr(input.customer, FIELD_LIMITS.customerMax) || 'Customer';
  const cleanAddress = clampStr(input.address, FIELD_LIMITS.addressMax) || 'Hyderabad';
  const cleanPickupLoc =
    clampStr(input.pickupLocality?.trim() || cleanAddress, 200) || 'Hyderabad Pickup';
  const cleanDropLoc =
    clampStr(
      input.dropLocality?.trim() || (input.type === 'courier' ? cleanAddress : 'Home Service Visit'),
      200
    ) || 'Hyderabad Drop';
  const fareAmount = Math.max(0, Math.min(100000, Math.round(input.estimatedAmount)));

  const rawSenderPhone = (input.senderPhone || input.phone).replace(/\D/g, '').slice(-10);
  const effectiveSenderPhone = FIELD_LIMITS.phonePattern.test(rawSenderPhone)
    ? rawSenderPhone
    : cleanPhone;
  const cleanSenderName =
    clampStr(input.senderName?.trim() || cleanCustomer, FIELD_LIMITS.customerMax) || 'Customer';
  const cleanSenderEmail = input.senderEmail?.trim()
    ? clampStr(input.senderEmail.trim(), FIELD_LIMITS.emailMax)
    : undefined;
  const cleanPickupAddress =
    clampStr(input.pickupAddress?.trim() || input.pickupLocality?.trim() || cleanAddress, 300) ||
    'Hyderabad';
  const cleanDropAddress =
    clampStr(input.dropAddress?.trim() || cleanDropLoc, 300) || 'Hyderabad';
  const isSelf = typeof input.isSelfBooking === 'boolean' ? input.isSelfBooking : undefined;
  const rawReceiverPhone = input.receiverPhone?.replace(/\D/g, '').slice(-10) ?? '';
  const cleanReceiverName =
    isSelf === true
      ? cleanSenderName
      : input.receiverName?.trim()
        ? clampStr(input.receiverName.trim(), FIELD_LIMITS.customerMax)
        : undefined;
  const cleanReceiverPhone =
    isSelf === true
      ? effectiveSenderPhone
      : rawReceiverPhone.length === 10
        ? rawReceiverPhone
        : undefined;

  const payload: Record<string, unknown> = {
    id: orderNumber,
    orderNumber,
    bookingId: clampStr(bookingId, FIELD_LIMITS.ownerUidMax),
    trackingId,
    ownerUid: cleanOwnerUid,
    serviceId: clampStr(input.serviceId, 64),
    serviceEn: clampStr(input.serviceEn, 120) || 'Service',
    serviceTe: clampStr(input.serviceTe, 120) || 'Service',
    type: input.type,
    customer: cleanSenderName,
    customerName: cleanSenderName,
    phone: effectiveSenderPhone,
    customerPhone: effectiveSenderPhone,
    senderName: cleanSenderName,
    senderPhone: effectiveSenderPhone,
    ...(cleanSenderEmail ? {senderEmail: cleanSenderEmail} : {}),
    ...(cleanReceiverName ? {receiverName: cleanReceiverName} : {}),
    ...(cleanReceiverPhone ? {receiverPhone: cleanReceiverPhone} : {}),
    ...(typeof isSelf === 'boolean' ? {isSelfBooking: isSelf} : {}),
    pickup: cleanPickupLoc,
    drop: cleanDropLoc,
    pickupLocality: cleanPickupLoc,
    dropLocality: cleanDropLoc,
    pickupAddress: cleanPickupAddress,
    dropAddress: cleanDropAddress,
    address: cleanAddress,
    estimatedAmount: fareAmount,
    ...(typeof input.originalAmount === 'number' && input.originalAmount > 0
      ? {originalAmount: Math.round(input.originalAmount)}
      : {}),
    ...(typeof input.coinsRedeemed === 'number' && input.coinsRedeemed > 0
      ? {coinsRedeemed: Math.round(input.coinsRedeemed)}
      : {}),
    ...(typeof input.coinDiscountInr === 'number' && input.coinDiscountInr > 0
      ? {coinDiscountInr: Math.round(input.coinDiscountInr)}
      : {}),
    fare: fareAmount,
    timeSlot: clampStr(input.timeSlot, 120) || 'asap',
    status: 'pending',
    createdAtLabel: clampStr(input.createdAtLabel, FIELD_LIMITS.createdAtLabelMax),
    bookingEpoch: BOOKING_EPOCH,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  if (
    typeof input.pickupLat === 'number' &&
    !Number.isNaN(input.pickupLat) &&
    input.pickupLat >= -90 &&
    input.pickupLat <= 90
  ) {
    payload.pickupLat = Number(input.pickupLat.toFixed(6));
  }
  if (
    typeof input.pickupLng === 'number' &&
    !Number.isNaN(input.pickupLng) &&
    input.pickupLng >= -180 &&
    input.pickupLng <= 180
  ) {
    payload.pickupLng = Number(input.pickupLng.toFixed(6));
  }
  if (
    typeof input.dropLat === 'number' &&
    !Number.isNaN(input.dropLat) &&
    input.dropLat >= -90 &&
    input.dropLat <= 90
  ) {
    payload.dropLat = Number(input.dropLat.toFixed(6));
  }
  if (
    typeof input.dropLng === 'number' &&
    !Number.isNaN(input.dropLng) &&
    input.dropLng >= -180 &&
    input.dropLng <= 180
  ) {
    payload.dropLng = Number(input.dropLng.toFixed(6));
  }
  if (input.pickupOtp && /^[0-9]{4}$/.test(input.pickupOtp.trim())) {
    payload.pickupOtp = input.pickupOtp.trim();
  }
  if (input.courierMode) {
    payload.courierMode = input.courierMode;
  }
  if (typeof input.distanceKm === 'number' && !Number.isNaN(input.distanceKm)) {
    payload.distanceKm = Math.max(0, Math.min(1500, Math.round(input.distanceKm * 10) / 10));
  }
  if (input.notes?.trim()) {
    payload.notes = clampStr(input.notes, 600);
  }
  if (input.serviceType?.trim()) {
    payload.serviceType = clampStr(input.serviceType, 40);
  }
  if (input.goodsCategory?.trim()) {
    payload.goodsCategory = clampStr(input.goodsCategory, 80);
  }
  if (input.loadSize === 'small' || input.loadSize === 'medium' || input.loadSize === 'full') {
    payload.loadSize = input.loadSize;
  }
  if (input.truckSize === '10-16 ft' || input.truckSize === '16-20 ft') {
    payload.truckSize = input.truckSize;
  }
  if (typeof input.helperNeeded === 'boolean') {
    payload.helperNeeded = input.helperNeeded;
  }
  if (input.scheduleMode === 'now' || input.scheduleMode === 'scheduled') {
    payload.scheduleMode = input.scheduleMode;
  }
  if (input.scheduledAt?.trim()) {
    payload.scheduledAt = clampStr(input.scheduledAt, 60);
  }
  payload.vehicleCategory = resolveBookingVehicleCategory(input);
  payload.assignedCaptainId = input.assignedCaptainId ?? null;
  if (
    input.pickupCoords &&
    typeof input.pickupCoords.lat === 'number' &&
    typeof input.pickupCoords.lng === 'number' &&
    Number.isFinite(input.pickupCoords.lat) &&
    Number.isFinite(input.pickupCoords.lng)
  ) {
    payload.pickupCoords = {
      lat: Number(input.pickupCoords.lat.toFixed(6)),
      lng: Number(input.pickupCoords.lng.toFixed(6)),
    };
  }
  if (
    input.dropCoords &&
    typeof input.dropCoords.lat === 'number' &&
    typeof input.dropCoords.lng === 'number' &&
    Number.isFinite(input.dropCoords.lat) &&
    Number.isFinite(input.dropCoords.lng)
  ) {
    payload.dropCoords = {
      lat: Number(input.dropCoords.lat.toFixed(6)),
      lng: Number(input.dropCoords.lng.toFixed(6)),
    };
  }
  // senderPhone and receiverPhone are normalized above in buildLegacyBookingPayload
  if (input.fareBreakdown && typeof input.fareBreakdown === 'object') {
    payload.fareBreakdown = {
      baseFare: Math.round(input.fareBreakdown.baseFare),
      baseKm: Math.round(input.fareBreakdown.baseKm ?? input.fareBreakdown.includedKm),
      includedKm: Math.round(input.fareBreakdown.includedKm),
      distanceKm: Number(input.fareBreakdown.distanceKm.toFixed(1)),
      extraKm: Math.round(input.fareBreakdown.extraKm),
      perKmRate: Math.round(input.fareBreakdown.perKmRate),
      distanceCharge: Math.round(input.fareBreakdown.distanceCharge),
      loadSurcharge: Math.round(input.fareBreakdown.loadSurcharge),
      helperCharge: Math.round(input.fareBreakdown.helperCharge),
      ...(typeof input.fareBreakdown.extraHours === 'number'
        ? {extraHours: Number(input.fareBreakdown.extraHours.toFixed(1))}
        : {}),
      ...(typeof input.fareBreakdown.extraPerHour === 'number'
        ? {extraPerHour: Math.round(input.fareBreakdown.extraPerHour)}
        : {}),
      ...(typeof input.fareBreakdown.extraHourAmount === 'number'
        ? {extraHourAmount: Math.round(input.fareBreakdown.extraHourAmount)}
        : {}),
      ...(input.fareBreakdown.routeSource ? {routeSource: input.fareBreakdown.routeSource} : {}),
      totalFare: Math.round(input.fareBreakdown.totalFare),
      isEstimatedDistance: Boolean(input.fareBreakdown.isEstimatedDistance),
    };
  }

  return payload;
}

export function buildPartnerPayload(input: {
  partnerId: string;
  name: string;
  phone: string;
  area: string;
  bikeNumber: string;
  houseAddress: string;
  aadhaarDoc: string;
  aadhaarBackDoc?: string;
  licenseDoc: string;
  licenseBackDoc?: string;
  rcDoc: string;
  insuranceDoc: string;
  fitnessDoc: string;
  vehiclePhotoDoc: string;
  selfiePhotoDoc: string;
  aadhaarDocType?: 'image' | 'pdf';
  aadhaarBackDocType?: 'image' | 'pdf';
  licenseDocType?: 'image' | 'pdf';
  licenseBackDocType?: 'image' | 'pdf';
  rcDocType?: 'image' | 'pdf';
  insuranceDocType?: 'image' | 'pdf';
  fitnessDocType?: 'image' | 'pdf';
  passwordHash: string;
  serviceScope?: string;
  specialty?: string;
  specialtyTe?: string;
  vehicleModelId?: string;
  vehicleModelLabel?: string;
  vehicleModelLabelTe?: string;
  truckSize?: '10-16 ft' | '16-20 ft';
  email?: string;
}) {
  const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
  if (!PARTNER_LIMITS.phonePattern.test(cleanPhone) || cleanPhone.length !== 10) {
    throw new Error('Invalid 10-digit WhatsApp phone number.');
  }
  const uid = `rider_${cleanPhone}`;
  if (!PARTNER_LIMITS.uidPattern.test(uid)) {
    throw new Error('Invalid partner identifier.');
  }
  const cleanPartnerId = input.partnerId.trim().toUpperCase();
  if (!PARTNER_LIMITS.partnerIdPattern.test(cleanPartnerId)) {
    throw new Error('Invalid Partner ID format.');
  }
  const cleanBike = clampStr(input.bikeNumber.toUpperCase(), PARTNER_LIMITS.bikeNumberMax);
  if (cleanBike.length < 2) {
    throw new Error('Please enter a valid vehicle number.');
  }
  const cleanName = clampStr(input.name, PARTNER_LIMITS.nameMax);
  const cleanArea = clampStr(input.area, PARTNER_LIMITS.areaMax);
  const cleanHouseAddress = clampStr(input.houseAddress, PARTNER_LIMITS.houseAddressMax);
  if (!cleanName || !cleanArea || cleanHouseAddress.length < 3) {
    throw new Error('Name, Hyderabad area, and current house address are required.');
  }
  if (!isValidDocUrl(input.aadhaarDoc)) {
    throw new Error('Please upload a valid Aadhaar Card image or PDF.');
  }
  if (!isValidDocUrl(input.licenseDoc)) {
    throw new Error('Please upload a valid Driving License image or PDF.');
  }
  if (!isValidDocUrl(input.rcDoc)) {
    throw new Error('Please upload a valid RC Copy image or PDF.');
  }
  if (!isValidDocUrl(input.insuranceDoc)) {
    throw new Error('Please upload a valid Insurance copy image or PDF.');
  }
  if (!isValidDocUrl(input.fitnessDoc)) {
    throw new Error('Please upload a valid Fitness Certificate image or PDF.');
  }
  if (!isValidDocUrl(input.vehiclePhotoDoc)) {
    throw new Error('Please upload a valid Vehicle Photo.');
  }
  if (!isValidDocUrl(input.selfiePhotoDoc)) {
    throw new Error('Please upload a valid Selfie Photo.');
  }
  if (!PARTNER_LIMITS.passwordHashPattern.test(input.passwordHash)) {
    throw new Error('Invalid password credential digest.');
  }

  return {
    uid,
    partnerId: cleanPartnerId,
    role: 'partner' as const,
    name: cleanName,
    phone: cleanPhone,
    area: cleanArea,
    bikeNumber: cleanBike,
    houseAddress: cleanHouseAddress,
    aadhaarDoc: input.aadhaarDoc.trim(),
    ...(input.aadhaarBackDoc && isValidDocUrl(input.aadhaarBackDoc)
      ? {
          aadhaarBackDoc: input.aadhaarBackDoc.trim(),
          aadhaarBackDocType:
            input.aadhaarBackDocType ?? (input.aadhaarBackDoc.includes('pdf') ? 'pdf' : 'image'),
        }
      : {}),
    licenseDoc: input.licenseDoc.trim(),
    ...(input.licenseBackDoc && isValidDocUrl(input.licenseBackDoc)
      ? {
          licenseBackDoc: input.licenseBackDoc.trim(),
          licenseBackDocType:
            input.licenseBackDocType ?? (input.licenseBackDoc.includes('pdf') ? 'pdf' : 'image'),
        }
      : {}),
    rcDoc: input.rcDoc.trim(),
    insuranceDoc: input.insuranceDoc.trim(),
    fitnessDoc: input.fitnessDoc.trim(),
    vehiclePhotoDoc: input.vehiclePhotoDoc.trim(),
    selfiePhotoDoc: input.selfiePhotoDoc.trim(),
    aadhaarDocType: input.aadhaarDocType ?? (input.aadhaarDoc.includes('pdf') ? 'pdf' : 'image'),
    licenseDocType: input.licenseDocType ?? (input.licenseDoc.includes('pdf') ? 'pdf' : 'image'),
    rcDocType: input.rcDocType ?? (input.rcDoc.includes('pdf') ? 'pdf' : 'image'),
    insuranceDocType:
      input.insuranceDocType ?? (input.insuranceDoc.includes('pdf') ? 'pdf' : 'image'),
    fitnessDocType: input.fitnessDocType ?? (input.fitnessDoc.includes('pdf') ? 'pdf' : 'image'),
    vehiclePhotoDocType: 'image' as const,
    selfiePhotoDocType: 'image' as const,
    rejectionReason: '',
    passwordHash: input.passwordHash,
    status: 'pending' as const,
    isOnline: false,
    ...(input.serviceScope ? {serviceScope: clampStr(input.serviceScope, 60)} : {}),
    ...(input.specialty ? {specialty: clampStr(input.specialty, 80)} : {}),
    ...(input.specialtyTe ? {specialtyTe: clampStr(input.specialtyTe, 80)} : {}),
    ...(input.vehicleModelId ? {vehicleModelId: clampStr(input.vehicleModelId, 40)} : {}),
    ...(input.vehicleModelLabel ? {vehicleModelLabel: clampStr(input.vehicleModelLabel, 60)} : {}),
    ...(input.vehicleModelLabelTe
      ? {vehicleModelLabelTe: clampStr(input.vehicleModelLabelTe, 60)}
      : {}),
    ...(input.truckSize === '10-16 ft' || input.truckSize === '16-20 ft'
      ? {truckSize: input.truckSize}
      : {}),
    ...(input.email && input.email.trim() ? {email: clampStr(input.email, 160)} : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function buildOfflinePartnerPayload(input: {
  partnerId: string;
  name: string;
  phone: string;
  serviceScope?: string;
  specialty?: string;
  specialtyTe?: string;
  vehicleCategory?: string;
  vehicleType?: string;
  selectedVehicles?: string[];
  selfieUrl?: string;
  vehicleModelId?: string;
  vehicleModelLabel?: string;
  vehicleModelLabelTe?: string;
  truckSize?: '10-16 ft' | '16-20 ft';
  passwordHash?: string;
}) {
  const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
  if (!PARTNER_LIMITS.phonePattern.test(cleanPhone) || cleanPhone.length !== 10) {
    throw new Error('Invalid 10-digit WhatsApp phone number.');
  }
  const uid = `rider_${cleanPhone}`;
  const cleanPartnerId = input.partnerId.trim().toUpperCase();
  const cleanName = clampStr(input.name, PARTNER_LIMITS.nameMax);
  if (!cleanName) {
    throw new Error('Driver full name is required.');
  }
  const cleanSelectedVehicles = Array.isArray(input.selectedVehicles)
    ? input.selectedVehicles.map((v) => clampStr(String(v), 60)).filter(Boolean).slice(0, 20)
    : [];
  return {
    uid,
    partnerId: cleanPartnerId,
    role: 'partner' as const,
    name: cleanName,
    phone: cleanPhone,
    area: 'Hyderabad',
    bikeNumber: 'OFFLINE-KYC',
    houseAddress: 'Offline KYC Verification',
    kycStatus: 'pending_offline' as const,
    kycMode: 'offline' as const,
    isApproved: false,
    rejectionReason: '',
    passwordHash: typeof input.passwordHash === 'string' ? input.passwordHash : '',
    status: 'pending' as const,
    isOnline: false,
    ...(input.serviceScope ? {serviceScope: clampStr(input.serviceScope, 60)} : {}),
    ...(input.specialty ? {specialty: clampStr(input.specialty, 80)} : {}),
    ...(input.specialtyTe ? {specialtyTe: clampStr(input.specialtyTe, 80)} : {}),
    ...(input.vehicleCategory ? {vehicleCategory: clampStr(input.vehicleCategory, 40)} : {}),
    ...(input.vehicleType ? {vehicleType: clampStr(input.vehicleType, 100)} : {}),
    ...(cleanSelectedVehicles.length > 0 ? {selectedVehicles: cleanSelectedVehicles} : {}),
    ...(input.selfieUrl && input.selfieUrl.trim().length > 0 && input.selfieUrl.trim().length <= 20000
      ? {selfieUrl: input.selfieUrl.trim()}
      : {}),
    ...(input.vehicleModelId ? {vehicleModelId: clampStr(input.vehicleModelId, 40)} : {}),
    ...(input.vehicleModelLabel ? {vehicleModelLabel: clampStr(input.vehicleModelLabel, 60)} : {}),
    ...(input.vehicleModelLabelTe
      ? {vehicleModelLabelTe: clampStr(input.vehicleModelLabelTe, 60)}
      : {}),
    ...(input.truckSize === '10-16 ft' || input.truckSize === '16-20 ft'
      ? {truckSize: input.truckSize}
      : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export async function generateNextDriverId(): Promise<string> {
  try {
    const counterRef = doc(db, COUNTERS_COLLECTION, 'drivers');
    const nextNum = await runTransaction(db, async (tx) => {
      const snap = await tx.get(counterRef);
      if (!snap.exists()) {
        tx.set(counterRef, {nextNumber: 1002, updatedAt: serverTimestamp()});
        return 1001;
      }
      const raw = snap.data()?.nextNumber;
      const current =
        typeof raw === 'number' && Number.isFinite(raw) && raw >= 1001 ? Math.floor(raw) : 1001;
      tx.update(counterRef, {nextNumber: current + 1, updatedAt: serverTimestamp()});
      return current;
    });
    return `DRV-${nextNum}`;
  } catch (err) {
    console.warn('Driver counter transaction fallback used:', err);
    return `DRV-${1001 + Math.floor(Math.random() * 8999)}`;
  }
}

export function formatTodayRegisterDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function buildDriverRecordPayload(input: {
  driverId: string;
  registerDate?: string;
  name: string;
  email?: string;
  phone: string;
  address: string;
  zone: string;
  vehicleCategory?: string;
  vehicleType: string;
  selectedVehicles?: string[];
  vehicleModel?: string;
  vehicleModelTe?: string;
  truckSize?: '10-16 ft' | '16-20 ft';
  bikeNumber?: string;
  selfieUrl: string;
  aadhaarUrl: string;
  aadhaarBackUrl?: string;
  dlUrl: string;
  dlBackUrl?: string;
  rcUrl?: string;
  insuranceUrl?: string;
  fitnessUrl?: string;
  vehiclePhotoUrl?: string;
  partnerUid?: string;
  partnerDocId?: string;
  passwordHash?: string;
  status?: 'Pending' | 'pending';
  isApproved?: boolean;
  isOnline?: boolean;
  kycMode?: 'offline' | 'online';
  kycStatus?: 'pending_offline' | 'verified' | 'rejected';
}) {
  const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
  const cleanDriverId = input.driverId.trim().toUpperCase();
  const registerDate = (input.registerDate || formatTodayRegisterDate()).slice(0, 40);
  const cleanTruckSize =
    input.truckSize === '10-16 ft' || input.truckSize === '16-20 ft' ? input.truckSize : '';
  const cleanSelectedVehicles = Array.isArray(input.selectedVehicles)
    ? input.selectedVehicles.map((v) => clampStr(String(v), 60)).filter(Boolean).slice(0, 20)
    : [];
  return {
    driverId: cleanDriverId,
    registerDate,
    status: input.status ?? ('Pending' as const),
    ...(typeof input.isApproved === 'boolean' ? {isApproved: input.isApproved} : {}),
    ...(typeof input.isOnline === 'boolean' ? {isOnline: input.isOnline} : {}),
    ...(input.kycMode ? {kycMode: input.kycMode} : {}),
    name: clampStr(input.name, 100),
    email: clampStr(input.email || '', 160),
    phone: cleanPhone,
    address: clampStr(input.address || '', 400),
    zone: clampStr(input.zone, 120),
    ...(input.vehicleCategory ? {vehicleCategory: clampStr(input.vehicleCategory, 40)} : {}),
    vehicleType: clampStr(input.vehicleType || 'Captain', 100),
    ...(cleanSelectedVehicles.length > 0 ? {selectedVehicles: cleanSelectedVehicles} : {}),
    vehicleModel: clampStr(input.vehicleModel || '', 100),
    ...(input.vehicleModelTe ? {vehicleModelTe: clampStr(input.vehicleModelTe, 100)} : {}),
    truckSize: cleanTruckSize,
    bikeNumber: clampStr((input.bikeNumber || '').toUpperCase(), 30),
    selfieUrl: (input.selfieUrl || '').trim(),
    aadhaarUrl: (input.aadhaarUrl || '').trim(),
    aadhaarFrontUrl: (input.aadhaarUrl || '').trim(),
    ...(input.aadhaarBackUrl ? {aadhaarBackUrl: input.aadhaarBackUrl.trim()} : {}),
    dlUrl: (input.dlUrl || '').trim(),
    dlFrontUrl: (input.dlUrl || '').trim(),
    ...(input.dlBackUrl ? {dlBackUrl: input.dlBackUrl.trim()} : {}),
    ...(input.rcUrl ? {rcUrl: input.rcUrl.trim()} : {}),
    ...(input.insuranceUrl ? {insuranceUrl: input.insuranceUrl.trim()} : {}),
    ...(input.fitnessUrl ? {fitnessUrl: input.fitnessUrl.trim()} : {}),
    ...(input.vehiclePhotoUrl ? {vehiclePhotoUrl: input.vehiclePhotoUrl.trim()} : {}),
    ...(input.partnerUid ? {partnerUid: clampStr(input.partnerUid, 128)} : {}),
    ...(input.partnerDocId ? {partnerDocId: clampStr(input.partnerDocId, 128)} : {}),
    ...(input.passwordHash ? {passwordHash: input.passwordHash} : {}),
    ...(input.kycStatus ? {kycStatus: input.kycStatus} : {}),
    vehicleDocsStatus: {
      rc: 'Pending' as const,
      permit: 'Pending' as const,
      insurance: 'Pending' as const,
      fitness: 'Pending' as const,
    },
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function mapDriverDoc(snap?: DocumentSnapshot | null): PartnerProfile | null {
  if (!snap || typeof snap.data !== 'function') return null;
  const d = snap.data();
  if (!d || typeof d !== 'object') return null;
  const snapId = typeof snap.id === 'string' ? snap.id : '';
  const createdAtMs =
    readTimestampMs(d.createdAt) ?? (typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now());
  const updatedAtMs = readTimestampMs(d.updatedAt) ?? createdAtMs;
  const rawStatus = typeof d.status === 'string' ? d.status.toLowerCase() : 'pending';
  const status: 'pending' | 'approved' | 'rejected' =
    rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending';
  const driverId = typeof d.driverId === 'string' && d.driverId.trim() ? d.driverId.trim() : snapId;
  const phone = typeof d.phone === 'string' ? d.phone : '';
  const partnerUid =
    typeof d.partnerUid === 'string' && d.partnerUid.trim()
      ? d.partnerUid.trim()
      : phone
        ? `rider_${phone.replace(/\D/g, '').slice(-10)}`
        : snapId;
  const rawTruckSize = typeof d.truckSize === 'string' ? d.truckSize : '';
  const truckSize: '10-16 ft' | '16-20 ft' | undefined =
    rawTruckSize === '10-16 ft' || rawTruckSize === '16-20 ft' ? rawTruckSize : undefined;

  return applyRetroactiveRechargeGate({
    docId: typeof d.partnerDocId === 'string' && d.partnerDocId.trim() ? d.partnerDocId.trim() : undefined,
    driverDocId: snapId,
    driverId,
    registerDate: typeof d.registerDate === 'string' ? d.registerDate : undefined,
    uid: partnerUid,
    partnerId: driverId,
    role: 'partner' as const,
    name: typeof d.name === 'string' ? d.name : '',
    email: typeof d.email === 'string' ? d.email : '',
    phone,
    area: typeof d.zone === 'string' ? d.zone : '',
    bikeNumber: typeof d.bikeNumber === 'string' ? d.bikeNumber : '',
    serviceScope:
      typeof d.vehicleCategory === 'string' && d.vehicleCategory.trim()
        ? d.vehicleCategory
        : typeof d.vehicleType === 'string'
          ? d.vehicleType
          : undefined,
    vehicleCategory: typeof d.vehicleCategory === 'string' ? d.vehicleCategory : undefined,
    vehicleType: typeof d.vehicleType === 'string' ? d.vehicleType : undefined,
    selectedVehicles: Array.isArray(d.selectedVehicles)
      ? d.selectedVehicles.filter((v): v is string => typeof v === 'string')
      : undefined,
    specialty: typeof d.vehicleType === 'string' ? d.vehicleType : undefined,
    vehicleModelLabel: typeof d.vehicleModel === 'string' ? d.vehicleModel : undefined,
    vehicleModelLabelTe: typeof d.vehicleModelTe === 'string' ? d.vehicleModelTe : undefined,
    truckSize,
    kycStatus: typeof d.kycStatus === 'string' ? d.kycStatus : undefined,
    kycMode: typeof d.kycMode === 'string' ? d.kycMode : undefined,
    isApproved: typeof d.isApproved === 'boolean' ? d.isApproved : status === 'approved',
    isOnline: typeof d.isOnline === 'boolean' ? d.isOnline : undefined,
    approvedAtMs: readTimestampMs(d.approvedAt) ?? undefined,
    subscriptionActive:
      typeof d.subscriptionActive === 'boolean' ? d.subscriptionActive : undefined,
    subscriptionExpiresAt:
      typeof d.subscriptionExpiresAt === 'number' || typeof d.subscriptionExpiresAt === 'string'
        ? d.subscriptionExpiresAt
        : null,
    rechargeStatus: typeof d.rechargeStatus === 'string' ? d.rechargeStatus : undefined,
    rechargePlan: typeof d.rechargePlan === 'string' ? d.rechargePlan : undefined,
    rechargePaidAtMs: readTimestampMs(d.rechargePaidAt) ?? undefined,
    rechargeExpiry:
      typeof d.rechargeExpiry === 'number' || typeof d.rechargeExpiry === 'string'
        ? d.rechargeExpiry
        : null,
    planId: typeof d.planId === 'string' ? d.planId : undefined,
    upiTxnRef: typeof d.upiTxnRef === 'string' ? d.upiTxnRef : undefined,
    houseAddress: typeof d.address === 'string' ? d.address : undefined,
    selfiePhotoDoc: typeof d.selfieUrl === 'string' && d.selfieUrl.trim() ? d.selfieUrl : undefined,
    selfieUrl: typeof d.selfieUrl === 'string' && d.selfieUrl.trim() ? d.selfieUrl : undefined,
    aadhaarDoc:
      typeof d.aadhaarFrontUrl === 'string'
        ? d.aadhaarFrontUrl
        : typeof d.aadhaarUrl === 'string'
          ? d.aadhaarUrl
          : undefined,
    aadhaarBackDoc: typeof d.aadhaarBackUrl === 'string' ? d.aadhaarBackUrl : undefined,
    licenseDoc:
      typeof d.dlFrontUrl === 'string'
        ? d.dlFrontUrl
        : typeof d.dlUrl === 'string'
          ? d.dlUrl
          : undefined,
    licenseBackDoc: typeof d.dlBackUrl === 'string' ? d.dlBackUrl : undefined,
    rcDoc: typeof d.rcUrl === 'string' ? d.rcUrl : undefined,
    insuranceDoc: typeof d.insuranceUrl === 'string' ? d.insuranceUrl : undefined,
    fitnessDoc: typeof d.fitnessUrl === 'string' ? d.fitnessUrl : undefined,
    vehiclePhotoDoc: typeof d.vehiclePhotoUrl === 'string' ? d.vehiclePhotoUrl : undefined,
    vehicleDocsStatus: (() => {
      const raw = d.vehicleDocsStatus;
      if (!raw || typeof raw !== 'object') return undefined;
      const src = raw as Record<string, unknown>;
      const valid = (v: unknown): 'Pending' | 'Approved' | 'Rejected' | undefined =>
        v === 'Pending' || v === 'Approved' || v === 'Rejected' ? v : undefined;
      const mapped: NonNullable<PartnerProfile['vehicleDocsStatus']> = {};
      for (const k of ['rc', 'permit', 'insurance', 'fitness'] as const) {
        const s = valid(src[k]);
        if (s) mapped[k] = s;
      }
      return Object.keys(mapped).length > 0 ? mapped : undefined;
    })(),
    passwordHash: '',
    status,
    createdAtMs,
    updatedAtMs,
  });
}

export function buildTechnicianPayload(input: {
  partnerId: string;
  name: string;
  phone: string;
  specialty: string;
  specialtyTe: string;
  serviceId: string;
  area: string;
  houseAddress: string;
  bikeNumber?: string;
  aadhaarDoc: string;
  licenseDoc: string;
  vehiclePhotoDoc?: string;
  aadhaarDocType?: 'image' | 'pdf';
  licenseDocType?: 'image' | 'pdf';
  passwordHash: string;
}) {
  const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
  if (!PARTNER_LIMITS.phonePattern.test(cleanPhone) || cleanPhone.length !== 10) {
    throw new Error('Invalid 10-digit WhatsApp phone number.');
  }
  const uid = `tech_${cleanPhone}`;
  if (!PARTNER_LIMITS.uidPattern.test(uid)) {
    throw new Error('Invalid technician identifier.');
  }
  const cleanPartnerId = input.partnerId.trim().toUpperCase();
  if (!/^TECH-[0-9]{4}$/.test(cleanPartnerId)) {
    throw new Error('Invalid Technician ID format.');
  }
  const cleanName = clampStr(input.name, PARTNER_LIMITS.nameMax);
  const cleanArea = clampStr(input.area, PARTNER_LIMITS.areaMax);
  const cleanHouseAddress = clampStr(input.houseAddress, PARTNER_LIMITS.houseAddressMax);
  const cleanSpecialty = clampStr(input.specialty, PARTNER_LIMITS.specialtyMax);
  const cleanSpecialtyTe = clampStr(input.specialtyTe || input.specialty, PARTNER_LIMITS.specialtyMax);
  const cleanServiceId = clampStr(input.serviceId || 'elec', 40);
  const cleanBike = clampStr((input.bikeNumber || 'N/A').toUpperCase(), PARTNER_LIMITS.bikeNumberMax) || 'N/A';

  if (!cleanName || !cleanArea || cleanHouseAddress.length < 3 || !cleanSpecialty) {
    throw new Error('Name, trade specialty, area, and current house address are required.');
  }
  if (!isValidDocUrl(input.aadhaarDoc)) {
    throw new Error('Please upload a valid Aadhaar Card image or PDF.');
  }
  if (!isValidDocUrl(input.licenseDoc)) {
    throw new Error('Please upload a valid Driving License image or PDF.');
  }
  if (!PARTNER_LIMITS.passwordHashPattern.test(input.passwordHash)) {
    throw new Error('Invalid password credential digest.');
  }

  const hasValidVehiclePhoto = input.vehiclePhotoDoc && isValidDocUrl(input.vehiclePhotoDoc);

  return {
    uid,
    partnerId: cleanPartnerId,
    role: 'technician' as const,
    name: cleanName,
    phone: cleanPhone,
    specialty: cleanSpecialty,
    specialtyTe: cleanSpecialtyTe,
    serviceId: cleanServiceId,
    area: cleanArea,
    houseAddress: cleanHouseAddress,
    bikeNumber: cleanBike,
    aadhaarDoc: input.aadhaarDoc.trim(),
    licenseDoc: input.licenseDoc.trim(),
    ...(hasValidVehiclePhoto
      ? {
          vehiclePhotoDoc: input.vehiclePhotoDoc!.trim(),
          vehiclePhotoDocType: 'image' as const,
        }
      : {}),
    aadhaarDocType: input.aadhaarDocType ?? (input.aadhaarDoc.includes('pdf') ? 'pdf' : 'image'),
    licenseDocType: input.licenseDocType ?? (input.licenseDoc.includes('pdf') ? 'pdf' : 'image'),
    passwordHash: input.passwordHash,
    status: 'pending' as const,
    isOnline: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export const SERVICE_CAPTAIN_TYPES: readonly ServiceCaptainType[] = [
  'Auto Trolley Captain',
  'Big Truck Captain',
  'Technician Captain',
  'Delivery Boy Captain',
  'Courier Captain',
  'Courier & Delivery Captain',
  'Auto Captain',
  'Bike Ride Captain',
  'Delivery Captain',
];

export function buildServiceCaptainPayload(input: {
  captainId: string;
  name: string;
  phone: string;
  serviceType: ServiceCaptainType;
  vehicleNo: string;
}) {
  const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
  if (!PARTNER_LIMITS.phonePattern.test(cleanPhone) || cleanPhone.length !== 10) {
    throw new Error('Invalid 10-digit mobile number.');
  }
  const uid = `cap_${cleanPhone}`;
  if (!/^cap_[0-9]{10}$/.test(uid)) {
    throw new Error('Invalid Service Captain identifier.');
  }
  const cleanCaptainId = input.captainId.trim().toUpperCase();
  if (!/^CAP-[0-9]{4}$/.test(cleanCaptainId)) {
    throw new Error('Invalid Service Captain ID format.');
  }
  const cleanName = clampStr(input.name, PARTNER_LIMITS.nameMax);
  const cleanVehicleNo = clampStr(input.vehicleNo.toUpperCase(), PARTNER_LIMITS.bikeNumberMax);
  if (!cleanName || cleanVehicleNo.length < 2) {
    throw new Error('Name and Vehicle / ID Number are required.');
  }
  const validServiceType: ServiceCaptainType = SERVICE_CAPTAIN_TYPES.includes(input.serviceType)
    ? input.serviceType
    : (resolveCaptainType(input.serviceType).labelEn as ServiceCaptainType);

  return {
    uid,
    captainId: cleanCaptainId,
    name: cleanName,
    phone: cleanPhone,
    serviceType: validServiceType,
    vehicleNo: cleanVehicleNo,
    status: 'pending' as const,
    isOnline: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

export function buildDispatchPayload(
  bookingId: string,
  input: BookingCreateInput,
  ownerUid: string,
  dispatchId?: string
): Record<string, unknown> {
  const cleanOwnerUid = clampStr(ownerUid, FIELD_LIMITS.ownerUidMax);
  if (!FIELD_LIMITS.ownerUidPattern.test(cleanOwnerUid)) {
    throw new Error('Invalid customer device identifier.');
  }
  const orderNumber = Math.max(1000, Math.min(99999999, Math.round(input.orderNumber)));
  const trackingId = clampStr(input.trackingId?.trim() || `SSP-${orderNumber}`, 64);
  const cleanCustomer = clampStr(input.customer, FIELD_LIMITS.customerMax) || 'Customer';
  const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
  const pickupLocality =
    clampStr(input.pickupLocality || 'Hyderabad Pickup', DISPATCH_LIMITS.localityMax) ||
    'Hyderabad Pickup';
  const dropLocality =
    clampStr(input.dropLocality || 'Hyderabad Drop', DISPATCH_LIMITS.localityMax) ||
    'Hyderabad Drop';
  const fareAmount = Math.max(30, Math.min(100000, Math.round(input.estimatedAmount)));
  const cleanBookingId = clampStr(bookingId, FIELD_LIMITS.ownerUidMax);
  const cleanDispatchId = clampStr(dispatchId?.trim() || cleanBookingId, FIELD_LIMITS.ownerUidMax);

  const rawSenderPhone = (input.senderPhone || input.phone).replace(/\D/g, '').slice(-10);
  const effectiveSenderPhone = FIELD_LIMITS.phonePattern.test(rawSenderPhone)
    ? rawSenderPhone
    : cleanPhone;
  const cleanSenderName =
    clampStr(input.senderName?.trim() || cleanCustomer, FIELD_LIMITS.customerMax) || 'Customer';
  const cleanSenderEmail = input.senderEmail?.trim()
    ? clampStr(input.senderEmail.trim(), FIELD_LIMITS.emailMax)
    : undefined;
  const cleanPickupAddress =
    clampStr(input.pickupAddress?.trim() || pickupLocality, FIELD_LIMITS.addressMax) ||
    pickupLocality;
  const cleanDropAddress =
    clampStr(input.dropAddress?.trim() || dropLocality, FIELD_LIMITS.addressMax) || dropLocality;
  const isSelf = typeof input.isSelfBooking === 'boolean' ? input.isSelfBooking : undefined;
  const rawReceiverPhone = input.receiverPhone?.replace(/\D/g, '').slice(-10) ?? '';
  const cleanReceiverName =
    isSelf === true
      ? cleanSenderName
      : input.receiverName?.trim()
        ? clampStr(input.receiverName.trim(), FIELD_LIMITS.customerMax)
        : undefined;
  const cleanReceiverPhone =
    isSelf === true
      ? effectiveSenderPhone
      : rawReceiverPhone.length === 10
        ? rawReceiverPhone
        : undefined;

  const payload: Record<string, unknown> = {
    id: cleanDispatchId,
    orderNumber,
    bookingId: cleanBookingId,
    trackingId,
    ownerUid: cleanOwnerUid,
    customerName: cleanSenderName,
    customerPhone: effectiveSenderPhone,
    senderName: cleanSenderName,
    senderPhone: effectiveSenderPhone,
    ...(cleanSenderEmail ? {senderEmail: cleanSenderEmail} : {}),
    pickupAddress: cleanPickupAddress,
    dropAddress: cleanDropAddress,
    ...(cleanReceiverName ? {receiverName: cleanReceiverName} : {}),
    ...(cleanReceiverPhone ? {receiverPhone: cleanReceiverPhone} : {}),
    ...(typeof isSelf === 'boolean' ? {isSelfBooking: isSelf} : {}),
    pickup: pickupLocality,
    drop: dropLocality,
    pickupLocality,
    dropLocality,
    type: input.type,
    serviceId: clampStr(input.serviceId || 'courier', FIELD_LIMITS.serviceIdMax),
    serviceEn: clampStr(input.serviceEn || 'Courier', FIELD_LIMITS.serviceTitleMax),
    serviceTe: clampStr(input.serviceTe || 'కొరియర్', FIELD_LIMITS.serviceTitleMax),
    courierMode: input.courierMode || 'SpotDelivery',
    distanceKm:
      typeof input.distanceKm === 'number' && !Number.isNaN(input.distanceKm)
        ? Math.max(1, Math.min(1500, Math.round(input.distanceKm * 10) / 10))
        : 3,
    estimatedAmount: fareAmount,
    fare: fareAmount,
    status: 'pending',
    createdAtLabel: clampStr(input.createdAtLabel, DISPATCH_LIMITS.createdAtLabelMax),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
    bookingEpoch: BOOKING_EPOCH,
  };

  if (input.pickupOtp && /^[0-9]{4}$/.test(input.pickupOtp.trim())) {
    payload.pickupOtp = input.pickupOtp.trim();
  }
  if (
    typeof input.pickupLat === 'number' &&
    !Number.isNaN(input.pickupLat) &&
    input.pickupLat >= -90 &&
    input.pickupLat <= 90
  ) {
    payload.pickupLat = Number(input.pickupLat.toFixed(6));
  }
  if (
    typeof input.pickupLng === 'number' &&
    !Number.isNaN(input.pickupLng) &&
    input.pickupLng >= -180 &&
    input.pickupLng <= 180
  ) {
    payload.pickupLng = Number(input.pickupLng.toFixed(6));
  }
  if (
    typeof input.dropLat === 'number' &&
    !Number.isNaN(input.dropLat) &&
    input.dropLat >= -90 &&
    input.dropLat <= 90
  ) {
    payload.dropLat = Number(input.dropLat.toFixed(6));
  }
  if (
    typeof input.dropLng === 'number' &&
    !Number.isNaN(input.dropLng) &&
    input.dropLng >= -180 &&
    input.dropLng <= 180
  ) {
    payload.dropLng = Number(input.dropLng.toFixed(6));
  }
  if (input.notes?.trim()) {
    payload.itemSummary = clampStr(input.notes, DISPATCH_LIMITS.itemSummaryMax);
  }
  if (input.serviceType?.trim()) {
    payload.serviceType = clampStr(input.serviceType, 40);
  }
  if (input.goodsCategory?.trim()) {
    payload.goodsCategory = clampStr(input.goodsCategory, 80);
  }
  if (input.loadSize === 'small' || input.loadSize === 'medium' || input.loadSize === 'full') {
    payload.loadSize = input.loadSize;
  }
  if (input.truckSize === '10-16 ft' || input.truckSize === '16-20 ft') {
    payload.truckSize = input.truckSize;
  }
  if (typeof input.helperNeeded === 'boolean') {
    payload.helperNeeded = input.helperNeeded;
  }
  if (input.scheduleMode === 'now' || input.scheduleMode === 'scheduled') {
    payload.scheduleMode = input.scheduleMode;
  }
  if (input.scheduledAt?.trim()) {
    payload.scheduledAt = clampStr(input.scheduledAt, 60);
  }
  payload.vehicleCategory = resolveBookingVehicleCategory(input);
  payload.assignedCaptainId = input.assignedCaptainId ?? null;
  if (
    input.pickupCoords &&
    typeof input.pickupCoords.lat === 'number' &&
    typeof input.pickupCoords.lng === 'number' &&
    Number.isFinite(input.pickupCoords.lat) &&
    Number.isFinite(input.pickupCoords.lng)
  ) {
    payload.pickupCoords = {
      lat: Number(input.pickupCoords.lat.toFixed(6)),
      lng: Number(input.pickupCoords.lng.toFixed(6)),
    };
  }
  if (
    input.dropCoords &&
    typeof input.dropCoords.lat === 'number' &&
    typeof input.dropCoords.lng === 'number' &&
    Number.isFinite(input.dropCoords.lat) &&
    Number.isFinite(input.dropCoords.lng)
  ) {
    payload.dropCoords = {
      lat: Number(input.dropCoords.lat.toFixed(6)),
      lng: Number(input.dropCoords.lng.toFixed(6)),
    };
  }
  // receiverPhone is normalized above in buildDispatchPayload

  return payload;
}

const customerSyncQueues = new Map<string, Promise<void>>();

export interface CustomerSyncInput {
  docId: string;
  name?: string;
  phone?: string;
  email?: string;
  location?: string;
  pickupAddress?: string;
  lat?: number;
  lng?: number;
  source?: 'app_open' | 'gps' | 'login' | 'profile' | 'booking';
  createdAtLabel?: string;
}

function isDefaultLoc(val: string): boolean {
  const low = val.trim().toLowerCase();
  return low === '' || low === 'hyderabad';
}

async function performCustomerSync(docId: string, input: CustomerSyncInput): Promise<void> {
  const cleanName = clampStr(input.name ?? '', FIELD_LIMITS.customerMax);
  const rawDigits = (input.phone ?? '').replace(/\D/g, '');
  const cleanPhone = rawDigits.length >= 10 ? rawDigits.slice(-10) : '';
  const cleanEmail = clampStr(input.email ?? '', FIELD_LIMITS.emailMax);
  const rawLocation = clampStr(input.location ?? input.pickupAddress ?? '', FIELD_LIMITS.addressMax);
  const rawPickup = clampStr(input.pickupAddress ?? input.location ?? '', FIELD_LIMITS.addressMax);
  const nowLabel = new Date().toLocaleString([], {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  const createdAtLabel = clampStr(input.createdAtLabel || nowLabel, FIELD_LIMITS.createdAtLabelMax);
  const hasLat =
    typeof input.lat === 'number' && !Number.isNaN(input.lat) && input.lat >= -90 && input.lat <= 90;
  const hasLng =
    typeof input.lng === 'number' && !Number.isNaN(input.lng) && input.lng >= -180 && input.lng <= 180;

  try {
    const ref = doc(db, CUSTOMERS_COLLECTION, docId);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const prev = snap.data();
      const prevName = typeof prev.name === 'string' ? clampStr(prev.name, FIELD_LIMITS.customerMax) : '';
      const prevDigits = typeof prev.phone === 'string' ? prev.phone.replace(/\D/g, '') : '';
      const prevPhone = prevDigits.length >= 10 && prevDigits.length <= 15 ? prevDigits : '';
      const prevEmail = typeof prev.email === 'string' ? clampStr(prev.email, FIELD_LIMITS.emailMax) : '';
      const prevLoc = typeof prev.location === 'string' ? clampStr(prev.location, FIELD_LIMITS.addressMax) : '';
      const prevPickup =
        typeof prev.pickupAddress === 'string' ? clampStr(prev.pickupAddress, FIELD_LIMITS.addressMax) : '';
      const prevCreatedLabel =
        typeof prev.createdAtLabel === 'string'
          ? clampStr(prev.createdAtLabel, FIELD_LIMITS.createdAtLabelMax)
          : '';
      const nextLoc = rawLocation && (!isDefaultLoc(rawLocation) || isDefaultLoc(prevLoc)) ? rawLocation : prevLoc || 'Hyderabad';
      const nextPickup =
        rawPickup && (!isDefaultLoc(rawPickup) || isDefaultLoc(prevPickup)) ? rawPickup : prevPickup || 'Hyderabad';
      const justRegistered =
        !prevPhone &&
        Boolean(cleanPhone || cleanName || cleanEmail) &&
        (input.source === 'login' || input.source === 'profile' || input.source === 'booking');

      const prevSource = typeof prev.source === 'string' ? prev.source : '';
      const incomingSource = input.source ?? 'app_open';
      const isStrongSource = (s: string) => s === 'login' || s === 'profile' || s === 'booking';
      const nextSource =
        isStrongSource(prevSource) && !isStrongSource(incomingSource)
          ? prevSource
          : incomingSource;

      const updateData: Record<string, unknown> = {
        name: cleanName || prevName,
        phone: cleanPhone || prevPhone,
        email: cleanEmail || prevEmail,
        location: nextLoc,
        pickupAddress: nextPickup,
        source: nextSource,
        createdAtLabel: justRegistered || !prevCreatedLabel ? createdAtLabel : prevCreatedLabel,
        lastActive: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (hasLat && input.lat !== undefined) updateData.lat = Number(input.lat.toFixed(6));
      if (hasLng && input.lng !== undefined) updateData.lng = Number(input.lng.toFixed(6));
      await updateDoc(ref, updateData);
    } else {
      const createData: Record<string, unknown> = {
        uid: docId,
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        location: rawLocation || 'Hyderabad',
        pickupAddress: rawPickup || 'Hyderabad',
        source: input.source ?? 'app_open',
        createdAtLabel,
        lastActive: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (hasLat && input.lat !== undefined) createData.lat = Number(input.lat.toFixed(6));
      if (hasLng && input.lng !== undefined) createData.lng = Number(input.lng.toFixed(6));
      await setDoc(ref, createData);
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('the client is offline') || msg.includes('unavailable')) {
      console.warn('Customer directory sync deferred while offline:', msg);
      return;
    }
    console.error('Customer directory sync Firestore error:', err);
  }
}

export function syncCustomerDirectory(input: CustomerSyncInput): Promise<void> | undefined {
  const docId = input.docId.trim().slice(0, 128);
  if (!/^[a-zA-Z0-9_\-]+$/.test(docId)) return undefined;
  const next = (customerSyncQueues.get(docId) ?? Promise.resolve())
    .catch(() => undefined)
    .then(() => performCustomerSync(docId, input));
  customerSyncQueues.set(docId, next);
  return next;
}

export function readTimestampMs(val: unknown): number | undefined {
  if (val instanceof Timestamp) return val.toMillis();
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as {toMillis: unknown}).toMillis === 'function') {
    return (val as {toMillis: () => number}).toMillis();
  }
  return undefined;
}

function pickStr(...vals: unknown[]): string | undefined {
  for (const v of vals) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return undefined;
}

function normalizeBookingStatus(raw: unknown): BookingStatus {
  const s = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  switch (s) {
    case 'available':
      return 'available';
    case 'searching_rider':
      return 'searching_rider';
    case 'accepted':
      return 'accepted';
    case 'picked_up':
      return 'picked_up';
    case 'out_for_delivery':
      return 'out_for_delivery';
    case 'delivered':
      return 'delivered';
    case 'completed':
      return 'completed';
    case 'cancelled':
      return 'cancelled';
    case 'pending':
    case 'new':
    default:
      return 'pending';
  }
}

export function mapBookingDoc(snap?: DocumentSnapshot | null): Booking | null {
  if (!snap || typeof snap.data !== 'function') return null;
  const raw = snap.data();
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const snapId = typeof snap.id === 'string' && snap.id.trim() ? snap.id.trim() : '';

  const ts = d.createdAt;
  const createdAtMs =
    readTimestampMs(ts) ?? (typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now());
  const updatedAtMs = readTimestampMs(d.updatedAt);
  const ratedAtMs = readTimestampMs(d.ratedAt);
  const rawMode = d.courierMode;
  const courierMode: CourierMode | undefined =
    rawMode === 'SpotDelivery' || rawMode === 'Courier' || rawMode === 'SameDayDelivery'
      ? rawMode
      : undefined;

  const orderNumber =
    typeof d.orderNumber === 'number' && !Number.isNaN(d.orderNumber)
      ? d.orderNumber
      : typeof d.id === 'number' && !Number.isNaN(d.id)
        ? d.id
        : Math.floor(1000 + (createdAtMs % 9000));
  const docId =
    snapId ||
    pickStr(d.docId, d.bookingId, typeof d.id === 'string' ? d.id : undefined) ||
    `booking_${orderNumber}`;
  const bookingId =
    pickStr(d.bookingId, snapId, typeof d.id === 'string' ? d.id : undefined) || docId;

  const customerName = pickStr(d.customer, d.customerName) ?? 'Customer';
  const customerPhone = pickStr(d.phone, d.customerPhone) ?? '';
  const pickupLocality = pickStr(d.pickupLocality, d.pickup);
  const dropLocality = pickStr(d.dropLocality, d.drop);
  const fareAmount =
    typeof d.estimatedAmount === 'number'
      ? d.estimatedAmount
      : typeof d.fare === 'number'
        ? d.fare
        : 199;

  return {
    id: orderNumber,
    docId,
    bookingId,
    trackingId: pickStr(d.trackingId) ?? `SSP-${orderNumber}`,
    orderNumber,
    ownerUid: typeof d.ownerUid === 'string' ? d.ownerUid : undefined,
    serviceId: typeof d.serviceId === 'string' ? d.serviceId : 'courier',
    serviceTe: typeof d.serviceTe === 'string' ? d.serviceTe : 'సూపర్ సర్వీస్',
    serviceEn: typeof d.serviceEn === 'string' ? d.serviceEn : 'Service',
    customer: customerName,
    customerName,
    phone: customerPhone,
    customerPhone,
    address:
      pickStr(d.address) ??
      (pickupLocality && dropLocality ? `${pickupLocality} → ${dropLocality}` : pickupLocality ?? ''),
    pickup: pickupLocality,
    drop: dropLocality,
    pickupLocality,
    dropLocality,
    pickupLat: typeof d.pickupLat === 'number' ? d.pickupLat : undefined,
    pickupLng: typeof d.pickupLng === 'number' ? d.pickupLng : undefined,
    dropLat: typeof d.dropLat === 'number' ? d.dropLat : undefined,
    dropLng: typeof d.dropLng === 'number' ? d.dropLng : undefined,
    pickupOtp: typeof d.pickupOtp === 'string' ? d.pickupOtp : undefined,
    courierMode,
    distanceKm: typeof d.distanceKm === 'number' ? d.distanceKm : undefined,
    estimatedAmount: fareAmount,
    originalAmount: typeof d.originalAmount === 'number' ? d.originalAmount : undefined,
    coinsRedeemed: typeof d.coinsRedeemed === 'number' ? d.coinsRedeemed : undefined,
    coinDiscountInr: typeof d.coinDiscountInr === 'number' ? d.coinDiscountInr : undefined,
    fare: fareAmount,
    timeSlot: typeof d.timeSlot === 'string' ? d.timeSlot : 'now',
    notes: typeof d.notes === 'string' ? d.notes : undefined,
    type: d.type === 'courier' ? 'courier' : 'service',
    status: normalizeBookingStatus(d.status),
    cancelledBy:
      d.cancelledBy === 'customer' || d.cancelledBy === 'rider' || d.cancelledBy === 'admin'
        ? d.cancelledBy
        : undefined,
    cancellationReason:
      typeof d.cancellationReason === 'string' && d.cancellationReason.trim()
        ? d.cancellationReason.trim()
        : undefined,
    createdAtLabel: typeof d.createdAtLabel === 'string' ? d.createdAtLabel : '',
    createdAtMs,
    updatedAtMs,
    acceptedByUid: pickStr(d.acceptedByUid, d.riderId, d.partnerId),
    acceptedByPartnerId: pickStr(d.acceptedByPartnerId, d.partnerId),
    acceptedByName: pickStr(d.acceptedByName, d.partnerName, d.riderName),
    acceptedByPhone: pickStr(d.acceptedByPhone, d.partnerPhone, d.riderPhone),
    acceptedByBikeNumber: pickStr(d.acceptedByBikeNumber, d.bikeNumber),
    acceptedBySelfieUrl: pickStr(d.acceptedBySelfieUrl),
    rating: typeof d.rating === 'number' ? d.rating : undefined,
    ratingTags: Array.isArray(d.ratingTags)
      ? d.ratingTags.filter((t): t is string => typeof t === 'string')
      : undefined,
    ratingComment: typeof d.ratingComment === 'string' ? d.ratingComment : undefined,
    ratedAtMs,
    bookingEpoch: typeof d.bookingEpoch === 'number' ? d.bookingEpoch : undefined,
    serviceType: typeof d.serviceType === 'string' ? d.serviceType : undefined,
    goodsCategory: typeof d.goodsCategory === 'string' ? d.goodsCategory : undefined,
    loadSize:
      d.loadSize === 'small' || d.loadSize === 'medium' || d.loadSize === 'full'
        ? d.loadSize
        : undefined,
    truckSize:
      d.truckSize === '10-16 ft' || d.truckSize === '16-20 ft' ? d.truckSize : undefined,
    helperNeeded: typeof d.helperNeeded === 'boolean' ? d.helperNeeded : undefined,
    scheduleMode:
      d.scheduleMode === 'now' || d.scheduleMode === 'scheduled' ? d.scheduleMode : undefined,
    scheduledAt: typeof d.scheduledAt === 'string' ? d.scheduledAt : undefined,
    senderName: pickStr(d.senderName, d.customer, d.customerName),
    senderPhone: pickStr(d.senderPhone, d.phone, d.customerPhone),
    senderEmail: typeof d.senderEmail === 'string' ? d.senderEmail : undefined,
    pickupAddress: pickStr(d.pickupAddress, d.pickupLocality, d.pickup),
    receiverName: typeof d.receiverName === 'string' ? d.receiverName : undefined,
    receiverPhone: typeof d.receiverPhone === 'string' ? d.receiverPhone : undefined,
    dropAddress: pickStr(d.dropAddress, d.dropLocality, d.drop),
    isSelfBooking: typeof d.isSelfBooking === 'boolean' ? d.isSelfBooking : undefined,
    fareBreakdown:
      d.fareBreakdown && typeof d.fareBreakdown === 'object'
        ? (d.fareBreakdown as Booking['fareBreakdown'])
        : undefined,
    vehicleCategory: isValidBookingVehicleCategory(d.vehicleCategory)
      ? d.vehicleCategory
      : undefined,
    pickupCoords:
      d.pickupCoords &&
      typeof (d.pickupCoords as {lat?: unknown}).lat === 'number' &&
      typeof (d.pickupCoords as {lng?: unknown}).lng === 'number'
        ? {
            lat: (d.pickupCoords as {lat: number}).lat,
            lng: (d.pickupCoords as {lng: number}).lng,
          }
        : undefined,
    dropCoords:
      d.dropCoords &&
      typeof (d.dropCoords as {lat?: unknown}).lat === 'number' &&
      typeof (d.dropCoords as {lng?: unknown}).lng === 'number'
        ? {
            lat: (d.dropCoords as {lat: number}).lat,
            lng: (d.dropCoords as {lng: number}).lng,
          }
        : undefined,
    assignedCaptainId:
      typeof d.assignedCaptainId === 'string'
        ? d.assignedCaptainId
        : d.assignedCaptainId === null
          ? null
          : undefined,
  };
}

function normalizePhone10(val: unknown): string {
  return String(val ?? '')
    .replace(/\D/g, '')
    .slice(-10);
}

export function isDriverApprovedData(d: Record<string, unknown>): boolean {
  const statusLower = String(d.status ?? '').trim().toLowerCase();
  const approvalStatusLower = String(d.approvalStatus ?? '').trim().toLowerCase();
  return (
    statusLower === 'approved' ||
    statusLower === 'active' ||
    approvalStatusLower === 'approved' ||
    d.isApproved === true ||
    d.approved === true ||
    d.verified === true
  );
}

export function mapPartnerDoc(
  snap?: DocumentSnapshot | null,
  defaultRole: 'partner' | 'technician' = 'partner'
): PartnerProfile | null {
  if (!snap || typeof snap.data !== 'function') return null;
  const d = snap.data();
  if (!d || typeof d !== 'object') return null;
  const snapId = typeof snap.id === 'string' ? snap.id : '';
  const createdAtMs =
    readTimestampMs(d.createdAt) ?? (typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now());
  const updatedAtMs = readTimestampMs(d.updatedAt) ?? createdAtMs;
  const lastLocationAt =
    readTimestampMs(d.lastLocationAt) ??
    (typeof d.lastLocationAt === 'number' ? d.lastLocationAt : undefined);
  const rawStatus = String(d.status ?? '').trim().toLowerCase();
  const rawApprovalStatus = String(d.approvalStatus ?? '').trim().toLowerCase();
  const unifiedApproved = isDriverApprovedData(d);
  const status: 'pending' | 'approved' | 'rejected' = unifiedApproved
    ? 'approved'
    : rawStatus === 'rejected' || rawApprovalStatus === 'rejected'
      ? 'rejected'
      : 'pending';
  const role: 'partner' | 'technician' =
    d.role === 'technician' || defaultRole === 'technician' ? 'technician' : 'partner';
  const rawPhone = typeof d.phone === 'string' ? d.phone : '';
  const rawMobile = typeof d.mobile === 'string' ? d.mobile : undefined;
  const rawWhatsapp = typeof d.whatsappNumber === 'string' ? d.whatsappNumber : undefined;
  const bestPhone =
    normalizePhone10(rawPhone) ||
    normalizePhone10(rawMobile) ||
    normalizePhone10(rawWhatsapp) ||
    rawPhone;

  const mapped: PartnerProfile = {
    docId: snapId,
    uid: typeof d.uid === 'string' ? d.uid : snapId,
    partnerId: typeof d.partnerId === 'string' ? d.partnerId : '',
    role,
    name: typeof d.name === 'string' ? d.name : '',
    email: typeof d.email === 'string' ? d.email : undefined,
    phone: bestPhone,
    mobile: rawMobile,
    whatsappNumber: rawWhatsapp,
    area: typeof d.area === 'string' ? d.area : '',
    bikeNumber: typeof d.bikeNumber === 'string' ? d.bikeNumber : '',
    serviceScope: typeof d.serviceScope === 'string' ? d.serviceScope : undefined,
    vehicleCategory: typeof d.vehicleCategory === 'string' ? d.vehicleCategory : undefined,
    vehicleType: typeof d.vehicleType === 'string' ? d.vehicleType : undefined,
    selectedVehicles: Array.isArray(d.selectedVehicles)
      ? d.selectedVehicles.filter((v): v is string => typeof v === 'string')
      : undefined,
    vehicleModelId: typeof d.vehicleModelId === 'string' ? d.vehicleModelId : undefined,
    vehicleModelLabel: typeof d.vehicleModelLabel === 'string' ? d.vehicleModelLabel : undefined,
    vehicleModelLabelTe:
      typeof d.vehicleModelLabelTe === 'string' ? d.vehicleModelLabelTe : undefined,
    truckSize:
      d.truckSize === '10-16 ft' || d.truckSize === '16-20 ft' ? d.truckSize : undefined,
    specialty: typeof d.specialty === 'string' ? d.specialty : undefined,
    specialtyTe: typeof d.specialtyTe === 'string' ? d.specialtyTe : undefined,
    serviceId: typeof d.serviceId === 'string' ? d.serviceId : undefined,
    houseAddress: typeof d.houseAddress === 'string' ? d.houseAddress : undefined,
    aadhaarDoc:
      typeof d.aadhaarFrontDoc === 'string'
        ? d.aadhaarFrontDoc
        : typeof d.aadhaarDoc === 'string'
          ? d.aadhaarDoc
          : undefined,
    aadhaarBackDoc:
      typeof d.aadhaarBackDoc === 'string'
        ? d.aadhaarBackDoc
        : typeof d.aadhaarBackUrl === 'string'
          ? d.aadhaarBackUrl
          : undefined,
    licenseDoc:
      typeof d.licenseFrontDoc === 'string'
        ? d.licenseFrontDoc
        : typeof d.licenseDoc === 'string'
          ? d.licenseDoc
          : undefined,
    licenseBackDoc:
      typeof d.licenseBackDoc === 'string'
        ? d.licenseBackDoc
        : typeof d.dlBackUrl === 'string'
          ? d.dlBackUrl
          : undefined,
    rcDoc: typeof d.rcDoc === 'string' ? d.rcDoc : undefined,
    insuranceDoc: typeof d.insuranceDoc === 'string' ? d.insuranceDoc : undefined,
    fitnessDoc: typeof d.fitnessDoc === 'string' ? d.fitnessDoc : undefined,
    vehiclePhotoDoc: typeof d.vehiclePhotoDoc === 'string' ? d.vehiclePhotoDoc : undefined,
    selfiePhotoDoc:
      typeof d.selfiePhotoDoc === 'string' && d.selfiePhotoDoc.trim()
        ? d.selfiePhotoDoc
        : typeof d.selfieUrl === 'string' && d.selfieUrl.trim()
          ? d.selfieUrl
          : undefined,
    selfieUrl:
      typeof d.selfieUrl === 'string' && d.selfieUrl.trim()
        ? d.selfieUrl
        : typeof d.selfiePhotoDoc === 'string' && d.selfiePhotoDoc.trim()
          ? d.selfiePhotoDoc
          : undefined,
    aadhaarDocType:
      d.aadhaarDocType === 'pdf' || d.aadhaarDocType === 'image' ? d.aadhaarDocType : undefined,
    licenseDocType:
      d.licenseDocType === 'pdf' || d.licenseDocType === 'image' ? d.licenseDocType : undefined,
    rcDocType: d.rcDocType === 'pdf' || d.rcDocType === 'image' ? d.rcDocType : undefined,
    insuranceDocType:
      d.insuranceDocType === 'pdf' || d.insuranceDocType === 'image'
        ? d.insuranceDocType
        : undefined,
    fitnessDocType:
      d.fitnessDocType === 'pdf' || d.fitnessDocType === 'image' ? d.fitnessDocType : undefined,
    vehiclePhotoDocType: d.vehiclePhotoDocType === 'image' ? 'image' : undefined,
    selfiePhotoDocType: d.selfiePhotoDocType === 'image' ? 'image' : undefined,
    vehicleDocsStatus: (() => {
      const raw = d.vehicleDocsStatus;
      if (!raw || typeof raw !== 'object') return undefined;
      const src = raw as Record<string, unknown>;
      const valid = (v: unknown): 'Pending' | 'Approved' | 'Rejected' | undefined =>
        v === 'Pending' || v === 'Approved' || v === 'Rejected' ? v : undefined;
      const mapped: NonNullable<PartnerProfile['vehicleDocsStatus']> = {};
      for (const k of ['rc', 'permit', 'insurance', 'fitness'] as const) {
        const s = valid(src[k]);
        if (s) mapped[k] = s;
      }
      return Object.keys(mapped).length > 0 ? mapped : undefined;
    })(),
    rejectionReason: typeof d.rejectionReason === 'string' ? d.rejectionReason : undefined,
    passwordHash: typeof d.passwordHash === 'string' ? d.passwordHash : '',
    status,
    approvalStatus: typeof d.approvalStatus === 'string' ? d.approvalStatus : status,
    approved: typeof d.approved === 'boolean' ? d.approved : undefined,
    verified: typeof d.verified === 'boolean' ? d.verified : undefined,
    kycStatus: typeof d.kycStatus === 'string' ? d.kycStatus : undefined,
    kycMode: typeof d.kycMode === 'string' ? d.kycMode : undefined,
    isApproved: unifiedApproved,
    isOnline: typeof d.isOnline === 'boolean' ? d.isOnline : undefined,
    approvedAtMs: readTimestampMs(d.approvedAt) ?? undefined,
    subscriptionActive:
      typeof d.subscriptionActive === 'boolean' ? d.subscriptionActive : undefined,
    subscriptionExpiresAt:
      typeof d.subscriptionExpiresAt === 'number' || typeof d.subscriptionExpiresAt === 'string'
        ? d.subscriptionExpiresAt
        : null,
    rechargeStatus: typeof d.rechargeStatus === 'string' ? d.rechargeStatus : undefined,
    rechargePlan: typeof d.rechargePlan === 'string' ? d.rechargePlan : undefined,
    rechargePaidAtMs: readTimestampMs(d.rechargePaidAt) ?? undefined,
    rechargeExpiry:
      typeof d.rechargeExpiry === 'number' || typeof d.rechargeExpiry === 'string'
        ? d.rechargeExpiry
        : null,
    planId: typeof d.planId === 'string' ? d.planId : undefined,
    upiTxnRef: typeof d.upiTxnRef === 'string' ? d.upiTxnRef : undefined,
    lat: typeof d.lat === 'number' ? d.lat : undefined,
    lng: typeof d.lng === 'number' ? d.lng : undefined,
    lastLocationAt,
    createdAtMs,
    updatedAtMs,
  };
  return role === 'partner' ? applyRetroactiveRechargeGate(mapped) : mapped;
}

export function mapServiceCaptainDoc(snap?: DocumentSnapshot | null): ServiceCaptain | null {
  if (!snap || typeof snap.data !== 'function') return null;
  const d = snap.data();
  if (!d || typeof d !== 'object') return null;
  const snapId = typeof snap.id === 'string' ? snap.id : '';
  const createdAtMs =
    readTimestampMs(d.createdAt) ?? (typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now());
  const updatedAtMs = readTimestampMs(d.updatedAt) ?? createdAtMs;
  const lastLocationAt =
    readTimestampMs(d.lastLocationAt) ??
    (typeof d.lastLocationAt === 'number' ? d.lastLocationAt : undefined);
  const rawStatus = String(d.status ?? '').trim().toLowerCase();
  const rawApprovalStatus = String(d.approvalStatus ?? '').trim().toLowerCase();
  const unifiedApproved = isDriverApprovedData(d);
  const status: ServiceCaptain['status'] = unifiedApproved
    ? 'approved'
    : rawStatus === 'rejected' || rawApprovalStatus === 'rejected'
      ? 'rejected'
      : 'pending';
  const rawServiceType = typeof d.serviceType === 'string' ? d.serviceType : '';
  const serviceType: ServiceCaptainType = SERVICE_CAPTAIN_TYPES.includes(
    rawServiceType as ServiceCaptainType
  )
    ? (rawServiceType as ServiceCaptainType)
    : (resolveCaptainType(rawServiceType).labelEn as ServiceCaptainType);
  const rawPhone = typeof d.phone === 'string' ? d.phone : '';
  const rawMobile = typeof d.mobile === 'string' ? d.mobile : undefined;
  const rawWhatsapp = typeof d.whatsappNumber === 'string' ? d.whatsappNumber : undefined;
  const bestPhone =
    normalizePhone10(rawPhone) ||
    normalizePhone10(rawMobile) ||
    normalizePhone10(rawWhatsapp) ||
    rawPhone;

  return {
    docId: snapId,
    uid: typeof d.uid === 'string' ? d.uid : snapId,
    captainId: typeof d.captainId === 'string' ? d.captainId : '',
    name: typeof d.name === 'string' ? d.name : '',
    phone: bestPhone,
    mobile: rawMobile,
    whatsappNumber: rawWhatsapp,
    address: typeof d.address === 'string' ? d.address : undefined,
    serviceType,
    vehicleNo: typeof d.vehicleNo === 'string' ? d.vehicleNo : '',
    status,
    approvalStatus: typeof d.approvalStatus === 'string' ? d.approvalStatus : status,
    isApproved: unifiedApproved,
    approved: typeof d.approved === 'boolean' ? d.approved : undefined,
    verified: typeof d.verified === 'boolean' ? d.verified : undefined,
    isOnline: Boolean(d.isOnline),
    lat: typeof d.lat === 'number' ? d.lat : undefined,
    lng: typeof d.lng === 'number' ? d.lng : undefined,
    lastLocationAt,
    createdAtMs,
    updatedAtMs,
  };
}

export function serviceCaptainToPartnerProfile(
  captain: ServiceCaptain,
  onlineOverride?: boolean
): PartnerProfile {
  const resolved = resolveCaptainType(captain.serviceType);
  const displayLabels = getCaptainDisplayLabels(captain.serviceType);
  const isTech = resolved.id === 'technician';

  return {
    docId: captain.docId,
    uid: captain.uid,
    partnerId: captain.captainId,
    role: isTech ? 'technician' : 'partner',
    captainType:
      resolveCaptainVehicleCategory({
        role: isTech ? 'technician' : 'partner',
        partnerId: captain.captainId,
        specialty: displayLabels.labelEn,
      }) ?? undefined,
    name: captain.name,
    phone: captain.phone,
    area: 'Hyderabad',
    bikeNumber: captain.vehicleNo,
    specialty: displayLabels.labelEn,
    specialtyTe: displayLabels.labelTe,
    houseAddress: captain.address?.trim() || 'Hyderabad Service Captain',
    passwordHash: '',
    status: captain.status,
    isOnline: onlineOverride ?? captain.isOnline,
    lat: captain.lat,
    lng: captain.lng,
    lastLocationAt: captain.lastLocationAt,
    createdAtMs: captain.createdAtMs,
    updatedAtMs: captain.updatedAtMs,
  };
}

export function mapCustomerDoc(snap?: DocumentSnapshot | null): CustomerRecord | null {
  if (!snap || typeof snap.data !== 'function') return null;
  const d = snap.data();
  if (!d || typeof d !== 'object') return null;
  const snapId = typeof snap.id === 'string' ? snap.id : '';
  const lastActiveMs = readTimestampMs(d.lastActive) ?? Date.now();
  const createdAtMs = readTimestampMs(d.createdAt) ?? lastActiveMs;
  const isPhoneDocId = /^[0-9]{10}$/.test(snapId);
  const role: CustomerRecord['role'] =
    d.role === 'customer' || d.role === 'admin'
      ? d.role
      : isPhoneDocId
        ? 'customer'
        : undefined;
  const rawSource = typeof d.source === 'string' ? d.source : '';
  const source: CustomerRecord['source'] =
    rawSource === 'gps' ||
    rawSource === 'login' ||
    rawSource === 'profile' ||
    rawSource === 'booking' ||
    rawSource === 'app_open'
      ? rawSource
      : role === 'customer' || isPhoneDocId
        ? 'login'
        : 'app_open';
  const rawPhone = typeof d.phone === 'string' && d.phone.trim() ? d.phone.trim() : isPhoneDocId ? snapId : '';
  const customerId =
    typeof d.customerId === 'string' && d.customerId.trim()
      ? d.customerId.trim()
      : isPhoneDocId
        ? `CUS-${snapId.slice(-6)}`
        : typeof d.uid === 'string' && d.uid.trim()
          ? d.uid.trim()
          : snapId;

  return {
    docId: snapId,
    uid: typeof d.uid === 'string' && d.uid.trim() ? d.uid.trim() : snapId,
    customerId,
    name: typeof d.name === 'string' ? d.name : '',
    phone: rawPhone,
    email: typeof d.email === 'string' ? d.email : '',
    location: typeof d.location === 'string' ? d.location : '',
    pickupAddress: typeof d.pickupAddress === 'string' ? d.pickupAddress : '',
    lat: typeof d.lat === 'number' ? d.lat : undefined,
    lng: typeof d.lng === 'number' ? d.lng : undefined,
    source,
    role,
    status: typeof d.status === 'string' && d.status.trim() ? d.status.trim() : role === 'customer' ? 'active' : undefined,
    coins: typeof d.coins === 'number' && Number.isFinite(d.coins) ? d.coins : undefined,
    referralCode: typeof d.referralCode === 'string' ? d.referralCode : undefined,
    createdAtLabel: typeof d.createdAtLabel === 'string' ? d.createdAtLabel : '',
    lastActiveMs,
    createdAtMs,
  };
}

export function mapDispatchDoc(snap?: DocumentSnapshot | null): CourierDispatch | null {
  if (!snap || typeof snap.data !== 'function') return null;
  const raw = snap.data();
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Record<string, unknown>;
  const snapId = typeof snap.id === 'string' && snap.id.trim() ? snap.id.trim() : '';

  const createdAtMs =
    readTimestampMs(d.createdAt) ?? (typeof d.createdAtMs === 'number' ? d.createdAtMs : Date.now());
  const rawMode = d.courierMode;
  const courierMode: CourierMode =
    rawMode === 'SameDayDelivery' || rawMode === 'Courier' ? rawMode : 'SpotDelivery';
  const orderNumber =
    typeof d.orderNumber === 'number' && !Number.isNaN(d.orderNumber)
      ? d.orderNumber
      : Math.floor(1000 + (createdAtMs % 9000));
  const docId =
    snapId ||
    pickStr(d.docId, typeof d.id === 'string' ? d.id : undefined, d.bookingId) ||
    `dispatch_${orderNumber}`;
  const bookingId =
    pickStr(d.bookingId, snapId, typeof d.id === 'string' ? d.id : undefined) || docId;

  const pickupLocality =
    pickStr(d.pickupLocality, d.pickup, d.pickupAddress, d.address) ?? 'Hyderabad';
  const dropLocality =
    pickStr(d.dropLocality, d.drop, d.dropAddress, d.serviceEn, d.address) ?? 'Hyderabad';
  const bookingType: 'courier' | 'service' =
    d.type === 'service' || (typeof d.serviceId === 'string' && d.serviceId !== 'courier' && d.type !== 'courier')
      ? 'service'
      : 'courier';
  const fareAmount =
    typeof d.estimatedAmount === 'number'
      ? d.estimatedAmount
      : typeof d.fare === 'number'
        ? d.fare
        : bookingType === 'service'
          ? 199
          : 30;

  return {
    docId,
    orderNumber,
    bookingId,
    trackingId: pickStr(d.trackingId) ?? `SSP-${orderNumber}`,
    ownerUid: typeof d.ownerUid === 'string' ? d.ownerUid : '',
    bookingType,
    serviceId: pickStr(d.serviceId),
    serviceEn: pickStr(d.serviceEn),
    serviceTe: pickStr(d.serviceTe),
    timeSlot: pickStr(d.timeSlot),
    address: pickStr(d.address),
    customerName: pickStr(d.customerName, d.customer, d.senderName),
    customerPhone: pickStr(d.customerPhone, d.phone, d.senderPhone),
    senderName: pickStr(d.senderName, d.customerName, d.customer),
    senderPhone: pickStr(d.senderPhone, d.customerPhone, d.phone),
    senderEmail: typeof d.senderEmail === 'string' ? d.senderEmail : undefined,
    pickupAddress: pickStr(d.pickupAddress, d.pickupLocality, d.pickup),
    receiverName: typeof d.receiverName === 'string' ? d.receiverName : undefined,
    receiverPhone: typeof d.receiverPhone === 'string' ? d.receiverPhone : undefined,
    dropAddress: pickStr(d.dropAddress, d.dropLocality, d.drop),
    isSelfBooking: typeof d.isSelfBooking === 'boolean' ? d.isSelfBooking : undefined,
    pickup: pickupLocality,
    drop: dropLocality,
    pickupLocality,
    dropLocality,
    pickupLat: typeof d.pickupLat === 'number' ? d.pickupLat : undefined,
    pickupLng: typeof d.pickupLng === 'number' ? d.pickupLng : undefined,
    dropLat: typeof d.dropLat === 'number' ? d.dropLat : undefined,
    dropLng: typeof d.dropLng === 'number' ? d.dropLng : undefined,
    pickupOtp: pickStr(d.pickupOtp),
    courierMode,
    distanceKm: typeof d.distanceKm === 'number' ? d.distanceKm : 3,
    estimatedAmount: fareAmount,
    fare: fareAmount,
    itemSummary: pickStr(d.itemSummary, d.notes, d.serviceEn),
    truckSize:
      d.truckSize === '10-16 ft' || d.truckSize === '16-20 ft' ? d.truckSize : undefined,
    status: normalizeBookingStatus(d.status),
    cancelledBy:
      d.cancelledBy === 'customer' || d.cancelledBy === 'rider' || d.cancelledBy === 'admin'
        ? d.cancelledBy
        : undefined,
    cancellationReason:
      typeof d.cancellationReason === 'string' && d.cancellationReason.trim()
        ? d.cancellationReason.trim()
        : undefined,
    createdAtLabel: typeof d.createdAtLabel === 'string' ? d.createdAtLabel : '',
    acceptedByUid: pickStr(d.acceptedByUid, d.riderId, d.partnerId),
    acceptedByPartnerId: pickStr(d.acceptedByPartnerId, d.partnerId),
    acceptedByName: pickStr(d.acceptedByName, d.partnerName, d.riderName),
    acceptedByPhone: pickStr(d.acceptedByPhone, d.partnerPhone, d.riderPhone),
    acceptedByBikeNumber: pickStr(d.acceptedByBikeNumber, d.bikeNumber),
    acceptedBySelfieUrl: pickStr(d.acceptedBySelfieUrl),
    createdAtMs,
    bookingEpoch: typeof d.bookingEpoch === 'number' ? d.bookingEpoch : undefined,
    vehicleCategory: isValidBookingVehicleCategory(d.vehicleCategory)
      ? d.vehicleCategory
      : undefined,
    pickupCoords:
      d.pickupCoords &&
      typeof (d.pickupCoords as {lat?: unknown}).lat === 'number' &&
      typeof (d.pickupCoords as {lng?: unknown}).lng === 'number'
        ? {
            lat: (d.pickupCoords as {lat: number}).lat,
            lng: (d.pickupCoords as {lng: number}).lng,
          }
        : undefined,
    dropCoords:
      d.dropCoords &&
      typeof (d.dropCoords as {lat?: unknown}).lat === 'number' &&
      typeof (d.dropCoords as {lng?: unknown}).lng === 'number'
        ? {
            lat: (d.dropCoords as {lat: number}).lat,
            lng: (d.dropCoords as {lng: number}).lng,
          }
        : undefined,
    assignedCaptainId:
      typeof d.assignedCaptainId === 'string'
        ? d.assignedCaptainId
        : d.assignedCaptainId === null
          ? null
          : undefined,
  };
}

export interface OwnCaptainProfileUpdateInput {
  docId: string;
  isTechnician?: boolean;
  isServiceCaptain?: boolean;
  name: string;
  phone: string;
  address?: string;
  vehicleType?: string;
  vehicleNumber?: string;
}

export async function updateOwnCaptainProfile(
  input: OwnCaptainProfileUpdateInput
): Promise<void> {
  const docId = input.docId.trim();
  if (!docId || !/^[a-zA-Z0-9_-]{1,128}$/.test(docId)) {
    throw new Error('Invalid captain profile ID');
  }
  const cleanName = input.name.trim().slice(0, 100);
  const cleanPhone = input.phone.replace(/\D/g, '');
  if (!cleanName) {
    throw new Error('Driver name is required');
  }
  if (!/^[0-9]{10,15}$/.test(cleanPhone)) {
    throw new Error('Enter a valid 10-digit phone number');
  }
  const cleanAddress = (input.address || '').trim().slice(0, 400);
  const cleanVehicleType = (input.vehicleType || '').trim().slice(0, 100);
  const cleanVehicleNumber = (input.vehicleNumber || '').trim().toUpperCase().slice(0, 30);

  if (input.isServiceCaptain) {
    const ref = doc(db, SERVICE_CAPTAINS_COLLECTION, docId);
    const payload: Record<string, unknown> = {
      name: cleanName,
      phone: cleanPhone,
      updatedAt: serverTimestamp(),
    };
    if (cleanAddress) payload.address = cleanAddress;
    if (cleanVehicleType) payload.serviceType = cleanVehicleType;
    if (cleanVehicleNumber) payload.vehicleNo = cleanVehicleNumber;
    await updateDoc(ref, payload);
    return;
  }

  if (input.isTechnician) {
    const ref = doc(db, SSPART_TECHNICIANS_COLLECTION, docId);
    const payload: Record<string, unknown> = {
      name: cleanName,
      phone: cleanPhone,
      updatedAt: serverTimestamp(),
    };
    if (cleanAddress) payload.houseAddress = cleanAddress;
    if (cleanVehicleType) payload.specialty = cleanVehicleType;
    await updateDoc(ref, payload);
    return;
  }

  const ref = doc(db, SSPART_PARTNERS_COLLECTION, docId);
  const payload: Record<string, unknown> = {
    name: cleanName,
    phone: cleanPhone,
    updatedAt: serverTimestamp(),
  };
  if (cleanAddress) payload.houseAddress = cleanAddress;
  if (cleanVehicleType) payload.vehicleModelLabel = cleanVehicleType;
  if (cleanVehicleNumber) payload.bikeNumber = cleanVehicleNumber;
  await updateDoc(ref, payload);
}

export {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
};
