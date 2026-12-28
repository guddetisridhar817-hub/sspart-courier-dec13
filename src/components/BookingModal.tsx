import {useCallback, useEffect, useRef, useState, type FormEvent} from 'react';
import {Check, CreditCard, Crosshair, Info, LoaderCircle, MapPin, MessageCircle, QrCode, ShieldAlert, ShieldCheck, X} from 'lucide-react';
import {
  calculateBikeRideFare,
  haversineKm,
  resolveLocalityCoord,
  TIME_SLOTS,
  tryResolveLocalityCoord,
} from '../constants';
import {FIELD_LIMITS} from '../firebase';
import {translations} from '../i18n';
import type {Coord, CourierMode, Lang, SavedAddress, ServiceItem, UserProfile} from '../types';
import {
  calculateCourierFareFromRates,
  getActiveDeliveryRateItem,
  useLiveCourierRates,
} from '../utils/captainRecharge';
import {getCustomerLiveLocation} from '../utils/liveLocation';
import {BrandLogo} from './BrandLogo';
import {ServiceIcon} from './ServiceIcon';
import {fetchActualRoadDistance} from './SpotCourierMapSection';
import {buildTechnicianBookingWhatsAppUrl} from '../utils/technicianServices';
import {TechTermsBox} from './TechTermsBox';
import {TechVisitQrBox} from './TechVisitQrBox';

export interface BookingFormConfirmPayload {
  serviceId: string;
  serviceTe: string;
  serviceEn: string;
  customer: string;
  phone: string;
  senderName?: string;
  senderPhone?: string;
  senderEmail?: string;
  pickupAddress?: string;
  receiverName?: string;
  receiverPhone?: string;
  dropAddress?: string;
  isSelfBooking?: boolean;
  address: string;
  pickupLocality?: string;
  dropLocality?: string;
  pickupLat?: number;
  pickupLng?: number;
  dropLat?: number;
  dropLng?: number;
  courierMode?: CourierMode;
  distanceKm?: number;
  estimatedAmount: number;
  originalAmount?: number;
  promoDiscountInr?: number;
  timeSlot: string;
  notes?: string;
  type: 'courier' | 'service';
}

interface BookingModalProps {
  service: ServiceItem | null;
  initialDistanceKm?: number;
  initialPickupLabel?: string;
  initialDropLabel?: string;
  initialPickupCoord?: Coord;
  initialDropCoord?: Coord;
  initialCourierMode?: CourierMode;
  initialNotes?: string;
  lang: Lang;
  userProfile?: UserProfile;
  savedAddresses: SavedAddress[];
  loggedInPhone?: string | null;
  isSubmitting?: boolean;
  promoBalance?: number;
  maxPromoPerOrder?: number;
  onClose: () => void;
  onConfirm: (
    payload: BookingFormConfirmPayload,
    meta?: {email?: string}
  ) => Promise<void> | void;
}

