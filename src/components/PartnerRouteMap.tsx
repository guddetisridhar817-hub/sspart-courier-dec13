import {useEffect, useRef} from 'react';
import L from 'leaflet';
import {MapPin, Navigation} from 'lucide-react';
import {buildDirectionsUrl} from '../constants';
import type {Coord, Lang} from '../types';

function createPinIcon(kind: 'pickup' | 'drop') {
  const color = kind === 'pickup' ? '#059669' : '#DC2626';
  const halo = kind === 'pickup' ? 'rgba(5,150,105,0.28)' : 'rgba(220,38,38,0.28)';
  const label = kind === 'pickup' ? 'P' : 'D';
  return L.divIcon({
    className: 'sspart-partner-pin',
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:${color};color:#ffffff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2.5px solid #ffffff;box-shadow:0 0 0 4px ${halo},0 3px 8px rgba(15,23,42,0.35);">${label}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    popupAnchor: [0, -14],
  });
}

function createRiderIcon() {
  return L.divIcon({
    className: 'sspart-partner-live-rider',
    html: `<div style="width:32px;height:32px;border-radius:9999px;background:#2563EB;color:#ffffff;border:2px solid #ffffff;box-shadow:0 0 0 4px rgba(37,99,235,0.28),0 4px 12px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

interface PartnerRouteMapProps {
  pickupCoord: Coord;
  dropCoord: Coord;
  pickupLabel: string;
  dropLabel: string;
  riderCoord?: Coord | null;
  dropLocked?: boolean;
  lang: Lang;
  mapKey: string;
}

export function PartnerRouteMap({
  pickupCoord,
  dropCoord,
  pickupLabel,
  dropLabel,
  riderCoord,
  dropLocked = false,
  lang,
  mapKey,
}: PartnerRouteMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropMarkerRef = useRef<L.Marker | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;
    const map = L.map(el, {
      center: [pickupCoord.lat, pickupCoord.lng],
      zoom: 13,
      zoomControl: true,
    });
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;

    const invalidate = () => map.invalidateSize();
    const ro = new ResizeObserver(invalidate);
    ro.observe(el);
    const t1 = window.setTimeout(invalidate, 80);
    const t2 = window.setTimeout(invalidate, 280);
    const t3 = window.setTimeout(invalidate, 600);

    return () => {
      ro.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      map.remove();
      mapRef.current = null;
      pickupMarkerRef.current = null;
      dropMarkerRef.current = null;
      riderMarkerRef.current = null;
      polylineRef.current = null;
    };
  }, [mapKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const buildPopupEl = (title: string, text: string) => {
      const div = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = `${title}: `;
      div.appendChild(strong);
      div.appendChild(document.createTextNode(text));
      return div;
    };

    const pTitle = lang === 'te' ? 'పికప్' : 'Pickup';
    const dTitle = lang === 'te' ? 'డ్రాప్' : 'Drop';

    if (pickupMarkerRef.current) {
      pickupMarkerRef.current
        .setLatLng([pickupCoord.lat, pickupCoord.lng])
        .setPopupContent(buildPopupEl(pTitle, pickupLabel));
    } else {
      pickupMarkerRef.current = L.marker([pickupCoord.lat, pickupCoord.lng], {
        icon: createPinIcon('pickup'),
      })
        .bindPopup(buildPopupEl(pTitle, pickupLabel))
        .addTo(map);
    }

    if (dropLocked) {
      if (dropMarkerRef.current) {
        dropMarkerRef.current.remove();
        dropMarkerRef.current = null;
      }
    } else if (dropMarkerRef.current) {
      dropMarkerRef.current
        .setLatLng([dropCoord.lat, dropCoord.lng])
        .setPopupContent(buildPopupEl(dTitle, dropLabel));
    } else {
      dropMarkerRef.current = L.marker([dropCoord.lat, dropCoord.lng], {
        icon: createPinIcon('drop'),
      })
        .bindPopup(buildPopupEl(dTitle, dropLabel))
        .addTo(map);
    }

    if (riderCoord) {
      if (riderMarkerRef.current) {
        riderMarkerRef.current.setLatLng([riderCoord.lat, riderCoord.lng]);
      } else {
        riderMarkerRef.current = L.marker([riderCoord.lat, riderCoord.lng], {
          icon: createRiderIcon(),
          zIndexOffset: 500,
        })
          .bindPopup(lang === 'te' ? 'మీ ప్రస్తుత లొకేషన్' : 'Your Live Location')
          .addTo(map);
      }
    } else if (riderMarkerRef.current) {
      riderMarkerRef.current.remove();
      riderMarkerRef.current = null;
    }

    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }

    const pts: [number, number][] = dropLocked
      ? [
          ...(riderCoord ? ([[riderCoord.lat, riderCoord.lng]] as [number, number][]) : []),
          [pickupCoord.lat, pickupCoord.lng],
        ]
      : [
          ...(riderCoord ? ([[riderCoord.lat, riderCoord.lng]] as [number, number][]) : []),
          [pickupCoord.lat, pickupCoord.lng],
          [dropCoord.lat, dropCoord.lng],
        ];
    if (pts.length >= 2) {
      polylineRef.current = L.polyline(pts, {
        color: '#1D6FB8',
        weight: 4,
        opacity: 0.85,
        dashArray: '6 6',
      }).addTo(map);
    }
    map.invalidateSize();
    const bounds = L.latLngBounds(pts);
    if (bounds.isValid()) {
      map.fitBounds(bounds, {padding: [36, 36], maxZoom: 15});
    }
  }, [pickupCoord, dropCoord, pickupLabel, dropLabel, riderCoord, dropLocked, lang]);

  const navUrl = dropLocked
    ? buildDirectionsUrl(riderCoord ?? undefined, pickupCoord)
    : riderCoord
      ? buildDirectionsUrl(riderCoord, dropCoord, [pickupCoord])
      : buildDirectionsUrl(pickupCoord, dropCoord);

  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-3 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <span className="font-bold text-slate-800 inline-flex items-center gap-1.5">
          <Navigation className="w-3.5 h-3.5 text-[#1D6FB8]" />
          <span>
            {dropLocked
              ? lang === 'te'
                ? 'పికప్ & లైవ్ లొకేషన్ మ్యాప్'
                : 'Pickup & Live Location Map'
              : lang === 'te'
                ? 'పికప్ & డ్రాప్ రూట్ మ్యాప్'
                : 'Pickup & Drop Route Map'}
          </span>
        </span>
        <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold text-slate-600">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
            {lang === 'te' ? 'పికప్' : 'Pickup'}
          </span>
          {!dropLocked ? (
            <span className="inline-flex items-center gap-1">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-600 inline-block" />
              {lang === 'te' ? 'డ్రాప్' : 'Drop'}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-700 font-bold">
              {lang === 'te' ? '🔒 డ్రాప్ లాక్ (ఐటెం తర్వాత)' : '🔒 Drop unlocks at pickup'}
            </span>
          )}
          {riderCoord && (
            <span className="inline-flex items-center gap-1 text-[#2563EB]">
              <MapPin className="w-3 h-3" />
              {lang === 'te' ? 'మీరు' : 'You'}
            </span>
          )}
        </div>
      </div>

      <div className="w-full h-48 sm:h-52 bg-slate-100 relative isolate z-0">
        <div ref={containerRef} className="w-full h-full" />
        <div className="pointer-events-none absolute bottom-5 right-2.5 z-[450]">
          <a
            href={navUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="pointer-events-auto min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-[0_8px_20px_-4px_rgba(29,111,184,0.7)] ring-2 ring-white/90 transition-all cursor-pointer tap-spring whitespace-nowrap"
          >
            <span aria-hidden="true">🧭</span>
            <span>
              {dropLocked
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
