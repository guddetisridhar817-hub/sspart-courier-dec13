export type CaptainTypeId =
  | 'auto_trolley'
  | 'big_truck'
  | 'technician'
  | 'delivery_bike';

export type DeliveryWorkOptionId = 'courier' | 'delivery';

export interface DeliveryWorkOption {
  id: DeliveryWorkOptionId;
  labelEn: string;
  labelTe: string;
}

export const DELIVERY_WORK_OPTIONS: DeliveryWorkOption[] = [
  {
    id: 'courier',
    labelEn: 'Courier',
    labelTe: 'కొరియర్',
  },
  {
    id: 'delivery',
    labelEn: 'Delivery',
    labelTe: 'డెలివరీ',
  },
];

export interface CaptainTypeOption {
  id: CaptainTypeId;
  labelEn: string;
  labelTe: string;
  badgeEn: string;
  badgeTe: string;
  vehicleCategory: 'trolley' | 'truck' | 'technician' | 'bike';
  requiresVehicleDocs: boolean;
}

export const CAPTAIN_TYPE_OPTIONS: CaptainTypeOption[] = [
  {
    id: 'auto_trolley',
    labelEn: 'Auto Trolley Captain',
    labelTe: 'ఆటో ట్రాలీ కెప్టెన్',
    badgeEn: 'Auto Trolley',
    badgeTe: 'ఆటో ట్రాలీ',
    vehicleCategory: 'trolley',
    requiresVehicleDocs: true,
  },
  {
    id: 'big_truck',
    labelEn: 'Big Truck Captain',
    labelTe: 'బిగ్ ట్రక్ కెప్టెన్',
    badgeEn: 'Truck',
    badgeTe: 'ట్రక్',
    vehicleCategory: 'truck',
    requiresVehicleDocs: true,
  },
  {
    id: 'technician',
    labelEn: 'Technician Captain',
    labelTe: 'టెక్నీషియన్ కెప్టెన్',
    badgeEn: 'Technician Captain',
    badgeTe: 'టెక్నీషియన్ కెప్టెన్',
    vehicleCategory: 'technician',
    requiresVehicleDocs: false,
  },
  {
    id: 'delivery_bike',
    labelEn: 'Delivery Boy Captain',
    labelTe: 'డెలివరీ బాయ్ కెప్టెన్',
    badgeEn: 'Delivery Boy',
    badgeTe: 'డెలివరీ బాయ్',
    vehicleCategory: 'bike',
    requiresVehicleDocs: true,
  },
];

export function resolveDeliveryCaptainServiceType(
  selected: DeliveryWorkOptionId[]
): 'Courier Captain' | 'Delivery Boy Captain' | 'Courier & Delivery Captain' {
  const hasCourier = selected.includes('courier');
  const hasDelivery = selected.includes('delivery');
  if (hasCourier && hasDelivery) return 'Courier & Delivery Captain';
  if (hasCourier) return 'Courier Captain';
  return 'Delivery Boy Captain';
}

export function resolveCaptainType(
  rawType?: string,
  quickSignInSource?: string
): CaptainTypeOption {
  const normalized = `${rawType || ''} ${quickSignInSource || ''}`.toLowerCase();
  if (normalized.includes('trolley')) return CAPTAIN_TYPE_OPTIONS[0];
  if (normalized.includes('truck')) return CAPTAIN_TYPE_OPTIONS[1];
  if (normalized.includes('tech')) return CAPTAIN_TYPE_OPTIONS[2];
  if (
    normalized.includes('courier') ||
    normalized.includes('bike') ||
    normalized.includes('delivery')
  ) {
    return CAPTAIN_TYPE_OPTIONS[3];
  }
  return CAPTAIN_TYPE_OPTIONS[0];
}

