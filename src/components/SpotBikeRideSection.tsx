import {type FormEvent, type RefObject, useEffect, useRef, useState} from 'react';
import {
  Bike,
  CheckCircle2,
  Clock,
  LoaderCircle,
  LocateFixed,
  MapPin,
  Navigation,
  Phone,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import {
  calculateBikeRideFare,
  tryResolveLocalityCoord,
} from '../constants';
import type {Booking, Coord, Lang} from '../types';
import {DefaultTrolleyVehicleCard} from './DefaultTrolleyBadge';
import {DriverSelfieAvatar} from './DriverSelfieAvatar';
import {RideCancelPanel} from './RideCancelPanel';
import {
  fetchActualRoadDistance,
  type PlaceSuggestion,
  searchOsmNominatim,
} from './SpotCourierMapSection';

export interface DirectBikeRideInput {
  pickup: string;
  drop: string;
  phone: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  distanceKm?: number;
  estimatedAmount?: number;
}

interface SpotBikeRidePanelProps {
  lang: Lang;
  defaultPhone?: string;
  panelRef?: RefObject<HTMLDivElement | null>;
  triggerLocationNonce?: number;
  onNotify?: (message: string) => void;
  onSubmitDirectBikeRide?: (
    input: DirectBikeRideInput
  ) => Promise<{ok: boolean; booking?: Booking; error?: string}>;
  onCancelBikeRide?: (
    bookingId: number,
    docId?: string,
    cancelMeta?: {cancelledBy?: 'customer' | 'rider' | 'admin'; cancellationReason?: string}
  ) => Promise<void> | void;
  liveBikeRides?: Booking[];
  onTrackBooking?: (booking: Booking) => void;
  compact?: boolean;
  onClose?: () => void;
}

export function SpotBikeRideCard({
  lang,
  onClick,
}: {
  lang: Lang;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left bento-card bento-card-interactive rounded-2xl p-4 sm:p-5 border-2 border-blue-200/90 hover:border-blue-400 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="w-11 h-11 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-center text-[#1D4ED8] shadow-2xs transition-transform duration-150 group-hover:scale-105">
            <Bike className="w-5 h-5" strokeWidth={2.2} />
          </div>
          <span className="text-[11px] font-bold text-[#1D4ED8] whitespace-nowrap">
            {lang === 'te' ? 'డైరెక్ట్ డిస్పాచ్' : 'Direct Ride'}
          </span>
        </div>
        <div className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
          {lang === 'te' ? 'స్పాట్ బైక్ రైడ్' : 'Spot Bike Ride'}
        </div>
        <div className="text-[11px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
          {lang === 'te'
            ? 'లైవ్ లొకేషన్ నుండి డ్రైవర్లకు డైరెక్ట్ బైక్ రైడ్ బుకింగ్'
            : 'Direct bike ride dispatch from your live location'}
        </div>
      </div>
      <div className="text-[11px] font-bold text-[#2563EB] mt-2.5">
        {lang === 'te' ? 'ఇప్పుడే బుక్ చేయండి →' : 'Book now →'}
      </div>
    </button>
  );
}

export function SpotBikeRideBookingPanel({
  lang,
  defaultPhone = '',
  panelRef,
  triggerLocationNonce = 0,
  onNotify,
  onSubmitDirectBikeRide,
  onCancelBikeRide,
  liveBikeRides = [],
  onTrackBooking,
  compact = false,
  onClose,
}: SpotBikeRidePanelProps) {
  const [pickup, setPickup] = useState('');
  const [pickupCoord, setPickupCoord] = useState<Coord | null>(null);
  const [drop, setDrop] = useState('');
  const [dropCoord, setDropCoord] = useState<Coord | null>(null);
  const [phone, setPhone] = useState(() => defaultPhone.replace(/\D/g, '').slice(-10));
  const [pickupSuggestions, setPickupSuggestions] = useState<PlaceSuggestion[]>([]);
  const [dropSuggestions, setDropSuggestions] = useState<PlaceSuggestion[]>([]);
  const [showPickupSuggestions, setShowPickupSuggestions] = useState(false);
  const [showDropSuggestions, setShowDropSuggestions] = useState(false);
  const [isCalculatingRoute, setIsCalculatingRoute] = useState(false);
  const [routeDistanceKm, setRouteDistanceKm] = useState<number | null>(null);
  const [routeDurationMin, setRouteDurationMin] = useState<number | null>(null);
  const [calculatedFareInr, setCalculatedFareInr] = useState<number | null>(null);
  const [routeError, setRouteError] = useState('');
  const [routeNonce, setRouteNonce] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [statusTone, setStatusTone] = useState<'info' | 'success' | 'error'>('info');
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastDispatchedRide, setLastDispatchedRide] = useState<Booking | null>(null);
  const [cancellingRideKey, setCancellingRideKey] = useState<string | null>(null);
  const [isCancellingRide, setIsCancellingRide] = useState(false);

  const pickupEditSeqRef = useRef(0);
  const dropEditSeqRef = useRef(0);
  const manualPickupRef = useRef(false);
  const watchIdRef = useRef<number | null>(null);
  const watchStopTimerRef = useRef<number | null>(null);
  const bestAccuracyRef = useRef<number>(Number.POSITIVE_INFINITY);
  const didMountLocRef = useRef(false);
  const langRef = useRef(lang);
  const onNotifyRef = useRef(onNotify);

  langRef.current = lang;
  onNotifyRef.current = onNotify;

  useEffect(() => {
    const cleanDefault = defaultPhone.replace(/\D/g, '').slice(-10);
    if (cleanDefault && !phone) {
      setPhone(cleanDefault);
    }
  }, [defaultPhone, phone]);

  const stopGpsWatch = () => {
    if (watchStopTimerRef.current !== null) {
      window.clearTimeout(watchStopTimerRef.current);
      watchStopTimerRef.current = null;
    }
    if (
      watchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopGpsWatch();
  }, []);

  const applyGpsPosition = (pos: GeolocationPosition, notifyUser: boolean) => {
    if (manualPickupRef.current) return;
    const latNum = Number(pos.coords.latitude.toFixed(6));
    const lngNum = Number(pos.coords.longitude.toFixed(6));
    const accuracy =
      typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
        ? pos.coords.accuracy
        : 9999;

    bestAccuracyRef.current = Math.min(bestAccuracyRef.current, accuracy);
    const capturedCoord = {lat: latNum, lng: lngNum};
    const googleMapsLink = `https://maps.google.com/?q=${latNum},${lngNum}`;
    pickupEditSeqRef.current += 1;

    setPickupCoord(capturedCoord);
    setPickup(googleMapsLink);
    setPickupSuggestions([]);
    setShowPickupSuggestions(false);
    setIsLocating(false);

    if (notifyUser) {
      const msg =
        langRef.current === 'te'
          ? 'లైవ్ GPS లొకేషన్ లింక్ సెట్ అయింది!'
          : 'Live GPS location link captured!';
      setStatusTone('success');
      setStatusMessage(msg);
      onNotifyRef.current?.(msg);
    } else {
      setStatusMessage('');
    }
  };

  const capturePickupLocation = (silent: boolean) => {
    if (!silent) {
      manualPickupRef.current = false;
      setIsLocating(true);
      setStatusTone('info');
      setStatusMessage(
        langRef.current === 'te'
          ? 'ఖచ్చితమైన లైవ్ GPS లొకేషన్ తీసుకుంటోంది...'
          : 'Fetching exact live GPS location...'
      );
    }

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setIsLocating(false);
      if (!silent) {
        setStatusTone('info');
        setStatusMessage(
          langRef.current === 'te'
            ? 'ఈ బ్రౌజర్‌లో GPS సపోర్ట్ లేదు. దయచేసి పికప్ ప్రాంతం టైప్ చేయండి.'
            : 'GPS is not supported in this browser. Please type your pickup area.'
        );
      }
      return;
    }

    stopGpsWatch();
    bestAccuracyRef.current = Number.POSITIVE_INFINITY;
    let lockedInThisRun = false;
    let notifiedInThisRun = false;

    const handlePos = (pos: GeolocationPosition, isWatch: boolean) => {
      if (manualPickupRef.current) {
        stopGpsWatch();
        return;
      }
      const accuracy =
        typeof pos.coords.accuracy === 'number' && Number.isFinite(pos.coords.accuracy)
          ? pos.coords.accuracy
          : 9999;

      if (lockedInThisRun && isWatch && accuracy > bestAccuracyRef.current && accuracy > 50) {
        return;
      }

      const shouldNotify = !silent && !notifiedInThisRun;
      lockedInThisRun = true;
      if (shouldNotify) notifiedInThisRun = true;
      applyGpsPosition(pos, shouldNotify);

      if (isWatch && accuracy <= 35) {
        stopGpsWatch();
      }
    };

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        handlePos(pos, false);
      },
      (err) => {
        if (lockedInThisRun) return;
        if (err.code === err.PERMISSION_DENIED) {
          stopGpsWatch();
          setIsLocating(false);
          if (!silent) {
            setStatusTone('info');
            setStatusMessage(
              langRef.current === 'te'
                ? 'దయచేసి బ్రౌజర్‌లో Location (GPS) అనుమతి Allow చేయండి లేదా పికప్ ప్రాంతం టైప్ చేయండి.'
                : 'Please allow Location (GPS) permission in your browser or type your pickup area.'
            );
          }
          return;
        }

        // High-accuracy GPS timed out or unavailable; try device network/Wi-Fi geolocation without third-party IP guessing
        navigator.geolocation.getCurrentPosition(
          (pos2) => {
            if (!lockedInThisRun) {
              handlePos(pos2, false);
            }
          },
          () => {
            if (!lockedInThisRun) {
              setIsLocating(false);
              if (!silent) {
                setStatusTone('info');
                setStatusMessage(
                  langRef.current === 'te'
                    ? 'GPS సిగ్నల్ అందలేదు. దయచేసి Location ఆన్ చేసి మళ్లీ నొక్కండి లేదా పికప్ టైప్ చేయండి.'
                    : 'Could not lock GPS signal yet. Please enable device Location and retry, or type pickup.'
                );
              }
            }
          },
          {enableHighAccuracy: false, timeout: 10000, maximumAge: 60000}
        );
      },
      {enableHighAccuracy: true, timeout: 15000, maximumAge: 0}
    );

    try {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          handlePos(pos, true);
        },
        () => {
          // Keep getCurrentPosition fallback active; clear watch cleanly
          stopGpsWatch();
        },
        {enableHighAccuracy: true, timeout: 20000, maximumAge: 0}
      );
      watchStopTimerRef.current = window.setTimeout(() => {
        stopGpsWatch();
      }, 20000);
    } catch {
      // Ignore watchPosition errors in restricted environments
    }
  };

  useEffect(() => {
    if (!didMountLocRef.current) {
      didMountLocRef.current = true;
      capturePickupLocation(triggerLocationNonce <= 0);
      return;
    }
    if (triggerLocationNonce > 0) {
      capturePickupLocation(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerLocationNonce]);

  useEffect(() => {
    if (!pickupCoord || !dropCoord) {
      setIsCalculatingRoute(false);
      setRouteDistanceKm(null);
      setRouteDurationMin(null);
      setCalculatedFareInr(null);
      return;
    }

    const tooClose =
      Math.abs(pickupCoord.lat - dropCoord.lat) < 0.0002 &&
      Math.abs(pickupCoord.lng - dropCoord.lng) < 0.0002;
    if (tooClose) {
      setIsCalculatingRoute(false);
      setRouteDistanceKm(null);
      setRouteDurationMin(null);
      setCalculatedFareInr(null);
      setRouteError(
        lang === 'te'
          ? 'పికప్ మరియు డ్రాప్ లొకేషన్లు వేర్వేరుగా ఉండాలి.'
          : 'Pickup and drop locations must be different.'
      );
      return;
    }

    let cancelled = false;
    setIsCalculatingRoute(true);
    setRouteError('');
    setRouteDistanceKm(null);
    setRouteDurationMin(null);
    setCalculatedFareInr(null);

    void fetchActualRoadDistance(pickupCoord, dropCoord).then((result) => {
      if (cancelled) return;
      setIsCalculatingRoute(false);
      if (result && result.distanceKm > 0) {
        setRouteDistanceKm(result.distanceKm);
        setRouteDurationMin(result.durationMin);
        setCalculatedFareInr(calculateBikeRideFare(result.distanceKm));
        setRouteError('');
      } else {
        setRouteDistanceKm(null);
        setRouteDurationMin(null);
        setCalculatedFareInr(null);
        setRouteError(
          lang === 'te'
            ? 'వాస్తవ రోడ్డు దూరం లెక్కించలేకపోయాము. దయచేసి సూచనల నుండి సరైన లొకేషన్ ఎంచుకుని మళ్లీ ప్రయత్నించండి.'
            : 'Unable to calculate road distance. Please select a valid location from suggestions or retry.'
        );
      }
    });

    return () => {
      cancelled = true;
    };
  }, [pickupCoord, dropCoord, lang, routeNonce]);

  const handlePickupInputChange = (val: string) => {
    manualPickupRef.current = true;
    const seq = ++pickupEditSeqRef.current;
    setPickup(val);
    setRouteError('');
    setRouteDistanceKm(null);
    setRouteDurationMin(null);
    setCalculatedFareInr(null);

    const directCoord = tryResolveLocalityCoord(val);
    setPickupCoord(directCoord);

    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setPickupSuggestions([]);
      setShowPickupSuggestions(false);
      return;
    }

    setShowPickupSuggestions(true);
    window.setTimeout(() => {
      if (pickupEditSeqRef.current !== seq) return;
      void searchOsmNominatim(trimmed, lang).then((items) => {
        if (pickupEditSeqRef.current !== seq) return;
        setPickupSuggestions(items);
        if (!directCoord && items.length > 0) {
          const exact = items.find(
            (item) => item.label.toLowerCase() === trimmed.toLowerCase()
          );
          if (exact) {
            setPickupCoord(exact.coord);
          } else if (trimmed.length >= 3) {
            setPickupCoord(items[0].coord);
          }
        }
      });
    }, 280);
  };

  const handleDropInputChange = (val: string) => {
    const seq = ++dropEditSeqRef.current;
    setDrop(val);
    setDropCoord(null);
    setRouteError('');
    setRouteDistanceKm(null);
    setRouteDurationMin(null);
    setCalculatedFareInr(null);

    const directCoord = tryResolveLocalityCoord(val);
    const trimmed = val.trim();
    if (trimmed.length < 2) {
      setDropSuggestions([]);
      setShowDropSuggestions(false);
      return;
    }

    setShowDropSuggestions(true);
    window.setTimeout(() => {
      if (dropEditSeqRef.current !== seq) return;
      if (directCoord) {
        setDropCoord(directCoord);
      }
      void searchOsmNominatim(trimmed, lang).then((items) => {
        if (dropEditSeqRef.current !== seq) return;
        setDropSuggestions(items);
        if (!directCoord && items.length > 0 && trimmed.length >= 3) {
          setDropCoord(items[0].coord);
        }
      });
    }, 320);
  };

  const handleSelectPickupSuggestion = (item: PlaceSuggestion) => {
    manualPickupRef.current = true;
    pickupEditSeqRef.current += 1;
    setPickup(item.label);
    setPickupCoord(item.coord);
    setPickupSuggestions([]);
    setShowPickupSuggestions(false);
    setRouteError('');
  };

  const handleSelectDropSuggestion = (item: PlaceSuggestion) => {
    dropEditSeqRef.current += 1;
    setDrop(item.label);
    setDropCoord(item.coord);
    setDropSuggestions([]);
    setShowDropSuggestions(false);
    setRouteError('');
  };

  const hasValidRouteAndFare =
    Boolean(pickupCoord && dropCoord) &&
    !isCalculatingRoute &&
    routeDistanceKm !== null &&
    routeDistanceKm > 0 &&
    calculatedFareInr !== null &&
    !routeError;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedPickup = pickup.trim();
    const trimmedDrop = drop.trim();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    if (!trimmedPickup || !trimmedDrop || cleanPhone.length !== 10) {
      setStatusTone('error');
      setStatusMessage(
        lang === 'te'
          ? 'దయచేసి పికప్, డ్రాప్ లొకేషన్ మరియు 10 అంకెల ఫోన్ నంబర్ నింపండి.'
          : 'Please enter pickup, drop location, and a valid 10-digit phone number.'
      );
      return;
    }

    if (
      isCalculatingRoute ||
      !pickupCoord ||
      !dropCoord ||
      routeDistanceKm === null ||
      routeDistanceKm <= 0 ||
      calculatedFareInr === null
    ) {
      setStatusTone('error');
      setStatusMessage(
        isCalculatingRoute
          ? lang === 'te'
            ? 'రోడ్డు దూరం మరియు ఛార్జీ లెక్కింపు పూర్తయ్యే వరకు వేచి ఉండండి.'
            : 'Please wait until road distance and fare calculation completes.'
          : lang === 'te'
            ? 'దయచేసి సరైన పికప్ మరియు డ్రాప్ లొకేషన్లు ఎంచుకోండి (దూరం లెక్కింపు అవసరం).'
            : 'Please select valid pickup and drop locations from suggestions so fare can be calculated.'
      );
      return;
    }

    if (!onSubmitDirectBikeRide) return;

    setIsSubmitting(true);
    setStatusTone('info');
    setStatusMessage(
      lang === 'te'
        ? 'మీ బైక్ రైడ్ బుకింగ్ ఆన్‌లైన్ డ్రైవర్లకు పంపబడుతోంది...'
        : 'Dispatching your bike ride to online drivers...'
    );

    const res = await onSubmitDirectBikeRide({
      pickup: trimmedPickup,
      drop: trimmedDrop,
      phone: cleanPhone,
      pickupLat: pickupCoord.lat,
      pickupLng: pickupCoord.lng,
      dropLat: dropCoord.lat,
      dropLng: dropCoord.lng,
      distanceKm: routeDistanceKm,
      estimatedAmount: calculatedFareInr,
    });
    setIsSubmitting(false);

    if (res.ok && res.booking) {
      setLastDispatchedRide(res.booking);
      setDrop('');
      setDropCoord(null);
      setRouteDistanceKm(null);
      setRouteDurationMin(null);
      setCalculatedFareInr(null);
      setRouteError('');
      setStatusTone('success');
      setStatusMessage(
        lang === 'te'
          ? `బుకింగ్ #${res.booking.trackingId || `SSP-${res.booking.orderNumber}`} (₹${res.booking.estimatedAmount}) డైరెక్ట్‌గా ఆన్‌లైన్ డ్రైవర్లకు పంపబడింది! డ్రైవర్ యాక్సెప్ట్ చేసిన వెంటనే ఇక్కడే వివరాలు వస్తాయి.`
          : `Ride #${res.booking.trackingId || `SSP-${res.booking.orderNumber}`} (₹${res.booking.estimatedAmount}) sent directly to online drivers! Driver details will appear live below.`
      );
    } else {
      setStatusTone('error');
      setStatusMessage(
        res.error ||
          (lang === 'te'
            ? 'బుకింగ్ పంపడంలో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.'
            : 'Could not dispatch booking. Please try again.')
      );
    }
  };

  const isTerminalBikeStatus = (status?: Booking['status']) =>
    status === 'cancelled' || status === 'completed' || status === 'delivered';

  useEffect(() => {
    if (!lastDispatchedRide) return;
    const targetKeys = new Set(
      [
        lastDispatchedRide.docId,
        lastDispatchedRide.bookingId,
        lastDispatchedRide.orderNumber !== undefined
          ? String(lastDispatchedRide.orderNumber)
          : undefined,
        lastDispatchedRide.id !== undefined ? String(lastDispatchedRide.id) : undefined,
      ].filter((k): k is string => Boolean(k))
    );
    const matchedLive = liveBikeRides.find((r) => {
      if (!r) return false;
      const keys = [
        r.docId,
        r.bookingId,
        r.orderNumber !== undefined ? String(r.orderNumber) : undefined,
        r.id !== undefined ? String(r.id) : undefined,
      ].filter((k): k is string => Boolean(k));
      return keys.some((k) => targetKeys.has(k));
    });
    if (
      (matchedLive && isTerminalBikeStatus(matchedLive.status)) ||
      isTerminalBikeStatus(lastDispatchedRide.status)
    ) {
      setLastDispatchedRide(null);
      setStatusMessage('');
    }
  }, [liveBikeRides, lastDispatchedRide]);

  const visibleRides = (() => {
    const byId = new Map<string, Booking>();
    const terminalKeys = new Set<string>();
    for (const r of liveBikeRides) {
      if (!r) continue;
      const key = r.docId || r.bookingId || String(r.orderNumber ?? r.id ?? '');
      if (isTerminalBikeStatus(r.status)) {
        if (key) terminalKeys.add(key);
        if (r.docId) terminalKeys.add(r.docId);
        if (r.bookingId) terminalKeys.add(r.bookingId);
        if (r.orderNumber !== undefined) terminalKeys.add(String(r.orderNumber));
        continue;
      }
      if (key) byId.set(key, r);
    }
    if (lastDispatchedRide && !isTerminalBikeStatus(lastDispatchedRide.status)) {
      const candidateKeys = [
        lastDispatchedRide.docId,
        lastDispatchedRide.bookingId,
        lastDispatchedRide.orderNumber !== undefined
          ? String(lastDispatchedRide.orderNumber)
          : undefined,
        lastDispatchedRide.id !== undefined ? String(lastDispatchedRide.id) : undefined,
      ].filter((k): k is string => Boolean(k));
      const isAlreadyTerminal = candidateKeys.some((k) => terminalKeys.has(k));
      const key = candidateKeys[0] || '';
      if (!isAlreadyTerminal && key && !byId.has(key)) {
        byId.set(key, lastDispatchedRide);
      }
    }
    return Array.from(byId.values())
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0))
      .slice(0, 3);
  })();

  const showRouteSummaryBox =
    Boolean(pickup.trim() || drop.trim() || isCalculatingRoute || routeError);

  return (
    <div
      id={compact ? 'spot-bike-hero-direct-panel' : 'spot-bike-booking-panel'}
      ref={panelRef}
      className={
        compact
          ? 'w-full max-w-full min-w-0 overflow-x-clip rounded-2xl bg-white p-3.5 sm:p-4 border border-slate-200 text-slate-900 shadow-lg space-y-3'
          : 'w-full max-w-full min-w-0 overflow-x-clip bento-card p-4 sm:p-6 border border-blue-200/90 shadow-[0_14px_34px_-14px_rgba(37,99,235,0.18)] space-y-4 scroll-mt-24'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 w-full min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Bike className="w-4.5 h-4.5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
              {lang === 'te'
                ? 'స్పాట్ బైక్ రైడ్ బుకింగ్'
                : 'Spot Bike Ride Booking'}
            </h3>
            {!compact && (
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'te'
                  ? 'డైరెక్ట్‌గా ఆన్‌లైన్ పార్టనర్ బైక్ డ్రైవర్లకు రైడ్ పంపండి & లైవ్‌లో స్టేటస్ చూడండి'
                  : 'Dispatch live GPS pickup directly to approved online bike drivers'}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
            {lang === 'te' ? '₹30 (≤3km) + ₹10/km' : '₹30 ≤3km + ₹10/km'}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3 w-full min-w-0">
        <div className="relative w-full min-w-0">
          <label
            htmlFor={compact ? 'spot-bike-hero-pickup' : 'spot-bike-pickup'}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
          >
            <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
            <span>{lang === 'te' ? 'లైవ్ పికప్ లొకేషన్' : 'Live Pickup Location'}</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2 w-full min-w-0">
            <input
              id={compact ? 'spot-bike-hero-pickup' : 'spot-bike-pickup'}
              type="text"
              value={pickup}
              onChange={(e) => handlePickupInputChange(e.target.value)}
              onFocus={() => {
                if (pickupSuggestions.length > 0) setShowPickupSuggestions(true);
              }}
              onBlur={() => {
                window.setTimeout(() => setShowPickupSuggestions(false), 180);
              }}
              placeholder={
                lang === 'te'
                  ? 'లైవ్ లొకేషన్ తీసుకోండి లేదా పికప్ రాయండి'
                  : 'Tap Live Location or search pickup area'
              }
              className="w-full flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="button"
              disabled={isLocating}
              onClick={() => capturePickupLocation(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
            >
              {isLocating ? (
                <LoaderCircle className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <LocateFixed className="w-4 h-4 shrink-0" />
              )}
              <span>
                {isLocating
                  ? lang === 'te'
                    ? 'లొకేషన్ తీసుకుంటోంది...'
                    : 'Locating...'
                  : lang === 'te'
                    ? 'లైవ్ లొకేషన్'
                    : 'Live Location'}
              </span>
            </button>
          </div>
          {pickup.trim().startsWith('https://maps.google.com/') && (
            <div className="mt-1 flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-700">
              <span className="truncate">
                {lang === 'te'
                  ? '✓ లైవ్ GPS గూగుల్ లింక్ సెట్ అయింది'
                  : '✓ Live GPS Google Maps link active'}
              </span>
              <a
                href={pickup.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#2563EB] underline whitespace-nowrap shrink-0"
              >
                {lang === 'te' ? 'మ్యాప్‌లో చూడండి ↗' : 'View Map ↗'}
              </a>
            </div>
          )}
          {showPickupSuggestions && pickupSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-[60] bg-white border border-slate-200 rounded-xl shadow-lg max-h-44 overflow-y-auto">
              {pickupSuggestions.map((item) => (
                <button
                  key={`pickup-${item.label}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectPickupSuggestion(item);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-blue-50 flex items-center gap-2 border-b border-slate-100 last:border-none cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative w-full min-w-0">
          <label
            htmlFor={compact ? 'spot-bike-hero-drop' : 'spot-bike-drop'}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
          >
            <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
            <span>
              {lang === 'te'
                ? 'డ్రాప్ లొకేషన్ (ఎక్కడికి వెళ్ళాలి?)'
                : 'Drop Location (Where to?)'}
            </span>
          </label>
          <input
            id={compact ? 'spot-bike-hero-drop' : 'spot-bike-drop'}
            type="text"
            value={drop}
            onChange={(e) => handleDropInputChange(e.target.value)}
            onFocus={() => {
              if (dropSuggestions.length > 0) setShowDropSuggestions(true);
            }}
            onBlur={() => {
              window.setTimeout(() => setShowDropSuggestions(false), 180);
            }}
            placeholder={
              lang === 'te'
                ? 'డ్రాప్ ప్రాంతం టైప్ చేసి ఎంచుకోండి (ఉదా: LB Nagar)'
                : 'Search & select drop location (e.g. LB Nagar)'
            }
            className="w-full min-w-0 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
          {showDropSuggestions && dropSuggestions.length > 0 && (
            <div className="absolute left-0 right-0 top-full mt-1 z-[60] bg-white border border-slate-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
              {dropSuggestions.map((item) => (
                <button
                  key={`drop-${item.label}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleSelectDropSuggestion(item);
                  }}
                  className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-orange-50 flex items-center gap-2 border-b border-slate-100 last:border-none cursor-pointer"
                >
                  <MapPin className="w-3.5 h-3.5 text-orange-600 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {showRouteSummaryBox && (
          <div className="w-full max-w-full min-w-0 overflow-x-clip rounded-2xl bg-[#0F172A] border border-[#FACC15]/45 p-3.5 text-white space-y-2.5 shadow-sm">
            {isCalculatingRoute ? (
              <div className="flex items-center gap-2 text-xs font-bold text-[#FDE047]">
                <LoaderCircle className="w-4 h-4 animate-spin shrink-0" />
                <span>
                  {lang === 'te'
                    ? 'వాస్తవ రోడ్డు దూరం మరియు బైక్ రైడ్ ఛార్జీ లెక్కిస్తోంది...'
                    : 'Calculating actual road distance & Bike Ride fare...'}
                </span>
              </div>
            ) : routeError ? (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-rose-300 font-semibold">{routeError}</span>
                {pickupCoord && dropCoord && (
                  <button
                    type="button"
                    onClick={() => setRouteNonce((n) => n + 1)}
                    className="px-2.5 py-1 rounded-lg bg-[#FACC15] text-slate-950 font-extrabold text-[11px] cursor-pointer shrink-0"
                  >
                    {lang === 'te' ? 'మళ్లీ ప్రయత్నించండి' : 'Retry'}
                  </button>
                )}
              </div>
            ) : !pickupCoord || !dropCoord ? (
              <p className="text-xs text-slate-300 font-medium">
                {!pickupCoord
                  ? lang === 'te'
                    ? 'దూరం & ఛార్జీ కోసం లైవ్ లొకేషన్ నొక్కండి లేదా పికప్ లొకేషన్ ఎంచుకోండి.'
                    : 'Tap Live Location or select a pickup location to calculate road fare.'
                  : lang === 'te'
                    ? 'ఛార్జీ చూడటానికి సూచనల నుండి డ్రాప్ లొకేషన్ ఎంచుకోండి.'
                    : 'Select a valid drop location from the suggestions to calculate fare.'}
              </p>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs border-t border-white/10 pt-2.5 w-full min-w-0">
              <div className="min-w-0 max-w-full">
                <span className="block text-[10.5px] uppercase tracking-wide text-slate-400 font-bold">
                  {lang === 'te' ? 'పికప్ లొకేషన్' : 'Pickup Location'}
                </span>
                <span className="font-semibold text-white truncate block">
                  {pickup.trim() || '—'}
                </span>
              </div>
              <div className="min-w-0 max-w-full">
                <span className="block text-[10.5px] uppercase tracking-wide text-slate-400 font-bold">
                  {lang === 'te' ? 'డ్రాప్ లొకేషన్' : 'Drop Location'}
                </span>
                <span className="font-semibold text-white truncate block">
                  {drop.trim() || '—'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 border-t border-white/10 pt-2.5 items-center w-full min-w-0">
              <div className="min-w-0">
                <span className="block text-[10.5px] uppercase tracking-wide text-slate-400 font-bold">
                  {lang === 'te' ? 'అంచనా దూరం (రోడ్డు)' : 'Estimated Distance'}
                </span>
                <span className="font-mono text-sm font-extrabold text-sky-300 tabular-nums">
                  {isCalculatingRoute
                    ? '...'
                    : routeDistanceKm !== null
                      ? `${routeDistanceKm} km${routeDurationMin ? ` (~${routeDurationMin} min)` : ''}`
                      : '—'}
                </span>
              </div>
              <div className="text-right min-w-0">
                <span className="block text-[10.5px] uppercase tracking-wide text-slate-400 font-bold">
                  {lang === 'te' ? 'బైక్ రైడ్ ఛార్జీ' : 'Bike Ride Fare'}
                </span>
                <span className="font-mono text-lg font-black text-[#FACC15] tabular-nums">
                  {isCalculatingRoute
                    ? '...'
                    : calculatedFareInr !== null
                      ? `₹${calculatedFareInr}`
                      : '—'}
                </span>
              </div>
            </div>
          </div>
        )}

        <div>
          <label
            htmlFor={compact ? 'spot-bike-hero-phone' : 'spot-bike-phone'}
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
          >
            <Phone className="w-3.5 h-3.5 text-slate-500" />
            <span>{lang === 'te' ? 'ఫోన్ నంబర్' : 'Phone Number'}</span>
          </label>
          <input
            id={compact ? 'spot-bike-hero-phone' : 'spot-bike-phone'}
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
            placeholder={
              lang === 'te' ? '10 అంకెల మొబైల్ నంబర్' : '10-digit mobile number'
            }
            className="w-full min-w-0 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full min-w-0">
          <button
            type="submit"
            disabled={isSubmitting || !hasValidRouteAndFare}
            className={`flex-1 min-w-0 min-h-[52px] px-5 py-3 rounded-2xl border-2 text-white font-extrabold text-sm flex items-center justify-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] ${
              isSubmitting || !hasValidRouteAndFare
                ? 'bg-slate-400 border-slate-300 cursor-not-allowed opacity-85'
                : 'bg-gradient-to-r from-[#059669] via-[#10B981] to-[#047857] hover:brightness-110 border-[#FACC15]/75 shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)] cursor-pointer tap-spring'
            }`}
          >
            {isCalculatingRoute ? (
              <LoaderCircle className="w-[18px] h-[18px] text-[#FDE047] animate-spin shrink-0" />
            ) : (
              <Bike className="w-[18px] h-[18px] text-[#FDE047] shrink-0" strokeWidth={2.2} />
            )}
            <span className="truncate">
              {isSubmitting
                ? lang === 'te'
                  ? 'డ్రైవర్లకు పంపబడుతోంది...'
                  : 'Dispatching Ride...'
                : isCalculatingRoute
                  ? lang === 'te'
                    ? 'ఛార్జీ లెక్కిస్తోంది...'
                    : 'Calculating Fare...'
                  : calculatedFareInr !== null
                    ? lang === 'te'
                      ? `డైరెక్ట్ బైక్ రైడ్ బుక్ చేయండి (₹${calculatedFareInr})`
                      : `Book Direct Bike Ride (₹${calculatedFareInr})`
                    : lang === 'te'
                      ? 'డైరెక్ట్ బైక్ రైడ్ బుక్ చేయండి'
                      : 'Book Direct Bike Ride'}
            </span>
          </button>
        </div>

        {statusMessage && (
          <p
            role="status"
            className={`text-xs font-bold px-3 py-2 rounded-xl border ${
              statusTone === 'error'
                ? 'text-rose-700 bg-rose-50 border-rose-200'
                : statusTone === 'success'
                  ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                  : 'text-blue-800 bg-blue-50 border-blue-200'
            }`}
          >
            {statusMessage}
          </p>
        )}
      </form>

      {visibleRides.length > 0 && (
        <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>
                {lang === 'te' ? 'మీ లైవ్ బైక్ రైడ్ స్టేటస్' : 'Your Live Bike Ride Status'}
              </span>
            </p>
            <span className="text-[11px] font-semibold text-slate-500">
              {visibleRides.length} {lang === 'te' ? 'రైడ్(లు)' : 'ride(s)'}
            </span>
          </div>

          <div className="space-y-2.5">
            {visibleRides.map((ride) => {
              const isAccepted =
                ride.status === 'accepted' ||
                ride.status === 'picked_up' ||
                ride.status === 'out_for_delivery';
              const isDone = ride.status === 'delivered' || ride.status === 'completed';
              const driverName =
                ride.acceptedByName || (lang === 'te' ? 'MitroSpot బైక్ డ్రైవర్' : 'MitroSpot Bike Driver');
              const bikeNumber = ride.acceptedByBikeNumber || '';
              const driverPhone = ride.acceptedByPhone || '';
              const driverCode = ride.acceptedByPartnerId || '';
              const rideKey = String(
                ride.docId || ride.bookingId || ride.orderNumber || ride.id || ''
              );
              const canCustomerCancel =
                Boolean(onCancelBikeRide) &&
                !isDone &&
                ride.status !== 'cancelled' &&
                ride.status !== 'picked_up' &&
                ride.status !== 'out_for_delivery';
              const isCancelOpen = cancellingRideKey === rideKey;
              return (
                <div
                  key={rideKey}
                  className={`rounded-2xl border p-3.5 space-y-2.5 ${
                    isDone
                      ? 'bg-slate-50 border-slate-200'
                      : isAccepted
                        ? 'bg-emerald-50/75 border-emerald-300'
                        : 'bg-amber-50/75 border-amber-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-extrabold text-slate-900">
                        #{ride.trackingId || `SSP-${ride.orderNumber}`}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          isDone
                            ? 'bg-indigo-100 text-indigo-800'
                            : isAccepted
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                        ) : (
                          <Clock className="w-3 h-3 shrink-0" />
                        )}
                        <span>
                          {isDone
                            ? lang === 'te'
                              ? 'రైడ్ పూర్తయింది'
                              : 'Ride Completed'
                            : ride.status === 'picked_up' || ride.status === 'out_for_delivery'
                              ? lang === 'te'
                                ? 'రైడ్ ప్రారంభమైంది'
                                : 'Ride In Progress'
                              : isAccepted
                                ? lang === 'te'
                                  ? 'డ్రైవర్ యాక్సెప్ట్ చేశారు'
                                  : 'Driver Assigned'
                                : lang === 'te'
                                  ? 'ఆన్‌లైన్ డ్రైవర్ల కోసం వెతుకుతోంది...'
                                  : 'Searching online drivers...'}
                        </span>
                      </span>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-emerald-700">
                      ₹{ride.estimatedAmount}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <p className="truncate">
                      <strong>{lang === 'te' ? 'పికప్' : 'Pickup'}:</strong>{' '}
                      {ride.pickupLocality || ride.pickup}
                    </p>
                    <p className="truncate">
                      <strong>{lang === 'te' ? 'డ్రాప్' : 'Drop'}:</strong>{' '}
                      {ride.dropLocality || ride.drop}
                    </p>
                  </div>

                  {ride.pickupOtp &&
                    !isDone &&
                    ride.status !== 'picked_up' &&
                    ride.status !== 'out_for_delivery' && (
                      <div className="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[11px] font-bold text-amber-900">
                            {lang === 'te' ? 'రైడ్ స్టార్ట్ OTP' : 'Ride Start OTP'}
                          </span>
                          <span className="block text-[10.5px] text-amber-800 leading-snug">
                            {lang === 'te'
                              ? 'రైడర్ వచ్చినప్పుడు ఈ 4-అంకెల OTP చెప్పండి'
                              : 'Share this 4-digit OTP with your rider'}
                          </span>
                        </div>
                        <span className="font-mono text-lg font-black tracking-[0.2em] text-amber-950 bg-white px-2.5 py-1 rounded-lg border border-amber-300 shrink-0">
                          {ride.pickupOtp}
                        </span>
                      </div>
                    )}

                  {(isAccepted || isDone) && (
                    <div className="rounded-xl bg-white border border-emerald-200 p-2.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <DriverSelfieAvatar
                            src={ride.acceptedBySelfieUrl}
                            name={driverName}
                            alt={driverName}
                            className="w-10 h-10 rounded-full object-cover border-2 border-emerald-400 bg-white shrink-0"
                            fallbackClassName="w-10 h-10 rounded-full border-2 border-emerald-300 bg-emerald-100 text-emerald-900 font-extrabold text-xs flex items-center justify-center shrink-0"
                            fallbackIcon={<Bike className="w-4 h-4 text-emerald-700" />}
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              <span className="truncate">
                                {driverName}
                                {driverCode ? ` (${driverCode})` : ''}
                              </span>
                            </p>
                            <p className="text-[11px] font-mono font-semibold text-slate-600 mt-0.5">
                              {bikeNumber ? `${bikeNumber}` : ''}
                              {driverPhone ? `${bikeNumber ? ' · ' : ''}${driverPhone}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {driverPhone && (
                            <a
                              href={`tel:${driverPhone}`}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{lang === 'te' ? 'కాల్' : 'Call'}</span>
                            </a>
                          )}
                          {onTrackBooking && (
                            <button
                              type="button"
                              onClick={() => onTrackBooking(ride)}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Navigation className="w-3 h-3" />
                              <span>{lang === 'te' ? 'లైవ్ ట్రాక్' : 'Track'}</span>
                            </button>
                          )}
                        </div>
                      </div>
                      <DefaultTrolleyVehicleCard
                        compact
                        vehicleLabel={ride.acceptedByVehicleLabel || ride.serviceEn || 'Bike Ride'}
                        className="w-full"
                      />
                    </div>
                  )}

                  {canCustomerCancel && (
                    <div className="pt-1 space-y-2">
                      {!isCancelOpen ? (
                        <button
                          type="button"
                          onClick={() => setCancellingRideKey(rideKey)}
                          className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring"
                        >
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {lang === 'te' ? 'రైడ్ క్యాన్సల్ చేయండి' : 'Cancel Ride'}
                          </span>
                        </button>
                      ) : (
                        <RideCancelPanel
                          lang={lang}
                          defaultRole="customer"
                          bookingId={rideKey}
                          trackingId={ride.trackingId || `SSP-${ride.orderNumber ?? ''}`}
                          bookingLabel={`#${ride.trackingId || `SSP-${ride.orderNumber}`}`}
                          isSubmitting={isCancellingRide}
                          onClose={() => setCancellingRideKey(null)}
                          onConfirmCancel={async ({cancelledBy, reason}) => {
                            if (!onCancelBikeRide) return;
                            setIsCancellingRide(true);
                            try {
                              await onCancelBikeRide(
                                ride.id ?? ride.orderNumber ?? 0,
                                ride.docId || ride.bookingId,
                                {cancelledBy, cancellationReason: reason}
                              );
                              setCancellingRideKey(null);
                              if (
                                lastDispatchedRide &&
                                ((lastDispatchedRide.docId &&
                                  lastDispatchedRide.docId === ride.docId) ||
                                  (lastDispatchedRide.bookingId &&
                                    lastDispatchedRide.bookingId === ride.bookingId) ||
                                  (lastDispatchedRide.orderNumber !== undefined &&
                                    lastDispatchedRide.orderNumber === ride.orderNumber))
                              ) {
                                setLastDispatchedRide(null);
                                setStatusMessage('');
                              }
                            } finally {
                              setIsCancellingRide(false);
                            }
                          }}
                        />
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
