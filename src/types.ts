export type Lang = 'te' | 'en';

export type ViewMode =
  | 'customer'
  | 'technicians'
  | 'my-bookings'
  | 'profile'
  | 'partner'
  | 'admin'
  | 'login';

export type CourierMode = 'SpotDelivery' | 'Courier' | 'SameDayDelivery';

export type BookingStatus =
  | 'pending'
  | 'searching_rider'
  | 'accepted'
  | 'picked_up'
  | 'delivered'
  | 'completed'
  | 'cancelled';

export interface Coord {
  lat: number;
  lng: number;
}

export interface RouteSummary {
  distanceKm: number;
  durationMin: number | null;
  coords: [number, number][];
}

export interface ServiceItem {
  id: string;
  te: string;
  en: string;
  descTe: string;
  descEn: string;
  etaTe: string;
  etaEn: string;
  type: 'courier' | 'service';
}

export interface SavedAddress {
  id: string;
  label: string;
  locality: string;
  fullAddress: string;
}

export interface UserProfile {
  name: string;
  phone: string;
  email: string;
  defaultLocality: string;
}

export interface Booking {
  id: number;
  docId?: string;
  bookingId?: string;
  trackingId?: string;
  orderNumber: number;
  ownerUid?: string;
  serviceId: string;
  serviceTe: string;
  serviceEn: string;
  customer: string;
  customerName?: string;
  phone: string;
  customerPhone?: string;
  address: string;
  pickup?: string;
  drop?: string;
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
  fare?: number;
  timeSlot: string;
  notes?: string;
  type: 'courier' | 'service';
  status: BookingStatus;
  createdAtLabel: string;
  createdAtMs: number;
  updatedAtMs?: number;
  acceptedByUid?: string;
  acceptedByPartnerId?: string;
  acceptedByName?: string;
  acceptedByPhone?: string;
  acceptedByBikeNumber?: string;
  rating?: number;
  ratingTags?: string[];
  ratingComment?: string;
  ratedAtMs?: number;
  bookingEpoch?: number;
}

export interface PartnerProfile {
  docId?: string;
  uid: string;
  partnerId: string;
  name: string;
  phone: string;
  area: string;
  bikeNumber: string;
  passwordHash: string;
  status: 'pending' | 'approved' | 'rejected';
  isOnline?: boolean;
  lat?: number;
  lng?: number;
  lastLocationAt?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CourierDispatch {
  docId: string;
  orderNumber: number;
  bookingId: string;
  trackingId?: string;
  ownerUid: string;
  customerName?: string;
  customerPhone?: string;
  pickup?: string;
  drop?: string;
  pickupLocality: string;
  dropLocality: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  pickupOtp?: string;
  courierMode: CourierMode;
  distanceKm: number;
  estimatedAmount: number;
  fare?: number;
  itemSummary?: string;
  status: BookingStatus;
  createdAtLabel: string;
  acceptedByUid?: string;
  acceptedByPartnerId?: string;
  acceptedByName?: string;
  acceptedByPhone?: string;
  acceptedByBikeNumber?: string;
  createdAtMs: number;
  bookingEpoch?: number;
}

export interface CustomerRecord {
  docId: string;
  uid: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  pickupAddress: string;
  lat?: number;
  lng?: number;
  source: 'app_open' | 'gps' | 'login' | 'profile' | 'booking';
  createdAtLabel: string;
  lastActiveMs: number;
  createdAtMs: number;
}
