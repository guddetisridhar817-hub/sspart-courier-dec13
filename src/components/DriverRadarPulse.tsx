import {Bike, CheckCircle2, Package, Radio, Truck} from 'lucide-react';
import type {BookingStatus, Lang} from '../types';
import {DefaultTrolleyVehicleCard} from './DefaultTrolleyBadge';
import {DriverSelfieAvatar} from './DriverSelfieAvatar';

interface DriverRadarPulseProps {
  lang: Lang;
  status?: BookingStatus;
  vehicleKind?: 'auto_trolley' | 'big_truck' | 'parcel' | 'bike';
  acceptedByName?: string;
  acceptedByPartnerId?: string;
  acceptedByPhone?: string;
  acceptedByBikeNumber?: string;
  acceptedBySelfieUrl?: string;
  acceptedByVehicleLabel?: string;
  compact?: boolean;
}

export function DriverRadarPulse({
  lang,
  status = 'pending',
  vehicleKind = 'auto_trolley',
  acceptedByName,
  acceptedByPartnerId,
  acceptedByPhone,
  acceptedByBikeNumber,
  acceptedBySelfieUrl,
  acceptedByVehicleLabel,
  compact = false,
}: DriverRadarPulseProps) {
  const isAccepted =
    status === 'accepted' ||
    status === 'picked_up' ||
    status === 'out_for_delivery' ||
    status === 'delivered' ||
    status === 'completed';

  const renderVehicleIcon = (className: string) => {
    if (vehicleKind === 'parcel') return <Package className={className} strokeWidth={2.3} />;
    if (vehicleKind === 'bike') return <Bike className={className} strokeWidth={2.3} />;
    return <Truck className={className} strokeWidth={2.3} />;
  };

  if (isAccepted) {
    const resolvedVehicleLabel =
      (acceptedByVehicleLabel || '').trim() ||
      (vehicleKind === 'big_truck'
        ? 'Truck'
        : vehicleKind === 'bike'
          ? 'Bike Ride'
          : vehicleKind === 'parcel'
            ? 'Parcel / Goods Auto'
            : 'Auto Trolley / Goods Auto');
    return (
      <div
        role="status"
        className={`w-full rounded-2xl bg-emerald-50 border-2 border-emerald-300 text-emerald-950 space-y-2.5 ${
          compact ? 'p-3' : 'p-4'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <DriverSelfieAvatar
            src={acceptedBySelfieUrl}
            name={acceptedByName}
            alt={acceptedByName || 'Driver'}
            className="w-12 h-12 rounded-full object-cover border-2 border-emerald-500 bg-white shrink-0 shadow-sm"
            fallbackClassName="w-11 h-11 rounded-full bg-emerald-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0 shadow-sm"
            fallbackIcon={<CheckCircle2 className="w-6 h-6" strokeWidth={2.4} />}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold text-emerald-950 leading-tight">
              {lang === 'te' ? 'కెప్టెన్ అంగీకరించారు!' : 'Captain Accepted!'}
            </p>
            <p className="text-xs font-semibold text-emerald-800 mt-0.5 truncate">
              {acceptedByName
                ? `${acceptedByName}${acceptedByPartnerId ? ` · ${acceptedByPartnerId}` : ''}`
                : lang === 'te'
                  ? 'డ్రైవర్ మీ పికప్ లొకేషన్‌కు బయలుదేరుతున్నారు.'
                  : 'Your captain is assigned and heading to pickup.'}
            </p>
            {(acceptedByBikeNumber || acceptedByPhone) && (
              <p className="text-[11px] font-mono font-bold text-emerald-700 mt-0.5 truncate">
                {[acceptedByBikeNumber, acceptedByPhone].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        </div>
        <DefaultTrolleyVehicleCard
          vehicleLabel={resolvedVehicleLabel}
          compact={compact}
          className="w-full"
        />
      </div>
    );
  }

  return (
    <div
      role="status"
      className={`w-full rounded-2xl bg-gradient-to-br from-amber-50 via-orange-50/70 to-emerald-50 border border-amber-300/80 text-center overflow-hidden ${
        compact ? 'px-3.5 py-3' : 'px-4 py-5'
      }`}
    >
      <div className="flex flex-col items-center justify-center gap-2.5">
        <div
          className={`relative flex items-center justify-center ${
            compact ? 'w-16 h-16' : 'w-24 h-24'
          }`}
        >
          <span
            aria-hidden="true"
            className="radar-ring absolute inset-0 m-auto w-12 h-12 rounded-full border-2 border-emerald-500/80 bg-emerald-400/15"
          />
          <span
            aria-hidden="true"
            className="radar-ring-delay-1 absolute inset-0 m-auto w-12 h-12 rounded-full border-2 border-amber-500/80 bg-amber-400/15"
          />
          <span
            aria-hidden="true"
            className="radar-ring-delay-2 absolute inset-0 m-auto w-12 h-12 rounded-full border-2 border-emerald-600/70 bg-emerald-500/10"
          />
          <div
            className={`relative z-10 rounded-full bg-gradient-to-br from-emerald-600 to-emerald-700 text-white border-2 border-white shadow-[0_8px_20px_-6px_rgba(5,150,105,0.65)] flex items-center justify-center ${
              compact ? 'w-10 h-10' : 'w-12 h-12'
            }`}
          >
            {renderVehicleIcon(compact ? 'w-5 h-5 text-[#FDE047]' : 'w-6 h-6 text-[#FDE047]')}
          </div>
        </div>

        <div className="space-y-1 max-w-sm">
          <div className="inline-flex items-center justify-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-emerald-800">
            <Radio className="w-3.5 h-3.5 text-emerald-600 animate-pulse shrink-0" />
            <span>
              {lang === 'te' ? 'లైవ్ రేడియేషన్ డిస్పాచ్ (1 – 12 km)' : 'Live Radar Dispatch (1 – 12 km)'}
            </span>
          </div>
          <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
            {lang === 'te'
              ? 'దగ్గరలో ఉన్న డ్రైవర్లకు బుకింగ్ పంపుతున్నాము... (1 km – 12 km)'
              : 'Searching nearby matching captains (1–12 km)...'}
          </p>
        </div>
      </div>
    </div>
  );
}
