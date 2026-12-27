import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import L from 'leaflet';
import {
  ArrowRight,
  ArrowUpDown,
  Bike,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  LoaderCircle,
  MapPin,
  Navigation,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  buildDirectionsUrl,
  haversineKm,
  HYDERABAD_LOCALITIES,
  LOCALITY_COORDS,
  SPOT_MAP_DEFAULT_COORD,
} from '../constants';
import {translations} from '../i18n';
import type {Coord, CourierMode, Lang, RouteSummary} from '../types';
import {
  calculateCourierFareFromRates,
  useLiveCourierRates,
} from '../utils/captainRecharge';

export interface PlaceSuggestion {
  label: string;
  coord: Coord;
}

interface SpotCourierMapSectionProps {
  lang: Lang;
  initialCourierMode?: CourierMode;
  initialPickupLabel?: string;
  initialDropLabel?: string;
  initialPickupCoord?: Coord;
  initialDropCoord?: Coord;
  onNotify?: (message: string) => void;
  onBookCourierRoute: (route: {
    pickupLabel: string;
    dropLabel: string;
    pickupCoord: Coord;
    dropCoord: Coord;
    distanceKm: number;
    durationMins: number | null;
    fareInr: number;
    courierMode: CourierMode;
  }) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createSpotMapPinIcon(color: 'blue' | 'red') {
  const fill = color === 'blue' ? '#2563EB' : '#DC2626';
  const halo = color === 'blue' ? 'rgba(37, 99, 235, 0.25)' : 'rgba(220, 38, 38, 0.25)';
  const letter = color === 'blue' ? 'P' : 'D';
  return L.divIcon({
    className: 'sspart-map-pin',
    html: `<div style="width:28px;height:28px;border-radius:9999px;background:${fill};color:#ffffff;font-size:12px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2.5px solid #ffffff;box-shadow:0 0 0 5px ${halo},0 4px 10px rgba(15,23,42,0.38);">${letter}</div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
}

function createAnimatedRiderIcon() {
  return L.divIcon({
    className: 'sspart-rider-pin',
    html: `<div style="width:32px;height:32px;border-radius:9999px;background:#EA580C;color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 0 0 5px rgba(234,88,12,0.28),0 4px 12px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg></div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
}

function nearestLocalityName(coord: Coord): string {
  let bestName = 'Hyderabad';
  let bestDist = Number.POSITIVE_INFINITY;
  for (const [name, c] of Object.entries(LOCALITY_COORDS)) {
    const d = haversineKm(coord.lat, coord.lng, c.lat, c.lng);
    if (d < bestDist) {
      bestDist = d;
      bestName = name;
    }
  }
  return bestName;
}

export async function reverseGeocodeSpotCoord(coord: Coord, lang: Lang): Promise<string> {
  // 1. Nominatim (detailed street + locality)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4000);
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coord.lat}&lon=${coord.lng}&addressdetails=1`,
      {
        headers: {'Accept-Language': lang === 'te' ? 'te,en' : 'en'},
        signal: controller.signal,
      }
    );
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        display_name?: string;
        address?: Record<string, string>;
      };
      const addr = data.address ?? {};
      const parts = [
        addr.house_number && addr.road
          ? `${addr.house_number} ${addr.road}`
          : addr.road || addr.amenity || addr.neighbourhood || addr.residential,
        addr.suburb || addr.city_district || addr.town || addr.village,
        addr.city || addr.state_district || '',
      ]
        .map((p) => (p || '').trim())
        .filter(Boolean);
      const uniqueParts = parts.filter((p, i) => parts.indexOf(p) === i);
      if (uniqueParts.length > 0) return uniqueParts.join(', ');
      if (data.display_name) return data.display_name.split(',').slice(0, 3).map((s) => s.trim()).join(', ');
    }
  } catch {
    // Fall back to Photon
  }

  // 2. Photon (fast OpenStreetMap geocoder with good CORS reliability)
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://photon.komoot.io/reverse?lat=${coord.lat}&lon=${coord.lng}`,
      {signal: controller.signal}
    );
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        features?: {
          properties?: {
            name?: string;
            street?: string;
            district?: string;
            locality?: string;
            city?: string;
            county?: string;
          };
        }[];
      };
      const props = data.features?.[0]?.properties;
      if (props) {
        const parts = [
          props.name || props.street,
          props.district || props.locality,
          props.city || props.county || '',
        ]
          .map((p) => (p || '').trim())
          .filter(Boolean);
        const uniqueParts = parts.filter((p, i) => parts.indexOf(p) === i);
        if (uniqueParts.length > 0) return uniqueParts.join(', ');
      }
    }
  } catch {
    // Fall back to BigDataCloud
  }

  // 3. BigDataCloud client reverse geocode
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 3500);
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${coord.lat}&longitude=${coord.lng}&localityLanguage=${lang === 'te' ? 'te' : 'en'}`,
      {signal: controller.signal}
    );
    window.clearTimeout(timer);
    if (res.ok) {
      const data = (await res.json()) as {
        locality?: string;
        city?: string;
        principalSubdivision?: string;
      };
      const parts = [data.locality, data.city || data.principalSubdivision]
        .map((p) => (p || '').trim())
        .filter(Boolean);
      const uniqueParts = parts.filter((p, i) => parts.indexOf(p) === i);
      if (uniqueParts.length > 0) return uniqueParts.join(', ');
    }
  } catch {
    // Fall back to coordinates
  }

  const near = nearestLocalityName(coord);
  const nearCoord = LOCALITY_COORDS[near];
  const distToNear = nearCoord ? haversineKm(coord.lat, coord.lng, nearCoord.lat, nearCoord.lng) : 999;
  if (distToNear < 10) {
    return `${near} (${coord.lat.toFixed(4)}, ${coord.lng.toFixed(4)})`;
  }
  return `${lang === 'te' ? 'లైవ్ లొకేషన్' : 'Live Location'} (${coord.lat.toFixed(5)}, ${coord.lng.toFixed(5)})`;
}

export async function searchOsmNominatim(queryText: string, lang: Lang): Promise<PlaceSuggestion[]> {
  const q = queryText.trim();
  const localMatches: PlaceSuggestion[] = HYDERABAD_LOCALITIES.filter((loc) =>
    loc.toLowerCase().includes(q.toLowerCase())
  ).map((loc) => ({
    label: `${loc}, Hyderabad`,
    coord: LOCALITY_COORDS[loc] ?? SPOT_MAP_DEFAULT_COORD,
  }));

  if (q.length < 2) return localMatches;

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 4500);
    const fullQuery = q.toLowerCase().includes('hyderabad') ? q : `${q}, Hyderabad, Telangana`;
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=in&limit=6&q=${encodeURIComponent(fullQuery)}`;
    const res = await fetch(url, {
      headers: {'Accept-Language': lang === 'te' ? 'te,en' : 'en'},
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (res.ok) {
      const rows = (await res.json()) as {
        display_name?: string;
        lat?: string;
        lon?: string;
      }[];
      const remote = rows
        .map((row) => {
          const lat = Number(row.lat);
          const lng = Number(row.lon);
          if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
          const shortLabel = (row.display_name || '')
            .split(',')
            .slice(0, 3)
            .map((s) => s.trim())
            .filter(Boolean)
            .join(', ');
          return {
            label: shortLabel || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
            coord: {lat, lng},
          };
        })
        .filter((item): item is PlaceSuggestion => Boolean(item));

      const merged = [...localMatches];
      for (const r of remote) {
        if (!merged.some((m) => m.label.toLowerCase() === r.label.toLowerCase())) {
          merged.push(r);
        }
      }
      return merged.slice(0, 6);
    }
  } catch {
    // Fall back to local Hyderabad suggestions
  }
  return localMatches;
}

