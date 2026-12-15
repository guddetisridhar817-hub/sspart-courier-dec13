import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import path from 'node:path';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';
import {
  createInitialCoinsSlice,
  normalizeCoinsSlice,
  parseCookieHeader,
  registerCoinsRoutes,
  type CoinsStoreSlice,
} from './src/server/coinsEngine.ts';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const STORE_PATH = path.resolve(DATA_DIR, 'store.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

const VALID_STATUSES = [
  'new',
  'confirmed',
  'picked_up',
  'in_transit',
  'out_for_delivery',
  'delivered',
  'cancelled',
] as const;

type BookingStatus = (typeof VALID_STATUSES)[number];
type RiderStatus = 'pending' | 'approved' | 'rejected';
type RideGoDriverStatus = 'pending' | 'approved' | 'rejected';
type RideGoRideStatus = 'new' | 'accepted' | 'completed';

interface StatusEvent {
  status: BookingStatus;
  at: string;
  note?: string;
}

interface AssignedRider {
  rider_id: string;
  application_id: string;
  name: string;
  phone: string;
  accepted_at: string;
}

interface BookingRecord {
  id: string;
  tracking_id: string;
  sender_name: string;
  phone: string;
  pickup_location: string;
  drop_location: string;
  receiver_name: string;
  receiver_phone: string;
  item_category: string;
  parcel_weight: string;
  parcel_dimensions: string;
  delivery_option: 'standard' | 'express';
  parcel_details: string;
  terms_accepted: boolean;
  status: BookingStatus;
  fare: number | null;
  assigned_rider?: AssignedRider | null;
  status_history: StatusEvent[];
  created_at: string;
  updated_at: string;
}

interface RiderApplication {
  id: string;
  application_id: string;
  full_name: string;
  phone: string;
  area: string;
  vehicle_type: string;
  license_number: string;
  availability: string;
  password_salt?: string;
  password_hash?: string;
  aadhaar_photo?: string;
  vehicle_photo?: string;
  status: RiderStatus;
  created_at: string;
}

interface RideGoDriver {
  id: string;
  driver_code: string;
  full_name: string;
  phone: string;
  password_salt: string;
  password_hash: string;
  license_number: string;
  aadhaar_number: string;
  vehicle_details: string;
  status: RideGoDriverStatus;
  created_at: string;
}

interface RideGoRide {
  id: string;
  ride_code: string;
  customer_name: string;
  pickup_location: string;
  drop_location: string;
  status: RideGoRideStatus;
  assigned_driver?: {
    driver_id: string;
    driver_code: string;
    name: string;
    phone: string;
    vehicle_details: string;
    accepted_at: string;
  } | null;
  created_at: string;
  updated_at: string;
}

interface AdminCredential {
  email: string;
  salt: string;
  passwordHash: string;
  createdAt: string;
}

type QuickRegistrationRole = 'Customer' | 'Courier Boy' | 'Driver';

interface QuickRegistrationRecord {
  id: string;
  name: string;
  phone: string;
  role: QuickRegistrationRole;
  location: string;
  created_at: string;
}

type PartnerOrderStatus = 'pending' | 'accepted' | 'completed';
type PartnerDriverStatus = 'pending' | 'approved' | 'rejected';

interface PartnerDriverRecord {
  id: string;
  name: string;
  phone: string;
  bike: string;
  area: string;
  password_salt?: string;
  password_hash?: string;
  status?: PartnerDriverStatus;
  total_earnings: number;
  created_at: string;
  updated_at: string;
}

interface PartnerOrderRecord {
  id: string;
  customer: string;
  phone: string;
  pickup: string;
  drop: string;
  distance: number;
  item: string;
  status: PartnerOrderStatus;
  assigned_phone?: string | null;
  accepted_at?: string | null;
  completed_at?: string | null;
  created_at: string;
}

interface StoreData extends CoinsStoreSlice {
  admin: AdminCredential | null;
  bookings: BookingRecord[];
  riders: RiderApplication[];
  ridego_drivers: RideGoDriver[];
  ridego_rides: RideGoRide[];
  quick_registrations: QuickRegistrationRecord[];
  partner_drivers: PartnerDriverRecord[];
  partner_orders: PartnerOrderRecord[];
}

interface RiderTokenClaims {
  role: 'rider';
  riderId: string;
  applicationId: string;
  name: string;
  phone: string;
  exp: number;
}

interface RideGoDriverTokenClaims {
  role: 'ridego_driver';
  driverId: string;
  driverCode: string;
  name: string;
  phone: string;
  vehicleDetails: string;
  exp: number;
}

interface AuthenticatedRequest extends Request {
  adminEmail?: string;
  rider?: RiderTokenClaims;
  ridegoDriver?: RideGoDriverTokenClaims;
}

function createDefaultPartnerOrders(nowIso = new Date().toISOString()): PartnerOrderRecord[] {
  return [
    {
      id: 'SSP-101',
      customer: 'శ్రీనివాస్',
      phone: '9848012345',
      pickup: 'వనస్థలిపురం గణేష్ టెంపుల్ రోడ్',
      drop: 'ఎల్బీనగర్ మెట్రో స్టేషన్',
      distance: 3.0,
      item: 'బట్టల పార్సెల్ (1 Kg)',
      status: 'pending',
      assigned_phone: null,
      accepted_at: null,
      completed_at: null,
      created_at: nowIso,
    },
    {
      id: 'SSP-102',
      customer: 'అనిత (హోమ్ ఫుడ్స్)',
      phone: '9848054321',
      pickup: 'ఎన్జీఓస్ కాలనీ, వనస్థలిపురం',
      drop: 'దిల్‌సుఖ్‌నగర్ మెయిన్ రోడ్',
      distance: 7.0,
      item: 'స్వీట్స్ & పిండి వంటలు (2 Kg)',
      status: 'pending',
      assigned_phone: null,
      accepted_at: null,
      completed_at: null,
      created_at: nowIso,
    },
    {
      id: 'SSP-103',
      customer: 'రాజేష్ మెడికల్స్',
      phone: '9848098765',
      pickup: 'హయత్‌నగర్ బస్ స్టాండ్',
      drop: 'బీఎన్ రెడ్డి నగర్',
      distance: 8.0,
      item: 'మెడిసిన్స్ బాక్స్',
      status: 'pending',
      assigned_phone: null,
      accepted_at: null,
      completed_at: null,
      created_at: nowIso,
    },
  ];
}

function calculatePartnerDeliveryFare(distanceKm: number): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 3) return 30;
  const extraKm = Math.ceil(distanceKm - 3);
  return 30 + extraKm * 10;
}

function serializePartnerDriver(driver: PartnerDriverRecord) {
  return {
    id: driver.id,
    name: driver.name,
    phone: driver.phone,
    bike: driver.bike,
    area: driver.area,
    status: (driver.status || 'approved') as PartnerDriverStatus,
    total_earnings: driver.total_earnings || 0,
    created_at: driver.created_at,
    updated_at: driver.updated_at,
  };
}

