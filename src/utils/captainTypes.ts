export type CaptainTypeId =
  | 'auto_trolley'
  | 'big_truck'
  | 'auto'
  | 'technician'
  | 'delivery_bike';

export interface CaptainTypeOption {
  id: CaptainTypeId;
  labelEn: string;
  labelTe: string;
  badgeEn: string;
  badgeTe: string;
  vehicleCategory: 'trolley' | 'truck' | 'auto' | 'technician' | 'bike';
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
    id: 'auto',
    labelEn: 'Auto Captain',
    labelTe: 'ఆటో కెప్టెన్',
    badgeEn: 'Auto',
    badgeTe: 'ఆటో',
    vehicleCategory: 'auto',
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
    badgeEn: 'Delivery Bike',
    badgeTe: 'డెలివరీ బైక్',
    vehicleCategory: 'bike',
    requiresVehicleDocs: true,
  },
];

export function resolveCaptainType(
  rawType?: string,
  quickSignInSource?: string
): CaptainTypeOption {
  const normalized = `${rawType || ''} ${quickSignInSource || ''}`.toLowerCase();
  if (normalized.includes('trolley')) return CAPTAIN_TYPE_OPTIONS[0];
  if (normalized.includes('truck')) return CAPTAIN_TYPE_OPTIONS[1];
  if (normalized.includes('tech')) return CAPTAIN_TYPE_OPTIONS[3];
  if (normalized.includes('auto')) return CAPTAIN_TYPE_OPTIONS[2];
  if (normalized.includes('bike') || normalized.includes('delivery')) {
    return CAPTAIN_TYPE_OPTIONS[4];
  }
  return CAPTAIN_TYPE_OPTIONS[0];
}
