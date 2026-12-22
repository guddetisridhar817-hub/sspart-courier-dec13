import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ArrowUpDown,
  CheckCircle2,
  Crosshair,
  ExternalLink,
  LoaderCircle,
  Map as MapIcon,
  MapPin,
  Package,
  X,
  Zap,
} from 'lucide-react';
import {
  calculateCourierFare,
  haversineKm,
  LOCALITY_COORDS,
  SPOT_MAP_DEFAULT_COORD,
} from '../constants';
import type {Coord, CourierMode, Lang} from '../types';
import {
  fetchActualRoadDistance,
  reverseGeocodeSpotCoord,
  searchOsmNominatim,
  type PlaceSuggestion,
} from './SpotCourierMapSection';

interface RouteHandoffPayload {
  pickupLabel: string;
  dropLabel: string;
  pickupCoord: Coord;
  dropCoord: Coord;
}

interface InstantCourierCardModalProps {
  isOpen: boolean;
  lang: Lang;
  onClose: () => void;
  onOpenMapView: (currentRoute: RouteHandoffPayload) => void;
  onNotify?: (message: string) => void;
  onConfirmInstantRoute: (route: {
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

export function InstantCourierCardModal({
  isOpen,
  lang,
  onClose,
  onOpenMapView,
  onNotify,
  onConfirmInstantRoute,
}: InstantCourierCardModalProps) {
  const [pickupLabel, setPickupLabel] = useState(
    lang === 'te' ? 'వనస్థలీపురం, Hyderabad' : 'Vanasthalipuram, Hyderabad'
  );
  const [dropLabel, setDropLabel] = useState(
    lang === 'te' ? 'ఎల్బీ నగర్, Hyderabad' : 'LB Nagar, Hyderabad'
  );
  const [pickupCoord, setPickupCoord] = useState<Coord>(SPOT_MAP_DEFAULT_COORD);
  const [dropCoord, setDropCoord] = useState<Coord>(LOCALITY_COORDS['LB Nagar']);
  const [editingPin, setEditingPin] = useState<'pickup' | 'drop' | null>(null);
  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);

  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsLocked, setGpsLocked] = useState(false);
  const [gpsAccuracyM, setGpsAccuracyM] = useState<number | null>(null);
  const [gpsStatusMsg, setGpsStatusMsg] = useState('');

  const [roadDistanceKm, setRoadDistanceKm] = useState<number | null>(null);
  const [roadDurationMin, setRoadDurationMin] = useState<number | null>(null);
  const [loadingRoute, setLoadingRoute] = useState(false);

  const userEditedPickupRef = useRef(false);
  const searchSeqRef = useRef(0);
  const searchDebounceRef = useRef<number | null>(null);

  const applyGpsPosition = useCallback(
    async (pos: GeolocationPosition, pin: 'pickup' | 'drop', silentToast = false) => {
      const next: Coord = {
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
      };
      const acc =
        typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
          ? Math.round(pos.coords.accuracy)
          : null;

      if (pin === 'pickup') {
        setPickupCoord(next);
        setPickupLabel(lang === 'te' ? 'లొకేషన్ పేరు తీసుకుంటోంది...' : 'Resolving street address...');
      } else {
        setDropCoord(next);
        setDropLabel(lang === 'te' ? 'లొకేషన్ పేరు తీసుకుంటోంది...' : 'Resolving street address...');
      }

      setGpsLocked(true);
      setGpsAccuracyM(acc);
      setGpsLoading(false);
      setGpsStatusMsg(
        lang === 'te'
          ? `లైవ్ GPS సెట్ అయింది${acc ? ` (±${acc}m)` : ''}`
          : `Live GPS active${acc ? ` (±${acc}m)` : ''}`
      );

      const address = await reverseGeocodeSpotCoord(next, lang);
      if (pin === 'pickup') {
        setPickupLabel(address);
      } else {
        setDropLabel(address);
      }
      if (!silentToast) {
        onNotify?.(
          lang === 'te' ? `లైవ్ లొకేషన్ సెట్ అయింది: ${address}` : `Live location set: ${address}`
        );
      }
    },
    [lang, onNotify]
  );

  const captureLiveGps = useCallback(
    (pin: 'pickup' | 'drop' = 'pickup', silent = false) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGpsLoading(false);
        setGpsLocked(false);
        setGpsStatusMsg(
          lang === 'te'
            ? 'GPS అందుబాటులో లేదు — పికప్ టైప్ చేయండి'
            : 'GPS unavailable — search pickup area'
        );
        if (!silent) {
          onNotify?.(
            lang === 'te'
              ? 'మీ ఫోన్‌లో GPS అందుబాటులో లేదు.'
              : 'GPS is not available on this device.'
          );
        }
        return;
      }

      setGpsLoading(true);
      setEditingPin(null);
      setSuggestions([]);
      setGpsStatusMsg(
        lang === 'te'
          ? 'మీ లైవ్ Google / GPS లొకేషన్ తీసుకుంటోంది...'
          : 'Fetching your live Google / GPS location...'
      );

      const onFinalError = (err: GeolocationPositionError) => {
        setGpsLoading(false);
        setGpsLocked(false);
        setGpsAccuracyM(null);
        const msg =
          err.code === err.PERMISSION_DENIED
            ? lang === 'te'
              ? 'లొకేషన్ పర్మిషన్ Allow చేయండి లేదా పికప్ టైప్ చేయండి'
              : 'Allow location permission or search pickup area'
            : lang === 'te'
              ? 'GPS దొరకలేదు — మళ్ళీ GPS నొక్కండి లేదా టైప్ చేయండి'
              : 'Could not lock GPS — tap GPS again or search area';
        setGpsStatusMsg(msg);
        if (!silent) onNotify?.(msg);
      };

      navigator.geolocation.getCurrentPosition(
        (pos) => {
          void applyGpsPosition(pos, pin, silent);
        },
        (err) => {
          if (err.code === err.PERMISSION_DENIED) {
            onFinalError(err);
            return;
          }
          // Fallback to Wi-Fi / mobile network location for indoor reliability
          navigator.geolocation.getCurrentPosition(
            (fallbackPos) => {
              void applyGpsPosition(fallbackPos, pin, silent);
            },
            (fallbackErr) => onFinalError(fallbackErr),
            {enableHighAccuracy: false, timeout: 12000, maximumAge: 60000}
          );
        },
        {enableHighAccuracy: true, timeout: 9000, maximumAge: 10000}
      );
    },
    [applyGpsPosition, lang, onNotify]
  );

  // Lock body scroll & Escape handler
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
      if (searchDebounceRef.current !== null) window.clearTimeout(searchDebounceRef.current);
    };
  }, [isOpen, onClose]);

  // Automatically fetch customer's live GPS location when Instant card opens
  useEffect(() => {
    if (!isOpen) return;
    if (!userEditedPickupRef.current) {
      captureLiveGps('pickup', true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  // Recalculate live road distance & ETA whenever pickup/drop changes
  useEffect(() => {
    if (!isOpen) return;
    let cancelled = false;
    setLoadingRoute(true);
    const calcFallback = () =>
      Math.max(
        1,
        Number(
          (
            haversineKm(pickupCoord.lat, pickupCoord.lng, dropCoord.lat, dropCoord.lng) * 1.25
          ).toFixed(1)
        )
      );

    fetchActualRoadDistance(pickupCoord, dropCoord)
      .then((res) => {
        if (cancelled) return;
        if (res && res.distanceKm > 0) {
          setRoadDistanceKm(Number(res.distanceKm.toFixed(1)));
          setRoadDurationMin(res.durationMin || Math.max(5, Math.round(res.distanceKm * 3.5)));
        } else {
          const est = calcFallback();
          setRoadDistanceKm(est);
          setRoadDurationMin(Math.max(5, Math.round(est * 3.5)));
        }
      })
      .catch(() => {
        if (cancelled) return;
        const est = calcFallback();
        setRoadDistanceKm(est);
        setRoadDurationMin(Math.max(5, Math.round(est * 3.5)));
      })
      .finally(() => {
        if (!cancelled) setLoadingRoute(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, pickupCoord, dropCoord]);

  const distanceKm = useMemo(() => {
    if (roadDistanceKm && roadDistanceKm > 0) return roadDistanceKm;
    return Math.max(
      1,
      Number(
        (
          haversineKm(pickupCoord.lat, pickupCoord.lng, dropCoord.lat, dropCoord.lng) * 1.25
        ).toFixed(1)
      )
    );
  }, [roadDistanceKm, pickupCoord, dropCoord]);

  const durationMins = useMemo(() => {
    if (roadDurationMin && roadDurationMin > 0) return roadDurationMin;
    return Math.max(5, Math.round(distanceKm * 3.5));
  }, [roadDurationMin, distanceKm]);

  const fareInr = useMemo(() => calculateCourierFare(distanceKm, 'SpotDelivery'), [distanceKm]);

  const runPlaceSearch = (pin: 'pickup' | 'drop', query: string) => {
    if (searchDebounceRef.current !== null) window.clearTimeout(searchDebounceRef.current);
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      setSearchingPlaces(false);
      return;
    }
    setSearchingPlaces(true);
    const seq = ++searchSeqRef.current;
    searchDebounceRef.current = window.setTimeout(() => {
      void searchOsmNominatim(trimmed, lang)
        .then((items) => {
          if (seq === searchSeqRef.current && editingPin === pin) {
            setSuggestions(items);
          }
        })
        .finally(() => {
          if (seq === searchSeqRef.current) setSearchingPlaces(false);
        });
    }, 260);
  };

  const handleSwap = () => {
    userEditedPickupRef.current = true;
    setPickupCoord(dropCoord);
    setDropCoord(pickupCoord);
    setPickupLabel(dropLabel);
    setDropLabel(pickupLabel);
    setSuggestions([]);
    setEditingPin(null);
  };

  const handleConfirm = () => {
    if (!pickupLabel.trim() || !dropLabel.trim()) {
      onNotify?.(
        lang === 'te'
          ? 'దయచేసి పికప్ & డ్రాప్ లొకేషన్లు ఎంచుకోండి.'
          : 'Please enter both pickup and drop locations.'
      );
      return;
    }
    onConfirmInstantRoute({
      pickupLabel: pickupLabel.trim(),
      dropLabel: dropLabel.trim(),
      pickupCoord,
      dropCoord,
      distanceKm,
      durationMins,
      fareInr,
      courierMode: 'SpotDelivery',
    });
  };

  if (!isOpen) return null;

  const isLongTrip = distanceKm >= 15;
  const durationDisplay =
    durationMins >= 60
      ? `${Math.floor(durationMins / 60)} hr ${durationMins % 60} min`
      : `${durationMins} min`;

  const googleMapsPickupUrl = `https://www.google.com/maps?q=${pickupCoord.lat},${pickupCoord.lng}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'te' ? 'ఇన్‌స్టంట్ కొరియర్' : 'Instant Courier'}
      onClick={onClose}
      className="fixed inset-0 z-[88] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => {
          e.stopPropagation();
          setEditingPin(null);
          setSuggestions([]);
        }}
        className="w-full max-w-[400px] bg-white rounded-[28px] shadow-[0_32px_80px_-16px_rgba(2,6,23,0.85)] border-2 border-slate-900/15 p-5 space-y-4 text-slate-950 animate-[slideUpModal_0.2s_cubic-bezier(0.16,1,0.3,1)] max-h-[92vh] overflow-y-auto"
      >
        {/* Top Row: Black Badge + Close Button */}
        <div className="flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl bg-slate-950 text-white px-3.5 py-2 text-sm font-extrabold tracking-tight shadow-sm">
            <Zap className="w-4 h-4 text-[#FACC15]" strokeWidth={2.4} />
            <span>{lang === 'te' ? 'ఇన్‌స్టంట్ కొరియర్' : 'Instant Courier'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
            className="w-11 h-11 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-900 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" strokeWidth={2.4} />
          </button>
        </div>

        {/* Big Bold Fare */}
        <div className="space-y-2.5">
          <p className="text-[44px] sm:text-5xl font-black tracking-tight text-slate-950 font-mono tabular-nums leading-none">
            {loadingRoute ? '₹...' : `₹${fareInr}`}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-900">
              {lang === 'te' ? 'క్యాష్ / UPI పేమెంట్' : 'Cash / UPI payment'}
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-900">
              <Package className="w-3.5 h-3.5 text-slate-800" />
              <span>{lang === 'te' ? '₹30 ≤3 కి.మీ' : '₹30 ≤ 3 km'}</span>
            </span>
          </div>
        </div>

        {/* Live GPS status strip */}
        <div
          className={`rounded-xl px-3 py-2 text-[11px] font-bold flex items-center justify-between gap-2 border ${
            gpsLocked
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : gpsLoading
                ? 'bg-sky-50 border-sky-200 text-sky-800'
                : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
            {gpsLoading ? (
              <LoaderCircle className="w-3.5 h-3.5 animate-spin shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">
              {gpsStatusMsg || (lang === 'te' ? 'లైవ్ GPS సిద్ధం' : 'Live GPS ready')}
            </span>
          </span>
          {gpsLocked && (
            <a
              href={googleMapsPickupUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-1 text-emerald-900 underline shrink-0"
            >
              <span>Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
        {gpsAccuracyM !== null && (
          <span className="sr-only">Live GPS accuracy {gpsAccuracyM} meters</span>
        )}

        <hr className="border-slate-200" />

        {/* Vertical Route Timeline */}
        <div className="relative flex gap-3 items-stretch">
          {/* Timeline graphic */}
          <div className="flex flex-col items-center pt-2 pb-2 shrink-0" aria-hidden="true">
            <span className="w-3 h-3 rounded-full border-[2.5px] border-slate-950 bg-white shrink-0" />
            <span className="w-[2.5px] flex-1 bg-slate-950 my-1 min-h-[48px]" />
            <span className="w-3 h-3 rounded-[2px] border-[2.5px] border-slate-950 bg-white shrink-0" />
          </div>

          {/* Pickup & Drop Controls */}
          <div className="flex-1 min-w-0 space-y-3" onClick={(e) => e.stopPropagation()}>
            {/* Pickup */}
            <div className="relative space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-slate-950">
                  {lang === 'te' ? 'పికప్ పాయింట్' : 'Pickup point'}
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSwap}
                    aria-label="Swap pickup and drop"
                    className="inline-flex items-center gap-0.5 text-[11px] font-bold text-slate-600 hover:text-slate-950 cursor-pointer"
                  >
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      userEditedPickupRef.current = false;
                      captureLiveGps('pickup', false);
                    }}
                    disabled={gpsLoading}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#2563EB] hover:underline cursor-pointer disabled:opacity-60"
                  >
                    {gpsLoading ? (
                      <LoaderCircle className="w-3 h-3 animate-spin" />
                    ) : (
                      <Crosshair className="w-3 h-3" />
                    )}
                    <span>{lang === 'te' ? 'లైవ్ GPS' : 'Live GPS'}</span>
                  </button>
                </div>
              </div>
              <input
                type="text"
                value={pickupLabel}
                onFocus={() => {
                  setEditingPin('pickup');
                  runPlaceSearch('pickup', pickupLabel);
                }}
                onChange={(e) => {
                  userEditedPickupRef.current = true;
                  setPickupLabel(e.target.value);
                  setEditingPin('pickup');
                  runPlaceSearch('pickup', e.target.value);
                }}
                placeholder={lang === 'te' ? 'పికప్ ఏరియా టైప్ చేయండి' : 'Search pickup area'}
                className="w-full rounded-xl bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-slate-900 px-3 py-2 text-sm font-semibold text-slate-800 focus:outline-none transition-colors"
              />
              {editingPin === 'pickup' && (suggestions.length > 0 || searchingPlaces) && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-xl max-h-44 overflow-y-auto">
                  {searchingPlaces && suggestions.length === 0 && (
                    <div className="px-3 py-2 text-xs text-slate-500 flex items-center gap-1.5">
                      <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                      <span>{lang === 'te' ? 'వెతుకుతోంది...' : 'Searching places...'}</span>
                    </div>
                  )}
                  {suggestions.map((item) => (
                    <button
                      key={`${item.label}-${item.coord.lat}`}
                      type="button"
                      onClick={() => {
                        userEditedPickupRef.current = true;
                        setPickupLabel(item.label);
                        setPickupCoord(item.coord);
                        setGpsLocked(false);
                        setSuggestions([]);
                        setEditingPin(null);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 flex items-center gap-2 border-b border-slate-100 last:border-none cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Drop */}
            <div className="relative space-y-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold text-slate-950 font-mono tabular-nums">
                  {loadingRoute ? '...' : `${durationDisplay} (${distanceKm} km)`}
                </p>
                <button
                  type="button"
                  onClick={() => captureLiveGps('drop', false)}
                  disabled={gpsLoading}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-rose-600 hover:underline cursor-pointer disabled:opacity-60"
                >
                  <Crosshair className="w-3 h-3" />
                  <span>{lang === 'te' ? 'డ్రాప్ GPS' : 'Drop GPS'}</span>
                </button>
              </div>
              <input
                type="text"
                value={dropLabel}
                onFocus={() => {
                  setEditingPin('drop');
                  runPlaceSearch('drop', dropLabel);
                }}
                onChange={(e) => {
                  setDropLabel(e.target.value);
                  setEditingPin('drop');
                  runPlaceSearch('drop', e.target.value);
                }}
                placeholder={lang === 'te' ? 'డ్రాప్ ఏరియా టైప్ చేయండి' : 'Search drop area'}
                className="w-full rounded-xl bg-slate-50 hover:bg-slate-100 focus:bg-white border border-slate-200 focus:border-slate-900 px-3 py-2 text-sm font-semibold text-slate-800 focus:outline-none transition-colors"
              />
              {editingPin === 'drop' && (suggestions.length > 0 || searchingPlaces) && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 bg-white border border-slate-200 rounded-xl shadow-xl max-h-44 overflow-y-auto">
                  {searchingPlaces && suggestions.length === 0 && (
                    <div className="px-3 py-2 text-xs text-slate-500 flex items-center gap-1.5">
                      <LoaderCircle className="w-3.5 h-3.5 animate-spin" />
                      <span>{lang === 'te' ? 'వెతుకుతోంది...' : 'Searching places...'}</span>
                    </div>
                  )}
                  {suggestions.map((item) => (
                    <button
                      key={`${item.label}-${item.coord.lat}`}
                      type="button"
                      onClick={() => {
                        setDropLabel(item.label);
                        setDropCoord(item.coord);
                        setSuggestions([]);
                        setEditingPin(null);
                      }}
                      className="w-full text-left px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 flex items-center gap-2 border-b border-slate-100 last:border-none cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Trip Badge Pill */}
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-extrabold text-slate-900">
            <Zap className="w-3.5 h-3.5 text-amber-500" strokeWidth={2.5} />
            <span>
              {isLongTrip
                ? lang === 'te'
                  ? `లాంగ్ ట్రిప్ (${distanceKm} కి.మీ)`
                  : `Long trip (${distanceKm} km)`
                : lang === 'te'
                  ? 'తక్షణ డెలివరీ (ఫాస్ట్ పికప్)'
                  : 'Instant pickup (Express delivery)'}
            </span>
          </span>
        </div>

        {/* Bottom Actions: Map icon + Solid Black Confirm Button */}
        <div className="flex items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() =>
              onOpenMapView({
                pickupLabel: pickupLabel.trim(),
                dropLabel: dropLabel.trim(),
                pickupCoord,
                dropCoord,
              })
            }
            aria-label={lang === 'te' ? 'మ్యాప్‌లో చూడండి' : 'Open route map'}
            title={lang === 'te' ? 'మ్యాప్‌లో పిన్ సెట్ చేయండి' : 'Pick pins on map'}
            className="w-14 h-14 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-950 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
          >
            <MapIcon className="w-6 h-6" strokeWidth={2} />
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="flex-1 h-14 rounded-2xl bg-slate-950 hover:bg-slate-800 text-white text-base font-extrabold tracking-tight flex items-center justify-center shadow-lg cursor-pointer transition-colors tap-spring"
          >
            {lang === 'te' ? 'ఇన్‌స్టంట్ బుక్ చేయండి' : 'Confirm Instant'}
          </button>
        </div>
      </div>
    </div>
  );
}