function createInitialStore(): StoreData {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600 * 1000).toISOString();

  return {
    admin: null,
    bookings: [
      {
        id: 'bk_seed_1',
        tracking_id: 'SSC-7K2P9X',
        sender_name: 'Sri Lakshmi Bakery',
        phone: '9848011223',
        pickup_location: 'Vaidehi Nagar Main Road, Vanasthalipuram',
        drop_location: 'BN Reddy Nagar, Phase 2',
        receiver_name: 'Ananya Reddy',
        receiver_phone: '9849055667',
        item_category: 'Food & Bakery Items',
        parcel_weight: '1.5 kg',
        parcel_dimensions: '25 x 25 x 18 cm',
        delivery_option: 'express',
        parcel_details: '1 kg Butterscotch celebration cake — handle upright',
        terms_accepted: true,
        status: 'out_for_delivery',
        fare: 31,
        status_history: [
          {status: 'new', at: hoursAgo(2.2), note: 'Booking received via web portal'},
          {status: 'confirmed', at: hoursAgo(1.9), note: 'Rider assigned from Vanasthalipuram hub'},
          {status: 'picked_up', at: hoursAgo(1.2), note: 'Collected safely from Sri Lakshmi Bakery'},
          {status: 'in_transit', at: hoursAgo(0.7), note: 'Crossing Sagar Ring Road'},
          {status: 'out_for_delivery', at: hoursAgo(0.25), note: 'Approaching BN Reddy Nagar Phase 2'},
        ],
        created_at: hoursAgo(2.2),
        updated_at: hoursAgo(0.25),
      },
      {
        id: 'bk_seed_2',
        tracking_id: 'SSC-4M8R1N',
        sender_name: 'Ramesh Kirana & General',
        phone: '9701234567',
        pickup_location: 'Ganesh Temple Road, Vanasthalipuram',
        drop_location: 'LB Nagar Cross Roads',
        receiver_name: 'Karthik Sharma',
        receiver_phone: '9989112233',
        item_category: 'Documents & Office',
        parcel_weight: '400 g',
        parcel_dimensions: '32 x 24 x 2 cm',
        delivery_option: 'standard',
        parcel_details: 'Sealed property registration folder',
        terms_accepted: true,
        status: 'delivered',
        fare: 30,
        status_history: [
          {status: 'new', at: hoursAgo(6), note: 'Booking received'},
          {status: 'confirmed', at: hoursAgo(5.6), note: 'Confirmed by dispatch desk'},
          {status: 'picked_up', at: hoursAgo(5), note: 'Picked up from sender'},
          {status: 'in_transit', at: hoursAgo(4.4), note: 'En route via NH65'},
          {status: 'out_for_delivery', at: hoursAgo(3.9), note: 'Near LB Nagar junction'},
          {status: 'delivered', at: hoursAgo(3.6), note: 'Handed over to Karthik Sharma'},
        ],
        created_at: hoursAgo(6),
        updated_at: hoursAgo(3.6),
      },
      {
        id: 'bk_seed_3',
        tracking_id: 'SSC-9W3T5Q',
        sender_name: 'Kaveri Silk Boutique',
        phone: '9440223344',
        pickup_location: 'NGOs Colony, Vanasthalipuram',
        drop_location: 'Nagole Bandlaguda Road',
        receiver_name: 'Deepthi Rao',
        receiver_phone: '9121334455',
        item_category: 'Fashion & Garments',
        parcel_weight: '2 kg',
        parcel_dimensions: '35 x 28 x 10 cm',
        delivery_option: 'standard',
        parcel_details: 'Two custom stitched pattu sarees in garment box',
        terms_accepted: true,
        status: 'new',
        fare: 32,
        status_history: [{status: 'new', at: hoursAgo(0.4), note: 'Awaiting dispatch confirmation'}],
        created_at: hoursAgo(0.4),
        updated_at: hoursAgo(0.4),
      },
    ],
    riders: [
      {
        id: 'rd_seed_1',
        application_id: 'RID-2048',
        full_name: 'Suresh Naik',
        phone: '9866445511',
        area: 'Vanasthalipuram & Hayathnagar',
        vehicle_type: 'Two-Wheeler (Petrol)',
        license_number: 'TS07-2019-004821',
        availability: 'Full day (6 AM – 10 PM)',
        status: 'approved',
        created_at: hoursAgo(36),
      },
    ],
    ridego_drivers: [],
    ridego_rides: [],
    quick_registrations: [],
    partner_drivers: [],
    partner_orders: createDefaultPartnerOrders(),
    ...createInitialCoinsSlice(),
  };
}

function readStore(): StoreData {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  if (!fs.existsSync(STORE_PATH)) {
    const initial = createInitialStore();
    writeStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(STORE_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<StoreData>;
    return {
      admin: parsed.admin ?? null,
      bookings: Array.isArray(parsed.bookings) ? parsed.bookings : [],
      riders: Array.isArray(parsed.riders) ? parsed.riders : [],
      ridego_drivers: Array.isArray(parsed.ridego_drivers) ? parsed.ridego_drivers : [],
      ridego_rides: Array.isArray(parsed.ridego_rides) ? parsed.ridego_rides : [],
      quick_registrations: Array.isArray(parsed.quick_registrations)
        ? parsed.quick_registrations
        : [],
      partner_drivers: Array.isArray(parsed.partner_drivers) ? parsed.partner_drivers : [],
      partner_orders: Array.isArray(parsed.partner_orders)
        ? parsed.partner_orders
        : createDefaultPartnerOrders(),
      ...normalizeCoinsSlice(parsed),
    };
  } catch {
    const fallback = createInitialStore();
    writeStore(fallback);
    return fallback;
  }
}

let storeWriteChain: Promise<unknown> = Promise.resolve();
function withStoreLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const next = storeWriteChain.catch(() => undefined).then(() => fn());
  storeWriteChain = next.catch(() => undefined);
  return next;
}

function writeStore(data: StoreData): void {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  const tmpPath = path.resolve(DATA_DIR, `store.${process.pid}.${Date.now()}.tmp.json`);
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function sanitizeText(value: unknown, maxLen = 240): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 13;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function generateCode(prefix: string, length: number): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = '';
  const bytes = crypto.randomBytes(length);
  for (let i = 0; i < length; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return `${prefix}-${out}`;
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      email,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): {email: string} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      email?: string;
      exp?: number;
    };
    if (!decoded.email || typeof decoded.exp !== 'number' || decoded.exp < Date.now()) {
      return null;
    }
    return {email: decoded.email};
  } catch {
    return null;
  }
}

function verifyAdminFromRequest(req: Request): {email: string} | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    const verified = verifyToken(token);
    if (verified) return verified;
  }
  const cookies = parseCookieHeader(req.headers.cookie);
  const cookieToken = cookies.sspot_admin_session;
  if (cookieToken) {
    return verifyToken(cookieToken);
  }
  return null;
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const verified = verifyAdminFromRequest(req);
  if (!verified) {
    res.status(401).json({detail: 'Session expired or invalid. Please sign in again.'});
    return;
  }
  req.adminEmail = verified.email;
  next();
}

function signRiderToken(rider: RiderApplication): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'rider',
      riderId: rider.id,
      applicationId: rider.application_id,
      name: rider.full_name,
      phone: rider.phone,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyRiderToken(token: string): RiderTokenClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as Partial<RiderTokenClaims>;
    if (
      decoded.role !== 'rider' ||
      !decoded.riderId ||
      !decoded.applicationId ||
      !decoded.name ||
      !decoded.phone ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    return decoded as RiderTokenClaims;
  } catch {
    return null;
  }
}

function requireRider(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({detail: 'Rider sign-in required'});
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const verified = verifyRiderToken(token);
  if (!verified) {
    res.status(401).json({detail: 'Rider session expired. Please sign in again.'});
    return;
  }
  const store = readStore();
  const rider = store.riders.find((r) => r.id === verified.riderId && r.status === 'approved');
  if (!rider) {
    res.status(403).json({detail: 'Rider account is not currently active.'});
    return;
  }
  req.rider = verified;
  next();
}

