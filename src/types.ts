export type Lang = 'te' | 'en';

export type ViewMode =
  | 'customer'
  | 'technicians'
  | 'tech-register'
  | 'my-bookings'
  | 'profile'
  | 'partner'
  | 'admin'
  | 'login';

export type CourierMode = 'SpotDelivery' | 'Courier' | 'SameDayDelivery';

export type BookingStatus =
  | 'pending'
  | 'available'
  | 'searching_rider'
  | 'accepted'
  | 'picked_up'
  | 'out_for_delivery'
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
  originalAmount?: number;
  coinsRedeemed?: number;
  coinDiscountInr?: number;
  fare?: number;
  timeSlot: string;
  notes?: string;
  type: 'courier' | 'service';
  status: BookingStatus;
  cancelledBy?: 'customer' | 'rider' | 'admin';
  cancellationReason?: string;
  createdAtLabel: string;
  createdAtMs: number;
  updatedAtMs?: number;
  acceptedByUid?: string;
  acceptedByPartnerId?: string;
  acceptedByName?: string;
  acceptedByPhone?: string;
  acceptedByBikeNumber?: string;
  acceptedBySelfieUrl?: string;
  acceptedByVehicleLabel?: string;
  rating?: number;
  ratingTags?: string[];
  ratingComment?: string;
  ratedAtMs?: number;
  bookingEpoch?: number;
  serviceType?: string;
  goodsCategory?: string;
  loadSize?: AutoDeliveryLoadSize;
  truckSize?: BigTruckSize;
  helperNeeded?: boolean;
  scheduleMode?: AutoDeliveryScheduleMode;
  scheduledAt?: string;
  senderName?: string;
  senderPhone?: string;
  senderEmail?: string;
  pickupAddress?: string;
  receiverName?: string;
  receiverPhone?: string;
  dropAddress?: string;
  isSelfBooking?: boolean;
  fareBreakdown?: AutoDeliveryFareBreakdown;
  vehicleCategory?: CargoVehicleCategory;
  pickupCoords?: Coord;
  dropCoords?: Coord;
  assignedCaptainId?: string | null;
}

export type BookingVehicleCategory =
  | 'delivery_courier'
  | 'auto_trolley'
  | 'big_truck'
  | 'technician';

export type CargoVehicleCategory = BookingVehicleCategory;
export type BigTruckSize = '10-16 ft' | '16-20 ft';
export type AutoDeliveryLoadSize = 'small' | 'medium' | 'full';
export type AutoDeliveryScheduleMode = 'now' | 'scheduled';

export interface AutoDeliveryFareBreakdown {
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
}

export type DualTestRoleFilter = 'all' | 'partner' | 'technician';

export type VehicleDocKey = 'rc' | 'permit' | 'insurance' | 'fitness';

export type VehicleDocApprovalStatus = 'Pending' | 'Approved' | 'Rejected';

export type VehicleDocsStatusMap = Partial<Record<VehicleDocKey, VehicleDocApprovalStatus>>;