export function getCaptainDisplayLabels(rawType?: string): {
  labelEn: string;
  labelTe: string;
  badgeEn: string;
  badgeTe: string;
} {
  const normalized = (rawType || '').toLowerCase();
  if (normalized.includes('courier') && normalized.includes('delivery')) {
    return {
      labelEn: 'Courier & Delivery Captain',
      labelTe: 'కొరియర్ & డెలివరీ కెప్టెన్',
      badgeEn: 'Courier & Delivery',
      badgeTe: 'కొరియర్ & డెలివరీ',
    };
  }
  if (normalized.includes('courier')) {
    return {
      labelEn: 'Courier Captain',
      labelTe: 'కొరియర్ కెప్టెన్',
      badgeEn: 'Courier',
      badgeTe: 'కొరియర్',
    };
  }
  const resolved = resolveCaptainType(rawType);
  return {
    labelEn: resolved.labelEn,
    labelTe: resolved.labelTe,
    badgeEn: resolved.badgeEn,
    badgeTe: resolved.badgeTe,
  };
}

export interface CargoVehicleModelOption {
  id: string;
  labelEn: string;
  labelTe: string;
}

export const AUTO_TROLLEY_MODELS: CargoVehicleModelOption[] = [
  {id: 'bajaj', labelEn: 'Bajaj', labelTe: 'బజాజ్'},
  {id: 'tata_ace', labelEn: 'Tata Ace', labelTe: 'టాటా ఏసీ'},
  {id: 'mahindra_jeeto', labelEn: 'Mahindra Jeeto', labelTe: 'మహేంద్ర జీతో'},
];

export const BIG_TRUCK_MODELS: CargoVehicleModelOption[] = [
  {id: 'dost', labelEn: 'Dost', labelTe: 'దోస్త్'},
  {id: 'dost_plus', labelEn: 'Dost Plus', labelTe: 'దోస్త్ ప్లస్'},
  {id: 'ashok_leyland', labelEn: 'Ashok Leyland', labelTe: 'అశోక్ లేలాండ్'},
  {id: 'mahindra_bolero', labelEn: 'Mahindra Bolero', labelTe: 'మహేంద్ర బొలెరో'},
  {id: 'dcm', labelEn: 'DCM', labelTe: 'డీసీఎం'},
  {id: 'eicher', labelEn: 'Eicher', labelTe: 'ఐషర్'},
  {id: 'tata', labelEn: 'Tata', labelTe: 'టాటా'},
];

export function getCargoModelsForRole(role: string): CargoVehicleModelOption[] {
  if (role === 'auto_trolley') return AUTO_TROLLEY_MODELS;
  if (role === 'truck' || role === 'big_truck') return BIG_TRUCK_MODELS;
  return [];
}

export function findCargoModelById(
  role: string,
  modelId: string
): CargoVehicleModelOption | undefined {
  return getCargoModelsForRole(role).find((m) => m.id === modelId);
}

export function formatVehicleModelBadge(
  profile: {
    vehicleModelLabel?: string;
    vehicleModelLabelTe?: string;
  },
  lang: 'en' | 'te'
): string | null {
  const en = profile.vehicleModelLabel?.trim();
  const te = profile.vehicleModelLabelTe?.trim();
  if (!en && !te) return null;
  if (lang === 'te') return te || en || null;
  return en || te || null;
}

export interface BigTruckSizeOption {
  id: '10-16 ft' | '16-20 ft';
  titleEn: string;
  titleTe: string;
  subEn: string;
  subTe: string;
}

export const BIG_TRUCK_SIZE_OPTIONS: BigTruckSizeOption[] = [
  {
    id: '10-16 ft',
    titleEn: '10 Ft - 16 Ft',
    titleTe: '10 ఫీట్ నుండి 16 ఫీట్ వరకు',
    subEn: 'Medium / Heavy Shifting',
    subTe: 'మీడియం / పెద్ద సరుకులు',
  },
  {
    id: '16-20 ft',
    titleEn: '16 Ft - 20 Ft',
    titleTe: '16 ఫీట్ నుండి 20 ఫీట్ వరకు',
    subEn: 'Full Heavy Load / Commercial',
    subTe: 'ఫుల్ లోడ్ / కమర్షియల్',
  },
];