function normalizeLast10Digits(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function maskAadhaar(aadhaar: string): string {
  const digits = aadhaar.replace(/\D/g, '');
  if (digits.length >= 4) {
    return `XXXX-XXXX-${digits.slice(-4)}`;
  }
  return 'XXXX-XXXX-XXXX';
}

function serializeRideGoDriverForAdmin(driver: RideGoDriver) {
  return {
    id: driver.id,
    driver_code: driver.driver_code,
    full_name: driver.full_name,
    phone: driver.phone,
    license_number: driver.license_number,
    aadhaar_masked: maskAadhaar(driver.aadhaar_number),
    vehicle_details: driver.vehicle_details,
    status: driver.status,
    created_at: driver.created_at,
  };
}

function signRideGoDriverToken(driver: RideGoDriver): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'ridego_driver',
      driverId: driver.id,
      driverCode: driver.driver_code,
      name: driver.full_name,
      phone: driver.phone,
      vehicleDetails: driver.vehicle_details,
      exp: Date.now() + TOKEN_TTL_MS,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyRideGoDriverToken(token: string): RideGoDriverTokenClaims | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!safeEqualStrings(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf-8')
    ) as Partial<RideGoDriverTokenClaims>;
    if (
      decoded.role !== 'ridego_driver' ||
      !decoded.driverId ||
      !decoded.driverCode ||
      !decoded.name ||
      !decoded.phone ||
      typeof decoded.exp !== 'number' ||
      decoded.exp < Date.now()
    ) {
      return null;
    }
    return {
      role: 'ridego_driver',
      driverId: decoded.driverId,
      driverCode: decoded.driverCode,
      name: decoded.name,
      phone: decoded.phone,
      vehicleDetails: decoded.vehicleDetails || '',
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}

function requireRideGoDriver(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({detail: 'డ్రైవర్ లాగిన్ అవసరం (Driver sign-in required).'});
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const verified = verifyRideGoDriverToken(token);
  if (!verified) {
    res.status(401).json({detail: 'సెషన్ ముగిసింది. మళ్ళీ లాగిన్ చేయండి (Session expired).'});
    return;
  }
  const store = readStore();
  const driver = store.ridego_drivers.find((d) => d.id === verified.driverId && d.status === 'approved');
  if (!driver) {
    res.status(403).json({detail: 'మీ డ్రైవర్ అకౌంట్ ఇంకా యాక్టివ్ కాలేదు (Driver account not active).'});
    return;
  }
  req.ridegoDriver = verified;
  next();
}

function sanitizeImageDataUrl(value: unknown): string {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  if (trimmed.length > 2_500_000) return '';
  if (!/^data:image\/(?:jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return '';
  }
  return trimmed;
}

function serializeRiderForAdmin(rider: RiderApplication) {
  return {
    id: rider.id,
    application_id: rider.application_id,
    full_name: rider.full_name,
    phone: rider.phone,
    area: rider.area,
    vehicle_type: rider.vehicle_type,
    license_number: rider.license_number,
    availability: rider.availability,
    aadhaar_photo: rider.aadhaar_photo || '',
    vehicle_photo: rider.vehicle_photo || '',
    has_password: Boolean(rider.password_hash),
    status: rider.status,
    created_at: rider.created_at,
  };
}

function estimateFare(weightStr: string, deliveryOption: 'standard' | 'express'): number | null {
  const match = weightStr.match(/(\d+(?:\.\d+)?)\s*(kg|g)?/i);
  if (!match) return deliveryOption === 'express' ? 50 : 30;
  let kg = Number.parseFloat(match[1]);
  const unit = (match[2] || 'kg').toLowerCase();
  if (unit === 'g') kg = kg / 1000;
  if (!Number.isFinite(kg) || kg <= 0) return deliveryOption === 'express' ? 50 : 30;
  const extraKg = Math.max(0, Math.ceil(kg - 5));
  const base = 30 + extraKg * 2;
  return deliveryOption === 'express' ? base + 20 : base;
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');

  const firebaseConfigPath = path.resolve(ROOT_DIR, 'firebase-applet-config.json');
  let allowedFirestoreProjectId = 'sspot-ratings';
  let allowedFirestoreDatabaseId = '(default)';
  try {
    const parsedCfg = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
    };
    if (parsedCfg.projectId && /^[a-z0-9-]+$/.test(parsedCfg.projectId)) {
      allowedFirestoreProjectId = parsedCfg.projectId;
    }
    if (parsedCfg.firestoreDatabaseId) {
      allowedFirestoreDatabaseId = parsedCfg.firestoreDatabaseId;
    }
  } catch {
    // Fallback to configured project id
  }

  const handleFirestoreProxy = (req: Request, res: Response) => {
    const forwardHeaders: Record<string, string | string[]> = {};
    const skipReqHeaders = new Set([
      'host',
      'connection',
      'keep-alive',
      'proxy-authenticate',
      'proxy-authorization',
      'te',
      'trailer',
      'transfer-encoding',
      'upgrade',
      'cookie',
    ]);
    for (const [key, value] of Object.entries(req.headers)) {
      if (!value || skipReqHeaders.has(key.toLowerCase())) continue;
      forwardHeaders[key] = value;
    }
    forwardHeaders.host = 'firestore.googleapis.com';

    const upstreamReq = https.request(
      {
        hostname: 'firestore.googleapis.com',
        port: 443,
        path: req.originalUrl,
        method: req.method,
        headers: forwardHeaders,
        timeout: 25_000,
      },
      (upstreamRes) => {
        const responseHeaders: Record<string, string | string[]> = {};
        const skipRespHeaders = new Set([
          'connection',
          'keep-alive',
          'transfer-encoding',
          'set-cookie',
          'access-control-allow-origin',
          'access-control-allow-credentials',
        ]);
        for (const [key, value] of Object.entries(upstreamRes.headers)) {
          if (!value || skipRespHeaders.has(key.toLowerCase())) continue;
          responseHeaders[key] = value;
        }
        responseHeaders['cache-control'] = 'no-store';
        responseHeaders['x-accel-buffering'] = 'no';
        res.writeHead(upstreamRes.statusCode || 502, responseHeaders);
        upstreamRes.pipe(res);
      }
    );

    upstreamReq.on('timeout', () => {
      upstreamReq.destroy(new Error('Firestore upstream timeout'));
    });

    upstreamReq.on('error', () => {
      if (!res.headersSent) {
        res.status(502).json({error: 'Firestore upstream unreachable'});
      } else {
        res.end();
      }
    });

    res.on('close', () => {
      if (!res.writableEnded && !upstreamReq.destroyed) {
        upstreamReq.destroy();
      }
    });

    req.pipe(upstreamReq);
  };

  app.use('/google.firestore.v1.Firestore', handleFirestoreProxy);
  app.use(`/v1/projects/${allowedFirestoreProjectId}/databases`, handleFirestoreProxy);

  app.use(express.json({limit: '6mb'}));

  registerCoinsRoutes(app, {
    sessionSecret: SESSION_SECRET,
    tokenTtlMs: TOKEN_TTL_MS,
    carePhone: '9491954341',
    firestoreProjectId: allowedFirestoreProjectId,
    firestoreDatabaseId: allowedFirestoreDatabaseId,
    readStore: () => readStore() as unknown as Record<string, unknown> & CoinsStoreSlice,
    writeStore: (data) => writeStore(data as unknown as StoreData),
    withStoreLock,
    verifyAdminFromRequest,
    requireAdminMiddleware: requireAdmin,
    signAdminToken: signToken,
  });

  // Health endpoint
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ok: true});
  });

  // Public: English -> Telugu Transliteration proxy (Google Input Tools)
  app.get('/api/transliterate', async (req: Request, res: Response) => {
    const rawText = typeof req.query.text === 'string' ? req.query.text.trim() : '';
    if (!rawText || !/^[a-zA-Z]{1,40}$/.test(rawText)) {
      res.json({suggestion: rawText});
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);
    try {
      const upstream = await fetch(
        `https://inputtools.google.com/request?text=${encodeURIComponent(
          rawText
        )}&itc=te-t-i0-und&num=1&cp=0&cs=1&ie=utf-8&oe=utf-8`,
        {signal: controller.signal}
      );
      if (!upstream.ok) {
        res.json({suggestion: rawText});
        return;
      }
      const data = (await upstream.json()) as unknown;
      if (
        Array.isArray(data) &&
        data[0] === 'SUCCESS' &&
        Array.isArray(data[1]) &&
        Array.isArray(data[1][0]) &&
        Array.isArray(data[1][0][1]) &&
        typeof data[1][0][1][0] === 'string'
      ) {
        res.json({suggestion: data[1][0][1][0]});
        return;
      }
      res.json({suggestion: rawText});
    } catch {
      res.json({suggestion: rawText});
    } finally {
      clearTimeout(timeout);
    }
  });

  // Download bundled single-file index.html
  app.get('/api/export-singlefile', (_req: Request, res: Response) => {
    const standalonePath = path.resolve(ROOT_DIR, 'standalone', 'index.html');
    if (!fs.existsSync(standalonePath)) {
      res.status(404).json({detail: 'Standalone index.html bundle has not been generated yet.'});
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="index.html"');
    res.sendFile(standalonePath);
  });

  // Public: Pickup Request Booking
  app.post('/api/pickup-requests', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const sender_name = sanitizeText(body.sender_name, 120);
    const phone = sanitizeText(body.phone, 24);
    const pickup_location = sanitizeText(body.pickup_location, 240);
    const drop_location = sanitizeText(body.drop_location, 240);
    const receiver_name = sanitizeText(body.receiver_name, 120);
    const receiver_phone = sanitizeText(body.receiver_phone, 24);
    const item_category = sanitizeText(body.item_category, 80) || 'Fashion & Garments';
    const parcel_weight = sanitizeText(body.parcel_weight, 40);
    const parcel_dimensions = sanitizeText(body.parcel_dimensions, 60);
    const delivery_option = body.delivery_option === 'express' ? 'express' : 'standard';
    const parcel_details = sanitizeText(body.parcel_details, 300);
    const terms_accepted = body.terms_accepted === true;

    if (!sender_name || !phone || !pickup_location || !drop_location || !parcel_details) {
      res.status(400).json({detail: 'Please complete all required booking fields.'});
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({detail: 'Enter a valid 10-digit mobile number.'});
      return;
    }
    if (receiver_phone && !isValidPhone(receiver_phone)) {
      res.status(400).json({detail: 'Enter a valid 10-digit receiver mobile number.'});
      return;
    }
    if (!terms_accepted) {
      res.status(400).json({detail: 'Please confirm that your parcel contains no restricted items.'});
      return;
    }

    const store = readStore();
    let trackingId = generateCode('SSC', 6);
    while (store.bookings.some((b) => b.tracking_id === trackingId)) {
      trackingId = generateCode('SSC', 6);
    }

    const nowIso = new Date().toISOString();
    const record: BookingRecord = {
      id: `bk_${crypto.randomUUID().slice(0, 8)}`,
      tracking_id: trackingId,
      sender_name,
      phone,
      pickup_location,
      drop_location,
      receiver_name,
      receiver_phone,
      item_category,
      parcel_weight,
      parcel_dimensions,
      delivery_option,
      parcel_details,
      terms_accepted: true,
      status: 'new',
      fare: estimateFare(parcel_weight, delivery_option),
      status_history: [{status: 'new', at: nowIso, note: 'Pickup request submitted online'}],
      created_at: nowIso,
      updated_at: nowIso,
    };

    store.bookings.unshift(record);
    writeStore(store);

    res.status(201).json({
      id: record.id,
      tracking_id: record.tracking_id,
      status: record.status,
      fare: record.fare,
      created_at: record.created_at,
    });
  });

  // Public: Parcel Tracking Lookup
  app.get('/api/track/:id', (req: Request, res: Response) => {
    const rawId = sanitizeText(req.params.id, 32).toUpperCase();
    if (!rawId || !/^[A-Z0-9-]+$/.test(rawId)) {
      res.status(400).json({detail: 'Invalid tracking ID format.'});
      return;
    }

    const store = readStore();
    const found = store.bookings.find((b) => b.tracking_id.toUpperCase() === rawId);
    if (!found) {
      res.status(404).json({detail: 'No parcel found for this tracking ID.'});
      return;
    }

    res.json({
      tracking_id: found.tracking_id,
      status: found.status,
      pickup_location: found.pickup_location,
      drop_location: found.drop_location,
      item_category: found.item_category,
      parcel_weight: found.parcel_weight,
      delivery_option: found.delivery_option,
      fare: found.fare,
      assigned_rider: found.assigned_rider
        ? {
            name: found.assigned_rider.name,
            phone: found.assigned_rider.phone,
            accepted_at: found.assigned_rider.accepted_at,
          }
        : null,
      created_at: found.created_at,
      updated_at: found.updated_at,
      status_history: found.status_history,
    });
  });

  // Public: Join as Delivery Rider (supports password + Aadhaar & Vehicle photo uploads)
  app.post('/api/riders', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const full_name = sanitizeText(body.full_name, 120);
    const phone = sanitizeText(body.phone, 24);
    const normalizedPhone = normalizeLast10Digits(phone);
    const area = sanitizeText(body.area, 120);
    const vehicle_type = sanitizeText(body.vehicle_type, 80);
    const license_number = sanitizeText(body.license_number, 60);
    const availability = sanitizeText(body.availability, 80) || 'Full day (6 AM – 10 PM)';
    const password = typeof body.password === 'string' ? body.password : '';
    const rawAadhaarPhoto = body.aadhaar_photo;
    const rawVehiclePhoto = body.vehicle_photo;

    if (!full_name || !phone || !area || !vehicle_type) {
      res.status(400).json({detail: 'Please fill in your name, phone, preferred zone, and vehicle type.'});
      return;
    }
    if (!isValidPhone(phone) || normalizedPhone.length !== 10) {
      res.status(400).json({detail: 'Enter a valid 10-digit mobile number.'});
      return;
    }
    if (password && (password.length < 6 || password.length > 128)) {
      res.status(400).json({detail: 'పాస్వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి (Password must be at least 6 characters).'});
      return;
    }

    let aadhaar_photo = '';
    if (rawAadhaarPhoto !== undefined && rawAadhaarPhoto !== '') {
      aadhaar_photo = sanitizeImageDataUrl(rawAadhaarPhoto);
      if (!aadhaar_photo) {
        res.status(400).json({detail: 'సరైన ఆధార్ ఫోటో (JPG/PNG/WebP, max 2MB) అప్లోడ్ చేయండి.'});
        return;
      }
    }

    let vehicle_photo = '';
    if (rawVehiclePhoto !== undefined && rawVehiclePhoto !== '') {
      vehicle_photo = sanitizeImageDataUrl(rawVehiclePhoto);
      if (!vehicle_photo) {
        res.status(400).json({detail: 'సరైన బండి ఫోటో (JPG/PNG/WebP, max 2MB) అప్లోడ్ చేయండి.'});
        return;
      }
    }

    const store = readStore();
    if (
      password &&
      store.riders.some((r) => normalizeLast10Digits(r.phone) === normalizedPhone && Boolean(r.password_hash))
    ) {
      res.status(409).json({
        detail: 'ఈ మొబైల్ నంబర్ ఇప్పటికే రిజిస్టర్ అయింది (Mobile number already registered).',
      });
      return;
    }

    let appId = generateCode('RID', 4);
    while (store.riders.some((r) => r.application_id === appId)) {
      appId = generateCode('RID', 4);
    }

    let password_salt: string | undefined;
    let password_hash: string | undefined;
    if (password) {
      password_salt = crypto.randomBytes(16).toString('hex');
      password_hash = hashPassword(password, password_salt);
    }

    const application: RiderApplication = {
      id: `rd_${crypto.randomUUID().slice(0, 8)}`,
      application_id: appId,
      full_name,
      phone: normalizedPhone,
      area,
      vehicle_type,
      license_number,
      availability,
      ...(password_salt && password_hash ? {password_salt, password_hash} : {}),
      ...(aadhaar_photo ? {aadhaar_photo} : {}),
      ...(vehicle_photo ? {vehicle_photo} : {}),
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    store.riders.unshift(application);
    writeStore(store);

    res.status(201).json({
      id: application.id,
      application_id: application.application_id,
      status: application.status,
      created_at: application.created_at,
    });
  });

  // Auth: Status check (determines whether first-run staff claim is needed)
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envPass = sanitizeText(process.env.ADMIN_PASSWORD, 200);
    if (envPass) {
      res.json({needsSetup: false});
      return;
    }
    const store = readStore();
    res.json({needsSetup: !store.admin});
  });

  // Auth: First-run one-time admin account setup (locked once claimed or env configured)
  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const envPass = sanitizeText(process.env.ADMIN_PASSWORD, 200);
    if (envPass) {
      res.status(403).json({detail: 'Admin credentials are already managed by environment configuration.'});
      return;
    }

    const store = readStore();
    if (store.admin) {
      res.status(403).json({detail: 'Staff admin account has already been claimed. Please sign in.'});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = sanitizeText(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!isValidEmail(email)) {
      res.status(400).json({detail: 'Enter a valid staff email address.'});
      return;
    }
    if (password.length < 8) {
      res.status(400).json({detail: 'Choose a password of at least 8 characters.'});
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);

    store.admin = {
      email,
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    };
    writeStore(store);

    const token = signToken(email);
    res.status(201).json({token, email});
  });

  // Auth: Staff login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const email = sanitizeText(body.email, 160).toLowerCase();
    const password = typeof body.password === 'string' ? body.password : '';

    if (!email || !password) {
      res.status(400).json({detail: 'Email and password are required.'});
      return;
    }

    const envPass = process.env.ADMIN_PASSWORD?.trim();
    const envEmail = (process.env.ADMIN_EMAIL?.trim() || 'admin@sspotcourier.in').toLowerCase();

    if (envPass) {
      if (!safeEqualStrings(email, envEmail) || !safeEqualStrings(password, envPass)) {
        res.status(401).json({detail: 'Invalid staff email or password.'});
        return;
      }
      res.json({token: signToken(envEmail), email: envEmail});
      return;
    }

    const store = readStore();
    if (!store.admin) {
      res.status(409).json({detail: 'Staff account has not been set up yet.'});
      return;
    }

    const candidateHash = hashPassword(password, store.admin.salt);
    if (!safeEqualStrings(email, store.admin.email) || !safeEqualHex(candidateHash, store.admin.passwordHash)) {
      res.status(401).json({detail: 'Invalid staff email or password.'});
      return;
    }

    res.json({token: signToken(store.admin.email), email: store.admin.email});
  });

  // Protected Admin: Metrics
  app.get('/api/admin/metrics', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    const total_bookings = store.bookings.length;
    const new_bookings = store.bookings.filter((b) => b.status === 'new').length;
    const active_deliveries = store.bookings.filter((b) =>
      ['confirmed', 'picked_up', 'in_transit', 'out_for_delivery'].includes(b.status)
    ).length;
    const deliveredBookings = store.bookings.filter((b) => b.status === 'delivered');
    const delivered = deliveredBookings.length;
    const revenue = deliveredBookings.reduce((sum, b) => sum + (typeof b.fare === 'number' ? b.fare : 0), 0);
    const total_riders = store.riders.length;
    const pending_riders = store.riders.filter((r) => r.status === 'pending').length;

    res.json({
      total_bookings,
      new_bookings,
      active_deliveries,
      delivered,
      revenue,
      total_riders,
      pending_riders,
    });
  });

  // Protected Admin: List Bookings
  app.get('/api/admin/bookings', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const statusFilter = sanitizeText(req.query.status, 32);
    const store = readStore();
    let list = store.bookings;
    if (statusFilter && (VALID_STATUSES as readonly string[]).includes(statusFilter)) {
      list = list.filter((b) => b.status === statusFilter);
    }
    res.json(list);
  });

  // Protected Admin: Update Booking
  app.patch('/api/admin/bookings/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const bookingId = sanitizeText(req.params.id, 64);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const status = sanitizeText(body.status, 32) as BookingStatus;
    const note = sanitizeText(body.note, 240);
    const rawFare = body.fare;

    if (!(VALID_STATUSES as readonly string[]).includes(status)) {
      res.status(400).json({detail: 'Invalid booking status.'});
      return;
    }

    let fare: number | null = null;
    if (rawFare !== null && rawFare !== undefined && rawFare !== '') {
      const parsedFare = Number(rawFare);
      if (!Number.isFinite(parsedFare) || parsedFare < 0 || parsedFare > 100000) {
        res.status(400).json({detail: 'Fare must be a valid non-negative amount.'});
        return;
      }
      fare = Math.round(parsedFare);
    }

    const store = readStore();
    const index = store.bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) {
      res.status(404).json({detail: 'Booking not found.'});
      return;
    }

    const existing = store.bookings[index];
    const nowIso = new Date().toISOString();
    const shouldAppendHistory = existing.status !== status || Boolean(note);

    const updated: BookingRecord = {
      ...existing,
      status,
      fare,
      updated_at: nowIso,
      status_history: shouldAppendHistory
        ? [...existing.status_history, {status, at: nowIso, ...(note ? {note} : {})}]
        : existing.status_history,
    };

    store.bookings[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  // Protected Admin: List Rider Applications
  app.get('/api/admin/riders', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    res.json(store.riders.map(serializeRiderForAdmin));
  });

  // Protected Admin: Update Rider Application Status
  app.patch('/api/admin/riders/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const riderId = sanitizeText(req.params.id, 64);
    const status = sanitizeText((req.body ?? {}).status, 32) as RiderStatus;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      res.status(400).json({detail: 'Invalid rider status.'});
      return;
    }

    const store = readStore();
    const index = store.riders.findIndex((r) => r.id === riderId);
    if (index === -1) {
      res.status(404).json({detail: 'Rider application not found.'});
      return;
    }

    store.riders[index] = {
      ...store.riders[index],
      status,
    };
    writeStore(store);
    res.json(serializeRiderForAdmin(store.riders[index]));
  });

  // Rider Auth: Sign in with registered mobile number + password OR Rider Application ID (e.g. RID-2048)
  app.post('/api/rider/login', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phone = normalizeLast10Digits(sanitizeText(body.phone, 24));
    const password = typeof body.password === 'string' ? body.password : '';
    const applicationId = sanitizeText(body.application_id, 32).toUpperCase();

    if (!phone || phone.length < 10 || (!password && !applicationId)) {
      res.status(400).json({
        detail: 'దయచేసి 10 అంకెల ఫోన్ నంబర్ మరియు పాస్వర్డ్ (లేదా Rider ID) నమోదు చేయండి.',
      });
      return;
    }

    const store = readStore();
    let rider: RiderApplication | undefined;

    if (password) {
      rider = store.riders.find((r) => {
        if (normalizeLast10Digits(r.phone) !== phone || !r.password_salt || !r.password_hash) {
          return false;
        }
        const candidateHash = hashPassword(password, r.password_salt);
        return safeEqualHex(candidateHash, r.password_hash);
      });
      if (!rider) {
        res.status(401).json({
          detail: 'తప్పు మొబైల్ నంబర్, పాస్వర్డ్ లేదా అడ్మిన్ ఇంకా అప్రూవ్ చేయలేదు!',
        });
        return;
      }
    } else {
      rider = store.riders.find(
        (r) =>
          normalizeLast10Digits(r.phone) === phone &&
          r.application_id.toUpperCase() === applicationId
      );
      if (!rider) {
        res.status(401).json({
          detail: 'రైడర్ వివరాలు కనుగొనబడలేదు. ఫోన్ నంబర్ మరియు Rider ID (ఉదా: RID-2048) సరిచూడండి.',
        });
        return;
      }
    }

    if (rider.status === 'pending') {
      res.status(403).json({
        detail: 'మీ రైడర్ అప్లికేషన్ ఇంకా అడ్మిన్ అప్రూవల్ కోసం వేచి ఉంది (Pending approval).',
      });
      return;
    }

    if (rider.status !== 'approved') {
      res.status(403).json({
        detail: 'మీ రైడర్ ఖాతా ప్రస్తుతం యాక్టివ్‌లో లేదు (Account not active).',
      });
      return;
    }

    const token = signRiderToken(rider);
    res.json({
      token,
      rider: {
        id: rider.id,
        application_id: rider.application_id,
        full_name: rider.full_name,
        phone: rider.phone,
        area: rider.area,
        vehicle_type: rider.vehicle_type,
      },
    });
  });

  // Protected Rider: List available incoming orders + rider's accepted orders
  app.get('/api/rider/orders', requireRider, (req: AuthenticatedRequest, res: Response) => {
    const rider = req.rider!;
    const store = readStore();
    const available = store.bookings.filter((b) => b.status === 'new' && !b.assigned_rider);
    const myOrders = store.bookings.filter((b) => b.assigned_rider?.rider_id === rider.riderId);
    res.json({available, myOrders});
  });

  // Protected Rider: Claim/Accept an incoming order atomically
  app.post('/api/rider/orders/:id/accept', requireRider, (req: AuthenticatedRequest, res: Response) => {
    const rider = req.rider!;
    const bookingId = sanitizeText(req.params.id, 64);
    const store = readStore();
    const index = store.bookings.findIndex((b) => b.id === bookingId);

    if (index === -1) {
      res.status(404).json({detail: 'ఆర్డర్ కనుగొనబడలేదు (Booking not found).'});
      return;
    }

    const existing = store.bookings[index];
    if (existing.status !== 'new' || existing.assigned_rider) {
      res.status(409).json({
        detail: 'ఈ ఆర్డర్‌ని ఇప్పటికే మరో రైడర్ తీసుకున్నారు (Order already accepted by another rider).',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const updated: BookingRecord = {
      ...existing,
      status: 'confirmed',
      assigned_rider: {
        rider_id: rider.riderId,
        application_id: rider.applicationId,
        name: rider.name,
        phone: rider.phone,
        accepted_at: nowIso,
      },
      updated_at: nowIso,
      status_history: [
        ...existing.status_history,
        {
          status: 'confirmed',
          at: nowIso,
          note: `Accepted by rider ${rider.name} (${rider.phone})`,
        },
      ],
    };

    store.bookings[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  // Protected Rider: Update delivery progress of rider's own claimed order
  app.patch('/api/rider/orders/:id/status', requireRider, (req: AuthenticatedRequest, res: Response) => {
    const rider = req.rider!;
    const bookingId = sanitizeText(req.params.id, 64);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const nextStatus = sanitizeText(body.status, 32) as BookingStatus;
    const note = sanitizeText(body.note, 200);

    const allowedNext: BookingStatus[] = ['picked_up', 'in_transit', 'out_for_delivery', 'delivered'];
    if (!allowedNext.includes(nextStatus)) {
      res.status(400).json({detail: 'Invalid delivery status update.'});
      return;
    }

    const store = readStore();
    const index = store.bookings.findIndex((b) => b.id === bookingId);
    if (index === -1) {
      res.status(404).json({detail: 'Booking not found.'});
      return;
    }

    const existing = store.bookings[index];
    if (existing.assigned_rider?.rider_id !== rider.riderId) {
      res.status(403).json({detail: 'ఈ ఆర్డర్ మీకు కేటాయించబడలేదు (Order is not assigned to you).'});
      return;
    }

    const nowIso = new Date().toISOString();
    const updated: BookingRecord = {
      ...existing,
      status: nextStatus,
      updated_at: nowIso,
      status_history: [
        ...existing.status_history,
        {
          status: nextStatus,
          at: nowIso,
          note: note || `Updated by rider ${rider.name}`,
        },
      ],
    };

    store.bookings[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  // RideGoCabs: Register Driver Partner (Pending admin approval)
  app.post('/api/ridego/drivers/register', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const full_name = sanitizeText(body.full_name, 120);
    const rawPhone = sanitizeText(body.phone, 24);
    const phone = normalizeLast10Digits(rawPhone);
    const password = typeof body.password === 'string' ? body.password : '';
    const license_number = sanitizeText(body.license_number, 60).toUpperCase();
    const rawAadhaar = sanitizeText(body.aadhaar_number, 32);
    const aadhaarDigits = rawAadhaar.replace(/\D/g, '');
    const vehicle_details = sanitizeText(body.vehicle_details, 140);

    if (!full_name || !phone || !password || !license_number || !aadhaarDigits || !vehicle_details) {
      res.status(400).json({detail: 'దయచేసి అన్ని డ్రైవర్ వివరాలను సరిగ్గా నమోదు చేయండి.'});
      return;
    }
    if (!isValidPhone(rawPhone) || phone.length !== 10) {
      res.status(400).json({detail: 'సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.'});
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({detail: 'పాస్వర్డ్ కనీసం 6 అక్షరాలు ఉండాలి (Minimum 6 characters).'});
      return;
    }
    if (aadhaarDigits.length !== 12) {
      res.status(400).json({detail: 'సరైన 12 అంకెల ఆధార్ నంబర్ నమోదు చేయండి.'});
      return;
    }

    const store = readStore();
    if (store.ridego_drivers.some((d) => normalizeLast10Digits(d.phone) === phone)) {
      res.status(409).json({
        detail: 'ఈ ఫోన్ నంబర్ ఇప్పటికే రిజిస్టర్ అయింది (Mobile number already registered).',
      });
      return;
    }

    let driverCode = `RIDEGO-${crypto.randomInt(100, 1000)}`;
    while (store.ridego_drivers.some((d) => d.driver_code === driverCode)) {
      driverCode = `RIDEGO-${crypto.randomInt(100, 1000)}`;
    }

    const password_salt = crypto.randomBytes(16).toString('hex');
    const password_hash = hashPassword(password, password_salt);

    const record: RideGoDriver = {
      id: `rgd_${crypto.randomUUID().slice(0, 8)}`,
      driver_code: driverCode,
      full_name,
      phone,
      password_salt,
      password_hash,
      license_number,
      aadhaar_number: aadhaarDigits,
      vehicle_details,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    store.ridego_drivers.unshift(record);
    writeStore(store);

    res.status(201).json({
      id: record.id,
      driver_code: record.driver_code,
      full_name: record.full_name,
      status: record.status,
      created_at: record.created_at,
    });
  });

  // RideGoCabs: Password-based Driver Login (Approved drivers only)
  app.post('/api/ridego/drivers/login', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phone = normalizeLast10Digits(sanitizeText(body.phone, 24));
    const password = typeof body.password === 'string' ? body.password : '';

    if (phone.length !== 10 || !password) {
      res.status(400).json({
        detail: 'దయచేసి 10 అంకెల మొబైల్ నంబర్ మరియు పాస్వర్డ్ నమోదు చేయండి.',
      });
      return;
    }

    const store = readStore();
    const driver = store.ridego_drivers.find((d) => normalizeLast10Digits(d.phone) === phone);
    if (!driver) {
      res.status(401).json({
        detail: 'తప్పు ఫోన్ నంబర్ లేదా పాస్వర్డ్! (Invalid mobile number or password).',
      });
      return;
    }

    const candidateHash = hashPassword(password, driver.password_salt);
    if (!safeEqualHex(candidateHash, driver.password_hash)) {
      res.status(401).json({
        detail: 'తప్పు ఫోన్ నంబర్ లేదా పాస్వర్డ్! (Invalid mobile number or password).',
      });
      return;
    }

    if (driver.status === 'pending') {
      res.status(403).json({
        detail: 'మీ అకౌంట్ ఇంకా అడ్మిన్ వెరిఫికేషన్‌లో ఉంది (Pending approval)!',
      });
      return;
    }

    if (driver.status !== 'approved') {
      res.status(403).json({
        detail: 'మీ డ్రైవర్ అకౌంట్ ప్రస్తుతం యాక్టివ్‌లో లేదు (Account inactive/rejected).',
      });
      return;
    }

    const token = signRideGoDriverToken(driver);
    res.json({
      token,
      driver: {
        id: driver.id,
        driver_code: driver.driver_code,
        full_name: driver.full_name,
        phone: driver.phone,
        vehicle_details: driver.vehicle_details,
        status: driver.status,
      },
    });
  });

  // RideGoCabs Protected Driver: List available rides & driver's accepted rides
  app.get('/api/ridego/driver/rides', requireRideGoDriver, (req: AuthenticatedRequest, res: Response) => {
    const driver = req.ridegoDriver!;
    const store = readStore();
    const available = store.ridego_rides.filter((r) => r.status === 'new' && !r.assigned_driver);
    const myRides = store.ridego_rides.filter(
      (r) => r.assigned_driver?.driver_id === driver.driverId
    );
    res.json({available, myRides});
  });

  // RideGoCabs Protected Driver: Accept a customer ride request atomically
  app.post('/api/ridego/driver/rides/:id/accept', requireRideGoDriver, (req: AuthenticatedRequest, res: Response) => {
    const driver = req.ridegoDriver!;
    const rideId = sanitizeText(req.params.id, 64);
    const store = readStore();
    const index = store.ridego_rides.findIndex((r) => r.id === rideId);

    if (index === -1) {
      res.status(404).json({detail: 'రైడ్ బుకింగ్ కనుగొనబడలేదు (Ride not found).'});
      return;
    }

    const existing = store.ridego_rides[index];
    if (existing.status !== 'new' || existing.assigned_driver) {
      res.status(409).json({
        detail: 'ఈ రైడ్‌ని ఇప్పటికే మరో డ్రైవర్ తీసుకున్నారు (Ride already accepted).',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const updated: RideGoRide = {
      ...existing,
      status: 'accepted',
      assigned_driver: {
        driver_id: driver.driverId,
        driver_code: driver.driverCode,
        name: driver.name,
        phone: driver.phone,
        vehicle_details: driver.vehicleDetails,
        accepted_at: nowIso,
      },
      updated_at: nowIso,
    };

    store.ridego_rides[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  // RideGoCabs Protected Driver: Mark claimed ride completed
  app.post('/api/ridego/driver/rides/:id/complete', requireRideGoDriver, (req: AuthenticatedRequest, res: Response) => {
    const driver = req.ridegoDriver!;
    const rideId = sanitizeText(req.params.id, 64);
    const store = readStore();
    const index = store.ridego_rides.findIndex((r) => r.id === rideId);

    if (index === -1) {
      res.status(404).json({detail: 'Ride not found.'});
      return;
    }

    const existing = store.ridego_rides[index];
    if (existing.assigned_driver?.driver_id !== driver.driverId) {
      res.status(403).json({detail: 'ఈ రైడ్ మీకు కేటాయించబడలేదు.'});
      return;
    }

    const updated: RideGoRide = {
      ...existing,
      status: 'completed',
      updated_at: new Date().toISOString(),
    };

    store.ridego_rides[index] = updated;
    writeStore(store);
    res.json(updated);
  });

  // RideGoCabs Public: Customer Ride Booking
  app.post('/api/ridego/bookings', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const customer_name = sanitizeText(body.customer_name, 120);
    const pickup_location = sanitizeText(body.pickup_location, 240);
    const drop_location = sanitizeText(body.drop_location, 240);

    if (!customer_name || !pickup_location || !drop_location) {
      res.status(400).json({detail: 'దయచేసి పేరు, పికప్ మరియు డ్రాప్ లొకేషన్ నమోదు చేయండి.'});
      return;
    }

    const store = readStore();
    let rideCode = generateCode('RGC', 4);
    while (store.ridego_rides.some((r) => r.ride_code === rideCode)) {
      rideCode = generateCode('RGC', 4);
    }

    const nowIso = new Date().toISOString();
    const ride: RideGoRide = {
      id: `rgr_${crypto.randomUUID().slice(0, 8)}`,
      ride_code: rideCode,
      customer_name,
      pickup_location,
      drop_location,
      status: 'new',
      assigned_driver: null,
      created_at: nowIso,
      updated_at: nowIso,
    };

    store.ridego_rides.unshift(ride);
    writeStore(store);

    res.status(201).json({
      id: ride.id,
      ride_code: ride.ride_code,
      customer_name: ride.customer_name,
      pickup_location: ride.pickup_location,
      drop_location: ride.drop_location,
      status: ride.status,
      created_at: ride.created_at,
    });
  });

  // RideGoCabs Protected Admin: List RideGo Drivers & Rides
  app.get('/api/admin/ridego/drivers', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    res.json({
      drivers: store.ridego_drivers.map(serializeRideGoDriverForAdmin),
      rides: store.ridego_rides,
    });
  });

  // RideGoCabs Protected Admin: Approve / Reject RideGo Driver
  app.patch('/api/admin/ridego/drivers/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const driverId = sanitizeText(req.params.id, 64);
    const status = sanitizeText((req.body ?? {}).status, 32) as RideGoDriverStatus;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      res.status(400).json({detail: 'Invalid driver status.'});
      return;
    }

    const store = readStore();
    const index = store.ridego_drivers.findIndex((d) => d.id === driverId);
    if (index === -1) {
      res.status(404).json({detail: 'RideGo driver not found.'});
      return;
    }

    store.ridego_drivers[index] = {
      ...store.ridego_drivers[index],
      status,
    };
    writeStore(store);
    res.json(serializeRideGoDriverForAdmin(store.ridego_drivers[index]));
  });

  // S Spot Courier & RideGo Quick Portal: Submit Registration (Customer / Courier Boy / Driver)
  app.post('/api/quick-registrations', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeText(body.name, 120);
    const phone = sanitizeText(body.phone, 24);
    const roleRaw = sanitizeText(body.role, 32);
    const location = sanitizeText(body.location, 200);

    const allowedRoles: QuickRegistrationRole[] = ['Customer', 'Courier Boy', 'Driver'];
    if (!name || !isValidPhone(phone) || !location || !allowedRoles.includes(roleRaw as QuickRegistrationRole)) {
      res.status(400).json({
        detail: 'దయచేసి పేరు, సరైన 10 అంకెల ఫోన్ నంబర్, హోదా (Role) మరియు లొకేషన్ నమోదు చేయండి.',
      });
      return;
    }

    const record: QuickRegistrationRecord = {
      id: `qreg_${crypto.randomUUID().slice(0, 8)}`,
      name,
      phone,
      role: roleRaw as QuickRegistrationRole,
      location,
      created_at: new Date().toISOString(),
    };

    const store = readStore();
    store.quick_registrations.unshift(record);
    writeStore(store);

    res.status(201).json(record);
  });

  // Protected Admin: List Quick Registrations
  app.get('/api/admin/quick-registrations', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const roleFilter = sanitizeText(req.query.role, 32);
    const store = readStore();
    const list =
      roleFilter && roleFilter !== 'All'
        ? store.quick_registrations.filter((r) => r.role === roleFilter)
        : store.quick_registrations;
    res.json(list);
  });

  // Protected Admin: Delete a Quick Registration record
  app.delete('/api/admin/quick-registrations/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const regId = sanitizeText(req.params.id, 64);
    const store = readStore();
    const next = store.quick_registrations.filter((r) => r.id !== regId);
    if (next.length === store.quick_registrations.length) {
      res.status(404).json({detail: 'Record not found.'});
      return;
    }
    store.quick_registrations = next;
    writeStore(store);
    res.json({ok: true, id: regId});
  });

  // Delivery Partner Portal: Registration with Password (Pending Admin Approval)
  app.post('/api/partner/register', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const name = sanitizeText(body.name, 120);
    const phoneDigits = normalizeLast10Digits(sanitizeText(body.phone, 24));
    const bike = sanitizeText(body.bike, 60).toUpperCase();
    const area = sanitizeText(body.area, 160) || 'వనస్థలిపురం / ఎల్బీనగర్';
    const password = typeof body.password === 'string' ? body.password : '';

    if (!name || phoneDigits.length !== 10 || !bike || !area) {
      res.status(400).json({
        detail: 'దయచేసి పూర్తి పేరు, సరైన 10 అంకెల ఫోన్ నంబర్, బైక్ నంబర్ మరియు ఏరియా నమోదు చేయండి.',
      });
      return;
    }
    if (password.trim().length < 4) {
      res.status(400).json({
        detail: 'దయచేసి కనీసం 4 అక్షరాల పాస్‌వర్డ్ (Password) సెట్ చేయండి.',
      });
      return;
    }

    const store = readStore();
    const nowIso = new Date().toISOString();
    const existingIndex = store.partner_drivers.findIndex(
      (d) => normalizeLast10Digits(d.phone) === phoneDigits
    );

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashPassword(password, salt);

    if (existingIndex !== -1) {
      const existing = store.partner_drivers[existingIndex];
      if (existing.password_hash) {
        res.status(409).json({
          detail: 'ఈ ఫోన్ నంబర్‌తో ఇప్పటికే రిజిస్ట్రేషన్ ఉంది. దయచేసి పాస్‌వర్డ్‌తో లాగిన్ అవ్వండి.',
        });
        return;
      }
      const updated: PartnerDriverRecord = {
        ...existing,
        name,
        phone: phoneDigits,
        bike,
        area,
        password_salt: salt,
        password_hash: passwordHash,
        status: existing.status || 'pending',
        updated_at: nowIso,
      };
      store.partner_drivers[existingIndex] = updated;
      writeStore(store);
      res.json({driver: serializePartnerDriver(updated)});
      return;
    }

    const driver: PartnerDriverRecord = {
      id: `ptd_${crypto.randomUUID().slice(0, 8)}`,
      name,
      phone: phoneDigits,
      bike,
      area,
      password_salt: salt,
      password_hash: passwordHash,
      status: 'pending',
      total_earnings: 0,
      created_at: nowIso,
      updated_at: nowIso,
    };
    store.partner_drivers.unshift(driver);
    writeStore(store);
    res.status(201).json({driver: serializePartnerDriver(driver)});
  });

  // Delivery Partner Portal: Phone + Password Sign-in
  app.post('/api/partner/login', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phoneDigits = normalizeLast10Digits(sanitizeText(body.phone, 24));
    const password = typeof body.password === 'string' ? body.password : '';

    if (phoneDigits.length !== 10) {
      res.status(400).json({detail: 'దయచేసి సరైన 10 అంకెల ఫోన్ నంబర్ ఇవ్వండి!'});
      return;
    }
    if (!password) {
      res.status(400).json({detail: 'దయచేసి మీ పాస్‌వర్డ్ (Password) ఎంటర్ చేయండి!'});
      return;
    }

    const store = readStore();
    const driver = store.partner_drivers.find(
      (d) => normalizeLast10Digits(d.phone) === phoneDigits
    );

    if (!driver) {
      res.status(404).json({
        code: 'NOT_REGISTERED',
        detail: "ఈ నంబర్ రిజిస్టర్ అయి లేదు. దయచేసి 'కొత్త రిజిస్ట్రేషన్ & పాస్‌వర్డ్' ట్యాబ్‌లో వివరాలు నమోదు చేయండి.",
      });
      return;
    }

    if (driver.password_salt && driver.password_hash) {
      const candidateHash = hashPassword(password, driver.password_salt);
      if (!safeEqualHex(candidateHash, driver.password_hash)) {
        res.status(401).json({detail: 'ఫోన్ నంబర్ లేదా పాస్‌వర్డ్ తప్పుగా ఉంది!'});
        return;
      }
    }

    res.json({driver: serializePartnerDriver(driver)});
  });

  // Delivery Partner Portal: List Available + Partner's Accepted/Completed Orders + Earnings
  app.get('/api/partner/orders', (req: Request, res: Response) => {
    const phoneDigits = normalizeLast10Digits(sanitizeText(req.query.phone, 24));
    const store = readStore();
    const driver = phoneDigits
      ? store.partner_drivers.find((d) => normalizeLast10Digits(d.phone) === phoneDigits) ?? null
      : null;

    if (driver && (driver.status || 'approved') !== 'approved') {
      res.json({
        driver: serializePartnerDriver(driver),
        orders: [],
      });
      return;
    }

    const partnerOrders = store.partner_orders
      .filter((o) => {
        if (o.status === 'pending') return true;
        if (!phoneDigits) return false;
        return normalizeLast10Digits(o.assigned_phone || '') === phoneDigits;
      })
      .map((o) => ({
        ...o,
        source: 'partner' as const,
        fare: calculatePartnerDeliveryFare(o.distance),
      }));

    const liveWebBookings = store.bookings
      .filter((b) => {
        if (b.status === 'new' && !b.assigned_rider) return true;
        if (!phoneDigits || !b.assigned_rider) return false;
        return (
          normalizeLast10Digits(b.assigned_rider.phone) === phoneDigits &&
          ['confirmed', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'].includes(
            b.status
          )
        );
      })
      .map((b) => {
        const estimatedDistance =
          b.fare && b.fare > 30 ? Math.max(3, 3 + Math.ceil((b.fare - 30) / 10)) : 3;
        const mappedStatus: PartnerOrderStatus =
          b.status === 'delivered'
            ? 'completed'
            : b.status === 'new'
              ? 'pending'
              : 'accepted';
        return {
          id: b.tracking_id || b.id,
          booking_id: b.id,
          customer: b.sender_name,
          phone: normalizeLast10Digits(b.phone) || b.phone,
          pickup: b.pickup_location,
          drop: b.drop_location,
          distance: estimatedDistance,
          item: `${b.item_category}${b.parcel_weight ? ` (${b.parcel_weight})` : ''}`,
          status: mappedStatus,
          assigned_phone: b.assigned_rider?.phone ?? null,
          fare: calculatePartnerDeliveryFare(estimatedDistance),
          source: 'booking' as const,
          created_at: b.created_at,
        };
      });

    res.json({
      driver: driver ? serializePartnerDriver(driver) : null,
      orders: [...liveWebBookings, ...partnerOrders],
    });
  });

  // Delivery Partner Portal: Accept an Order
  app.post('/api/partner/orders/:id/accept', (req: Request, res: Response) => {
    const orderId = sanitizeText(req.params.id, 64);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phoneDigits = normalizeLast10Digits(sanitizeText(body.phone, 24));

    if (phoneDigits.length !== 10) {
      res.status(400).json({detail: 'దయచేసి ముందుగా రైడర్ లాగిన్ చేయండి.'});
      return;
    }

    const store = readStore();
    const driver = store.partner_drivers.find(
      (d) => normalizeLast10Digits(d.phone) === phoneDigits
    );
    if (!driver) {
      res.status(404).json({detail: 'డెలివరీ పార్టనర్ ఖాతా కనుగొనబడలేదు.'});
      return;
    }
    if ((driver.status || 'approved') !== 'approved') {
      res.status(403).json({
        detail: 'మీ అకౌంట్ ఇంకా అడ్మిన్ వెరిఫికేషన్ (Pending) లో ఉంది. అప్రూవ్ అయిన తర్వాత ఆర్డర్లు తీసుకోవచ్చు.',
      });
      return;
    }

    const nowIso = new Date().toISOString();
    const pIdx = store.partner_orders.findIndex((o) => o.id === orderId);
    if (pIdx !== -1) {
      const existing = store.partner_orders[pIdx];
      if (existing.status !== 'pending') {
        res.status(409).json({detail: 'ఈ ఆర్డర్‌ని ఇప్పటికే మరో రైడర్ తీసుకున్నారు.'});
        return;
      }
      const updated: PartnerOrderRecord = {
        ...existing,
        status: 'accepted',
        assigned_phone: phoneDigits,
        accepted_at: nowIso,
      };
      store.partner_orders[pIdx] = updated;
      writeStore(store);
      res.json({
        order: {...updated, fare: calculatePartnerDeliveryFare(updated.distance), source: 'partner'},
        driver: serializePartnerDriver(driver),
      });
      return;
    }

    const bIdx = store.bookings.findIndex(
      (b) => b.id === orderId || b.tracking_id === orderId
    );
    if (bIdx === -1) {
      res.status(404).json({detail: 'ఆర్డర్ కనుగొనబడలేదు.'});
      return;
    }

    const booking = store.bookings[bIdx];
    if (booking.status !== 'new' || booking.assigned_rider) {
      res.status(409).json({detail: 'ఈ ఆర్డర్‌ని ఇప్పటికే మరో రైడర్ తీసుకున్నారు.'});
      return;
    }

    const updatedBooking: BookingRecord = {
      ...booking,
      status: 'confirmed',
      assigned_rider: {
        rider_id: driver.id,
        application_id: 'PARTNER',
        name: driver.name,
        phone: driver.phone,
        accepted_at: nowIso,
      },
      updated_at: nowIso,
      status_history: [
        ...booking.status_history,
        {
          status: 'confirmed',
          at: nowIso,
          note: `Accepted by delivery partner ${driver.name} (${driver.phone})`,
        },
      ],
    };
    store.bookings[bIdx] = updatedBooking;
    writeStore(store);

    const estimatedDistance =
      updatedBooking.fare && updatedBooking.fare > 30
        ? Math.max(3, 3 + Math.ceil((updatedBooking.fare - 30) / 10))
        : 3;

    res.json({
      order: {
        id: updatedBooking.tracking_id || updatedBooking.id,
        booking_id: updatedBooking.id,
        customer: updatedBooking.sender_name,
        phone: normalizeLast10Digits(updatedBooking.phone) || updatedBooking.phone,
        pickup: updatedBooking.pickup_location,
        drop: updatedBooking.drop_location,
        distance: estimatedDistance,
        item: updatedBooking.item_category,
        status: 'accepted',
        assigned_phone: phoneDigits,
        fare: calculatePartnerDeliveryFare(estimatedDistance),
        source: 'booking',
      },
      driver: serializePartnerDriver(driver),
    });
  });

  // Delivery Partner Portal: Complete Order & Credit Earnings
  app.post('/api/partner/orders/:id/complete', (req: Request, res: Response) => {
    const orderId = sanitizeText(req.params.id, 64);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phoneDigits = normalizeLast10Digits(sanitizeText(body.phone, 24));

    if (phoneDigits.length !== 10) {
      res.status(400).json({detail: 'దయచేసి ముందుగా రైడర్ లాగిన్ చేయండి.'});
      return;
    }

    const store = readStore();
    const dIdx = store.partner_drivers.findIndex(
      (d) => normalizeLast10Digits(d.phone) === phoneDigits
    );
    if (dIdx === -1) {
      res.status(404).json({detail: 'డెలివరీ పార్టనర్ ఖాతా కనుగొనబడలేదు.'});
      return;
    }

    const nowIso = new Date().toISOString();
    const pIdx = store.partner_orders.findIndex((o) => o.id === orderId);
    if (pIdx !== -1) {
      const existing = store.partner_orders[pIdx];
      if (existing.status === 'completed') {
        res.status(409).json({detail: 'ఈ ఆర్డర్ డెలివరీ ఇప్పటికే పూర్తయింది.'});
        return;
      }
      if (
        existing.status !== 'accepted' ||
        normalizeLast10Digits(existing.assigned_phone || '') !== phoneDigits
      ) {
        res.status(403).json({detail: 'ముందుగా ఈ ఆర్డర్‌ని Accept చేయండి.'});
        return;
      }

      const earned = calculatePartnerDeliveryFare(existing.distance);
      const updatedOrder: PartnerOrderRecord = {
        ...existing,
        status: 'completed',
        completed_at: nowIso,
      };
      const updatedDriver: PartnerDriverRecord = {
        ...store.partner_drivers[dIdx],
        total_earnings: (store.partner_drivers[dIdx].total_earnings || 0) + earned,
        updated_at: nowIso,
      };
      store.partner_orders[pIdx] = updatedOrder;
      store.partner_drivers[dIdx] = updatedDriver;
      writeStore(store);

      res.json({
        order: {...updatedOrder, fare: earned, source: 'partner'},
        driver: serializePartnerDriver(updatedDriver),
        credited: earned,
      });
      return;
    }

    const bIdx = store.bookings.findIndex(
      (b) => b.id === orderId || b.tracking_id === orderId
    );
    if (bIdx === -1) {
      res.status(404).json({detail: 'ఆర్డర్ కనుగొనబడలేదు.'});
      return;
    }

    const booking = store.bookings[bIdx];
    if (booking.status === 'delivered') {
      res.status(409).json({detail: 'ఈ ఆర్డర్ డెలివరీ ఇప్పటికే పూర్తయింది.'});
      return;
    }
    if (
      !booking.assigned_rider ||
      normalizeLast10Digits(booking.assigned_rider.phone) !== phoneDigits
    ) {
      res.status(403).json({detail: 'ముందుగా ఈ ఆర్డర్‌ని Accept చేయండి.'});
      return;
    }

    const estimatedDistance =
      booking.fare && booking.fare > 30
        ? Math.max(3, 3 + Math.ceil((booking.fare - 30) / 10))
        : 3;
    const earned = calculatePartnerDeliveryFare(estimatedDistance);

    const updatedBooking: BookingRecord = {
      ...booking,
      status: 'delivered',
      updated_at: nowIso,
      status_history: [
        ...booking.status_history,
        {
          status: 'delivered',
          at: nowIso,
          note: `Delivered by partner ${store.partner_drivers[dIdx].name}`,
        },
      ],
    };
    const updatedDriver: PartnerDriverRecord = {
      ...store.partner_drivers[dIdx],
      total_earnings: (store.partner_drivers[dIdx].total_earnings || 0) + earned,
      updated_at: nowIso,
    };

    store.bookings[bIdx] = updatedBooking;
    store.partner_drivers[dIdx] = updatedDriver;
    writeStore(store);

    res.json({
      order: {
        id: updatedBooking.tracking_id || updatedBooking.id,
        booking_id: updatedBooking.id,
        customer: updatedBooking.sender_name,
        phone: normalizeLast10Digits(updatedBooking.phone) || updatedBooking.phone,
        pickup: updatedBooking.pickup_location,
        drop: updatedBooking.drop_location,
        distance: estimatedDistance,
        item: updatedBooking.item_category,
        status: 'completed',
        assigned_phone: phoneDigits,
        fare: earned,
        source: 'booking',
      },
      driver: serializePartnerDriver(updatedDriver),
      credited: earned,
    });
  });

  // Protected Admin: List Delivery Partner Drivers
  app.get('/api/admin/partner-drivers', requireAdmin, (_req: AuthenticatedRequest, res: Response) => {
    const store = readStore();
    res.json(store.partner_drivers.map(serializePartnerDriver));
  });

  // Protected Admin: Approve / Reject Delivery Partner Driver
  app.patch('/api/admin/partner-drivers/:id', requireAdmin, (req: AuthenticatedRequest, res: Response) => {
    const driverId = sanitizeText(req.params.id, 64);
    const status = sanitizeText((req.body ?? {}).status, 32) as PartnerDriverStatus;
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      res.status(400).json({detail: 'Invalid partner status.'});
      return;
    }

    const store = readStore();
    const index = store.partner_drivers.findIndex((d) => d.id === driverId);
    if (index === -1) {
      res.status(404).json({detail: 'Delivery partner not found.'});
      return;
    }

    store.partner_drivers[index] = {
      ...store.partner_drivers[index],
      status,
      updated_at: new Date().toISOString(),
    };
    writeStore(store);
    res.json(serializePartnerDriver(store.partner_drivers[index]));
  });

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const hmrDisabled = process.env.DISABLE_HMR === 'true';

    if (hmrDisabled) {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript');
        res.setHeader('Cache-Control', 'no-cache');
        res.send(`const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
let lastInsertedStyle;
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    if (!lastInsertedStyle) {
      document.head.appendChild(style);
      setTimeout(() => { lastInsertedStyle = undefined; }, 0);
    } else {
      lastInsertedStyle.insertAdjacentElement('afterend', style);
    }
    lastInsertedStyle = style;
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
  sheetsMap.set(id, style);
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id="' + CSS.escape(id) + '"]').forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    invalidate() {},
    decline() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const parsed = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (parsed.search ? '&' + parsed.search.slice(1) : '') + (parsed.hash || '');
}
const BaseHTMLElement = typeof HTMLElement !== 'undefined' ? HTMLElement : Object;
export class ErrorOverlay extends BaseHTMLElement {}
`);
      });
    }

    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: hmrDisabled ? false : {server: httpServer},
        ws: hmrDisabled ? false : {server: httpServer},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`S Spot Courier server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
