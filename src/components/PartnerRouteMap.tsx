import {useEffect, useMemo, useState} from 'react';
import {LocateFixed} from 'lucide-react';
import {buildDirectionsUrl} from '../constants';
import type {Coord, Lang} from '../types';

interface PartnerRouteMapProps {
  pickupCoord: Coord;
  dropCoord: Coord;
  pickupLabel: string;
  dropLabel: string;
  riderCoord?: Coord | null;
  dropLocked?: boolean;
  idleMode?: boolean;
  fullScreenOverlay?: boolean;
  mapHeightClass?: string;
  gpsLabel?: string;
  headerTitle?: string;
  embedZoom?: number;
  defaultQuery?: string;
  lang: Lang;
  mapKey: string;
}

export function PartnerRouteMap({
  pickupCoord,
  dropCoord,
  riderCoord,
  dropLocked = false,
  idleMode = false,
  fullScreenOverlay = false,
  mapHeightClass = 'h-[280px] sm:h-[320px]',
  gpsLabel,
  headerTitle,
  embedZoom = 14,
  defaultQuery = 'LB Nagar,Hyderabad',
  lang,
}: PartnerRouteMapProps) {
  const [recenterNonce, setRecenterNonce] = useState(0);
  const [manualCenter, setManualCenter] = useState<Coord | null>(null);

  useEffect(() => {
    setManualCenter(null);
  }, [riderCoord?.lat, riderCoord?.lng]);

  const isCoordValid = (c?: Coord | null): c is Coord =>
    Boolean(
      c &&
        typeof c.lat === 'number' &&
        typeof c.lng === 'number' &&
        Number.isFinite(c.lat) &&
        Number.isFinite(c.lng) &&
        (c.lat !== 0 || c.lng !== 0)
    );

  // Round coordinates to ~11m (4 decimals) so minor GPS jitter doesn't reload the iframe.
  const effectiveRider = isCoordValid(manualCenter) ? manualCenter : riderCoord;
  const roundedRider = isCoordValid(effectiveRider)
    ? `${effectiveRider.lat.toFixed(4)},${effectiveRider.lng.toFixed(4)}`
    : null;
  const roundedPickup = isCoordValid(pickupCoord)
    ? `${pickupCoord.lat.toFixed(4)},${pickupCoord.lng.toFixed(4)}`
    : null;
  const roundedDrop = isCoordValid(dropCoord)
    ? `${dropCoord.lat.toFixed(4)},${dropCoord.lng.toFixed(4)}`
    : null;

  const iframeSrc = useMemo(() => {
    const query =
      recenterNonce > 0 && roundedRider
        ? roundedRider
        : idleMode
          ? roundedRider || defaultQuery
          : dropLocked
            ? roundedPickup || roundedRider || defaultQuery
            : roundedDrop || roundedPickup || roundedRider || defaultQuery;

    return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=${embedZoom}&ie=UTF8&iwloc=&output=embed`;
  }, [recenterNonce, idleMode, dropLocked, roundedRider, roundedPickup, roundedDrop, defaultQuery, embedZoom]);

  const handleCenterOnMe = () => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const next = {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          };
          setManualCenter(next);
          setRecenterNonce((n) => n + 1);
          window.dispatchEvent(new CustomEvent('sspart-captain-gps', {detail: next}));
        },
        () => {
          setManualCenter(null);
          setRecenterNonce((n) => n + 1);
        },
        {enableHighAccuracy: true, maximumAge: 2000, timeout: 10000}
      );
    } else {
      setManualCenter(null);
      setRecenterNonce((n) => n + 1);
    }
  };

  const badgeText =
    gpsLabel ||
    (roundedRider
      ? `${lang === 'te' ? 'లైవ్ GPS' : 'Live GPS'}`
      : 'Hyderabad');

  const resolvedTitle =
    headerTitle ||
    (idleMode
      ? '📍 Live Google Map'
      : dropLocked
        ? lang === 'te'
          ? '📍 పికప్ Google Map'
          : '📍 Pickup Google Map'
        : lang === 'te'
          ? '📍 డ్రాప్ Google Map'
          : '📍 Drop Google Map');

  const activeCenter = isCoordValid(effectiveRider) ? effectiveRider : pickupCoord;
  const navUrl = idleMode
    ? isCoordValid(activeCenter)
      ? `https://www.google.com/maps?q=${activeCenter.lat},${activeCenter.lng}`
      : `https://www.google.com/maps?q=${encodeURIComponent(defaultQuery)}`
    : dropLocked
      ? buildDirectionsUrl(effectiveRider ?? undefined, pickupCoord)
      : effectiveRider
        ? buildDirectionsUrl(effectiveRider, dropCoord, [pickupCoord])
        : buildDirectionsUrl(pickupCoord, dropCoord);

  if (fullScreenOverlay) {
    return (
      <div className="w-full h-full relative bg-[#0f172a]">
        <iframe
          key={`fs-iframe-${recenterNonce}`}
          title={resolvedTitle}
          src={iframeSrc}
          width="100%"
          height="100%"
          className="w-full h-full border-0 block"
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="pointer-events-none absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2">
          <button
            type="button"
            onClick={handleCenterOnMe}
            aria-label={lang === 'te' ? 'నా లొకేషన్‌కు సెంటర్ చేయి' : 'Center map on my live location'}
            className="pointer-events-auto min-h-[38px] px-3.5 py-2 rounded-full bg-white/95 hover:bg-white text-[#14532d] text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_3px_10px_rgba(0,0,0,0.28)] border border-emerald-200 cursor-pointer tap-spring whitespace-nowrap"
          >
            <LocateFixed className="w-4 h-4 text-[#16a34a] shrink-0" />
            <span>{lang === 'te' ? 'నా లొకేషన్' : 'Center on Me'}</span>
          </button>
          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto min-h-[42px] px-4 py-2.5 rounded-[24px] bg-[#14532d] hover:bg-[#166534] text-white text-[13px] font-bold inline-flex items-center gap-1.5 shadow-[0_4px_10px_rgba(0,0,0,0.3)] transition-all cursor-pointer tap-spring whitespace-nowrap"
          >
            <span aria-hidden="true">🧭</span>
            <span>
              {idleMode
                ? 'Open in Google Maps'
                : dropLocked
                  ? lang === 'te'
                    ? 'పికప్‌కు నావిగేట్ చేయి'
                    : 'Navigate to Pickup'
                  : 'Navigate in Google Maps'}
            </span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-[14px] overflow-hidden border-2 border-[#16a34a] bg-[#0f172a]">
      <div className="px-3 py-2 bg-[#064e3b] text-white text-[13px] flex flex-wrap items-center justify-between gap-2">
        <span className="font-bold inline-flex items-center gap-1.5">
          <span>{resolvedTitle}</span>
        </span>
        <div className="flex items-center gap-2">
          {!idleMode && dropLocked && (
            <span className="text-[11px] font-bold text-amber-300">
              {lang === 'te' ? '🔒 డ్రాప్ OTP తర్వాత' : '🔒 Drop after OTP'}
            </span>
          )}
          <span className="text-[#4ade80] font-semibold text-xs font-mono">
            {badgeText}
          </span>
        </div>
      </div>

      <div className={`w-full ${mapHeightClass} bg-[#0f172a] relative`}>
        <iframe
          title={resolvedTitle}
          src={iframeSrc}
          width="100%"
          height="100%"
          className="w-full h-full border-0 block"
          loading="lazy"
          allowFullScreen
          referrerPolicy="no-referrer-when-downgrade"
        />
        <div className="pointer-events-none absolute bottom-3 right-2.5 z-10">
          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto min-h-[36px] px-3 py-1.5 rounded-xl bg-[#064e3b]/95 hover:bg-[#047857] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-lg border border-[#4ade80]/60 transition-all cursor-pointer tap-spring whitespace-nowrap"
          >
            <span aria-hidden="true">🧭</span>
            <span>
              {idleMode
                ? 'Open in Google Maps'
                : dropLocked
                  ? lang === 'te'
                    ? 'పికప్‌కు నావిగేట్ చేయి'
                    : 'Navigate to Pickup'
                  : 'Navigate in Google Maps'}
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}

