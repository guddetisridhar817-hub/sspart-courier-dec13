export type Lang = 'te' | 'en';

export type ViewMode =
  | 'customer'
  | 'technicians'
  | 'tech-register'
  | 'my-bookings'
  | 'coins'
  | 'referrals'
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
  rating?: number;
  ratingTags?: string[];
  ratingComment?: string;
  ratedAtMs?: number;
  bookingEpoch?: number;
  serviceType?: string;
  goodsCategory?: string;
  loadSize?: AutoDeliveryLoadSize;
  helperNeeded?: boolean;
  scheduleMode?: AutoDeliveryScheduleMode;
  scheduledAt?: string;
  senderPhone?: string;
  receiverPhone?: string;
  fareBreakdown?: AutoDeliveryFareBreakdown;
}

export type AutoDeliveryLoadSize = 'small' | 'medium' | 'full';
export type AutoDeliveryScheduleMode = 'now' | 'scheduled';

export interface AutoDeliveryFareBreakdown {
  baseFare: number;
  includedKm: number;
  distanceKm: number;
  extraKm: number;
  perKmRate: number;
  distanceCharge: number;
  loadSurcharge: number;
  helperCharge: number;
  totalFare: number;
  isEstimatedDistance: boolean;
}

export type DualTestRoleFilter = 'all' | 'partner' | 'technician';

export interface PartnerProfile {
  docId?: string;
  uid: string;
  partnerId: string;
  role?: 'partner' | 'technician';
  isDualRoleTest?: boolean;
  name: string;
  phone: string;
  area: string;
  bikeNumber: string;
  specialty?: string;
  specialtyTe?: string;
  serviceId?: string;
  houseAddress?: string;
  aadhaarDoc?: string;
  licenseDoc?: string;
  rcDoc?: string;
  insuranceDoc?: string;
  fitnessDoc?: string;
  vehiclePhotoDoc?: string;
  selfiePhotoDoc?: string;
  aadhaarDocType?: 'image' | 'pdf';
  licenseDocType?: 'image' | 'pdf';
  rcDocType?: 'image' | 'pdf';
  insuranceDocType?: 'image' | 'pdf';
  fitnessDocType?: 'image' | 'pdf';
  vehiclePhotoDocType?: 'image';
  selfiePhotoDocType?: 'image';
  rejectionReason?: string;
  passwordHash: string;
  status: 'pending' | 'approved' | 'rejected';
  isOnline?: boolean;
  lat?: number;
  lng?: number;
  lastLocationAt?: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export type ServiceCaptainType =
  | 'Bike Ride Captain'
  | 'Delivery Captain'
  | 'Technician Captain';

export interface ServiceCaptain {
  docId?: string;
  uid: string;
  captainId: string;
  name: string;
  phone: string;
  serviceType: ServiceCaptainType;
  vehicleNo: string;
  status: 'pending' | 'approved' | 'rejected';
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
  cancelledBy?: 'customer' | 'rider' | 'admin';
  cancellationReason?: string;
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

export interface CoinSettings {
  welcomeBonusCoins: number;
  referralRegCoins: number;
  firstDeliveryCoins: number;
  conversionCoins: number;
  conversionDiscountInr: number;
  referralEnabled: boolean;
  updatedAt: string;
}

export interface CoinCustomerSummary {
  id: string;
  phone: string;
  name: string;
  referralCode: string;
  referredByCode: string | null;
  welcomeBonusCredited: boolean;
  firstDeliveryCompleted: boolean;
  createdAt: string;
}

export interface CoinWalletStats {
  balance: number;
  totalEarned: number;
  totalRedeemed: number;
  redeemableDiscountInr: number;
  conversionCoins: number;
  conversionDiscountInr: number;
}

export type CoinTransactionType =
  | 'welcome_bonus'
  | 'referral_registration'
  | 'referral_first_delivery'
  | 'redemption'
  | 'redemption_refund'
  | 'admin_credit'
  | 'admin_debit';

export interface CoinTransaction {
  id: string;
  customerId: string;
  phone: string;
  type: CoinTransactionType;
  amount: number;
  balanceAfter: number;
  description: string;
  descriptionTe: string;
  referenceId?: string;
  createdBy?: string;
  createdAt: string;
}

export type ReferralProgressStatus = 'invited' | 'registered' | 'completed_first_delivery';

export interface ReferralItem {
  id: string;
  referredName: string;
  referredPhoneMasked: string;
  referralCode: string;
  status: ReferralProgressStatus;
  registrationRewardCoins: number;
  registrationRewardCredited: boolean;
  deliveryRewardCoins: number;
  deliveryRewardCredited: boolean;
  createdAt: string;
  registeredAt?: string;
  firstDeliveryAt?: string;
}

export type CoinNotificationEventType =
  | 'welcome_bonus'
  | 'referral_registration'
  | 'referral_first_delivery'
  | 'redemption'
  | 'admin_adjustment';

export interface CoinNotification {
  id: string;
  customerId: string;
  eventType: CoinNotificationEventType;
  title: string;
  message: string;
  messageTe: string;
  coinsDelta: number;
  read: boolean;
  createdAt: string;
}

export interface CoinPopupPayload {
  id?: string;
  eventType: CoinNotificationEventType;
  title: string;
  message: string;
  messageTe: string;
  coinsDelta: number;
}

export interface CustomerCoinsDashboard {
  customer: CoinCustomerSummary;
  settings: CoinSettings;
  wallet: CoinWalletStats;
  transactions: CoinTransaction[];
  referrals: ReferralItem[];
  pendingRewardsCount: number;
  notifications: CoinNotification[];
  unreadCount: number;
}

export interface AdminCoinCustomerAccount {
  id: string;
  phone: string;
  name: string;
  referralCode: string;
  referredByCustomerId: string | null;
  referredByCode: string | null;
  walletBalance: number;
  totalEarned: number;
  totalRedeemed: number;
  welcomeBonusCredited: boolean;
  firstDeliveryCompleted: boolean;
  firstDeliveryRewardCredited: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export interface AdminCoinsOverview {
  settings: CoinSettings;
  totals: {
    totalCustomers: number;
    totalCoinsIssued: number;
    totalCoinsRedeemed: number;
    totalActiveBalance: number;
    pendingReferrals: number;
    completedReferrals: number;
  };
  customers: AdminCoinCustomerAccount[];
  referrals: (ReferralItem & {
    referrerCustomerId: string;
    referrerPhone: string;
    referrerName: string;
  })[];
  recentTransactions: CoinTransaction[];
}
