import {useState} from 'react';
import type {PartnerProfile} from '../types';
import {AUTO_TROLLEY_MODELS, BIG_TRUCK_MODELS} from '../utils/captainTypes';

export const DEFAULT_TROLLEY_IMAGE_PATH = '/images/default-trolley.svg';

/**
 * Formats the driver's selected Vehicle Category / Models / Truck Size into a
 * clear human-readable label for customer booking cards without touching matching logic.
 */
export function formatDriverVehicleSummary(partner?: Partial<PartnerProfile> | null): string {
  if (!partner) return '';
  const allModels = [...AUTO_TROLLEY_MODELS, ...BIG_TRUCK_MODELS];
  const catLabel =
    partner.vehicleCategory === 'big_truck'
      ? 'Truck'
      : partner.vehicleCategory === 'auto_trolley'
        ? 'Auto Trolley / Goods Auto'
        : partner.serviceScope === 'big_truck' || partner.serviceScope === 'truck'
          ? 'Truck'
          : partner.serviceScope === 'auto_trolley'
            ? 'Auto Trolley / Goods Auto'
            : partner.specialty || '';

  const modelNames =
    Array.isArray(partner.selectedVehicles) && partner.selectedVehicles.length > 0
      ? partner.selectedVehicles
          .map((id) => {
            const match = allModels.find((m) => m.id === id);
            return match ? match.labelEn : id;
          })
          .filter(Boolean)
      : partner.vehicleType || partner.vehicleModelLabel
        ? [String(partner.vehicleType || partner.vehicleModelLabel)]
        : [];

  const uniqueModels = Array.from(new Set(modelNames.map((m) => m.trim()).filter(Boolean)));
  const sizePart = partner.truckSize ? `${partner.truckSize}` : '';

  const parts: string[] = [];
  if (catLabel) parts.push(catLabel);
  if (uniqueModels.length > 0) {
    const joined = uniqueModels.join(', ');
    if (joined.toLowerCase() !== catLabel.toLowerCase()) {
      parts.push(joined);
    }
  }
  if (sizePart) parts.push(sizePart);
  return parts.join(' · ');
}

interface DefaultTrolleyVehicleCardProps {
  vehicleLabel?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Renders the static default Auto Trolley / Goods Vehicle illustration from
 * /images/default-trolley.svg (with an inline SVG fallback) alongside the
 * driver's selected Vehicle Name / Type. Makes zero Firebase Storage calls.
 */
export function DefaultTrolleyVehicleCard({
  vehicleLabel,
  compact = false,
  className = '',
}: DefaultTrolleyVehicleCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const label = (vehicleLabel || '').trim() || 'Auto Trolley / Goods Auto';

  return (
    <div
      className={`inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-white/95 ${
        compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
      } max-w-full min-w-0 ${className}`}
    >
      {!imgFailed ? (
        <img
          src={DEFAULT_TROLLEY_IMAGE_PATH}
          alt={label}
          onError={() => setImgFailed(true)}
          className={`${
            compact ? 'w-11 h-7' : 'w-14 h-9'
          } rounded-lg object-contain bg-emerald-50 border border-emerald-100 shrink-0`}
        />
      ) : (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 120 76"
          fill="none"
          aria-hidden="true"
          className={`${
            compact ? 'w-11 h-7' : 'w-14 h-9'
          } rounded-lg bg-emerald-50 border border-emerald-100 shrink-0`}
        >
          <rect x="14" y="21" width="54" height="30" rx="4" fill="#F59E0B" stroke="#B45309" strokeWidth="2" />
          <rect x="12" y="49" width="90" height="5.5" rx="2.75" fill="#1E293B" />
          <path d="M68 23C68 20.8 69.8 19 72 19H87.5C90.2 19 92.6 20.6 93.7 23.1L101 39.5V50H68V23Z" fill="#059669" />
          <path d="M74 24H86.5C87.9 24 89.1 24.8 89.7 26.1L93.8 35.5H74V24Z" fill="#BAE6FD" />
          <circle cx="32" cy="57" r="9.5" fill="#0F172A" />
          <circle cx="32" cy="57" r="4.5" fill="#E2E8F0" />
          <circle cx="88" cy="57" r="9.5" fill="#0F172A" />
          <circle cx="88" cy="57" r="4.5" fill="#E2E8F0" />
        </svg>
      )}
      <span
        className={`${
          compact ? 'text-[10.5px]' : 'text-[11px]'
        } font-extrabold text-slate-800 leading-tight truncate`}
      >
        {label}
      </span>
    </div>
  );
}