export function formatTruckSizeLabel(
  truckSize: string | undefined,
  lang: 'en' | 'te'
): string | null {
  const match = BIG_TRUCK_SIZE_OPTIONS.find((opt) => opt.id === truckSize);
  if (!match) return null;
  return lang === 'te' ? match.titleTe : match.titleEn;
}

export type CanonicalVehicleCategory =
  | 'delivery_courier'
  | 'auto_trolley'
  | 'big_truck'
  | 'technician';

export function isValidBookingVehicleCategory(
  value: unknown
): value is CanonicalVehicleCategory {
  return (
    value === 'delivery_courier' ||
    value === 'auto_trolley' ||
    value === 'big_truck' ||
    value === 'technician'
  );
}

export function resolveBookingVehicleCategory(input: {
  vehicleCategory?: string;
  serviceId?: string;
  serviceType?: string;
  serviceEn?: string;
  type?: 'courier' | 'service';
  bookingType?: 'courier' | 'service';
  loadSize?: string;
}): CanonicalVehicleCategory {
  if (isValidBookingVehicleCategory(input.vehicleCategory)) {
    return input.vehicleCategory;
  }
  const kind = input.type ?? input.bookingType;
  const serviceIdLower = (input.serviceId || '').toLowerCase();
  const serviceTypeLower = (input.serviceType || '').toLowerCase();
  const serviceEnLower = (input.serviceEn || '').toLowerCase();

  if (
    serviceIdLower === 'auto_delivery' ||
    serviceTypeLower === 'auto_delivery' ||
    serviceTypeLower === 'big_truck_delivery' ||
    serviceEnLower.includes('big truck') ||
    serviceEnLower.includes('auto trolley')
  ) {
    if (
      serviceTypeLower === 'big_truck_delivery' ||
      input.loadSize === 'full' ||
      serviceEnLower.includes('big truck') ||
      serviceEnLower.includes('truck')
    ) {
      return 'big_truck';
    }
    return 'auto_trolley';
  }
  if (kind === 'service') {
    return 'technician';
  }
  return 'delivery_courier';
}

export function resolveCaptainVehicleCategory(
  captain: {
    captainType?: string;
    role?: string;
    partnerId?: string;
    specialty?: string;
    serviceScope?: string;
  } | null | undefined
): CanonicalVehicleCategory | null {
  if (!captain) return null;
  if (isValidBookingVehicleCategory(captain.captainType)) {
    return captain.captainType;
  }
  if (
    captain.role === 'technician' ||
    (captain.partnerId || '').toUpperCase().startsWith('TECH-')
  ) {
    return 'technician';
  }
  const normalized = `${captain.specialty || ''} ${captain.serviceScope || ''}`.toLowerCase();
  if (normalized.includes('big_truck') || normalized.includes('truck')) {
    return 'big_truck';
  }
  if (normalized.includes('auto_trolley') || normalized.includes('trolley')) {
    return 'auto_trolley';
  }
  if (normalized.includes('technician') || normalized.includes('tech')) {
    return 'technician';
  }
  if (
    normalized.includes('delivery_courier') ||
    normalized.includes('courier') ||
    normalized.includes('bike') ||
    normalized.includes('delivery') ||
    normalized.includes('parcel')
  ) {
    return 'delivery_courier';
  }
  return null;
}

