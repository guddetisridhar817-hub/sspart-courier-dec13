import {type FormEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Crosshair,
  Loader2,
  MapPin,
  Navigation,
  Package,
  Phone,
  ReceiptIndianRupee,
  RefreshCw,
  Route,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  AUTO_DELIVERY_CATEGORIES,
  AUTO_DELIVERY_DEFAULT_DISTANCE_KM,
  AUTO_DELIVERY_LOAD_SIZES,
  calculateAutoDeliveryFare,
  CARE_PHONE,
  GOODS_AUTO_TROLLEY_BANNER_URL,
} from '../constants';
import {DEFAULT_RATE_CARD, type RateCardConfig} from '../hooks/useCourierAppConfig';
import {
  getCustomerTripStartBanner,
  useOrderLiveSync,
} from '../hooks/useOrderLiveSync';
import {BIG_TRUCK_SIZE_OPTIONS, formatTruckSizeLabel} from '../utils/captainTypes';
import {
  calculateTsApRoadDistance,
  formatCoordLabel,
  isWithinTsApBounds,
  resolveTsApCoord,
  reverseGeocodeLiveGps,
  TS_AP_CITY_SUGGESTIONS,
} from '../utils/tsApGeo';
import type {
  AutoDeliveryFareBreakdown,
  AutoDeliveryLoadSize,
  AutoDeliveryScheduleMode,
  BigTruckSize,
  Booking,
  Coord,
  Lang,
} from '../types';
import {DriverRadarPulse} from './DriverRadarPulse';

export interface AutoDeliverySubmitPayload {
  customerName: string;
  pickup: string;
  drop: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  goodsCategory: string;
  loadSize: AutoDeliveryLoadSize;
  truckSize?: BigTruckSize;
  helperNeeded: boolean;
  extraHours?: number;
  scheduleMode: AutoDeliveryScheduleMode;
  scheduledAt?: string;
  senderPhone: string;
  receiverPhone: string;
  distanceKm: number;
  isEstimatedDistance: boolean;
  routeSource?: 'osrm' | 'haversine' | 'default';
  fareBreakdown: AutoDeliveryFareBreakdown;
  notes?: string;
}

interface GoodsAutoTrolleySectionProps {
  lang: Lang;
  defaultName?: string;
  defaultPhone?: string;
  openModalNonce?: number;
  initialLoadSize?: AutoDeliveryLoadSize;
  hideCard?: boolean;
  rateCard?: RateCardConfig;
  latestBooking?: Booking | null;
  onSubmitAutoDelivery?: (
    input: AutoDeliverySubmitPayload
  ) => Promise<{ok: boolean; booking?: Booking; error?: string}>;
  onViewOrders?: () => void;
  onNotify?: (message: string) => void;
}