async function fetchOsrmRoute(pickup: Coord, drop: Coord): Promise<RouteSummary> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${drop.lng},${drop.lat}?overview=full&geometries=geojson`;
    const res = await fetch(url, {signal: controller.signal});
    window.clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as {
        code?: string;
        routes?: {
          distance?: number;
          duration?: number;
          geometry?: {coordinates?: [number, number][]};
        }[];
      };
      const route = json.routes?.[0];
      if (route && route.geometry?.coordinates?.length) {
        const coords: [number, number][] = route.geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        const distanceKm = Math.max(1, Math.round(((route.distance ?? 1000) / 1000) * 10) / 10);
        const durationMin = route.duration ? Math.max(5, Math.round(route.duration / 60)) : null;
        return {distanceKm, durationMin, coords};
      }
    }
  } catch {
    // Fall back to direct Haversine road multiplier
  }

  const airKm = haversineKm(pickup.lat, pickup.lng, drop.lat, drop.lng);
  const estKm = Math.max(1, Math.round(airKm * 1.25 * 10) / 10);
  const estMins = Math.max(8, Math.round(estKm * 3.2));
  return {
    distanceKm: estKm,
    durationMin: estMins,
    coords: [
      [pickup.lat, pickup.lng],
      [drop.lat, drop.lng],
    ],
  };
}

export async function fetchActualRoadDistance(
  pickup: Coord,
  drop: Coord
): Promise<{distanceKm: number; durationMin: number | null} | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 6500);
    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${drop.lng},${drop.lat}?overview=false`;
    const res = await fetch(url, {signal: controller.signal});
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      code?: string;
      routes?: {
        distance?: number;
        duration?: number;
      }[];
    };
    const route = json.routes?.[0];
    if (
      json.code === 'Ok' &&
      route &&
      typeof route.distance === 'number' &&
      Number.isFinite(route.distance) &&
      route.distance > 0
    ) {
      const distanceKm = Math.max(0.1, Math.round((route.distance / 1000) * 10) / 10);
      const durationMin =
        typeof route.duration === 'number' && Number.isFinite(route.duration)
          ? Math.max(1, Math.round(route.duration / 60))
          : null;
      return {distanceKm, durationMin};
    }
  } catch {
    return null;
  }
  return null;
}

