import {type FormEvent, useEffect, useMemo, useState} from 'react';
import {createPortal} from 'react-dom';
import {
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Copy,
  ExternalLink,
  Loader2,
  MapPin,
  Package,
  Phone,
  ReceiptIndianRupee,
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
  haversineKm,
  tryResolveLocalityCoord,
} from '../constants';
import {DEFAULT_RATE_CARD, type RateCardConfig} from '../hooks/useCourierAppConfig';
import {BIG_TRUCK_SIZE_OPTIONS, formatTruckSizeLabel} from '../utils/captainTypes';
import type {
  AutoDeliveryFareBreakdown,
  AutoDeliveryLoadSize,
  AutoDeliveryScheduleMode,
  BigTruckSize,
  Booking,
  Lang,
} from '../types';

export interface AutoDeliverySubmitPayload {
  customerName: string;
  pickup: string;
  drop: string;
  goodsCategory: string;
  loadSize: AutoDeliveryLoadSize;
  truckSize?: BigTruckSize;
  helperNeeded: boolean;
  scheduleMode: AutoDeliveryScheduleMode;
  scheduledAt?: string;
  senderPhone: string;
  receiverPhone: string;
  distanceKm: number;
  isEstimatedDistance: boolean;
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
  const [scheduleMode, setScheduleMode] = useState<AutoDeliveryScheduleMode>('now');
  const [scheduleDate, setScheduleDate] = useState(getTodayDateString());
  const [scheduleTime, setScheduleTime] = useState('10:00');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedResult, setConfirmedResult] = useState<{
    booking?: Booking;
    summaryText: string;
    whatsappUrl: string;
    fareBreakdown: AutoDeliveryFareBreakdown;
    pickup: string;
    drop: string;
    goodsCategory: string;
    loadSize: AutoDeliveryLoadSize;
    truckSize?: BigTruckSize;
    helperNeeded: boolean;
    scheduleLabel: string;
    senderPhone: string;
    receiverPhone: string;
  } | null>(null);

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
  }, [openModalNonce, defaultPhone, initialLoadSize]);

  const distanceInfo = useMemo(() => {
    const pCoord = tryResolveLocalityCoord(pickupLocation);
    const dCoord = tryResolveLocalityCoord(dropLocation);
    if (pCoord && dCoord) {
      const straightKm = haversineKm(pCoord.lat, pCoord.lng, dCoord.lat, dCoord.lng);
      const roadKm = Math.max(1, Math.round(straightKm * 1.25 * 10) / 10);
      return {distanceKm: roadKm, isEstimatedDistance: false};
    }
    return {
      distanceKm: AUTO_DELIVERY_DEFAULT_DISTANCE_KM,
      isEstimatedDistance: true,
    };
  }, [pickupLocation, dropLocation]);

  const fareBreakdown = useMemo(
    () =>
      calculateAutoDeliveryFare({
        distanceKm: distanceInfo.distanceKm,
        loadSize,
        helperNeeded,
        isEstimatedDistance: distanceInfo.isEstimatedDistance,
        rateCard,
      }),
    [distanceInfo.distanceKm, distanceInfo.isEstimatedDistance, helperNeeded, loadSize, rateCard]
  );

  const activeHelperCharge =
    loadSize === 'full' ? rateCard.bigTruck.extraCharge : rateCard.smallTrolley.extraCharge;

  const openModal = () => {
    setFormError(null);
    setConfirmedResult(null);
    const cleanDefault = defaultPhone.replace(/\D/g, '').slice(-10);
    if (cleanDefault && !senderPhone) {
      setSenderPhone(cleanDefault);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setIsModalOpen(false);
    setFormError(null);
  };

  const resetForNewBooking = () => {
    setPickupLocation('');
    setDropLocation('');
    setNotes('');
    setReceiverPhone('');
    setHelperNeeded(false);
    setLoadSize('small');
    setTruckSize('');
    setScheduleMode('now');
    setFormError(null);
    setConfirmedResult(null);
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
          goodsCategory,
          loadSize,
          truckSize: effectiveTruckSize,
          helperNeeded,
          scheduleMode,
          scheduledAt: scheduleMode === 'scheduled' ? scheduledAt : undefined,
          senderPhone: cleanSender,
          receiverPhone: cleanReceiver,
          distanceKm: fareBreakdown.distanceKm,
          isEstimatedDistance: fareBreakdown.isEstimatedDistance,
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

      const summaryText = [
        loadSize === 'full'
          ? lang === 'te'
            ? 'కొత్త బిగ్ ట్రక్ బుకింగ్:'
            : 'New Big Truck Booking:'
          : lang === 'te'
            ? 'కొత్త గూడ్స్ ఆటో ట్రాలీ బుకింగ్:'
            : 'New Goods Auto Trolley Booking:',
        trackingLine,
        `• Service: ${loadSize === 'full' ? 'Big Truck Booking' : SERVICE_LABEL_EN} (auto_delivery)`,
        trimmedName ? `• Name: ${trimmedName}` : null,
        `• Pickup: ${trimmedPickup}`,
        `• Drop: ${trimmedDrop}`,
        `• Category: ${goodsCategory}`,
        `• Load Size: ${loadSize.toUpperCase()}`,
        effectiveTruckSize ? `• Truck Size: ${effectiveTruckSize}` : null,
        `• Helper Needed: ${helperNeeded ? `Yes (+₹${activeHelperCharge})` : 'No'}`,
        `• Schedule: ${scheduleLabel}`,
        `• Sender Phone: ${cleanSender}`,
        `• Receiver Phone: ${cleanReceiver}`,
        `• Distance: ${fareBreakdown.distanceKm} km${fareBreakdown.isEstimatedDistance ? ' (est.)' : ''}`,
        `• Estimated Total: ₹${fareBreakdown.totalFare}`,
        trimmedNotes ? `• Notes: ${trimmedNotes}` : null,
      ]
        .filter(Boolean)
        .join('\n');

      const whatsappUrl = `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(summaryText)}`;

      setConfirmedResult({
        booking: savedBooking,
        summaryText,
        whatsappUrl,
        fareBreakdown,
        pickup: trimmedPickup,
        drop: trimmedDrop,
        goodsCategory,
        loadSize,
        truckSize: effectiveTruckSize,
        helperNeeded,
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
                      : 'S Spot Transport Services - Goods Auto Trolley'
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
                      : 'S Spot Transport Services'}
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
                  ? 'ఎస్ స్పాట్ ట్రాన్స్‌పోర్ట్ సర్వీసెస్ - నమ్మకమైన మరియు వేగవంతమైన రవాణా సేవలు (24/7 అందుబాటులో ఉంటుంది).'
                  : 'S Spot Transport Services — Reliable and fast commercial goods transport available 24/7 across Hyderabad.'}
              </p>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium text-slate-500">
                {lang === 'te' ? 'రవాణా ఛార్జీలు' : 'Transport Tariff'}
              </p>
              <p className="text-sm font-extrabold text-emerald-700">
                {lang === 'te'
                  ? 'బేస్ ఛార్జ్ ₹250 నుండి / కి.మీ ప్రకారం'
                  : 'Starts at ₹250 Base / per km'}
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
            <div className="w-full sm:max-w-[500px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92dvh] flex flex-col overflow-hidden">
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
                          ? '10-16 ఫీట్ లేదా 16-20 ఫీట్ ట్రక్ సైజు ఎంచుకోండి'
                          : 'Select 10-16 ft or 16-20 ft Big Truck size'
                        : lang === 'te'
                          ? 'చిన్న ట్రాలీ / పెద్ద ట్రక్ ఎంచుకొని బుక్ చేయండి'
                          : 'Pick vehicle size, helper & schedule below'}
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
              <div className="p-5 space-y-4 overflow-y-auto">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-emerald-950">
                      {lang === 'te'
                        ? 'గూడ్స్ ఆటో ట్రాలీ బుకింగ్ కన్ఫర్మ్ అయింది!'
                        : 'Goods Auto Trolley Booking Confirmed!'}
                    </p>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      {confirmedResult.booking?.trackingId
                        ? lang === 'te'
                          ? `ట్రాకింగ్ ID: ${confirmedResult.booking.trackingId} · మా బృందం త్వరలో సంప్రదిస్తుంది.`
                          : `Tracking ID: ${confirmedResult.booking.trackingId} · Saved to your orders.`
                        : lang === 'te'
                          ? 'మీ బుకింగ్ వివరాలు సిద్ధంగా ఉన్నాయి.'
                          : 'Your booking details are ready.'}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'పికప్' : 'Pickup'}
                    </span>
                    <span className="text-slate-900 font-bold text-right">
                      {confirmedResult.pickup}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'డ్రాప్' : 'Drop'}
                    </span>
                    <span className="text-slate-900 font-bold text-right">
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
                      {lang === 'te' ? 'సమయం' : 'Schedule'}
                    </span>
                    <span className="text-slate-900 font-bold">
                      {confirmedResult.scheduleLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">
                      {lang === 'te' ? 'సెండర్ / రిసీవర్' : 'Phones'}
                    </span>
                    <span className="text-slate-900 font-mono font-bold">
                      {confirmedResult.senderPhone} / {confirmedResult.receiverPhone}
                    </span>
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

                  <a
                    href={confirmedResult.whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() =>
                      onNotify?.(
                        lang === 'te'
                          ? 'WhatsApp ఓపెన్ అవుతోంది...'
                          : 'Opening WhatsApp...'
                      )
                    }
                    className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
                  >
                    <ExternalLink className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'te'
                        ? 'WhatsApp లో కూడా పంపండి'
                        : 'Also Share on WhatsApp'}
                    </span>
                  </a>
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
                <section className="space-y-2.5">
                  <div>
                    <label
                      htmlFor="trolley-pickup-location"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                    >
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        {lang === 'te'
                          ? 'పికప్ లొకేషన్'
                          : 'Pickup Location'}{' '}
                        *
                      </span>
                    </label>
                    <input
                      id="trolley-pickup-location"
                      type="text"
                      required
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                      placeholder={
                        lang === 'te'
                          ? 'ఉదా: Kukatpally, Hyderabad'
                          : 'e.g. Kukatpally, Hyderabad'
                      }
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="trolley-drop-location"
                      className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                    >
                      <MapPin className="w-3.5 h-3.5 text-orange-600" />
                      <span>
                        {lang === 'te'
                          ? 'డ్రాప్ లొకేషన్'
                          : 'Drop Location'}{' '}
                        *
                      </span>
                    </label>
                    <input
                      id="trolley-drop-location"
                      type="text"
                      required
                      value={dropLocation}
                      onChange={(e) => setDropLocation(e.target.value)}
                      placeholder={
                        lang === 'te'
                          ? 'ఉదా: Madhapur, Hyderabad'
                          : 'e.g. Madhapur, Hyderabad'
                      }
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600"
                    />
                  </div>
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

                <section>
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
                          : 'Estimated Fare Breakdown'}
                      </span>
                    </div>
                    <span className="text-[11px] font-bold text-slate-500 font-mono">
                      {fareBreakdown.isEstimatedDistance ? '~' : ''}
                      {fareBreakdown.distanceKm} km
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-700">
                    <div className="flex items-center justify-between">
                      <span>
                        {lang === 'te'
                          ? `బేస్ ఛార్జ్ (${fareBreakdown.includedKm} కి.మీ వరకు)`
                          : `Base Charge (incl. ${fareBreakdown.includedKm} km)`}
                      </span>
                      <span className="font-mono font-semibold">₹{fareBreakdown.baseFare}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>
                        {lang === 'te'
                          ? `దూరం ఛార్జ్ (${fareBreakdown.extraKm} కి.మీ × ₹${fareBreakdown.perKmRate})`
                          : `Distance (${fareBreakdown.extraKm} extra km × ₹${fareBreakdown.perKmRate})`}
                      </span>
                      <span className="font-mono font-semibold">
                        ₹{fareBreakdown.distanceCharge}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>
                        {lang === 'te' ? 'లోడ్ సైజు ఛార్జ్' : 'Load Size Surcharge'}
                      </span>
                      <span className="font-mono font-semibold">
                        ₹{fareBreakdown.loadSurcharge}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>
                        {lang === 'te' ? 'హెల్పర్ ఛార్జ్' : 'Helper Charge'}
                      </span>
                      <span className="font-mono font-semibold">
                        ₹{fareBreakdown.helperCharge}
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

                  {fareBreakdown.isEstimatedDistance && (
                    <p className="text-[10px] text-slate-500">
                      {lang === 'te'
                        ? 'ఖచ్చితమైన దూరం ఆధారంగా తుది ఛార్జీ స్వల్పంగా మారవచ్చు.'
                        : 'Estimated using standard 5 km local route; final fare adjusts to actual km.'}
                    </p>
                  )}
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