const SERVICE_LABEL_TE = 'గూడ్స్ ఆటో ట్రాలీ';
const SERVICE_LABEL_EN = 'Goods Auto Trolley';

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function GoodsAutoTrolleySection({
  lang,
  defaultName = '',
  defaultPhone = '',
  openModalNonce = 0,
  initialLoadSize = 'small',
  hideCard = false,
  rateCard = DEFAULT_RATE_CARD,
  latestBooking = null,
  onSubmitAutoDelivery,
  onViewOrders,
  onNotify,
}: GoodsAutoTrolleySectionProps) {
  const [imgError, setImgError] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [customerName, setCustomerName] = useState(defaultName);
  const [senderPhone, setSenderPhone] = useState(defaultPhone);
  const [receiverPhone, setReceiverPhone] = useState('');
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropLocation, setDropLocation] = useState('');
  const [goodsCategory, setGoodsCategory] = useState<string>(AUTO_DELIVERY_CATEGORIES[0].en);
  const [loadSize, setLoadSize] = useState<AutoDeliveryLoadSize>('small');
  const [truckSize, setTruckSize] = useState<BigTruckSize | ''>(
    initialLoadSize === 'full' ? '10-16 ft' : ''
  );
  const [helperNeeded, setHelperNeeded] = useState(false);
  const [extraHours, setExtraHours] = useState(0);
  const [scheduleMode, setScheduleMode] = useState<AutoDeliveryScheduleMode>('now');
  const [scheduleDate, setScheduleDate] = useState(getTodayDateString());
  const [scheduleTime, setScheduleTime] = useState('10:00');
  const [notes, setNotes] = useState('');

  const [liveGpsStatus, setLiveGpsStatus] = useState<'idle' | 'loading' | 'captured' | 'error'>(
    'idle'
  );
  const [liveGpsCoord, setLiveGpsCoord] = useState<Coord | null>(null);
  const [liveGpsAddress, setLiveGpsAddress] = useState('');
  const [liveGpsError, setLiveGpsError] = useState<string | null>(null);
  const [pickupIsLiveGps, setPickupIsLiveGps] = useState(false);

  const [routeState, setRouteState] = useState<{
    loading: boolean;
    distanceKm: number;
    durationMin: number | null;
    source: 'osrm' | 'haversine' | 'default';
    isEstimatedDistance: boolean;
    outsideTsAp: boolean;
    pickupCoord: Coord | null;
    dropCoord: Coord | null;
  }>({
    loading: false,
    distanceKm: AUTO_DELIVERY_DEFAULT_DISTANCE_KM,
    durationMin: null,
    source: 'default',
    isEstimatedDistance: true,
    outsideTsAp: false,
    pickupCoord: null,
    dropCoord: null,
  });

  const gpsReqRef = useRef(0);
  const routeReqRef = useRef(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedResult, setConfirmedResult] = useState<{
    booking?: Booking;
    summaryText: string;
    fareBreakdown: AutoDeliveryFareBreakdown;
    pickup: string;
    drop: string;
    goodsCategory: string;
    loadSize: AutoDeliveryLoadSize;
    truckSize?: BigTruckSize;
    helperNeeded: boolean;
    extraHours: number;
    scheduleLabel: string;
    senderPhone: string;
    receiverPhone: string;
  } | null>(null);
  const [isCancellingLive, setIsCancellingLive] = useState(false);

  const activeModalOrderId = isModalOpen
    ? confirmedResult?.booking?.docId || confirmedResult?.booking?.bookingId || null
    : null;
  const {order: liveModalOrder, cancelOrderByCustomer} = useOrderLiveSync(activeModalOrderId);

  const captureLiveGps = useCallback(
    (options?: {overwritePickup?: boolean}) => {
      const overwritePickup = Boolean(options?.overwritePickup);
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setLiveGpsStatus('error');
        setLiveGpsError(
          lang === 'te'
            ? 'ఈ బ్రౌజర్‌లో Live GPS అందుబాటులో లేదు. దయచేసి పికప్ లొకేషన్ టైప్ చేయండి.'
            : 'Live GPS is not supported in this browser. Please type your pickup location.'
        );
        return;
      }

      const reqId = ++gpsReqRef.current;
      setLiveGpsStatus('loading');
      setLiveGpsError(null);

      navigator.geolocation.getCurrentPosition(
        async (pos) => {
          if (reqId !== gpsReqRef.current) return;
          const coord: Coord = {
            lat: Number(pos.coords.latitude.toFixed(6)),
            lng: Number(pos.coords.longitude.toFixed(6)),
          };
          setLiveGpsCoord(coord);
          setLiveGpsStatus('captured');
          setPickupIsLiveGps(true);

          const coordText = `Live GPS (${formatCoordLabel(coord.lat, coord.lng)})`;
          setLiveGpsAddress(coordText);
          setPickupLocation((prev) => (overwritePickup || !prev.trim() ? coordText : prev));

          const resolvedAddress = await reverseGeocodeLiveGps(coord.lat, coord.lng);
          if (reqId !== gpsReqRef.current) return;
          setLiveGpsAddress(resolvedAddress);
          setPickupLocation((prev) =>
            overwritePickup || !prev.trim() || prev === coordText ? resolvedAddress : prev
          );
        },
        () => {
          if (reqId !== gpsReqRef.current) return;
          setLiveGpsStatus('error');
          setLiveGpsError(
            lang === 'te'
              ? 'Live GPS పర్మిషన్ అందుబాటులో లేదు. తెలంగాణ / ఆంధ్రప్రదేశ్ పికప్ ఊరు లేదా అడ్రస్ టైప్ చేయండి.'
              : 'Live GPS permission denied or unavailable. You can type any TS / AP pickup address.'
          );
        },
        {enableHighAccuracy: true, timeout: 10000, maximumAge: 15000}
      );
    },
    [lang]
  );

  useEffect(() => {
    if (defaultName && !customerName) {
      setCustomerName(defaultName);
    }
  }, [defaultName, customerName]);

  useEffect(() => {
    const cleanDefault = defaultPhone.replace(/\D/g, '').slice(-10);
    if (cleanDefault && !senderPhone) {
      setSenderPhone(cleanDefault);
    }
  }, [defaultPhone, senderPhone]);

  useEffect(() => {
    if (!isModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isModalOpen, isSubmitting]);

  useEffect(() => {
    if (!isModalOpen) return;
    if (liveGpsStatus === 'idle') {
      captureLiveGps({overwritePickup: false});
    }
  }, [isModalOpen, liveGpsStatus, captureLiveGps]);

  useEffect(() => {
    if (!openModalNonce) return;
    setFormError(null);
    setConfirmedResult(null);
    setLoadSize(initialLoadSize);
    setTruckSize(initialLoadSize === 'full' ? '10-16 ft' : '');
    const cleanDefault = defaultPhone.replace(/\D/g, '').slice(-10);
    if (cleanDefault) {
      setSenderPhone((prev) => prev || cleanDefault);
    }
    setIsModalOpen(true);
    captureLiveGps({overwritePickup: false});
  }, [openModalNonce, defaultPhone, initialLoadSize, captureLiveGps]);

  useEffect(() => {
    if (!isModalOpen) return;
    const trimmedPickup = pickupLocation.trim();
    const trimmedDrop = dropLocation.trim();

    if (!trimmedDrop || (!trimmedPickup && !liveGpsCoord)) {
      routeReqRef.current += 1;
      setRouteState({
        loading: false,
        distanceKm: AUTO_DELIVERY_DEFAULT_DISTANCE_KM,
        durationMin: null,
        source: 'default',
        isEstimatedDistance: true,
        outsideTsAp: false,
        pickupCoord: pickupIsLiveGps ? liveGpsCoord : null,
        dropCoord: null,
      });
      return;
    }

    const reqId = ++routeReqRef.current;
    setRouteState((prev) => ({...prev, loading: true}));

    const timer = window.setTimeout(async () => {
      const pResolved =
        pickupIsLiveGps && liveGpsCoord
          ? {coord: liveGpsCoord, source: 'gps' as const}
          : await resolveTsApCoord(trimmedPickup);
      const dResolved = await resolveTsApCoord(trimmedDrop);

      if (reqId !== routeReqRef.current) return;

      if (!pResolved?.coord || !dResolved?.coord) {
        setRouteState({
          loading: false,
          distanceKm: AUTO_DELIVERY_DEFAULT_DISTANCE_KM,
          durationMin: null,
          source: 'default',
          isEstimatedDistance: true,
          outsideTsAp: false,
          pickupCoord: pResolved?.coord ?? null,
          dropCoord: dResolved?.coord ?? null,
        });
        return;
      }

      const route = await calculateTsApRoadDistance(pResolved.coord, dResolved.coord);
      if (reqId !== routeReqRef.current) return;

      const outsideTsAp =
        !isWithinTsApBounds(pResolved.coord) || !isWithinTsApBounds(dResolved.coord);

      setRouteState({
        loading: false,
        distanceKm: route.distanceKm,
        durationMin: route.durationMin,
        source: route.source,
        isEstimatedDistance: route.source !== 'osrm',
        outsideTsAp,
        pickupCoord: pResolved.coord,
        dropCoord: dResolved.coord,
      });
    }, 450);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isModalOpen, pickupLocation, dropLocation, pickupIsLiveGps, liveGpsCoord]);

  const fareBreakdown = useMemo(
    () =>
      calculateAutoDeliveryFare({
        distanceKm: routeState.distanceKm,
        loadSize,
        helperNeeded,
        extraHours,
        isEstimatedDistance: routeState.isEstimatedDistance,
        routeSource: routeState.source,
        rateCard,
      }),
    [
      routeState.distanceKm,
      routeState.isEstimatedDistance,
      routeState.source,
      extraHours,
      helperNeeded,
      loadSize,
      rateCard,
    ]
  );

  const activeTier = loadSize === 'full' ? rateCard.bigTruck : rateCard.smallTrolley;
  const activeHelperCharge = activeTier.extraCharge;
  const activeExtraPerHour = activeTier.extraPerHour;

  const openModal = () => {
    setFormError(null);
    setConfirmedResult(null);
    const cleanDefault = defaultPhone.replace(/\D/g, '').slice(-10);
    if (cleanDefault && !senderPhone) {
      setSenderPhone(cleanDefault);
    }
    setIsModalOpen(true);
    captureLiveGps({overwritePickup: false});
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setFormError(null);
  };

  const resetForNewBooking = () => {
    setPickupLocation('');
    setDropLocation('');
    setPickupIsLiveGps(false);
    setNotes('');
    setReceiverPhone('');
    setHelperNeeded(false);
    setExtraHours(0);
    setLoadSize('small');
    setTruckSize('');
    setScheduleMode('now');
    setFormError(null);
    setConfirmedResult(null);
    captureLiveGps({overwritePickup: true});
  };

  const getLoadLabel = (id: AutoDeliveryLoadSize) => {
    const item = AUTO_DELIVERY_LOAD_SIZES.find((l) => l.id === id) ?? AUTO_DELIVERY_LOAD_SIZES[0];
    return lang === 'te' ? `${item.labelTe} (${item.weightTe})` : `${item.labelEn} (${item.weightEn})`;
  };

  const getCategoryLabel = (enName: string) => {
    const cat = AUTO_DELIVERY_CATEGORIES.find((c) => c.en === enName);
    if (!cat) return enName;
    return lang === 'te' ? cat.te : cat.en;
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedPickup = pickupLocation.trim();
    const trimmedDrop = dropLocation.trim();
    const cleanSender = senderPhone.replace(/\D/g, '').slice(-10);
    const cleanReceiver = receiverPhone.replace(/\D/g, '').slice(-10);
    const trimmedName = customerName.trim();
    const trimmedNotes = notes.trim();
    const scheduledAt =
      scheduleMode === 'scheduled' ? `${scheduleDate.trim()} ${scheduleTime.trim()}`.trim() : '';

    if (!trimmedPickup || !trimmedDrop) {
      setFormError(
        lang === 'te'
          ? 'దయచేసి పికప్ మరియు డ్రాప్ లొకేషన్లు నమోదు చేయండి.'
          : 'Please enter both pickup and drop locations.'
      );
      return;
    }
    if (cleanSender.length !== 10) {
      setFormError(
        lang === 'te'
          ? 'దయచేసి సరైన 10 అంకెల సెండర్ ఫోన్ నంబర్ ఇవ్వండి.'
          : 'Please enter a valid 10-digit sender phone number.'
      );
      return;
    }
    if (cleanReceiver.length !== 10) {
      setFormError(
        lang === 'te'
          ? 'దయచేసి సరైన 10 అంకెల రిసీవర్ ఫోన్ నంబర్ ఇవ్వండి.'
          : 'Please enter a valid 10-digit receiver phone number.'
      );
      return;
    }
    if (loadSize === 'full' && !truckSize) {
      setFormError(
        lang === 'te'
          ? 'దయచేసి బిగ్ ట్రక్ సైజు (10 ఫీట్ - 16 ఫీట్ లేదా 16 ఫీట్ - 20 ఫీట్) ఎంచుకోండి.'
          : 'Please select a Big Truck size (10 Ft - 16 Ft or 16 Ft - 20 Ft).'
      );
      return;
    }
    if (scheduleMode === 'scheduled' && (!scheduleDate.trim() || !scheduleTime.trim())) {
      setFormError(
        lang === 'te'
          ? 'దయచేసి షెడ్యూల్ తేదీ మరియు సమయం ఎంచుకోండి.'
          : 'Please select a valid date and time for your scheduled pickup.'
      );
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    const effectiveTruckSize: BigTruckSize | undefined =
      loadSize === 'full' ? (truckSize as BigTruckSize) : undefined;

    try {
      let savedBooking: Booking | undefined;

      if (onSubmitAutoDelivery) {
        const res = await onSubmitAutoDelivery({
          customerName: trimmedName,
          pickup: trimmedPickup,
          drop: trimmedDrop,
          pickupLat: routeState.pickupCoord?.lat ?? (pickupIsLiveGps ? liveGpsCoord?.lat : undefined),
          pickupLng: routeState.pickupCoord?.lng ?? (pickupIsLiveGps ? liveGpsCoord?.lng : undefined),
          dropLat: routeState.dropCoord?.lat,
          dropLng: routeState.dropCoord?.lng,
          goodsCategory,
          loadSize,
          truckSize: effectiveTruckSize,
          helperNeeded,
          extraHours,
          scheduleMode,
          scheduledAt: scheduleMode === 'scheduled' ? scheduledAt : undefined,
          senderPhone: cleanSender,
          receiverPhone: cleanReceiver,
          distanceKm: fareBreakdown.distanceKm,
          isEstimatedDistance: fareBreakdown.isEstimatedDistance,
          routeSource: routeState.source,
          fareBreakdown,
          notes: trimmedNotes || undefined,
        });

        if (!res.ok) {
          setFormError(
            res.error ||
              (lang === 'te'
                ? 'బుకింగ్ సేవ్ చేయడంలో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.'
                : 'Could not save booking. Please try again.')
          );
          return;
        }
        savedBooking = res.booking;
      }

      const scheduleLabel =
        scheduleMode === 'scheduled'
          ? scheduledAt
          : lang === 'te'
            ? 'ఇప్పుడే (Now)'
            : 'Now (Immediate)';
      const trackingLine = savedBooking?.trackingId
        ? `• Tracking ID: ${savedBooking.trackingId}`
        : null;
      const gpsCoordLine =
        pickupIsLiveGps && liveGpsCoord
          ? `• Live GPS: ${formatCoordLabel(liveGpsCoord.lat, liveGpsCoord.lng)}`
          : null;
      const routeSourceLabel =
        routeState.source === 'osrm'
          ? 'OSRM Road'
          : routeState.source === 'haversine'
            ? 'Est. Haversine × 1.25'
            : 'Est. default';

      const summaryText = [
        loadSize === 'full'
          ? lang === 'te'
            ? 'కొత్త బిగ్ ట్రక్ బుకింగ్ (TS & AP):'
            : 'New Big Truck Booking (TS & AP):'
          : lang === 'te'
            ? 'కొత్త గూడ్స్ ఆటో ట్రాలీ బుకింగ్ (TS & AP):'
            : 'New Goods Auto Trolley Booking (TS & AP):',
        trackingLine,
        `• Service: ${loadSize === 'full' ? 'Big Truck Booking' : SERVICE_LABEL_EN} (auto_delivery)`,
        trimmedName ? `• Name: ${trimmedName}` : null,
        `• Pickup: ${trimmedPickup}`,
        gpsCoordLine,
        `• Drop: ${trimmedDrop}`,
        `• Category: ${goodsCategory}`,
        `• Load Size: ${loadSize.toUpperCase()}`,
        effectiveTruckSize ? `• Truck Size: ${effectiveTruckSize}` : null,
        `• Helper Needed: ${helperNeeded ? `Yes (+₹${activeHelperCharge})` : 'No'}`,
        extraHours > 0
          ? `• Extra Waiting: ${extraHours} hr (+₹${fareBreakdown.extraHourAmount ?? 0})`
          : null,
        `• Schedule: ${scheduleLabel}`,
        `• Phone: ${cleanSender}`,
        `• Support: ${CARE_PHONE}`,
        `• Distance: ${fareBreakdown.distanceKm} km (${routeSourceLabel})`,
        `• Estimated Total: ₹${fareBreakdown.totalFare}`,
        trimmedNotes ? `• Notes: ${trimmedNotes}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      setConfirmedResult({
        booking: savedBooking,
        summaryText,
        fareBreakdown,
        pickup: trimmedPickup,
        drop: trimmedDrop,
        goodsCategory,
        loadSize,
        truckSize: effectiveTruckSize,
        helperNeeded,
        extraHours,
        scheduleLabel,
        senderPhone: cleanSender,
        receiverPhone: cleanReceiver,
      });
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'te'
            ? 'బుకింగ్ పంపడంలో లోపం వచ్చింది.'
            : 'An unexpected error occurred while booking.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopySummary = async () => {
    if (!confirmedResult) return;
    try {
      await navigator.clipboard.writeText(confirmedResult.summaryText);
      onNotify?.(
        lang === 'te' ? 'బుకింగ్ వివరాలు కాపీ చేయబడ్డాయి.' : 'Booking details copied.'
      );
    } catch {
      onNotify?.(
        lang === 'te' ? 'కాపీ చేయడం సాధ్యం కాలేదు.' : 'Could not copy details.'
      );
    }
  };

  if (hideCard && !isModalOpen) return null;

  return (
    <>
      {!hideCard && (
        <div className="bento-card overflow-hidden border border-emerald-200/80 shadow-[0_14px_34px_-14px_rgba(22,163,74,0.2)] bg-white p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <div className="w-[72px] h-[72px] rounded-2xl overflow-hidden shrink-0 bg-slate-100 border border-slate-200/80">
              {!imgError ? (
                <img
                  src={GOODS_AUTO_TROLLEY_BANNER_URL}
                  alt={
                    lang === 'te'
                      ? 'ఎస్ స్పాట్ ట్రాన్స్‌పోర్ట్ సర్వీసెస్ - గూడ్స్ ఆటో ట్రాలీ'
                      : 'MitroSpot Transport Services - Goods Auto Trolley'
                  }
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover block"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900 text-white flex items-center justify-center p-2 text-center">
                  <Truck className="w-6 h-6 text-emerald-200" strokeWidth={2.2} />
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                  <Truck className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                  <span>
                    {lang === 'te'
                      ? 'ఎస్ స్పాట్ ట్రాన్స్‌పోర్ట్ సర్వీసెస్'
                      : 'MitroSpot Transport Services'}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  {lang === 'te' ? '24/7 అందుబాటులో ఉంటుంది' : 'Available 24/7'}
                </span>
              </div>

              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                {lang === 'te'
                  ? `${SERVICE_LABEL_TE} · ${SERVICE_LABEL_EN}`
                  : `${SERVICE_LABEL_EN} · ${SERVICE_LABEL_TE}`}
              </h3>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {lang === 'te'
                  ? 'తెలంగాణ & ఆంధ్రప్రదేశ్ (TS & AP) అంతటా 24/7 నమ్మకమైన మరియు వేగవంతమైన గూడ్స్ రవాణా సేవలు.'
                  : 'Reliable commercial goods transport available 24/7 across all of Telangana & Andhra Pradesh (TS & AP).'}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                {lang === 'te' ? 'రవాణా ఛార్జీలు (TS & AP)' : 'Transport Tariff (TS & AP)'}
              </p>
              <p className="text-sm font-extrabold text-emerald-700">
                {lang === 'te'
                  ? `బేస్ ₹${rateCard.smallTrolley.baseFare} (${rateCard.smallTrolley.baseKm} కి.మీ వరకు) + ₹${rateCard.smallTrolley.perKm}/కి.మీ`
                  : `Starts at ₹${rateCard.smallTrolley.baseFare} (${rateCard.smallTrolley.baseKm} km) + ₹${rateCard.smallTrolley.perKm}/km`}
              </p>
            </div>

            <button
              type="button"
              onClick={openModal}
              className="w-full sm:w-auto min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#059669] via-[#10B981] to-[#047857] hover:brightness-110 border-2 border-[#FACC15]/75 text-white font-extrabold text-sm shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)] inline-flex items-center justify-center gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              <Truck className="w-[18px] h-[18px] text-[#FDE047] shrink-0" strokeWidth={2.2} />
              <span>
                {lang === 'te'
                  ? 'గూడ్స్ ఆటో ట్రాలీ బుక్ చేయండి'
                  : 'Book Goods Auto Trolley'}
              </span>
            </button>
          </div>
        </div>
      )}

      {isModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="trolley-booking-modal-title"
            className="fixed inset-0 z-[90] bg-slate-950/70 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeModal();
            }}
          >
            <div className="w-full max-w-full min-w-0 sm:max-w-[500px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col overflow-hidden box-border">
              <div className="sm:hidden flex justify-center pt-2.5 pb-1 shrink-0">
                <div className="w-10 h-1.5 bg-slate-300 rounded-full" />
              </div>

              <div className="px-5 pt-2.5 sm:pt-4 pb-3 border-b border-[#FACC15]/30 flex items-center justify-between gap-3 shrink-0 bg-gradient-to-r from-[#231107] via-[#3A1D0D] to-[#231107] text-white">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-[#FACC15] flex items-center justify-center shrink-0 shadow-sm">
                    <Truck className="w-5 h-5" strokeWidth={2.2} />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="trolley-booking-modal-title"
                      className="text-base sm:text-lg font-extrabold text-white leading-tight truncate"
                    >
                      {loadSize === 'full'
                        ? lang === 'te'
                          ? 'బిగ్ ట్రక్ బుకింగ్'
                          : 'Big Truck Booking'
                        : lang === 'te'
                          ? 'గూడ్స్ ట్రాలీ & ట్రక్ బుకింగ్'
                          : 'Small Trolley & Big Truck'}
                    </h2>
                    <p className="text-[11px] sm:text-xs text-[#FDE047] mt-0.5 truncate">
                      {loadSize === 'full'
                        ? lang === 'te'
                          ? 'TS & AP అంతటా · 10-16 ఫీట్ లేదా 16-20 ఫీట్ ట్రక్'
                          : 'All TS & AP · Select 10-16 ft or 16-20 ft Big Truck'
                        : lang === 'te'
                          ? 'తెలంగాణ & ఆంధ్రప్రదేశ్ (TS & AP) అంతటా అందుబాటులో'
                          : 'Available across all of Telangana & Andhra Pradesh'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeModal}
                  disabled={isSubmitting}
                  aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-50"
                >
                <X className="w-4 h-4" />
              </button>
            </div>

            {confirmedResult ? (
              <div className="p-4 sm:p-5 space-y-4 overflow-y-auto overflow-x-hidden w-full max-w-full min-w-0 box-border">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3 min-w-0">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0 flex-1 break-words">
                    <p className="text-sm font-extrabold text-emerald-950 break-words">
                      {lang === 'te'
                        ? 'గూడ్స్ ఆటో ట్రాలీ బుకింగ్ కన్ఫర్మ్ అయింది!'
                        : 'Goods Auto Trolley Booking Confirmed!'}
                    </p>
                    <p className="text-xs text-emerald-800 mt-0.5 break-words">
                      {confirmedResult.booking?.trackingId
                        ? lang === 'te'
                          ? `ట్రాకింగ్ ID: ${confirmedResult.booking.trackingId} · సమీప ${confirmedResult.loadSize === 'full' ? 'బిగ్ ట్రక్' : 'ఆటో ట్రాలీ'} కెప్టెన్ల లైవ్ క్యూకు పంపబడింది.`
                          : `Tracking ID: ${confirmedResult.booking.trackingId} · Sent to nearby matching captains.`
                        : lang === 'te'
                          ? 'మీ బుకింగ్ లైవ్ క్యూలో ఉంది.'
                          : 'Your booking is live in the captain queue.'}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs min-w-0 overflow-x-hidden">
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-2 min-w-0">
                    <span className="text-slate-500 font-medium shrink-0">
                      {lang === 'te' ? 'పికప్' : 'Pickup'}
                    </span>
                    <span className="text-slate-900 font-bold sm:text-right break-words min-w-0">
                      {confirmedResult.pickup}
                    </span>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1 sm:gap-2 min-w-0">
                    <span className="text-slate-500 font-medium shrink-0">
                      {lang === 'te' ? 'డ్రాప్' : 'Drop'}
                    </span>
                    <span className="text-slate-900 font-bold sm:text-right break-words min-w-0">
                      {confirmedResult.drop}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'సరుకు రకం' : 'Category'}
                    </span>
                    <span className="text-slate-900 font-bold">
                      {getCategoryLabel(confirmedResult.goodsCategory)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'లోడ్ సైజు' : 'Load Size'}
                    </span>
                    <span className="text-slate-900 font-bold">
                      {getLoadLabel(confirmedResult.loadSize)}
                    </span>
                  </div>
                  {confirmedResult.truckSize && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 font-medium">
                        {lang === 'te' ? 'ట్రక్ సైజు' : 'Truck Size'}
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-[#231107] px-2 py-0.5 text-xs font-extrabold text-[#FACC15]">
                        <span>{formatTruckSizeLabel(confirmedResult.truckSize, lang)}</span>
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'హెల్పర్' : 'Helper Needed'}
                    </span>
                    <span className="text-slate-900 font-bold">
                      {confirmedResult.helperNeeded
                        ? lang === 'te'
                          ? `అవును (+₹${confirmedResult.fareBreakdown.helperCharge})`
                          : `Yes (+₹${confirmedResult.fareBreakdown.helperCharge})`
                        : lang === 'te'
                          ? 'వద్దు'
                          : 'No'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'దూరం' : 'Distance'}
                    </span>
                    <span className="text-slate-900 font-mono font-bold">
                      {confirmedResult.fareBreakdown.routeSource === 'osrm' ? '' : '~'}
                      {confirmedResult.fareBreakdown.distanceKm} km
                    </span>
                  </div>
                  {confirmedResult.extraHours > 0 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 font-medium">
                        {lang === 'te' ? 'వెయిటింగ్ గంటలు' : 'Waiting Hours'}
                      </span>
                      <span className="text-slate-900 font-bold">
                        {confirmedResult.extraHours} hr (+₹
                        {confirmedResult.fareBreakdown.extraHourAmount ?? 0})
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'సమయం' : 'Schedule'}
                    </span>
                    <span className="text-slate-900 font-bold">
                      {confirmedResult.scheduleLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'బుకింగ్ ఫోన్' : 'Booking Phone'}
                    </span>
                    <span className="text-slate-900 font-mono font-bold">
                      {confirmedResult.senderPhone}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'అధికారిక సపోర్ట్' : 'Official Support'}
                    </span>
                    <a
                      href={`tel:${CARE_PHONE}`}
                      className="text-[#1D6FB8] hover:underline font-mono font-bold"
                    >
                      {CARE_PHONE}
                    </a>
                  </div>
                  <div className="pt-2.5 border-t border-slate-200 flex items-center justify-between gap-2">
                    <span className="text-slate-700 font-extrabold text-sm">
                      {lang === 'te' ? 'అంచనా ఛార్జీ' : 'Estimated Total'}
                    </span>
                    <span className="text-emerald-700 font-mono font-extrabold text-base">
                      ₹{confirmedResult.fareBreakdown.totalFare}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {onViewOrders && (
                    <button
                      type="button"
                      onClick={() => {
                        closeModal();
                        onViewOrders();
                      }}
                      className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer tap-spring"
                    >
                      <ClipboardList className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'te' ? 'నా ఆర్డర్లు చూడండి' : 'View My Orders'}
                      </span>
                    </button>
                  )}

                  {(() => {
                    const base = confirmedResult.booking;
                    const isMatch =
                      Boolean(base && latestBooking) &&
                      ((base?.docId &&
                        latestBooking?.docId &&
                        base.docId === latestBooking.docId) ||
                        (base?.bookingId &&
                          latestBooking?.bookingId &&
                          base.bookingId === latestBooking.bookingId) ||
                        (base?.orderNumber &&
                          latestBooking?.orderNumber &&
                          base.orderNumber === latestBooking.orderNumber));
                    const mergedBase = isMatch ? latestBooking : base;
                    const liveStatus = (liveModalOrder?.status ?? mergedBase?.status ?? 'pending') as Booking['status'];
                    const liveName = liveModalOrder?.captainName ?? mergedBase?.acceptedByName;
                    const livePartnerId = liveModalOrder?.captainPartnerId ?? mergedBase?.acceptedByPartnerId;
                    const livePhone = liveModalOrder?.captainPhone ?? mergedBase?.acceptedByPhone;
                    const liveVehicleNo = liveModalOrder?.vehicleNumber ?? mergedBase?.acceptedByBikeNumber;
                    const liveSelfie =
                      liveModalOrder?.captainSelfieUrl ??
                      liveModalOrder?.acceptedBySelfieUrl ??
                      mergedBase?.acceptedBySelfieUrl;
                    const liveVehicleLabel =
                      mergedBase?.acceptedByVehicleLabel ||
                      [
                        confirmedResult.loadSize === 'full'
                          ? 'Truck'
                          : 'Auto Trolley / Goods Auto',
                        confirmedResult.truckSize || '',
                      ]
                        .filter(Boolean)
                        .join(' · ');
                    const canCustomerCancel =
                      Boolean(activeModalOrderId) &&
                      (liveStatus === 'pending' || liveStatus === 'available' || liveStatus === 'searching_rider');
                    const tripStartBanner = getCustomerTripStartBanner(
                      liveModalOrder ?? {status: liveStatus}
                    );
                    return (
                      <div className="space-y-2.5">
                        {tripStartBanner && (
                          <div
                            role="status"
                            className="rounded-xl border border-emerald-400 bg-emerald-50 px-3.5 py-2.5 flex items-center gap-2.5 text-emerald-900 shadow-xs"
                          >
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-sm font-extrabold leading-tight">
                                {tripStartBanner}
                              </p>
                              {lang === 'te' && (
                                <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                                  మీ ట్రిప్ ప్రారంభమైంది — డ్రైవర్ మార్గంలో ఉన్నారు.
                                </p>
                              )}
                            </div>
                          </div>
                        )}
                        <DriverRadarPulse
                          lang={lang}
                          status={liveStatus}
                          vehicleKind={
                            confirmedResult.loadSize === 'full' ? 'big_truck' : 'auto_trolley'
                          }
                          acceptedByName={liveName}
                          acceptedByPartnerId={livePartnerId}
                          acceptedByPhone={livePhone}
                          acceptedByBikeNumber={liveVehicleNo}
                          acceptedBySelfieUrl={liveSelfie}
                          acceptedByVehicleLabel={liveVehicleLabel}
                        />
                        {canCustomerCancel && (
                          <button
                            type="button"
                            disabled={isCancellingLive}
                            onClick={async () => {
                              setIsCancellingLive(true);
                              try {
                                await cancelOrderByCustomer('Cancelled by customer');
                                onNotify?.(
                                  lang === 'te'
                                    ? 'మీ బుకింగ్ క్యాన్సల్ చేయబడింది.'
                                    : 'Your booking has been cancelled.'
                                );
                              } catch {
                                onNotify?.(
                                  lang === 'te'
                                    ? 'బుకింగ్ క్యాన్సల్ చేయడం సాధ్యం కాలేదు. మళ్ళీ ప్రయత్నించండి.'
                                    : 'Could not cancel booking. Please try again.'
                                );
                              } finally {
                                setIsCancellingLive(false);
                              }
                            }}
                            className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 text-xs font-extrabold cursor-pointer transition-colors"
                          >
                            {isCancellingLive
                              ? lang === 'te'
                                ? 'క్యాన్సల్ అవుతోంది...'
                                : 'Cancelling...'
                              : lang === 'te'
                                ? 'బుకింగ్ క్యాన్సల్ చేయండి'
                                : 'Cancel Booking'}
                          </button>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => void handleCopySummary()}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'te' ? 'కాపీ' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetForNewBooking}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    {lang === 'te' ? 'కొత్త బుకింగ్' : 'New Book'}
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    {lang === 'te' ? 'మూసివేయండి' : 'Close'}
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="flex-1 min-h-0 flex flex-col overflow-hidden"
              >
                <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-4 sm:p-5 space-y-4">
                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-2 rounded-xl bg-[#231107] border border-[#FACC15]/40 px-3 py-2 text-white">
                    <div className="flex items-center gap-2 min-w-0">
                      <Navigation className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                      <span className="text-[11px] font-extrabold tracking-tight truncate">
                        {lang === 'te'
                          ? 'సర్వీస్ ఏరియా: తెలంగాణ & ఆంధ్రప్రదేశ్ (TS & AP)'
                          : 'Service Area: All Telangana & Andhra Pradesh (TS & AP)'}
                      </span>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor="trolley-pickup-location"
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-700"
                      >
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        <span>
                          {lang === 'te' ? 'పికప్ లొకేషన్' : 'Pickup Location'} *
                        </span>
                      </label>
                      <button
                        type="button"
                        onClick={() => captureLiveGps({overwritePickup: true})}
                        disabled={liveGpsStatus === 'loading'}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-2 py-1 text-[10px] font-extrabold text-emerald-800 cursor-pointer disabled:opacity-60"
                      >
                        {liveGpsStatus === 'loading' ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <RefreshCw className="w-3 h-3" />
                        )}
                        <span>{lang === 'te' ? 'లైవ్ GPS తీసుకోండి' : 'Refresh Live GPS'}</span>
                      </button>
                    </div>

                    <input
                      id="trolley-pickup-location"
                      type="text"
                      list="ts-ap-cities-list"
                      required
                      value={pickupLocation}
                      onChange={(e) => {
                        setPickupLocation(e.target.value);
                        setPickupIsLiveGps(false);
                      }}
                      placeholder={
                        lang === 'te'
                          ? 'ఉదా: Hyderabad / Warangal / Vijayawada / Vizag'
                          : 'e.g. Hyderabad / Warangal / Vijayawada / Vizag'
                      }
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />

                    {liveGpsStatus === 'loading' && (
                      <div className="mt-1.5 flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800">
                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        <span>
                          {lang === 'te'
                            ? 'లైవ్ GPS లొకేషన్ తీసుకుంటోంది...'
                            : 'Capturing Live GPS Location...'}
                        </span>
                      </div>
                    )}

                    {liveGpsStatus === 'captured' && liveGpsCoord && (
                      <div className="mt-1.5 flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-300 px-2.5 py-2 text-[11px] text-emerald-950">
                        <Crosshair className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="min-w-0 leading-snug">
                          <p className="font-extrabold text-emerald-800">
                            {lang === 'te'
                              ? 'Live Location Captured (Google Live GPS)'
                              : 'Live Location Captured (Google Live GPS)'}
                          </p>
                          <p className="text-[10px] text-emerald-700 font-mono truncate">
                            {formatCoordLabel(liveGpsCoord.lat, liveGpsCoord.lng)}
                          </p>
                          {liveGpsAddress && (
                            <p className="text-[10px] text-slate-700 truncate">
                              {liveGpsAddress}
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    {liveGpsStatus === 'error' && liveGpsError && (
                      <div className="mt-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-[10px] font-semibold text-amber-900">
                        {liveGpsError}
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="trolley-drop-location"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                    >
                      <MapPin className="w-3.5 h-3.5 text-orange-600" />
                      <span>
                        {lang === 'te'
                          ? 'డ్రాప్ లొకేషన్ (TS & AP)'
                          : 'Drop Location (TS & AP)'}{' '}
                        *
                      </span>
                    </label>
                    <input
                      id="trolley-drop-location"
                      type="text"
                      list="ts-ap-cities-list"
                      required
                      value={dropLocation}
                      onChange={(e) => setDropLocation(e.target.value)}
                      placeholder={
                        lang === 'te'
                          ? 'ఉదా: Vijayawada / Guntur / Tirupati / Karimnagar'
                          : 'e.g. Vijayawada / Guntur / Tirupati / Karimnagar'
                      }
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                  </div>

                  <datalist id="ts-ap-cities-list">
                    {TS_AP_CITY_SUGGESTIONS.map((city) => (
                      <option key={city} value={city} />
                    ))}
                  </datalist>

                  {dropLocation.trim().length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 text-[11px]">
                      <div className="flex items-center gap-1.5 font-bold text-slate-700 min-w-0">
                        {routeState.loading ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 shrink-0" />
                        ) : (
                          <Route className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        )}
                        <span className="truncate">
                          {routeState.loading
                            ? lang === 'te'
                              ? 'రోడ్ దూరం లెక్కిస్తోంది...'
                              : 'Calculating road distance...'
                            : routeState.source === 'osrm'
                              ? lang === 'te'
                                ? `${routeState.distanceKm} కి.మీ · OSRM రోడ్ దూరం`
                                : `${routeState.distanceKm} km · Road Distance (OSRM)`
                              : routeState.source === 'haversine'
                                ? lang === 'te'
                                  ? `~${routeState.distanceKm} కి.మీ · అంచనా రోడ్ దూరం (Haversine × 1.25)`
                                  : `~${routeState.distanceKm} km · Est. Road Distance (Haversine × 1.25)`
                                : lang === 'te'
                                  ? `~${routeState.distanceKm} కి.మీ · డ్రాప్ ఊరు పేరు స్పష్టంగా నమోదు చేయండి`
                                  : `~${routeState.distanceKm} km · Enter TS/AP city for exact route`}
                        </span>
                      </div>
                      {!routeState.loading && routeState.durationMin !== null && (
                        <span className="font-mono font-bold text-emerald-700 shrink-0">
                          ~{routeState.durationMin >= 60
                            ? `${Math.floor(routeState.durationMin / 60)}h ${routeState.durationMin % 60}m`
                            : `${routeState.durationMin}m`}
                        </span>
                      )}
                    </div>
                  )}

                  {routeState.outsideTsAp && (
                    <p className="text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
                      {lang === 'te'
                        ? 'గమనిక: ఆటో ట్రాలీ & బిగ్ ట్రక్ ప్రధానంగా తెలంగాణ & ఆంధ్రప్రదేశ్ (TS & AP) ప్రాంతానికే.'
                        : 'Note: Auto Trolley & Big Truck service is scoped for Telangana & Andhra Pradesh (TS & AP).'}
                    </p>
                  )}
                </section>

                <section className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Package className="w-3.5 h-3.5 text-slate-500" />
                    <span>{lang === 'te' ? 'సరుకు రకం' : 'Goods Category'} *</span>
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {AUTO_DELIVERY_CATEGORIES.map((cat) => {
                      const active = goodsCategory === cat.en;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setGoodsCategory(cat.en)}
                          className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                            active
                              ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm'
                              : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {lang === 'te' ? cat.te : cat.en}
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <Truck className="w-3.5 h-3.5 text-slate-500" />
                    <span>
                      {lang === 'te' ? 'వాహనం / లోడ్ సైజు' : 'Vehicle / Load Size'} *
                    </span>
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {AUTO_DELIVERY_LOAD_SIZES.map((opt) => {
                      const active = loadSize === opt.id;
                      const tierPriceLabel =
                        opt.id === 'full'
                          ? `₹${rateCard.bigTruck.baseFare}/${rateCard.bigTruck.baseKm}km`
                          : opt.id === 'medium'
                            ? `+₹${rateCard.smallTrolley.extraCharge}`
                            : `₹${rateCard.smallTrolley.baseFare}/${rateCard.smallTrolley.baseKm}km`;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setLoadSize(opt.id);
                            if (opt.id === 'full') {
                              setTruckSize((prev) => prev || '10-16 ft');
                            } else {
                              setTruckSize('');
                            }
                          }}
                          className={`min-h-[72px] p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                            active
                              ? 'bg-emerald-50 border-emerald-600 ring-1 ring-emerald-600 text-emerald-950'
                              : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          <div className="text-[11px] font-extrabold leading-tight">
                            {lang === 'te' ? opt.labelTe : opt.labelEn}
                          </div>
                          <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
                            {lang === 'te' ? opt.weightTe : opt.weightEn}
                          </div>
                          <div
                            className={`text-[10px] font-mono font-bold mt-1 ${
                              active ? 'text-emerald-700' : 'text-slate-600'
                            }`}
                          >
                            {tierPriceLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {loadSize === 'full' && (
                  <section
                    aria-label={
                      lang === 'te' ? 'బిగ్ ట్రక్ సైజు ఎంపిక' : 'Big Truck Size Selection'
                    }
                    className="rounded-2xl bg-[#231107] border border-[#FACC15]/55 p-3.5 space-y-2.5 shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 text-xs font-extrabold text-[#FACC15]">
                        <Truck className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'te'
                            ? 'బిగ్ ట్రక్ సైజు ఎంచుకోండి *'
                            : 'Select Big Truck Size *'}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                        {lang === 'te' ? 'తప్పనిసరి' : 'Required'}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {BIG_TRUCK_SIZE_OPTIONS.map((opt) => {
                        const isSelected = truckSize === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => {
                              setTruckSize(opt.id);
                              if (formError) setFormError(null);
                            }}
                            className={`min-h-[82px] p-3 rounded-xl border text-left transition-all cursor-pointer tap-spring flex flex-col justify-between gap-1 ${
                              isSelected
                                ? 'bg-[#3A1D0D] border-[#FACC15] ring-2 ring-[#FACC15]/65 text-white shadow-lg'
                                : 'bg-[#1A0D05] border-amber-500/25 text-orange-100 hover:border-[#FACC15]/65 hover:bg-[#3A1D0D]/80'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-extrabold text-[#FACC15]">
                                {opt.titleEn}
                              </span>
                              {isSelected ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                              ) : (
                                <span className="w-3.5 h-3.5 rounded-full border border-amber-300/50 shrink-0" />
                              )}
                            </div>
                            <div className="text-xs font-bold text-white leading-snug">
                              {opt.titleTe}
                            </div>
                            <div className="text-[10px] font-semibold text-emerald-300">
                              {lang === 'te' ? opt.subTe : opt.subEn}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}

                <section className="space-y-2.5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900">
                          {lang === 'te' ? 'హెల్పర్ అవసరమా?' : 'Helper Needed'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {lang === 'te'
                            ? `లోడింగ్ / అన్‌లోడింగ్ సహాయం (+₹${activeHelperCharge})`
                            : `Loading / unloading assistance (+₹${activeHelperCharge})`}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={helperNeeded}
                      aria-label={lang === 'te' ? 'హెల్పర్ అవసరమా?' : 'Helper Needed'}
                      onClick={() => setHelperNeeded((prev) => !prev)}
                      className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 border-transparent transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 ${
                        helperNeeded ? 'bg-emerald-600' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                          helperNeeded ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                        <Clock className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900">
                          {lang === 'te'
                            ? 'అదనపు వెయిటింగ్ గంటలు (ఐచ్ఛికం)'
                            : 'Extra Waiting Hours (Optional)'}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {lang === 'te'
                            ? `₹${activeExtraPerHour} / గంట (లోడింగ్ వెయిటింగ్)`
                            : `₹${activeExtraPerHour} / hr waiting charge`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        aria-label={lang === 'te' ? 'గంటలు తగ్గించండి' : 'Decrease hours'}
                        onClick={() => setExtraHours((h) => Math.max(0, h - 1))}
                        className="w-8 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-extrabold text-sm cursor-pointer"
                      >
                        -
                      </button>
                      <input
                        id="trolley-extra-hours"
                        type="number"
                        min={0}
                        max={24}
                        step={1}
                        value={extraHours}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setExtraHours(
                            Number.isFinite(v) ? Math.max(0, Math.min(24, Math.floor(v))) : 0
                          );
                        }}
                        className="w-12 h-8 rounded-lg border border-slate-300 bg-white text-center text-xs font-mono font-extrabold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      />
                      <button
                        type="button"
                        aria-label={lang === 'te' ? 'గంటలు పెంచండి' : 'Increase hours'}
                        onClick={() => setExtraHours((h) => Math.min(24, h + 1))}
                        className="w-8 h-8 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 font-extrabold text-sm cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </section>

                <section className="space-y-2">
                  <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <CalendarClock className="w-3.5 h-3.5 text-slate-500" />
                    <span>{lang === 'te' ? 'ఎప్పుడు కావాలి?' : 'Pickup Timing'} *</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => setScheduleMode('now')}
                      className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        scheduleMode === 'now'
                          ? 'bg-white text-emerald-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lang === 'te' ? 'ఇప్పుడే (Now)' : 'Book Now'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setScheduleMode('scheduled')}
                      className={`min-h-[40px] rounded-lg text-xs font-extrabold transition-colors cursor-pointer ${
                        scheduleMode === 'scheduled'
                          ? 'bg-white text-emerald-700 shadow-sm'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lang === 'te' ? 'షెడ్యూల్ (Schedule)' : 'Schedule Later'}
                    </button>
                  </div>

                  {scheduleMode === 'scheduled' && (
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <div>
                        <label
                          htmlFor="trolley-schedule-date"
                          className="block text-[11px] font-bold text-slate-600 mb-1"
                        >
                          {lang === 'te' ? 'తేదీ' : 'Date'} *
                        </label>
                        <input
                          id="trolley-schedule-date"
                          type="date"
                          required
                          min={getTodayDateString()}
                          value={scheduleDate}
                          onChange={(e) => setScheduleDate(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="trolley-schedule-time"
                          className="block text-[11px] font-bold text-slate-600 mb-1"
                        >
                          {lang === 'te' ? 'సమయం' : 'Time'} *
                        </label>
                        <input
                          id="trolley-schedule-time"
                          type="time"
                          required
                          value={scheduleTime}
                          onChange={(e) => setScheduleTime(e.target.value)}
                          className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </div>
                    </div>
                  )}
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="trolley-sender-phone"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        {lang === 'te' ? 'సెండర్ ఫోన్' : 'Sender Phone'} *
                      </span>
                    </label>
                    <input
                      id="trolley-sender-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={senderPhone}
                      onChange={(e) =>
                        setSenderPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder={
                        lang === 'te' ? '10 అంకెల నంబర్' : '10-digit number'
                      }
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="trolley-receiver-phone"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                    >
                      <Phone className="w-3.5 h-3.5 text-orange-600" />
                      <span>
                        {lang === 'te' ? 'రిసీవర్ ఫోన్' : 'Receiver Phone'} *
                      </span>
                    </label>
                    <input
                      id="trolley-receiver-phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={receiverPhone}
                      onChange={(e) =>
                        setReceiverPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                      }
                      placeholder={
                        lang === 'te' ? '10 అంకెల నంబర్' : '10-digit number'
                      }
                      className="w-full min-h-[44px] px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label
                      htmlFor="trolley-customer-name"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                    >
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      <span>
                        {lang === 'te' ? 'మీ పేరు (ఐచ్ఛికం)' : 'Your Name (Optional)'}
                      </span>
                    </label>
                    <input
                      id="trolley-customer-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder={lang === 'te' ? 'మీ పేరు' : 'Full name'}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="trolley-notes"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      {lang === 'te' ? 'అదనపు వివరాలు' : 'Notes (Optional)'}
                    </label>
                    <input
                      id="trolley-notes"
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={
                        lang === 'te' ? 'ఫ్లోర్ / ల్యాండ్‌మార్క్' : 'Floor / landmark / fragile'
                      }
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                </section>

                <section className="rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 to-slate-50 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-extrabold text-emerald-900">
                      <ReceiptIndianRupee className="w-4 h-4 text-emerald-700" />
                      <span>
                        {lang === 'te'
                          ? 'అంచనా ఛార్జీ వివరాలు'
                          : 'Transparent Fare Breakdown'}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-emerald-800 font-mono">
                      {fareBreakdown.routeSource === 'osrm' ? '' : '~'}
                      {fareBreakdown.distanceKm} km
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-700">
                    <div className="flex items-center justify-between">
                      <span>
                        {lang === 'te'
                          ? `బేస్ ఫేర్ (${fareBreakdown.includedKm} కి.మీ వరకు)`
                          : `Base Fare (up to ${fareBreakdown.includedKm} km)`}
                      </span>
                      <span className="font-mono font-semibold">₹{fareBreakdown.baseFare}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>
                        {lang === 'te'
                          ? `అదనపు దూరం (${fareBreakdown.extraKm} కి.మీ × ₹${fareBreakdown.perKmRate})`
                          : `Extra Distance (${fareBreakdown.extraKm} km × ₹${fareBreakdown.perKmRate}/km)`}
                      </span>
                      <span className="font-mono font-semibold">
                        ₹{fareBreakdown.distanceCharge}
                      </span>
                    </div>
                    {fareBreakdown.loadSurcharge > 0 && (
                      <div className="flex items-center justify-between">
                        <span>
                          {lang === 'te' ? 'మీడియం లోడ్ ఛార్జ్' : 'Medium Load Surcharge'}
                        </span>
                        <span className="font-mono font-semibold">
                          ₹{fareBreakdown.loadSurcharge}
                        </span>
                      </div>
                    )}
                    {fareBreakdown.helperCharge > 0 && (
                      <div className="flex items-center justify-between">
                        <span>
                          {lang === 'te' ? 'హెల్పర్ ఛార్జ్' : 'Helper Charge'}
                        </span>
                        <span className="font-mono font-semibold">
                          ₹{fareBreakdown.helperCharge}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span>
                        {lang === 'te'
                          ? `అదనపు వెయిటింగ్ (${fareBreakdown.extraHours ?? 0} గం × ₹${fareBreakdown.extraPerHour ?? activeExtraPerHour})`
                          : `Extra Waiting Hours (${fareBreakdown.extraHours ?? 0} hr × ₹${fareBreakdown.extraPerHour ?? activeExtraPerHour}/hr)`}
                      </span>
                      <span className="font-mono font-semibold">
                        ₹{fareBreakdown.extraHourAmount ?? 0}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-emerald-200/80 flex items-center justify-between">
                      <span className="text-sm font-extrabold text-slate-900">
                        {lang === 'te' ? 'మొత్తం అంచనా ధర' : 'Total Estimated Fare'}
                      </span>
                      <span className="text-base font-mono font-extrabold text-emerald-700">
                        ₹{fareBreakdown.totalFare}
                      </span>
                    </div>
                  </div>

                  <p className="text-[10px] text-slate-500">
                    {fareBreakdown.routeSource === 'osrm'
                      ? lang === 'te'
                        ? 'OSRM / OpenStreetMap రోడ్ దూరం మరియు Admin కార్గో రేట్ల ఆధారంగా లెక్కించబడింది.'
                        : 'Calculated from live OSRM road route & Admin-configured cargo rates.'
                      : fareBreakdown.routeSource === 'haversine'
                        ? lang === 'te'
                          ? 'Haversine × 1.25 రోడ్ అంచనా ఆధారంగా లెక్కించబడింది.'
                          : 'Calculated using Haversine × 1.25 road estimate & Admin cargo rates.'
                        : lang === 'te'
                          ? 'ప్రామాణిక 5 కి.మీ అంచనా. ఖచ్చితమైన TS & AP ఊరు పేరు ఎంచుకుంటే దూరం ఆటోమేటిక్‌గా వస్తుంది.'
                          : 'Using default 5 km estimate. Enter TS & AP pickup/drop cities for auto route distance.'}
                  </p>
                </section>

                {formError && (
                  <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3.5 py-2.5">
                    {formError}
                  </p>
                )}
                </div>

                <div className="shrink-0 border-t border-slate-100 bg-white px-4 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={isSubmitting}
                    className="flex-1 min-h-[48px] px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer disabled:opacity-50"
                  >
                    {lang === 'te' ? 'రద్దు' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-[1.8] min-h-[48px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm shadow-sm inline-flex items-center justify-center gap-2 cursor-pointer tap-spring disabled:opacity-70"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        <span>{lang === 'te' ? 'సేవ్ అవుతోంది...' : 'Booking...'}</span>
                      </>
                    ) : (
                      <span>
                        {lang === 'te'
                          ? `బుక్ చేయండి · ₹${fareBreakdown.totalFare}`
                          : `Confirm Booking · ₹${fareBreakdown.totalFare}`}
                      </span>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