export function SpotCourierMapSection({
  lang,
  initialCourierMode = 'SpotDelivery',
  initialPickupLabel,
  initialDropLabel,
  initialPickupCoord,
  initialDropCoord,
  onNotify,
  onBookCourierRoute,
}: SpotCourierMapSectionProps) {
  const t = translations[lang];
  const {rates: liveCourierRates} = useLiveCourierRates();
  const [flowTab, setFlowTab] = useState<'sending' | 'receiving'>('sending');
  const [activeMapPin, setActiveMapPin] = useState<'pickup' | 'drop'>(
    initialPickupLabel ? 'drop' : 'pickup'
  );
  const [pickupCoord, setPickupCoord] = useState<Coord>(
    initialPickupCoord ?? SPOT_MAP_DEFAULT_COORD
  );
  const [dropCoord, setDropCoord] = useState<Coord>(
    initialDropCoord ?? LOCALITY_COORDS['LB Nagar']
  );
  const [pickupSet, setPickupSet] = useState<boolean>(Boolean(initialPickupLabel || initialPickupCoord));
  const [dropSet, setDropSet] = useState<boolean>(Boolean(initialDropLabel || initialDropCoord));
  const [pickupAddress, setPickupAddress] = useState(initialPickupLabel || '');
  const [dropAddress, setDropAddress] = useState(initialDropLabel || '');
  const [courierMode, setCourierMode] = useState<CourierMode>(initialCourierMode);
  useEffect(() => {
    setCourierMode(initialCourierMode);
  }, [initialCourierMode]);

  const [gpsActivePin, setGpsActivePin] = useState<'pickup' | 'drop' | null>(null);
  const [gpsTargetLoading, setGpsTargetLoading] = useState<'pickup' | 'drop' | null>(null);
  const [gpsAccuracyM, setGpsAccuracyM] = useState<number | null>(null);
  const [gpsLockedCoord, setGpsLockedCoord] = useState<Coord | null>(null);
  const [gpsError, setGpsError] = useState('');
  const [gpsStatusText, setGpsStatusText] = useState(
    lang === 'te' ? 'మీ లైవ్ GPS లొకేషన్ తీసుకుంటోంది...' : 'Detecting your live GPS location...'
  );
  const [pickupSuggestions, setPickupSuggestions] = useState<PlaceSuggestion[]>([]);
  const [dropSuggestions, setDropSuggestions] = useState<PlaceSuggestion[]>([]);
  const [pickupFocused, setPickupFocused] = useState(false);
  const [dropFocused, setDropFocused] = useState(false);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);
  const [validationMsg, setValidationMsg] = useState('');

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropMarkerRef = useRef<L.Marker | null>(null);
  const accuracyCircleRef = useRef<L.Circle | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const animTimerRef = useRef<number | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastGeocodeTimeRef = useRef<number>(0);
  const userPinnedPickupRef = useRef(Boolean(initialPickupCoord || initialPickupLabel));
  const userPinnedDropRef = useRef(Boolean(initialDropCoord || initialDropLabel));
  const pickupGeoSeqRef = useRef(0);
  const dropGeoSeqRef = useRef(0);
  const pickupSearchSeqRef = useRef(0);
  const dropSearchSeqRef = useRef(0);
  const pickupDebounceRef = useRef<number | null>(null);
  const dropDebounceRef = useRef<number | null>(null);
  const activeMapPinRef = useRef(activeMapPin);
  const flowTabRef = useRef(flowTab);
  const langRef = useRef(lang);
  const onNotifyRef = useRef(onNotify);

  activeMapPinRef.current = activeMapPin;
  flowTabRef.current = flowTab;
  langRef.current = lang;
  onNotifyRef.current = onNotify;

  const stopWatching = useCallback(() => {
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopWatching();
      if (pickupDebounceRef.current !== null) window.clearTimeout(pickupDebounceRef.current);
      if (dropDebounceRef.current !== null) window.clearTimeout(dropDebounceRef.current);
    };
  }, [stopWatching]);

  const applyLivePosition = useCallback(
    async (
      pos: GeolocationPosition,
      targetPin?: 'pickup' | 'drop',
      forceGeocode = false
    ) => {
      const pin = targetPin ?? (flowTabRef.current === 'receiving' ? 'drop' : 'pickup');
      if (!targetPin && pin === 'pickup' && userPinnedPickupRef.current) return;
      if (!targetPin && pin === 'drop' && userPinnedDropRef.current) return;

      const next: Coord = {
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
      };
      const acc =
        typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
          ? Math.round(pos.coords.accuracy)
          : null;

      setGpsActivePin(pin);
      setGpsTargetLoading(null);
      setGpsAccuracyM(acc);
      setGpsLockedCoord(next);
      setGpsError('');
      setGpsStatusText(
        langRef.current === 'te'
          ? `${pin === 'pickup' ? 'పికప్' : 'డ్రాప్'} లైవ్ GPS సెట్ అయింది${acc ? ` (±${acc}m)` : ''} · ${next.lat.toFixed(4)}, ${next.lng.toFixed(4)}`
          : `${pin === 'pickup' ? 'Pickup' : 'Drop'} live GPS locked${acc ? ` (±${acc}m)` : ''} · ${next.lat.toFixed(4)}, ${next.lng.toFixed(4)}`
      );

      if (pin === 'drop') {
        setDropCoord(next);
        setDropSet(true);
        setDropSuggestions([]);
        setDropAddress((prev) =>
          prev && !forceGeocode
            ? prev
            : langRef.current === 'te'
              ? 'అడ్రస్ తీసుకుంటోంది...'
              : 'Resolving street address...'
        );
      } else {
        setPickupCoord(next);
        setPickupSet(true);
        setPickupSuggestions([]);
        setPickupAddress((prev) =>
          prev && !forceGeocode
            ? prev
            : langRef.current === 'te'
              ? 'అడ్రస్ తీసుకుంటోంది...'
              : 'Resolving street address...'
        );
      }

      const map = mapInstanceRef.current;
      if (map) {
        map.invalidateSize();
        if (accuracyCircleRef.current) {
          accuracyCircleRef.current.remove();
          accuracyCircleRef.current = null;
        }
        accuracyCircleRef.current = L.circle([next.lat, next.lng], {
          radius: Math.min(Math.max(acc ?? 45, 25), 400),
          color: pin === 'pickup' ? '#2563EB' : '#DC2626',
          fillColor: pin === 'pickup' ? '#3B82F6' : '#EF4444',
          fillOpacity: 0.14,
          weight: 1.5,
        }).addTo(map);
        if (forceGeocode) {
          map.setView([next.lat, next.lng], Math.max(map.getZoom(), 15), {animate: true});
        }
      }

      const now = Date.now();
      if (!forceGeocode && now - lastGeocodeTimeRef.current < 8000) {
        return;
      }
      lastGeocodeTimeRef.current = now;

      const seq = pin === 'drop' ? ++dropGeoSeqRef.current : ++pickupGeoSeqRef.current;
      const label = await reverseGeocodeSpotCoord(next, langRef.current);
      if (pin === 'drop') {
        if (seq !== dropGeoSeqRef.current) return;
        if (!targetPin && userPinnedDropRef.current) return;
        setDropAddress(label);
      } else {
        if (seq !== pickupGeoSeqRef.current) return;
        if (!targetPin && userPinnedPickupRef.current) return;
        setPickupAddress(label);
      }
      setValidationMsg('');
      if (forceGeocode) {
        onNotifyRef.current?.(
          langRef.current === 'te'
            ? `లైవ్ ${pin === 'pickup' ? 'పికప్' : 'డ్రాప్'} లొకేషన్ సెట్ అయింది: ${label}`
            : `Live ${pin} location set: ${label}`
        );
      }
    },
    []
  );

  const captureLiveGps = useCallback(
    (silentIfBlocked = false, targetPin?: 'pickup' | 'drop') => {
      const pin = targetPin ?? (flowTabRef.current === 'receiving' ? 'drop' : 'pickup');
      const isTe = langRef.current === 'te';
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGpsTargetLoading(null);
        setGpsActivePin(null);
        setGpsAccuracyM(null);
        setGpsStatusText(
          isTe
            ? 'ఈ బ్రౌజర్‌లో GPS సపోర్ట్ లేదు — లొకేషన్ టైప్ చేయండి'
            : 'Browser GPS unavailable — search or tap the map'
        );
        if (!silentIfBlocked) setGpsError(t.gpsUnsupportedError);
        return;
      }

      stopWatching();
      setGpsTargetLoading(pin);
      setGpsError('');
      setGpsStatusText(
        isTe
          ? `${pin === 'pickup' ? 'పికప్' : 'డ్రాప్'} కోసం మీ లైవ్ GPS / Google లొకేషన్ తీసుకుంటోంది...`
          : `Detecting your live GPS / Google location for ${pin}...`
      );

      let firstApplied = false;

      const handleFinalGeoError = (err: GeolocationPositionError) => {
        setGpsTargetLoading(null);
        setGpsActivePin(null);
        setGpsAccuracyM(null);
        const curTe = langRef.current === 'te';
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatusText(
            curTe
              ? 'బ్రౌజర్ లొకేషన్ పర్మిషన్ Allow చేయండి లేదా ఏరియా టైప్ చేయండి'
              : 'Allow browser location permission or search area manually'
          );
          if (!silentIfBlocked) setGpsError(t.locationDeniedError);
        } else if (err.code === err.TIMEOUT) {
          setGpsStatusText(
            curTe
              ? 'GPS సిగ్నల్ ఆలస్యమవుతోంది — రీట్రై నొక్కండి లేదా మ్యాప్‌లో పిన్ సెట్ చేయండి'
              : 'GPS signal timed out — tap Retry GPS or pin on map'
          );
          if (!silentIfBlocked) setGpsError(t.gpsTimeoutError);
        } else {
          setGpsStatusText(
            curTe
              ? 'లైవ్ లొకేషన్ దొరకలేదు — మళ్ళీ ప్రయత్నించండి'
              : 'Live location unavailable — retry or tap the map'
          );
          if (!silentIfBlocked) setGpsError(t.gpsUnavailableError);
        }
      };

      // 1. High-accuracy GPS fix first, with automatic Wi-Fi / cell fallback
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          firstApplied = true;
          void applyLivePosition(pos, targetPin, true);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            handleFinalGeoError(err);
            return;
          }
          navigator.geolocation.getCurrentPosition(
            (fallbackPos) => {
              firstApplied = true;
              void applyLivePosition(fallbackPos, targetPin, true);
            },
            (fallbackErr) => {
              handleFinalGeoError(fallbackErr);
            },
            {enableHighAccuracy: false, timeout: 12000, maximumAge: 60000}
          );
        },
        {enableHighAccuracy: true, timeout: 9000, maximumAge: 10000}
      );

      // 2. Continuous live tracking watch
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const isInitial = !firstApplied;
          firstApplied = true;
          void applyLivePosition(pos, targetPin, isInitial);
        },
        () => {
          // Keep initial error handling from getCurrentPosition
        },
        {enableHighAccuracy: true, timeout: 15000, maximumAge: 10000}
      );
    },
    [applyLivePosition, stopWatching, t]
  );

  useEffect(() => {
    if (!userPinnedPickupRef.current) {
      captureLiveGps(true, 'pickup');
    } else if (initialPickupCoord) {
      setGpsStatusText(
        lang === 'te'
          ? `పికప్ పిన్ సెట్ అయింది · ${initialPickupCoord.lat.toFixed(4)}, ${initialPickupCoord.lng.toFixed(4)}`
          : `Pickup pin ready · ${initialPickupCoord.lat.toFixed(4)}, ${initialPickupCoord.lng.toFixed(4)}`
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container || mapInstanceRef.current) return;

    const map = L.map(container, {
      center: [pickupCoord.lat, pickupCoord.lng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const pMarker = L.marker([pickupCoord.lat, pickupCoord.lng], {
      icon: createSpotMapPinIcon('blue'),
      draggable: true,
    }).addTo(map);

    const dMarker = L.marker([dropCoord.lat, dropCoord.lng], {
      icon: createSpotMapPinIcon('red'),
      draggable: true,
    }).addTo(map);

    pMarker.on('dragend', async () => {
      const ll = pMarker.getLatLng();
      const coord = {lat: Number(ll.lat.toFixed(6)), lng: Number(ll.lng.toFixed(6))};
      userPinnedPickupRef.current = true;
      stopWatching();
      setGpsTargetLoading(null);
      setPickupCoord(coord);
      setPickupSet(true);
      setPickupAddress(langRef.current === 'te' ? 'అడ్రస్ తీసుకుంటోంది...' : 'Resolving street address...');
      const seq = ++pickupGeoSeqRef.current;
      const addr = await reverseGeocodeSpotCoord(coord, langRef.current);
      if (seq !== pickupGeoSeqRef.current) return;
      setPickupAddress(addr);
      onNotifyRef.current?.(`${t.pickupPointLabel}: ${addr}`);
    });

    dMarker.on('dragend', async () => {
      const ll = dMarker.getLatLng();
      const coord = {lat: Number(ll.lat.toFixed(6)), lng: Number(ll.lng.toFixed(6))};
      userPinnedDropRef.current = true;
      setDropCoord(coord);
      setDropSet(true);
      setDropAddress(langRef.current === 'te' ? 'అడ్రస్ తీసుకుంటోంది...' : 'Resolving street address...');
      const seq = ++dropGeoSeqRef.current;
      const addr = await reverseGeocodeSpotCoord(coord, langRef.current);
      if (seq !== dropGeoSeqRef.current) return;
      setDropAddress(addr);
      onNotifyRef.current?.(`${t.dropPointLabel}: ${addr}`);
    });

    map.on('click', async (ev: L.LeafletMouseEvent) => {
      const coord = {
        lat: Number(ev.latlng.lat.toFixed(6)),
        lng: Number(ev.latlng.lng.toFixed(6)),
      };
      if (activeMapPinRef.current === 'pickup') {
        userPinnedPickupRef.current = true;
        stopWatching();
        setGpsTargetLoading(null);
        setPickupCoord(coord);
        setPickupSet(true);
        setPickupSuggestions([]);
        setPickupAddress(langRef.current === 'te' ? 'అడ్రస్ తీసుకుంటోంది...' : 'Resolving street address...');
        const seq = ++pickupGeoSeqRef.current;
        const addr = await reverseGeocodeSpotCoord(coord, langRef.current);
        if (seq !== pickupGeoSeqRef.current) return;
        setPickupAddress(addr);
        onNotifyRef.current?.(`${t.pickupPointLabel}: ${addr}`);
      } else {
        userPinnedDropRef.current = true;
        setDropCoord(coord);
        setDropSet(true);
        setDropSuggestions([]);
        setDropAddress(langRef.current === 'te' ? 'అడ్రస్ తీసుకుంటోంది...' : 'Resolving street address...');
        const seq = ++dropGeoSeqRef.current;
        const addr = await reverseGeocodeSpotCoord(coord, langRef.current);
        if (seq !== dropGeoSeqRef.current) return;
        setDropAddress(addr);
        onNotifyRef.current?.(`${t.dropPointLabel}: ${addr}`);
      }
      setValidationMsg('');
    });

    mapInstanceRef.current = map;
    pickupMarkerRef.current = pMarker;
    dropMarkerRef.current = dMarker;
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 260);

    return () => {
      window.clearTimeout(resizeTimer);
      if (animTimerRef.current !== null) {
        window.clearInterval(animTimerRef.current);
        animTimerRef.current = null;
      }
      if (accuracyCircleRef.current) {
        accuracyCircleRef.current.remove();
        accuracyCircleRef.current = null;
      }
      map.remove();
      mapInstanceRef.current = null;
      pickupMarkerRef.current = null;
      dropMarkerRef.current = null;
      riderMarkerRef.current = null;
      routeLineRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const pMarker = pickupMarkerRef.current;
    const dMarker = dropMarkerRef.current;
    if (!map || !pMarker || !dMarker) return;

    pMarker.setLatLng([pickupCoord.lat, pickupCoord.lng]);
    pMarker.bindPopup(`<b>Pickup</b><br/>${escapeHtml(pickupAddress || t.pickupPointLabel)}`);
    dMarker.setLatLng([dropCoord.lat, dropCoord.lng]);
    dMarker.bindPopup(`<b>Drop</b><br/>${escapeHtml(dropAddress || t.dropPointLabel)}`);
  }, [pickupCoord, dropCoord, pickupAddress, dropAddress, t.dropPointLabel, t.pickupPointLabel]);

  useEffect(() => {
    let cancelled = false;
    setLoadingRoute(true);
    void fetchOsrmRoute(pickupCoord, dropCoord).then((summary) => {
      if (cancelled) return;
      setLoadingRoute(false);
      setRouteSummary(summary);

      const map = mapInstanceRef.current;
      if (!map) return;

      if (routeLineRef.current) {
        routeLineRef.current.remove();
        routeLineRef.current = null;
      }
      if (riderMarkerRef.current) {
        riderMarkerRef.current.remove();
        riderMarkerRef.current = null;
      }
      if (animTimerRef.current !== null) {
        window.clearInterval(animTimerRef.current);
        animTimerRef.current = null;
      }

      const isDashed = summary.coords.length <= 2;
      if (pickupSet && dropSet) {
        routeLineRef.current = L.polyline(summary.coords, {
          color: '#2563EB',
          weight: 5,
          opacity: 0.88,
          dashArray: isDashed ? '8 8' : undefined,
        }).addTo(map);

        const bounds = L.latLngBounds([
          [pickupCoord.lat, pickupCoord.lng],
          [dropCoord.lat, dropCoord.lng],
        ]);
        map.fitBounds(bounds.pad(0.24), {maxZoom: 15});

        if (summary.coords.length >= 2) {
          let idx = 0;
          const step = Math.max(1, Math.floor(summary.coords.length / 45));
          riderMarkerRef.current = L.marker(summary.coords[0], {
            icon: createAnimatedRiderIcon(),
            zIndexOffset: 500,
          }).addTo(map);

          animTimerRef.current = window.setInterval(() => {
            idx = (idx + step) % summary.coords.length;
            riderMarkerRef.current?.setLatLng(summary.coords[idx]);
          }, 280);
        }
      } else if (pickupSet) {
        map.setView([pickupCoord.lat, pickupCoord.lng], 15, {animate: true});
      } else if (dropSet) {
        map.setView([dropCoord.lat, dropCoord.lng], 15, {animate: true});
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pickupCoord, dropCoord, pickupSet, dropSet]);

  const distanceKm = useMemo(() => {
    if (routeSummary?.distanceKm) return routeSummary.distanceKm;
    return Math.max(
      1,
      Math.round(haversineKm(pickupCoord.lat, pickupCoord.lng, dropCoord.lat, dropCoord.lng) * 1.25 * 10) / 10
    );
  }, [routeSummary, pickupCoord, dropCoord]);

  const fareInr = useMemo(
    () => calculateCourierFareFromRates(distanceKm, liveCourierRates, courierMode),
    [distanceKm, liveCourierRates, courierMode]
  );
  const googleMapsUrl = useMemo(() => buildDirectionsUrl(pickupCoord, dropCoord), [pickupCoord, dropCoord]);

  const handlePickupChange = (val: string) => {
    userPinnedPickupRef.current = true;
    pickupGeoSeqRef.current++;
    stopWatching();
    setGpsTargetLoading(null);
    setPickupAddress(val);
    setPickupSet(Boolean(val.trim()));
    setValidationMsg('');
    if (pickupDebounceRef.current !== null) window.clearTimeout(pickupDebounceRef.current);
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setPickupSuggestions([]);
      return;
    }
    const seq = ++pickupSearchSeqRef.current;
    pickupDebounceRef.current = window.setTimeout(() => {
      void searchOsmNominatim(trimmed, lang).then((items) => {
        if (seq === pickupSearchSeqRef.current) {
          setPickupSuggestions(items);
        }
      });
    }, 260);
  };

  const handleDropChange = (val: string) => {
    userPinnedDropRef.current = true;
    dropGeoSeqRef.current++;
    setDropAddress(val);
    setDropSet(Boolean(val.trim()));
    setValidationMsg('');
    if (dropDebounceRef.current !== null) window.clearTimeout(dropDebounceRef.current);
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setDropSuggestions([]);
      return;
    }
    const seq = ++dropSearchSeqRef.current;
    dropDebounceRef.current = window.setTimeout(() => {
      void searchOsmNominatim(trimmed, lang).then((items) => {
        if (seq === dropSearchSeqRef.current) {
          setDropSuggestions(items);
        }
      });
    }, 260);
  };

  const handleSwapLocations = () => {
    userPinnedPickupRef.current = true;
    userPinnedDropRef.current = true;
    pickupGeoSeqRef.current++;
    dropGeoSeqRef.current++;
    stopWatching();
    setGpsTargetLoading(null);
    setPickupCoord(dropCoord);
    setDropCoord(pickupCoord);
    setPickupAddress(dropAddress);
    setDropAddress(pickupAddress);
    setPickupSet(dropSet);
    setDropSet(pickupSet);
    setPickupSuggestions([]);
    setDropSuggestions([]);
  };

  const handleTabSwitch = (nextTab: 'sending' | 'receiving') => {
    setFlowTab(nextTab);
    setActiveMapPin(nextTab === 'sending' ? 'drop' : 'pickup');
    if (nextTab === 'receiving' && !userPinnedDropRef.current) {
      captureLiveGps(true, 'drop');
    }
  };

  const handleContinueBook = () => {
    if (
      !pickupAddress.trim() ||
      !dropAddress.trim() ||
      pickupAddress.includes('Resolving street address') ||
      pickupAddress.includes('అడ్రస్ తీసుకుంటోంది') ||
      dropAddress.includes('Resolving street address') ||
      dropAddress.includes('అడ్రస్ తీసుకుంటోంది')
    ) {
      setValidationMsg(
        !pickupAddress.trim()
          ? t.enterSenderError
          : flowTab === 'sending'
            ? t.enterRecipientError
            : t.enterSenderError
      );
      return;
    }
    onBookCourierRoute({
      pickupLabel: pickupAddress.trim(),
      dropLabel: dropAddress.trim(),
      pickupCoord,
      dropCoord,
      distanceKm,
      durationMins: routeSummary?.durationMin ?? null,
      fareInr,
      courierMode,
    });
  };

  const verifyMapsCoord = gpsLockedCoord ?? (activeMapPin === 'drop' ? dropCoord : pickupCoord);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="bento-card p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base sm:text-lg font-extrabold text-[#2B1406]">{t.hyderabadMapTitle}</h3>
            <p className="text-xs text-[#6B3A1F] mt-0.5">{t.hyderabadMapSub}</p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 bg-orange-50 p-1 rounded-2xl border border-orange-200 shrink-0">
            <button
              type="button"
              onClick={() => handleTabSwitch('sending')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer tap-spring ${
                flowTab === 'sending'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#6B3A1F] hover:text-[#2B1406]'
              }`}
            >
              {t.sendingTabLabel}
            </button>
            <button
              type="button"
              onClick={() => handleTabSwitch('receiving')}
              className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer tap-spring ${
                flowTab === 'receiving'
                  ? 'bg-[#EA580C] text-white shadow-xs'
                  : 'text-[#6B3A1F] hover:text-[#2B1406]'
              }`}
            >
              {t.receivingTabLabel}
            </button>
          </div>
        </div>

        {/* Live GPS Location Status Bar (placed prominently at top right above Pickup/Drop) */}
        <div
          className={`rounded-2xl px-3.5 py-2.5 border flex flex-wrap items-center justify-between gap-2 text-xs font-semibold ${
            gpsActivePin
              ? 'text-emerald-900 bg-emerald-50 border-emerald-300'
              : gpsTargetLoading
                ? 'text-sky-900 bg-sky-50 border-sky-200'
                : 'text-amber-900 bg-amber-50 border-amber-300'
          }`}
        >
          <span className="inline-flex items-center gap-2 min-w-0">
            {gpsTargetLoading ? (
              <LoaderCircle className="w-4 h-4 animate-spin shrink-0 text-[#2563EB]" />
            ) : (
              <CheckCircle2
                className={`w-4 h-4 shrink-0 ${gpsActivePin ? 'text-emerald-600' : 'text-amber-600'}`}
              />
            )}
            <span className="truncate">{gpsStatusText}</span>
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            <a
              href={`https://www.google.com/maps?q=${verifyMapsCoord.lat},${verifyMapsCoord.lng}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 underline font-bold text-[#2563EB] hover:text-blue-900 whitespace-nowrap"
            >
              <span>Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <button
              type="button"
              onClick={() => {
                const target = flowTab === 'receiving' ? 'drop' : 'pickup';
                if (target === 'pickup') userPinnedPickupRef.current = false;
                else userPinnedDropRef.current = false;
                setActiveMapPin(target);
                captureLiveGps(false, target);
              }}
              className="min-h-[30px] px-2.5 py-1 rounded-lg bg-white border border-current/25 text-[11px] font-extrabold inline-flex items-center gap-1 cursor-pointer hover:bg-slate-50"
            >
              <Crosshair className="w-3 h-3" />
              <span>{lang === 'te' ? 'రీట్రై GPS' : 'Retry GPS'}</span>
            </button>
          </div>
        </div>
        {gpsAccuracyM !== null && (
          <span className="sr-only">GPS accuracy {gpsAccuracyM} meters</span>
        )}
        {gpsError && (
          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900">
            {gpsError}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <div className="md:col-span-5 relative space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-extrabold text-[#2563EB] flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" />
                {flowTab === 'receiving' ? t.pickupSenderLabel : t.pickupPointLabel}
              </label>
              <button
                type="button"
                onClick={() => {
                  userPinnedPickupRef.current = false;
                  setActiveMapPin('pickup');
                  captureLiveGps(false, 'pickup');
                }}
                disabled={gpsTargetLoading === 'pickup'}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                {gpsTargetLoading === 'pickup' ? (
                  <LoaderCircle className="w-3 h-3 animate-spin" />
                ) : (
                  <Crosshair className="w-3 h-3" />
                )}
                <span>{gpsTargetLoading === 'pickup' ? t.locatingLabel : t.useLiveLocation}</span>
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={pickupAddress}
                onChange={(e) => handlePickupChange(e.target.value)}
                onFocus={() => {
                  setActiveMapPin('pickup');
                  setPickupFocused(true);
                  setDropFocused(false);
                }}
                onBlur={() => {
                  window.setTimeout(() => setPickupFocused(false), 180);
                }}
                placeholder={
                  gpsTargetLoading === 'pickup'
                    ? lang === 'te'
                      ? 'లైవ్ పికప్ లొకేషన్ తీసుకుంటోంది...'
                      : 'Detecting your live pickup location...'
                    : t.enterPickupOrGpsPlaceholder
                }
                className={`w-full min-h-[44px] pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border rounded-xl text-slate-900 focus:outline-none focus:bg-white transition-colors ${
                  activeMapPin === 'pickup' ? 'border-[#2563EB] ring-2 ring-blue-100' : 'border-slate-200'
                }`}
              />
            </div>
            {pickupFocused && pickupSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-[500] bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                {pickupSuggestions.map((item) => (
                  <button
                    key={`${item.label}-${item.coord.lat}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      userPinnedPickupRef.current = true;
                      pickupGeoSeqRef.current++;
                      stopWatching();
                      setGpsTargetLoading(null);
                      setPickupCoord(item.coord);
                      setPickupSet(true);
                      setPickupAddress(item.label);
                      setPickupSuggestions([]);
                      setPickupFocused(false);
                    }}
                    className="w-full text-left px-3 py-2.5 text-xs font-medium text-slate-800 hover:bg-blue-50 flex items-center gap-2 border-b border-slate-100 last:border-none cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="md:col-span-2 flex items-center justify-center md:pt-6">
            <button
              type="button"
              onClick={handleSwapLocations}
              aria-label="Swap pickup and drop locations"
              className="min-w-[44px] min-h-[44px] rounded-xl border border-orange-200 bg-orange-50 hover:bg-orange-100 text-[#2B1406] hover:text-[#EA580C] flex items-center justify-center transition-colors cursor-pointer tap-spring"
            >
              <ArrowUpDown className="w-4 h-4" />
            </button>
          </div>

          <div className="md:col-span-5 relative space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-extrabold text-rose-600 flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                {flowTab === 'sending' ? t.dropRecipientLabel : t.dropPointLabel}
              </label>
              <button
                type="button"
                onClick={() => {
                  userPinnedDropRef.current = false;
                  setActiveMapPin('drop');
                  captureLiveGps(false, 'drop');
                }}
                disabled={gpsTargetLoading === 'drop'}
                className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
              >
                {gpsTargetLoading === 'drop' ? (
                  <LoaderCircle className="w-3 h-3 animate-spin" />
                ) : (
                  <Crosshair className="w-3 h-3" />
                )}
                <span>{gpsTargetLoading === 'drop' ? t.locatingLabel : t.useLiveLocation}</span>
              </button>
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={dropAddress}
                onChange={(e) => handleDropChange(e.target.value)}
                onFocus={() => {
                  setActiveMapPin('drop');
                  setDropFocused(true);
                  setPickupFocused(false);
                }}
                onBlur={() => {
                  window.setTimeout(() => setDropFocused(false), 180);
                }}
                placeholder={
                  gpsTargetLoading === 'drop'
                    ? lang === 'te'
                      ? 'లైవ్ డ్రాప్ లొకేషన్ తీసుకుంటోంది...'
                      : 'Detecting live drop location...'
                    : t.searchDropOrMapPlaceholder
                }
                className={`w-full min-h-[44px] pl-9 pr-3 py-2 text-xs sm:text-sm bg-slate-50 border rounded-xl text-slate-900 focus:outline-none focus:bg-white transition-colors ${
                  activeMapPin === 'drop' ? 'border-rose-500 ring-2 ring-rose-100' : 'border-slate-200'
                }`}
              />
            </div>
            {dropFocused && dropSuggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 z-[500] bg-white border border-slate-200 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                {dropSuggestions.map((item) => (
                  <button
                    key={`${item.label}-${item.coord.lat}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      userPinnedDropRef.current = true;
                      dropGeoSeqRef.current++;
                      setDropCoord(item.coord);
                      setDropSet(true);
                      setDropAddress(item.label);
                      setDropSuggestions([]);
                      setDropFocused(false);
                    }}
                    className="w-full text-left px-3 py-2.5 text-xs font-medium text-slate-800 hover:bg-rose-50 flex items-center gap-2 border-b border-slate-100 last:border-none cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {(['SpotDelivery', 'SameDayDelivery', 'Courier'] as CourierMode[]).map((mode) => {
            const selected = courierMode === mode;
            const title =
              mode === 'SpotDelivery'
                ? t.spotDeliveryOption
                : mode === 'SameDayDelivery'
                  ? t.sameDayOption
                  : t.standardCourierOption;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => setCourierMode(mode)}
                className={`text-left p-3 rounded-2xl border transition-all cursor-pointer ${
                  selected
                    ? 'bg-orange-50 border-[#EA580C] shadow-xs'
                    : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold ${selected ? 'text-[#C2410C]' : 'text-slate-800'}`}>
                    {title}
                  </span>
                  <Bike className={`w-4 h-4 shrink-0 ${selected ? 'text-[#EA580C]' : 'text-slate-400'}`} />
                </div>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-gradient-to-br from-[#231107] to-[#3B1D0B] text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border border-[#FACC15]/35">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 text-xs text-orange-100/85">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Sparkles className="w-3.5 h-3.5 text-[#FACC15]" />
                {t.routeDistanceLabel}:{' '}
                <strong className="text-white font-mono">
                  {!pickupSet || !dropSet ? '—' : loadingRoute ? '...' : `${distanceKm} km`}
                </strong>
              </span>
              {pickupSet && dropSet && routeSummary?.durationMin && (
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span>·</span>
                  <span>
                    {t.routeDurationLabel}:{' '}
                    <strong className="text-white font-mono">~{routeSummary.durationMin} min</strong>
                  </span>
                </span>
              )}
            </div>
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono text-[#FACC15] tabular-nums">
                {pickupSet && dropSet ? `₹${fareInr}` : '₹30+'}
              </span>
              <span className="text-[11px] text-orange-100/85">
                {pickupSet && dropSet
                  ? t.spotFareRuleSub
                  : lang === 'te'
                    ? 'ఖచ్చితమైన ధర కోసం పికప్ & డ్రాప్ ఎంచుకోండి'
                    : 'Set pickup & drop for exact fare'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleContinueBook}
            className="min-h-[48px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FF6B00] to-[#EA580C] hover:brightness-110 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-8px_rgba(234,88,12,0.65)] whitespace-nowrap shrink-0 cursor-pointer tap-spring"
          >
            <span>{t.continueBtnLabel}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {validationMsg && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
            {validationMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold text-slate-600">{t.tapMapHint}:</span>
            <button
              type="button"
              onClick={() => setActiveMapPin('pickup')}
              className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                activeMapPin === 'pickup'
                  ? 'bg-[#2563EB] text-white border-[#2563EB]'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-blue-300'
              }`}
            >
              P · {t.pinPickupMode}
            </button>
            <button
              type="button"
              onClick={() => setActiveMapPin('drop')}
              className={`min-h-[34px] px-3 py-1 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                activeMapPin === 'drop'
                  ? 'bg-rose-600 text-white border-rose-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300'
              }`}
            >
              D · {t.pinDropMode}
            </button>
          </div>
        </div>

        <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-inner bg-slate-100">
          <div id="live-osm-map" ref={mapContainerRef} className="w-full h-[260px] sm:h-[320px] z-0" />
          <button
            type="button"
            onClick={() => {
              const target = flowTab === 'receiving' ? 'drop' : 'pickup';
              if (target === 'pickup') userPinnedPickupRef.current = false;
              else userPinnedDropRef.current = false;
              setActiveMapPin(target);
              captureLiveGps(false, target);
            }}
            aria-label={lang === 'te' ? 'నా లైవ్ లొకేషన్‌కి వెళ్లండి' : 'Center on my live GPS location'}
            className="absolute top-3 right-3 z-[450] min-h-[38px] px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-[#2563EB] border border-blue-200 shadow-md text-[11px] font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {gpsTargetLoading ? (
              <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Crosshair className="w-3.5 h-3.5" />
            )}
            <span>{lang === 'te' ? 'లైవ్ GPS' : 'My GPS'}</span>
          </button>
          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="absolute bottom-3 right-3 z-[450] min-h-[38px] px-3 py-1.5 rounded-xl bg-white/95 hover:bg-white text-slate-800 border border-slate-200 shadow-md text-[11px] font-bold inline-flex items-center gap-1.5"
          >
            <Navigation className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{t.trackingOpenLiveMapBtn}</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </a>
        </div>
      </div>
    </div>
  );
}