export function BookingModal({
  service,
  initialDistanceKm,
  initialPickupLabel,
  initialDropLabel,
  initialPickupCoord,
  initialDropCoord,
  initialCourierMode = 'SpotDelivery',
  initialNotes = '',
  lang,
  userProfile,
  savedAddresses,
  loggedInPhone = null,
  isSubmitting = false,
  promoBalance = 0,
  maxPromoPerOrder = 25,
  onClose,
  onConfirm,
}: BookingModalProps) {
  const t = translations[lang];
  const {rates: liveCourierRates} = useLiveCourierRates();
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [isSelfBooking, setIsSelfBooking] = useState(true);
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');
  const [pickupLocality, setPickupLocality] = useState('');
  const [dropLocality, setDropLocality] = useState('');
  const [courierMode, setCourierMode] = useState<CourierMode>(initialCourierMode);
  const [distanceInput, setDistanceInput] = useState('');
  const [hasManualDistance, setHasManualDistance] = useState(false);
  const [courierPayMethod, setCourierPayMethod] = useState<'online_card' | 'cod'>('online_card');
  const [techPayMethod, setTechPayMethod] = useState<'online' | 'cash'>('cash');
  const [usePromoBalance, setUsePromoBalance] = useState(true);
  const [timeSlot, setTimeSlot] = useState(TIME_SLOTS[0]?.id ?? 'now');
  const [notes, setNotes] = useState('');
  const [parcelSafetyAccepted, setParcelSafetyAccepted] = useState(false);
  const [parcelDeclarationError, setParcelDeclarationError] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [livePickupCoord, setLivePickupCoord] = useState<Coord | null>(null);
  const [gpsStatus, setGpsStatus] = useState('');
  const [gpsLoading, setGpsLoading] = useState(false);
  const liveStopRef = useRef<(() => void) | null>(null);
  const manualPickupRef = useRef(false);
  const manualSenderNameRef = useRef(false);
  const manualSenderPhoneRef = useRef(false);
  const manualSenderEmailRef = useRef(false);

  const stopModalWatch = useCallback(() => {
    if (liveStopRef.current) {
      liveStopRef.current();
      liveStopRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopModalWatch();
  }, [stopModalWatch]);

  const fetchLivePickupForModal = useCallback(
    (_silentIfBlocked = false) => {
      manualPickupRef.current = false;
      stopModalWatch();
      setGpsLoading(true);
      setGpsStatus(
        lang === 'te'
          ? 'GPS లైవ్ లొకేషన్ యాక్టివేట్ అవుతోంది...'
          : 'Activating GPS live location...'
      );
      liveStopRef.current = getCustomerLiveLocation(
        (loc) => {
          if (manualPickupRef.current) return;
          const lat = Number(loc.lat.toFixed(6));
          const lng = Number(loc.lng.toFixed(6));
          setLivePickupCoord({lat, lng});
          const shortAddr = loc.address
            ? loc.address.split(',').slice(0, 3).join(', ')
            : `Live GPS (${lat.toFixed(5)}, ${lng.toFixed(5)})`;
          setPickupLocality(shortAddr);
          if (loc.source === 'gps') {
            setGpsLoading(false);
            setGpsStatus(
              lang === 'te'
                ? `GPS లైవ్ లొకేషన్ యాక్టివేట్ అయింది (${lat}, ${lng})`
                : `GPS live location active (${lat}, ${lng})`
            );
          } else if (loc.source === 'cached') {
            setGpsStatus(
              lang === 'te'
                ? 'చివరి సేవ్ లొకేషన్ చూపుతున్నాము — లైవ్ GPS లాక్ అవుతోంది...'
                : 'Showing last saved location — locking live GPS...'
            );
          } else {
            setGpsLoading(false);
            setGpsStatus(shortAddr);
          }
        },
        (reason) => {
          setGpsLoading(false);
          setGpsStatus(reason);
        }
      );
    },
    [lang, stopModalWatch]
  );

  const primarySavedAddress = savedAddresses?.[0]?.fullAddress?.trim() || '';
  const latestProfileNameRef = useRef('');
  const latestProfilePhoneRef = useRef('');
  const latestProfileEmailRef = useRef('');
  const latestProfilePickupRef = useRef('');
  latestProfileNameRef.current = (userProfile?.name || '').trim();
  latestProfilePhoneRef.current = (userProfile?.phone || loggedInPhone || '')
    .replace(/\D/g, '')
    .slice(-10);
  latestProfileEmailRef.current = (userProfile?.email || '').trim();
  latestProfilePickupRef.current =
    primarySavedAddress || (userProfile?.defaultLocality || '').trim();

  // Reset form strictly when the modal opens or target service/route changes
  useEffect(() => {
    const profilePickupFallback =
      service?.type === 'courier' ? latestProfilePickupRef.current : '';
    const resolvedInitialPickup = (initialPickupLabel || '').trim() || profilePickupFallback;

    manualSenderNameRef.current = false;
    manualSenderPhoneRef.current = false;
    manualSenderEmailRef.current = false;
    setCustomerName(latestProfileNameRef.current);
    setPhone(latestProfilePhoneRef.current);
    setEmail(latestProfileEmailRef.current);
    setIsSelfBooking(true);
    setReceiverName(latestProfileNameRef.current);
    setReceiverPhone(latestProfilePhoneRef.current);
    setPickupLocality(resolvedInitialPickup);
    setDropLocality(initialDropLabel || '');
    setDistanceInput(
      typeof initialDistanceKm === 'number' && initialDistanceKm > 0
        ? String(initialDistanceKm)
        : ''
    );
    setHasManualDistance(typeof initialDistanceKm === 'number' && initialDistanceKm > 0);
    setCourierMode(initialCourierMode || 'SpotDelivery');
    setCourierPayMethod('online_card');
    setTechPayMethod('cash');
    setTimeSlot(TIME_SLOTS[0]?.id ?? 'now');
    setNotes(initialNotes || '');
    setParcelSafetyAccepted(false);
    setParcelDeclarationError(false);
    setErrorMsg('');
    setLivePickupCoord(initialPickupCoord ?? null);
    setGpsStatus('');
    manualPickupRef.current = Boolean(resolvedInitialPickup);
    if (service?.type === 'courier' && !resolvedInitialPickup) {
      fetchLivePickupForModal(true);
    }
  }, [
    service,
    initialDistanceKm,
    initialPickupLabel,
    initialDropLabel,
    initialPickupCoord,
    initialCourierMode,
    initialNotes,
    fetchLivePickupForModal,
  ]);

  // If the logged-in sender profile updates while open, sync sender fields without touching
  // Self Booking state, separate receiver inputs, drop address, or declaration checkbox.
  useEffect(() => {
    if (!service) return;
    const nextName = (userProfile?.name || '').trim();
    const nextPhone = (userProfile?.phone || loggedInPhone || '').replace(/\D/g, '').slice(-10);
    const nextEmail = (userProfile?.email || '').trim();
    if (!manualSenderNameRef.current && nextName) setCustomerName(nextName);
    if (!manualSenderPhoneRef.current && nextPhone) setPhone(nextPhone);
    if (!manualSenderEmailRef.current && nextEmail) setEmail(nextEmail);
    if (service.type === 'courier' && !manualPickupRef.current && primarySavedAddress) {
      setPickupLocality((prev) => prev || primarySavedAddress);
    }
  }, [
    service,
    userProfile?.name,
    userProfile?.phone,
    userProfile?.email,
    loggedInPhone,
    primarySavedAddress,
  ]);

  // Real-time Self Booking sync: keep receiverName/receiverPhone synced to sender when checked.
  // Never runs when unchecked so receiver inputs stay strictly independent.
  useEffect(() => {
    if (!isSelfBooking) return;
    setReceiverName(customerName.trim());
    setReceiverPhone(phone.replace(/\D/g, '').slice(-10));
  }, [isSelfBooking, customerName, phone]);

  useEffect(() => {
    if (!service || service.type !== 'courier' || hasManualDistance) return;
    if (!pickupLocality.trim() || !dropLocality.trim()) return;
    const c1 = tryResolveLocalityCoord(pickupLocality);
    const c2 = tryResolveLocalityCoord(dropLocality);
    if (c1 && c2 && (c1.lat !== c2.lat || c1.lng !== c2.lng)) {
      if (service.id === 'spot_bike_ride') {
        let cancelled = false;
        void fetchActualRoadDistance(c1, c2).then((res) => {
          if (!cancelled && res && res.distanceKm > 0) {
            setDistanceInput(String(res.distanceKm));
          }
        });
        return () => {
          cancelled = true;
        };
      }
      const straight = haversineKm(c1.lat, c1.lng, c2.lat, c2.lng);
      const estRoad = Math.max(1, Math.min(200, Math.round(straight * 1.25 * 10) / 10));
      setDistanceInput(String(estRoad));
    }
  }, [service, pickupLocality, dropLocality, hasManualDistance]);

  useEffect(() => {
    if (!service) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [service, onClose]);

  if (!service) return null;

  const safeSavedAddresses = (Array.isArray(savedAddresses) ? savedAddresses : []).filter(
    (addr) => Boolean(addr && typeof addr === 'object' && addr.id)
  );
  const isCourier = service.type === 'courier';
  const isBikeRide = service.id === 'spot_bike_ride';
  const requiresParcelSafetyDeclaration =
    isCourier &&
    !isBikeRide &&
    service.id === 'courier' &&
    (courierMode === 'SameDayDelivery' || courierMode === 'Courier');
  const parsedDist = Number(distanceInput);
  const effectiveDistKm =
    distanceInput.trim() !== '' && !Number.isNaN(parsedDist) && parsedDist > 0
      ? Math.max(1, Math.min(200, Math.round(parsedDist * 10) / 10))
      : 1;
  const activeDeliveryRate = getActiveDeliveryRateItem(liveCourierRates, courierMode);
  const extraKm =
    effectiveDistKm > activeDeliveryRate.baseKm
      ? Math.ceil(effectiveDistKm - activeDeliveryRate.baseKm)
      : 0;
  const rawFareAmount = isCourier
    ? isBikeRide
      ? calculateBikeRideFare(effectiveDistKm)
      : calculateCourierFareFromRates(effectiveDistKm, liveCourierRates, courierMode)
    : 199;
  const isPromoEligibleBooking = !isBikeRide && maxPromoPerOrder > 0 && promoBalance > 0;
  const maxApplicablePromo = isPromoEligibleBooking
    ? Math.max(0, Math.min(Math.floor(promoBalance), Math.floor(maxPromoPerOrder), rawFareAmount))
    : 0;
  const promoDiscountInr = usePromoBalance ? maxApplicablePromo : 0;
  const estimatedAmount = Math.max(0, rawFareAmount - promoDiscountInr);

  const showSelfBookingToggle = isCourier && !isBikeRide;
  const effectiveIsSelfBooking = showSelfBookingToggle ? isSelfBooking : true;
  const phoneDigitsCount = phone.replace(/\D/g, '').length;
  const receiverPhoneDigits = receiverPhone.replace(/\D/g, '').slice(-10);
  const receiverValid =
    effectiveIsSelfBooking || (receiverName.trim().length > 0 && receiverPhoneDigits.length === 10);
  const step1Done = isCourier ? effectiveDistKm >= 1 : true;
  const step2Done =
    customerName.trim().length > 0 &&
    phoneDigitsCount >= 10 &&
    dropLocality.trim().length > 0 &&
    (!isCourier || pickupLocality.trim().length > 0) &&
    receiverValid;
  const declarationSatisfied = !requiresParcelSafetyDeclaration || parcelSafetyAccepted;
  const step3Ready = step1Done && step2Done && Boolean(timeSlot) && declarationSatisfied;
  const progressPercent = step3Ready
    ? 100
    : step2Done
      ? requiresParcelSafetyDeclaration && !parcelSafetyAccepted
        ? 85
        : 72
      : customerName.trim().length > 0 || phoneDigitsCount >= 10 || dropLocality.trim().length > 0
        ? 52
        : 34;

  const activeTimeSlotObj = TIME_SLOTS.find((s) => s.id === timeSlot);
  const techTimeSlotLabel = activeTimeSlotObj
    ? `${activeTimeSlotObj.te} / ${activeTimeSlotObj.en}`
    : timeSlot;
  const techPaymentLabel =
    techPayMethod === 'online'
      ? 'Online UPI (₹199 Visiting Charge)'
      : 'Cash on Visit (₹199)';
  const techWhatsappUrl = !isCourier
    ? buildTechnicianBookingWhatsAppUrl({
        serviceTe: service.te,
        serviceEn: service.en,
        customerName: customerName.trim(),
        phone: phone.replace(/\D/g, '').slice(-10),
        address: dropLocality.trim(),
        timeSlotLabel: techTimeSlotLabel,
        estimatedAmount,
        originalAmount: rawFareAmount,
        promoDiscountInr,
        paymentLabel: techPaymentLabel,
        notes: notes.trim(),
      })
    : '';

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, '');
    if (
      !customerName.trim() ||
      digits.length < 10 ||
      (isCourier && (!pickupLocality.trim() || !dropLocality.trim())) ||
      (!isCourier && !dropLocality.trim())
    ) {
      setErrorMsg(t.validationError);
      return;
    }

    if (!effectiveIsSelfBooking) {
      if (!receiverName.trim() || receiverPhoneDigits.length !== 10) {
        setErrorMsg(
          lang === 'te'
            ? 'దయచేసి రిసీవర్ పేరు మరియు 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.'
            : 'Please enter the Receiver Name and a valid 10-digit Receiver Mobile Number.'
        );
        return;
      }
    }

    if (requiresParcelSafetyDeclaration && !parcelSafetyAccepted) {
      setParcelDeclarationError(true);
      setErrorMsg(
        lang === 'te'
          ? 'కొనసాగించడానికి దయచేసి నిషేధిత & పరిమిత వస్తువుల డిక్లరేషన్‌ను అంగీకరించి టిక్ చేయండి.'
          : 'Please tick and accept the Prohibited & Restricted Items Declaration before proceeding.'
      );
      return;
    }
    setParcelDeclarationError(false);
    setErrorMsg('');

    const cleanPickup = pickupLocality.trim();
    const cleanDrop = dropLocality.trim();
    const basePickupLabel = (initialPickupLabel || '').trim();
    const baseDropLabel = (initialDropLabel || '').trim();
    const matchedPickupCoord = tryResolveLocalityCoord(cleanPickup);
    const matchedDropCoord = tryResolveLocalityCoord(cleanDrop);
    const resolvedFallbackPickup = livePickupCoord ?? resolveLocalityCoord(cleanPickup);
    const pickupCoord =
      isCourier &&
      initialPickupCoord &&
      basePickupLabel &&
      (cleanPickup === basePickupLabel || cleanPickup.includes(basePickupLabel) || !matchedPickupCoord)
        ? initialPickupCoord
        : matchedPickupCoord ?? resolvedFallbackPickup;
    const dropCoord =
      isCourier &&
      initialDropCoord &&
      baseDropLabel &&
      (cleanDrop === baseDropLabel || cleanDrop.includes(baseDropLabel) || !matchedDropCoord)
        ? initialDropCoord
        : matchedDropCoord ?? resolveLocalityCoord(cleanDrop);
    const serviceCoord = !isCourier ? tryResolveLocalityCoord(cleanDrop) : null;
    const formattedAddress = isCourier ? `${cleanPickup} → ${cleanDrop} (${effectiveDistKm} km)` : cleanDrop;
    const payTag = isCourier
      ? courierPayMethod === 'online_card'
        ? '[Pay: Instant Online / Card / UPI]'
        : '[Pay: Cash at Pickup / Delivery]'
      : techPayMethod === 'online'
        ? '[Pay: Online UPI (₹199 Visiting Charge)]'
        : '[Pay: Cash on Visit (₹199)]';
    const combinedNotes = [payTag, notes.trim()]
      .filter(Boolean)
      .join(' · ')
      .slice(0, FIELD_LIMITS.notesMax);

    const cleanSenderName = customerName.trim().slice(0, FIELD_LIMITS.customerMax);
    const cleanSenderPhone = digits.slice(-10);
    const cleanSenderEmail = email.trim() ? email.trim().slice(0, FIELD_LIMITS.emailMax) : undefined;
    const cleanPickupAddress = (isCourier ? cleanPickup : cleanDrop).slice(0, FIELD_LIMITS.addressMax);
    const cleanDropAddress = cleanDrop.slice(0, FIELD_LIMITS.addressMax);
    const finalReceiverName = effectiveIsSelfBooking
      ? cleanSenderName
      : receiverName.trim().slice(0, FIELD_LIMITS.customerMax);
    const finalReceiverPhone = effectiveIsSelfBooking ? cleanSenderPhone : receiverPhoneDigits;

    try {
      await onConfirm(
        {
          serviceId: service.id,
          serviceTe: service.te,
          serviceEn: service.en,
          customer: cleanSenderName,
          phone: cleanSenderPhone,
          senderName: cleanSenderName,
          senderPhone: cleanSenderPhone,
          senderEmail: cleanSenderEmail,
          pickupAddress: cleanPickupAddress,
          receiverName: finalReceiverName,
          receiverPhone: finalReceiverPhone,
          dropAddress: cleanDropAddress,
          isSelfBooking: effectiveIsSelfBooking,
          address: formattedAddress.slice(0, FIELD_LIMITS.addressMax),
          pickupLocality: isCourier
            ? cleanPickup.slice(0, FIELD_LIMITS.localityMax)
            : cleanDrop.slice(0, FIELD_LIMITS.localityMax),
          dropLocality: isCourier ? cleanDrop.slice(0, FIELD_LIMITS.localityMax) : undefined,
          pickupLat: isCourier ? pickupCoord.lat : serviceCoord?.lat,
          pickupLng: isCourier ? pickupCoord.lng : serviceCoord?.lng,
          dropLat: isCourier ? dropCoord.lat : undefined,
          dropLng: isCourier ? dropCoord.lng : undefined,
          courierMode: isCourier ? courierMode : undefined,
          distanceKm: isCourier ? effectiveDistKm : undefined,
          estimatedAmount,
          originalAmount: rawFareAmount,
          promoDiscountInr,
          timeSlot: timeSlot.slice(0, FIELD_LIMITS.timeSlotMax),
          notes: combinedNotes || undefined,
          type: service.type,
        },
        {email: cleanSenderEmail}
      );
    } catch (err) {
      console.error('Booking submit UI error:', err);
      setErrorMsg(
        err instanceof Error && err.message
          ? err.message
          : lang === 'te'
            ? 'బుకింగ్ సేవ్ చేయడంలో సమస్య వచ్చింది. మళ్ళీ ప్రయత్నించండి.'
            : 'Could not submit booking. Please check your connection and try again.'
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_24px_60px_-15px_rgba(2,6,23,0.75)] border border-slate-200/90 max-h-[92vh] flex flex-col overflow-hidden animate-[slideUpModal_0.22s_cubic-bezier(0.16,1,0.3,1)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#172554] text-white px-5 pt-3 pb-4 sm:py-4 border-b border-[#FACC15]/25 shrink-0">
          <div className="sm:hidden w-10 h-1.5 bg-white/30 rounded-full mx-auto mb-3" />

          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="relative shrink-0">
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center ${
                    isCourier
                      ? 'bg-amber-400/15 text-[#FACC15] border border-[#FACC15]/45'
                      : 'bg-orange-500/20 text-amber-300 border border-amber-300/45'
                  }`}
                >
                  <ServiceIcon serviceId={service.id} className="w-5 h-5" />
                </div>
                <BrandLogo className="w-5 h-5 ring-2 ring-[#0F172A] absolute -bottom-1 -right-1 shadow-xs" />
              </div>
              <div className="min-w-0">
                <h2 id="booking-modal-title" className="text-base font-extrabold text-white truncate">
                  {lang === 'te' ? service.te : service.en}
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  {t.bookingModalTitle} ·{' '}
                  <span className="font-mono font-extrabold tabular-nums text-[#FACC15]">
                    ₹{estimatedAmount}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={t.cancelBtn}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors tap-spring cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="px-5 py-3 bg-white border-b border-slate-100 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
            <span className="text-slate-600">
              {lang === 'te' ? 'బుకింగ్ ప్రోగ్రెస్' : 'Booking Progress'}
            </span>
            <span className="font-mono tabular-nums text-[#2563EB]">{progressPercent}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progressPercent}
            aria-label={lang === 'te' ? 'బుకింగ్ ప్రోగ్రెస్' : 'Booking Progress'}
            className="h-2 w-full rounded-full bg-slate-100 overflow-hidden"
          >
            <div
              className="h-full w-full origin-left rounded-full bg-gradient-to-r from-[#2563EB] via-[#FACC15] to-emerald-500 transition-transform duration-200 ease-out"
              style={{transform: `scaleX(${progressPercent / 100})`}}
            />
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] sm:text-[11px] font-semibold">
            <div className="flex items-center gap-1 text-emerald-700 truncate">
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">
                {lang === 'te' ? (isCourier ? '1. రూట్' : '1. సర్వీస్') : isCourier ? '1. Route' : '1. Service'}
              </span>
            </div>
            <div
              className={`flex items-center justify-center gap-1 truncate ${
                step2Done ? 'text-emerald-700' : 'text-[#2563EB]'
              }`}
            >
              {step2Done && <Check className="w-3 h-3 shrink-0" />}
              <span className="truncate">{lang === 'te' ? '2. అడ్రస్' : '2. Details'}</span>
            </div>
            <div
              className={`flex items-center justify-end gap-1 truncate ${
                step3Ready ? 'text-emerald-700' : 'text-slate-400'
              }`}
            >
              {step3Ready && <Check className="w-3 h-3 shrink-0" />}
              <span className="truncate">{lang === 'te' ? '3. కన్ఫర్మ్' : '3. Confirm'}</span>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 py-4 space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800"
            >
              {errorMsg}
            </div>
          )}

          {isCourier && (
            <div className="p-4 rounded-xl bg-blue-50/50 border border-blue-200 space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.serviceTypeLabel}
                </label>
                <select
                  value={courierMode}
                  onChange={(e) => {
                    const nextMode = e.target.value as CourierMode;
                    setCourierMode(nextMode);
                    if (nextMode === 'SpotDelivery') {
                      setParcelSafetyAccepted(false);
                      setParcelDeclarationError(false);
                      setErrorMsg('');
                    }
                  }}
                  className="w-full h-11 px-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                >
                  <option value="SpotDelivery">{t.spotDeliveryOption}</option>
                  <option value="SameDayDelivery">{t.sameDayOption}</option>
                  <option value="Courier">{t.standardCourierOption}</option>
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <label htmlFor="modal-distance-num" className="font-medium text-slate-700">
                    {t.distanceInputLabel}
                  </label>
                  <input
                    id="modal-distance-num"
                    type="number"
                    min={1}
                    max={200}
                    step="0.1"
                    value={distanceInput}
                    placeholder={t.distancePlaceholder}
                    onChange={(e) => {
                      setHasManualDistance(true);
                      setDistanceInput(e.target.value);
                    }}
                    className="w-36 h-9 px-2.5 rounded-lg border border-blue-200 bg-white text-sm font-mono font-bold tabular-nums text-[#1D6FB8] placeholder:font-sans placeholder:font-normal placeholder:text-xs placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                  />
                </div>
                <input
                  type="range"
                  min={1}
                  max={35}
                  step={0.5}
                  value={Math.min(35, effectiveDistKm)}
                  onChange={(e) => {
                    setHasManualDistance(true);
                    setDistanceInput(e.target.value);
                  }}
                  className="w-full accent-[#1D6FB8] cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-500 font-mono tabular-nums">
                  <span>
                    1–{activeDeliveryRate.baseKm} km (₹
                    {isBikeRide ? calculateBikeRideFare(1) : activeDeliveryRate.baseFareInr})
                  </span>
                  <span>
                    15 km (₹
                    {isBikeRide
                      ? calculateBikeRideFare(15)
                      : calculateCourierFareFromRates(15, liveCourierRates, courierMode)}
                    )
                  </span>
                  <span>
                    35 km (₹
                    {isBikeRide
                      ? calculateBikeRideFare(35)
                      : calculateCourierFareFromRates(35, liveCourierRates, courierMode)}
                    )
                  </span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-white border border-blue-200 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="block text-[11px] font-medium text-slate-500">
                      {t.distanceLabel}
                    </span>
                    <span className="font-mono text-base font-extrabold tabular-nums text-[#1D6FB8]">
                      {effectiveDistKm} km
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-right">
                    <span className="block text-[11px] font-medium text-emerald-800">
                      {isBikeRide
                        ? lang === 'te'
                          ? 'బైక్ రైడ్ ఛార్జీ'
                          : 'Bike Ride Fare'
                        : courierMode === 'SameDayDelivery'
                          ? t.sameDayRateBreakdownLabel
                          : courierMode === 'Courier'
                            ? t.courierPerKmChargeLabel
                            : t.totalDeliveryChargeLabel}
                    </span>
                    <span className="font-mono text-lg font-extrabold tabular-nums text-emerald-900">
                      ₹{estimatedAmount}
                    </span>
                  </div>
                </div>
                <p className="text-[11px] text-slate-600 font-mono">
                  {extraKm === 0
                    ? isBikeRide
                      ? 'Bike Ride: Min ₹30 (≤ 3 km) + ₹10/extra km'
                      : `${courierMode === 'SameDayDelivery' ? t.sameDayFareRuleSub : t.courierPerKmSub} (≤ 3 km → ₹30)`
                    : `₹30 + (${extraKm} extra km × ₹${isBikeRide ? 10 : 8}) = ₹${rawFareAmount}`}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wide text-slate-700">
                {lang === 'te' ? 'సెండర్ / బుక్ చేసిన వారి వివరాలు' : 'Sender / Booked By Details'}
              </span>
              {(userProfile?.name || userProfile?.phone || loggedInPhone) && (
                <span className="text-[10px] font-bold text-emerald-700">
                  {lang === 'te' ? 'ప్రొఫైల్ నుండి ఆటో-ఫిల్' : 'Auto-filled from profile'}
                </span>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                {showSelfBookingToggle
                  ? lang === 'te'
                    ? 'సెండర్ పేరు (Sender Name)'
                    : 'Sender / Full Name'
                  : 'Full Name'}
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.customerMax}
                value={customerName}
                onChange={(e) => {
                  manualSenderNameRef.current = true;
                  setCustomerName(e.target.value);
                }}
                placeholder="మీ పూర్తి పేరు రాయండి (Enter Full Name)"
                className="w-full p-3 border border-slate-200 rounded-xl mt-1 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">
                {showSelfBookingToggle
                  ? lang === 'te'
                    ? 'సెండర్ 10 అంకెల మొబైల్ నంబర్'
                    : 'Sender 10-Digit Mobile Number'
                  : '10-Digit Mobile Number'}
              </label>
              <input
                type="tel"
                inputMode="numeric"
                required
                maxLength={10}
                value={phone}
                onChange={(e) => {
                  manualSenderPhoneRef.current = true;
                  setPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                }}
                placeholder="10 అంకెల మొబైల్ నంబర్ (Enter Mobile Number)"
                className="w-full p-3 border border-slate-200 rounded-xl mt-1 text-sm font-mono tabular-nums bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700">{t.emailLabel}</label>
              <input
                type="email"
                maxLength={FIELD_LIMITS.emailMax}
                value={email}
                onChange={(e) => {
                  manualSenderEmailRef.current = true;
                  setEmail(e.target.value);
                }}
                placeholder={t.emailPlaceholder}
                className="w-full p-3 border border-slate-200 rounded-xl mt-1 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
              />
            </div>

            {showSelfBookingToggle && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50/50 p-3.5 space-y-3">
                <label
                  htmlFor="self-booking-toggle"
                  className="flex items-start gap-2.5 cursor-pointer select-none"
                >
                  <input
                    id="self-booking-toggle"
                    type="checkbox"
                    checked={isSelfBooking}
                    onChange={(e) => {
                      const nextSelf = e.target.checked;
                      setIsSelfBooking(nextSelf);
                      setErrorMsg('');
                      if (nextSelf) {
                        setReceiverName(customerName.trim());
                        setReceiverPhone(phone.replace(/\D/g, '').slice(-10));
                      } else {
                        setReceiverName('');
                        setReceiverPhone('');
                      }
                    }}
                    className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#2563EB] cursor-pointer"
                  />
                  <span className="min-w-0">
                    <span className="block text-xs sm:text-sm font-extrabold text-slate-900">
                      Self Booking (నేనే స్వయంగా తీసుకుంటాను)
                    </span>
                    <span className="block text-[11px] font-medium text-slate-600 mt-0.5">
                      {isSelfBooking
                        ? lang === 'te'
                          ? 'రిసీవర్ వివరాలు మీ సెండర్ వివరాలే తీసుకుంటాయి.'
                          : 'Receiver is same as Sender (booked by you).'
                        : lang === 'te'
                          ? 'వేరే వ్యక్తికి హ్యాండోవర్ చేయడానికి రిసీవర్ పేరు & నంబర్ నమోదు చేయండి.'
                          : 'Enter separate Receiver Name & 10-Digit Mobile below.'}
                    </span>
                  </span>
                </label>

                {isSelfBooking ? (
                  <div
                    role="status"
                    aria-live="polite"
                    className="px-3 py-2 rounded-xl bg-white border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span className="truncate">
                      Handover to Self: {customerName.trim() || '—'} •{' '}
                      <span className="font-mono tabular-nums">
                        {phone.replace(/\D/g, '').slice(-10) || '—'}
                      </span>
                    </span>
                  </div>
                ) : (
                  <div className="space-y-3 pt-2 border-t border-blue-200/80">
                    <div>
                      <label
                        htmlFor="receiver-name-input"
                        className="block text-xs font-bold text-slate-800"
                      >
                        {lang === 'te'
                          ? 'రిసీవర్ పేరు (Receiver Name) *'
                          : 'Receiver Name *'}
                      </label>
                      <input
                        id="receiver-name-input"
                        type="text"
                        required
                        maxLength={FIELD_LIMITS.customerMax}
                        value={receiverName}
                        onChange={(e) => {
                          setReceiverName(e.target.value);
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder={
                          lang === 'te'
                            ? 'పార్సెల్ తీసుకునే వారి పేరు రాయండి'
                            : 'Enter person receiving the parcel'
                        }
                        className="w-full p-3 border border-blue-200 rounded-xl mt-1 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="receiver-phone-input"
                        className="block text-xs font-bold text-slate-800"
                      >
                        {lang === 'te'
                          ? 'రిసీవర్ 10 అంకెల మొబైల్ నంబర్ *'
                          : 'Receiver 10-Digit Mobile Number *'}
                      </label>
                      <input
                        id="receiver-phone-input"
                        type="tel"
                        inputMode="numeric"
                        required
                        maxLength={10}
                        value={receiverPhone}
                        onChange={(e) => {
                          setReceiverPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                          if (errorMsg) setErrorMsg('');
                        }}
                        placeholder={
                          lang === 'te'
                            ? 'రిసీవర్ 10 అంకెల మొబైల్ నంబర్'
                            : 'Enter receiver 10-digit mobile number'
                        }
                        className="w-full p-3 border border-blue-200 rounded-xl mt-1 text-sm font-mono tabular-nums bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {isCourier && (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-bold text-slate-700">
                    Pickup Address &amp; Landmark
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setPickupLocality('');
                      fetchLivePickupForModal(false);
                    }}
                    className="text-[11px] font-bold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
                  >
                    {gpsLoading ? (
                      <LoaderCircle className="w-3 h-3 animate-spin" />
                    ) : (
                      <Crosshair className="w-3 h-3" />
                    )}
                    <span>{gpsLoading ? t.locatingLabel : t.useLiveLocation}</span>
                  </button>
                </div>
                <textarea
                  rows={2}
                  required
                  maxLength={FIELD_LIMITS.localityMax}
                  value={pickupLocality}
                  onChange={(e) => {
                    manualPickupRef.current = true;
                    stopModalWatch();
                    setPickupLocality(e.target.value);
                  }}
                  placeholder="పికప్ అడ్రస్ మరియు ల్యాండ్‌మార్క్ రాయండి (Enter Pickup Address)"
                  className="w-full p-3 border border-slate-200 rounded-xl mt-1 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
                {gpsStatus && (
                  <p className="text-[11px] font-medium text-sky-700 mt-1">{gpsStatus}</p>
                )}
                {safeSavedAddresses.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {safeSavedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => {
                          manualPickupRef.current = true;
                          stopModalWatch();
                          setPickupLocality(`${addr.locality} · ${addr.fullAddress}`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-blue-50 text-[11px] font-medium text-slate-700 transition-colors whitespace-nowrap"
                      >
                        <MapPin className="w-3 h-3 text-[#1D6FB8]" />
                        <span>
                          {addr.label} · {addr.locality}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700">
                {isCourier ? 'Drop / Delivery Address & Landmark' : 'Doorstep Address & Landmark'}
              </label>
              <textarea
                rows={2}
                required
                maxLength={isCourier ? FIELD_LIMITS.localityMax : FIELD_LIMITS.addressMax}
                value={dropLocality}
                onChange={(e) => setDropLocality(e.target.value)}
                placeholder={
                  isCourier
                    ? 'డెలివరీ అడ్రస్ మరియు ల్యాండ్‌మార్క్ రాయండి (Enter Drop Address)'
                    : 'ఇంటి చిరునామా మరియు ల్యాండ్‌మార్క్ రాయండి (Enter Doorstep Address)'
                }
                className="w-full p-3 border border-slate-200 rounded-xl mt-1 text-sm bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
              />
              {safeSavedAddresses.length > 0 && (
                <div className="mt-1.5">
                  <p className="text-[11px] text-slate-500 mb-1">{t.quickFillAddress}</p>
                  <div className="flex flex-wrap gap-2">
                    {safeSavedAddresses.map((addr) => (
                      <button
                        key={`drop-${addr.id}`}
                        type="button"
                        onClick={() =>
                          setDropLocality(
                            isCourier ? `${addr.locality} · ${addr.fullAddress}` : addr.fullAddress
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 text-xs font-medium text-slate-700 transition-colors whitespace-nowrap"
                      >
                        <MapPin className="w-3.5 h-3.5 text-indigo-600" />
                        <span>
                          {addr.label} · {addr.locality}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              {t.timeSlotLabel}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TIME_SLOTS.map((slot) => {
                const selected = timeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setTimeSlot(slot.id)}
                    className={`min-h-[42px] px-3 py-2 rounded-lg border text-left text-xs font-medium transition-colors flex items-center justify-between gap-2 ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate">{lang === 'te' ? slot.te : slot.en}</span>
                    {selected && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>

          {!isCourier && (
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  {t.paymentMethodLabel}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setTechPayMethod('online')}
                    className={`min-h-[46px] px-3 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      techPayMethod === 'online'
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-orange-50/50 hover:border-orange-300'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <QrCode className="w-4 h-4 shrink-0 text-emerald-700" />
                      <span>
                        {lang === 'te'
                          ? 'Pay Online (₹199 విజిటింగ్ ఛార్జ్)'
                          : 'Pay Online (₹199 Visiting Charge)'}
                      </span>
                    </span>
                    {techPayMethod === 'online' && (
                      <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setTechPayMethod('cash')}
                    className={`min-h-[46px] px-3 py-2.5 rounded-xl border text-left text-xs font-semibold transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      techPayMethod === 'cash'
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>
                      {lang === 'te'
                        ? 'విజిట్ సమయంలో నగదు చెల్లింపు (₹199)'
                        : 'Pay Cash on Visit (₹199)'}
                    </span>
                    {techPayMethod === 'cash' && (
                      <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                    )}
                  </button>
                </div>
              </div>

              {techPayMethod === 'online' && <TechVisitQrBox lang={lang} compact />}
            </div>
          )}

          {isCourier && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {t.paymentMethodLabel}
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCourierPayMethod('online_card')}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                    courierPayMethod === 'online_card'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <CreditCard className="w-4 h-4 shrink-0 text-emerald-700" />
                    <span className="truncate">{t.paymentOnlineCardOption}</span>
                  </span>
                  {courierPayMethod === 'online_card' && (
                    <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setCourierPayMethod('cod')}
                  className={`min-h-[44px] px-3 py-2 rounded-xl border text-left text-xs font-semibold transition-colors flex items-center justify-between gap-2 ${
                    courierPayMethod === 'cod'
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="truncate">{t.paymentCodOption}</span>
                  {courierPayMethod === 'cod' && (
                    <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  )}
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">{t.notesLabel}</label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.notesMax}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={t.notesPlaceholder}
              className="w-full h-11 px-3 rounded-lg bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5">
            <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p className="text-xs text-amber-950 leading-relaxed">
              {isCourier
                ? courierMode === 'SameDayDelivery'
                  ? t.sameDayFareRuleSub
                  : courierMode === 'Courier'
                    ? t.courierPerKmSub
                    : t.spotFareRuleSub
                : t.inspectionNotice}
            </p>
          </div>

          {!isCourier && <TechTermsBox lang={lang} compact />}

          {!isCourier && (
            <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-extrabold text-emerald-950">
                  {lang === 'te'
                    ? 'WhatsApp (9491954341) కు డైరెక్ట్ మెసేజ్'
                    : 'Direct WhatsApp Message (9491954341)'}
                </p>
                <p className="text-[11px] font-medium text-emerald-800 mt-0.5 leading-snug">
                  {lang === 'te'
                    ? 'బుక్ చేసిన వెంటనే లేదా ఇప్పుడే మీ వివరాలను 9491954341 నంబర్‌కు WhatsApp చేయవచ్చు.'
                    : 'Send your booking details directly to 9491954341 on WhatsApp now or right after confirming.'}
                </p>
              </div>
              <a
                href={techWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => {
                  const digits = phone.replace(/\D/g, '');
                  if (!customerName.trim() || digits.length < 10 || !dropLocality.trim()) {
                    e.preventDefault();
                    setErrorMsg(t.validationError);
                    return;
                  }
                  setErrorMsg('');
                }}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs transition-colors tap-spring"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>{lang === 'te' ? 'WhatsApp 9491954341' : 'WhatsApp 9491954341'}</span>
              </a>
            </div>
          )}

          {requiresParcelSafetyDeclaration && (
            <div
              className={`p-3.5 sm:p-4 rounded-2xl border-2 transition-colors space-y-3 ${
                parcelSafetyAccepted
                  ? 'bg-emerald-50/80 border-emerald-400'
                  : parcelDeclarationError
                    ? 'bg-rose-50 border-rose-400'
                    : 'bg-orange-50/80 border-orange-300'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                    parcelSafetyAccepted
                      ? 'bg-emerald-600 text-white'
                      : parcelDeclarationError
                        ? 'bg-rose-600 text-white'
                        : 'bg-[#EA580C] text-white'
                  }`}
                >
                  {parcelSafetyAccepted ? (
                    <ShieldCheck className="w-4 h-4" strokeWidth={2.3} />
                  ) : (
                    <ShieldAlert className="w-4 h-4" strokeWidth={2.3} />
                  )}
                </div>
                <div className="min-w-0 text-xs leading-relaxed">
                  <p className="font-extrabold text-[#2B1406]">
                    {lang === 'te'
                      ? 'తప్పనిసరి పార్సెల్ భద్రతా డిక్లరేషన్'
                      : 'Mandatory Parcel Safety Declaration'}
                  </p>
                  <p className="text-[11px] font-bold text-[#9A3412] mt-0.5">
                    {lang === 'te'
                      ? 'నిషేధిత & పరిమిత వస్తువుల డిక్లరేషన్'
                      : 'Prohibited & Restricted Items Declaration'}
                  </p>
                </div>
              </div>

              <ul className="space-y-1 text-[11px] sm:text-xs text-[#4A2511] pl-4 list-disc marker:text-[#EA580C] leading-relaxed">
                <li>
                  <span className="font-bold text-[#2B1406]">{t.restrictedCashTitle}</span>
                </li>
                <li>
                  <span className="font-bold text-[#2B1406]">{t.restrictedAlcoholTitle}</span>
                </li>
                <li>
                  <span className="font-bold text-[#2B1406]">{t.restrictedHazardousTitle}</span>
                </li>
              </ul>

              <p className="text-[11px] font-medium text-[#6B3A1F]">{t.verifiedAtPickupNote}</p>

              <label
                htmlFor="parcel-safety-declaration"
                className={`min-h-[46px] p-2.5 sm:p-3 rounded-xl border flex items-start gap-2.5 cursor-pointer transition-colors ${
                  parcelSafetyAccepted
                    ? 'bg-white border-emerald-400 text-[#2B1406]'
                    : parcelDeclarationError
                      ? 'bg-white border-rose-400 text-rose-950'
                      : 'bg-white border-orange-200 hover:border-orange-400 text-[#2B1406]'
                }`}
              >
                <input
                  id="parcel-safety-declaration"
                  type="checkbox"
                  checked={parcelSafetyAccepted}
                  required
                  aria-required="true"
                  aria-invalid={parcelDeclarationError}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setParcelSafetyAccepted(checked);
                    if (checked) {
                      setParcelDeclarationError(false);
                      setErrorMsg('');
                    }
                  }}
                  className="mt-0.5 h-5 w-5 shrink-0 rounded accent-[#EA580C] cursor-pointer"
                />
                <span className="text-xs font-bold leading-snug">
                  {lang === 'te'
                    ? 'నా పార్సెల్‌లో నిషేధిత, చట్టవిరుద్ధ, నగదు/బంగారం, మద్యం, మాదకద్రవ్యాలు లేదా ప్రమాదకర వస్తువులు లేవని నేను ధృవీకరిస్తున్నాను మరియు పై నిబంధనలను అంగీకరిస్తున్నాను.'
                    : 'I declare that my parcel does not contain any prohibited, illegal, cash/valuables, alcohol, narcotics, or hazardous items, and I accept these safety terms.'}
                  <span className="text-rose-600 ml-0.5" aria-hidden="true">
                    *
                  </span>
                </span>
              </label>

              {!parcelSafetyAccepted && (
                <p
                  className={`text-[11px] font-semibold ${
                    parcelDeclarationError ? 'text-rose-700' : 'text-[#9A3412]'
                  }`}
                >
                  {lang === 'te'
                    ? 'బుకింగ్ & పేమెంట్ కొనసాగించడానికి పై డిక్లరేషన్ బాక్స్‌ను తప్పనిసరిగా టిక్ చేయండి.'
                    : 'You must tick the declaration checkbox above to continue with booking and payment.'}
                </p>
              )}
            </div>
          )}

          {isPromoEligibleBooking && maxApplicablePromo > 0 && (
            <div className="p-3.5 rounded-2xl bg-emerald-50/90 border border-emerald-300 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="use-promo-balance-toggle"
                  className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0B5E2E] cursor-pointer"
                >
                  <input
                    id="use-promo-balance-toggle"
                    type="checkbox"
                    checked={usePromoBalance}
                    onChange={(e) => setUsePromoBalance(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#0B5E2E] cursor-pointer"
                  />
                  <span>
                    {lang === 'te'
                      ? `ప్రోమో బ్యాలెన్స్ వాడండి (−₹${maxApplicablePromo})`
                      : `Apply Promo Balance (−₹${maxApplicablePromo})`}
                  </span>
                </label>
                <span className="inline-flex items-center rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-950 whitespace-nowrap">
                  Service bookings only · Non-transferable
                </span>
              </div>
              <div className="text-[11px] font-semibold text-slate-700 space-y-1 pt-1 border-t border-emerald-200/80">
                <div className="flex items-center justify-between">
                  <span>{lang === 'te' ? 'సర్వీస్ మొత్తం' : 'Service total'}</span>
                  <span className="font-mono tabular-nums">₹{rawFareAmount}</span>
                </div>
                <div className="flex items-center justify-between text-emerald-800">
                  <span>
                    {lang === 'te'
                      ? `ప్రోమో తగ్గింపు (గరిష్ఠం ₹${maxPromoPerOrder})`
                      : `Promo discount (max ₹${maxPromoPerOrder})`}
                  </span>
                  <span className="font-mono tabular-nums font-bold">−₹{promoDiscountInr}</span>
                </div>
                <div className="flex items-center justify-between text-xs font-extrabold text-slate-950 pt-1 border-t border-emerald-200/80">
                  <span>{lang === 'te' ? 'చెల్లించాల్సిన మొత్తం' : 'Payable by customer'}</span>
                  <span className="font-mono tabular-nums">₹{estimatedAmount}</span>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[46px] px-4 py-2 rounded-2xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 tap-spring"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || (requiresParcelSafetyDeclaration && !parcelSafetyAccepted)}
              className={`min-h-[46px] px-5 py-2 rounded-2xl text-sm font-bold text-white shadow-sm transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed tap-spring ${
                isCourier
                  ? courierMode === 'SameDayDelivery'
                    ? 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                    : 'bg-[#EA580C] hover:bg-orange-700'
                  : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
              }`}
            >
              {isSubmitting
                ? t.savingBookingLabel
                : `${
                    isCourier
                      ? courierMode === 'SameDayDelivery'
                        ? t.bookNow
                        : courierMode === 'Courier'
                          ? t.bookCourierBtnLabel
                          : t.instantBookAtBtn
                      : t.confirmBookingBtn
                  } (₹${estimatedAmount})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
