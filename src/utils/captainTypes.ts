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