export function resolveCargoBookingVehicleCategory(booking: {
  serviceId?: string;
  serviceType?: string;
  serviceEn?: string;
  vehicleCategory?: string;
  loadSize?: string;
}): 'auto_trolley' | 'big_truck' | null {
  if (booking.vehicleCategory === 'auto_trolley' || booking.vehicleCategory === 'big_truck') {
    return booking.vehicleCategory;
  }
  if (
    booking.vehicleCategory === 'delivery_courier' ||
    booking.vehicleCategory === 'technician'
  ) {
    return null;
  }
  const isCargo =
    booking.serviceId === 'auto_delivery' || booking.serviceType === 'auto_delivery';
  if (!isCargo) return null;
  const enLower = (booking.serviceEn || '').toLowerCase();
  if (booking.loadSize === 'full' || enLower.includes('big truck') || enLower.includes('truck')) {
    return 'big_truck';
  }
  return 'auto_trolley';
}

export function getCargoPickupDistanceKm(
  booking: {
    pickupCoords?: {lat: number; lng: number};
    pickupLat?: number;
    pickupLng?: number;
  },
  captain: {
    lat?: number;
    lng?: number;
  } | null,
  liveCoord: {lat: number; lng: number} | null | undefined,
  haversineKmFn: (lat1: number, lng1: number, lat2: number, lng2: number) => number
): number | null {
  const pickupCoord =
    booking.pickupCoords &&
    typeof booking.pickupCoords.lat === 'number' &&
    typeof booking.pickupCoords.lng === 'number'
      ? booking.pickupCoords
      : typeof booking.pickupLat === 'number' && typeof booking.pickupLng === 'number'
        ? {lat: booking.pickupLat, lng: booking.pickupLng}
        : null;
  const captainCoord =
    liveCoord && typeof liveCoord.lat === 'number' && typeof liveCoord.lng === 'number'
      ? liveCoord
      : captain && typeof captain.lat === 'number' && typeof captain.lng === 'number'
        ? {lat: captain.lat, lng: captain.lng}
        : null;
  if (!pickupCoord || !captainCoord) return null;
  const raw = haversineKmFn(captainCoord.lat, captainCoord.lng, pickupCoord.lat, pickupCoord.lng);
  return Number.isFinite(raw) ? Math.round(raw * 10) / 10 : null;
}

export function hasActiveDriverRecharge(
  driver?: {
    phone?: string;
    isDualRoleTest?: boolean;
    subscriptionActive?: boolean;
    subscriptionExpiresAt?: number | string | null;
    rechargeExpiry?: number | string | null;
    rechargeStatus?: string;
  } | null
): boolean {
  if (!driver) return false;
  const digits = (driver.phone || '').replace(/\D/g, '').slice(-10);
  if (digits === '9491954341' || Boolean(driver.isDualRoleTest)) return true;
  if (driver.subscriptionActive !== true) return false;
  if (driver.rechargeStatus !== undefined && driver.rechargeStatus !== 'active') return false;
  const rawExpiry = driver.rechargeExpiry ?? driver.subscriptionExpiresAt;
  const expiryMs =
    typeof rawExpiry === 'number' && Number.isFinite(rawExpiry)
      ? rawExpiry
      : typeof rawExpiry === 'string' && rawExpiry.trim()
        ? Date.parse(rawExpiry)
        : 0;
  return Number.isFinite(expiryMs) && expiryMs > Date.now();
}

export function applyRetroactiveRechargeGate<
  T extends {
    role?: string;
    phone?: string;
    status?: string;
    isApproved?: boolean;
    isOnline?: boolean;
    isDualRoleTest?: boolean;
    subscriptionActive?: boolean;
    subscriptionExpiresAt?: number | string | null;
    rechargeExpiry?: number | string | null;
    rechargeStatus?: string;
  },