export interface PartnerProfile {
  docId?: string;
  driverDocId?: string;
  driverId?: string;
  registerDate?: string;
  uid: string;
  partnerId: string;
  role?: 'partner' | 'technician';
  captainType?: BookingVehicleCategory;
  isDualRoleTest?: boolean;
  name: string;
  email?: string;
  phone: string;
  mobile?: string;
  whatsappNumber?: string;
  area: string;
  bikeNumber: string;
  serviceScope?: string;
  vehicleCategory?: 'auto_trolley' | 'big_truck' | 'delivery_courier' | 'technician' | string;
  vehicleType?: string;
  selectedVehicles?: string[];
  vehicleModelId?: string;
  vehicleModelLabel?: string;
  vehicleModelLabelTe?: string;
  truckSize?: BigTruckSize;
  specialty?: string;
  specialtyTe?: string;
  serviceId?: string;
  houseAddress?: string;
  aadhaarDoc?: string;
  aadhaarBackDoc?: string;
  licenseDoc?: string;
  licenseBackDoc?: string;
  rcDoc?: string;
  insuranceDoc?: string;
  fitnessDoc?: string;
  vehiclePhotoDoc?: string;
  selfiePhotoDoc?: string;
  selfieUrl?: string;
  aadhaarDocType?: 'image' | 'pdf';
  aadhaarBackDocType?: 'image' | 'pdf';
  licenseDocType?: 'image' | 'pdf';
  licenseBackDocType?: 'image' | 'pdf';
  rcDocType?: 'image' | 'pdf';
  insuranceDocType?: 'image' | 'pdf';
  fitnessDocType?: 'image' | 'pdf';
  vehiclePhotoDocType?: 'image';
  selfiePhotoDocType?: 'image';
  vehicleDocsStatus?: VehicleDocsStatusMap;
  rejectionReason?: string;
  passwordHash: string;
  status: 'pending' | 'approved' | 'rejected';
  approvalStatus?: 'pending' | 'approved' | 'rejected' | string;
  approved?: boolean;
  verified?: boolean;
  kycStatus?: 'pending_offline' | 'verified' | 'rejected' | string;
  kycMode?: 'offline' | 'online' | string;
  isApproved?: boolean;
  isOnline?: boolean;
  approvedAtMs?: number;
  subscriptionActive?: boolean;
  subscriptionExpiresAt?: number | string | null;
  rechargeStatus?: 'pending_recharge' | 'active' | 'expired' | string;
  rechargePlan?: string;
  rechargePaidAtMs?: number;
  rechargeExpiry?: number | string | null;
  planId?: string;
  upiTxnRef?: string;
  lat?: number;
  lng?: number;
  lastLocationAt?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type ServiceCaptainType =
  | 'Auto Trolley Captain'
  | 'Big Truck Captain'
  | 'Technician Captain'
  | 'Delivery Boy Captain'
  | 'Courier Captain'
  | 'Courier & Delivery Captain'
  | 'Auto Captain'
  | 'Bike Ride Captain'
  | 'Delivery Captain';

export interface ServiceCaptain {
  docId?: string;
  uid: string;
  captainId: string;
  name: string;
  phone: string;
  mobile?: string;
  whatsappNumber?: string;
  address?: string;
  serviceType: ServiceCaptainType;
  vehicleNo: string;
  status: 'pending' | 'approved' | 'rejected';
  approvalStatus?: 'pending' | 'approved' | 'rejected' | string;
  isApproved?: boolean;
  approved?: boolean;
  verified?: boolean;
  isOnline: boolean;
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
  bookingType?: 'courier' | 'service';
  serviceId?: string;
  serviceEn?: string;
  serviceTe?: string;
  timeSlot?: string;
  address?: string;
  customerName?: string;
  customerPhone?: string;
  senderName?: string;
  senderPhone?: string;
  senderEmail?: string;
  pickupAddress?: string;
  receiverName?: string;
  receiverPhone?: string;
  dropAddress?: string;
  isSelfBooking?: boolean;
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
  truckSize?: BigTruckSize;
  status: BookingStatus;
  cancelledBy?: 'customer' | 'rider' | 'admin';
  cancellationReason?: string;
  createdAtLabel: string;
  acceptedByUid?: string;
  acceptedByPartnerId?: string;
  acceptedByName?: string;
  acceptedByPhone?: string;
  acceptedByBikeNumber?: string;
  acceptedBySelfieUrl?: string;
  createdAtMs: number;
  bookingEpoch?: number;
  vehicleCategory?: CargoVehicleCategory;
  pickupCoords?: Coord;
  dropCoords?: Coord;
  assignedCaptainId?: string | null;
}

export interface CustomerRecord {
  docId: string;
  uid: string;
  customerId?: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  pickupAddress: string;
  lat?: number;
  lng?: number;
  source: 'app_open' | 'gps' | 'login' | 'profile' | 'booking';
  role?: 'customer' | 'admin';
  status?: string;
  coins?: number;
  referralCode?: string;
  createdAtLabel: string;
  lastActiveMs: number;
  createdAtMs: number;
}