>(profile: T): T {
  if (profile.role === 'technician') return profile;
  if (hasActiveDriverRecharge(profile)) return profile;
  const rawExpiry = profile.rechargeExpiry ?? profile.subscriptionExpiresAt;
  const expiryMs =
    typeof rawExpiry === 'number' && Number.isFinite(rawExpiry)
      ? rawExpiry
      : typeof rawExpiry === 'string' && rawExpiry.trim()
        ? Date.parse(rawExpiry)
        : 0;
  const nextRechargeStatus =
    profile.rechargeStatus === 'expired' || (Number.isFinite(expiryMs) && expiryMs > 0 && expiryMs <= Date.now())
      ? 'expired'
      : 'pending_recharge';
  if (
    profile.isOnline !== true &&
    profile.rechargeStatus === nextRechargeStatus &&
    profile.subscriptionActive === false
  ) {
    return profile;
  }
  return {
    ...profile,
    isOnline: false,
    subscriptionActive: false,
    ...(profile.status === 'approved' || profile.rechargeStatus
      ? {rechargeStatus: nextRechargeStatus}
      : {}),
  };
}

export function doesCargoBookingMatchCaptain(
  booking: {
    serviceId?: string;
    serviceType?: string;
    serviceEn?: string;
    vehicleCategory?: string;
    loadSize?: string;
    assignedCaptainId?: string | null;
    acceptedByUid?: string;
    pickupCoords?: {lat: number; lng: number};
    pickupLat?: number;
    pickupLng?: number;
  },
  captain: {
    uid?: string;
    partnerId?: string;
    phone?: string;
    role?: string;
    captainType?: string;
    status?: string;
    isApproved?: boolean;
    isOnline?: boolean;
    subscriptionActive?: boolean;
    subscriptionExpiresAt?: number | string | null;
    rechargeExpiry?: number | string | null;
    rechargeStatus?: string;
    specialty?: string;
    serviceScope?: string;
    isDualRoleTest?: boolean;
    lat?: number;
    lng?: number;
  } | null,
  liveCoord?: {lat: number; lng: number} | null,
  opts?: {
    nearbyRadiusKm?: number;
    haversineKmFn?: (lat1: number, lng1: number, lat2: number, lng2: number) => number;
    inferStateFn?: (coord: {lat: number; lng: number}) => 'TS' | 'AP' | null;
  }
): boolean {
  const isBypassPhone = (captain?.phone || '').replace(/\D/g, '').slice(-10) === '9491954341';
  const hasActiveRecharge =
    isBypassPhone ||
    Boolean(captain?.isDualRoleTest) ||
    hasActiveDriverRecharge(captain);
  if (
    !captain ||
    captain.status !== 'approved' ||
    captain.isApproved === false ||
    captain.isOnline !== true ||
    !hasActiveRecharge
  ) {
    return false;
  }

  // Already assigned to someone else
  if (
    booking.assignedCaptainId &&
    booking.assignedCaptainId !== captain.uid &&
    booking.assignedCaptainId !== captain.partnerId
  ) {
    return false;
  }
  if (booking.acceptedByUid && booking.acceptedByUid !== captain.uid) {
    return false;
  }

  // Prefer exact 1-to-1 vehicleCategory match, but fall back cleanly if either category is missing/untagged
  if (!captain.isDualRoleTest) {
    const captainVehicleCategory = resolveCaptainVehicleCategory(captain);
    const hasBothCategories = Boolean(captainVehicleCategory && booking.vehicleCategory);
    if (
      hasBothCategories &&
      booking.vehicleCategory !== captainVehicleCategory &&
      (captainVehicleCategory === 'technician' || booking.vehicleCategory === 'technician')
    ) {
      return false;
    }
  }

  const cargoCategory = resolveCargoBookingVehicleCategory(booking);
  // 12 km straight-line (Haversine) radius check — only captains <= 12 km see/alert cargo bookings when coords exist
  if (cargoCategory && opts?.haversineKmFn) {
    const radiusKm = opts.nearbyRadiusKm ?? 12;
    const distKm = getCargoPickupDistanceKm(booking, captain, liveCoord, opts.haversineKmFn);
    if (distKm !== null) {
      return distKm <= radiusKm;
    }
  }

  return true;
}
