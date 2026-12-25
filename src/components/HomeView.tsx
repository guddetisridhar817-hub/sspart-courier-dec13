import {useRef, useState} from 'react';
import {
  ArrowRight,
  Bike,
  CreditCard,
  Info,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  ShieldCheck,
  Truck,
  Zap,
} from 'lucide-react';
import {
  CARE_PHONE,
  EV_SCOOTER_RENTAL_IMAGE_URL,
  SCOOTERS_BANNER_IMAGE_URL,
  SERVICES,
} from '../constants';
import orangeMagicCourierImg from '../assets/images/orange_magic_courier_1797950384841.jpg';
import {translations} from '../i18n';
import type {
  AutoDeliveryFareBreakdown,
  AutoDeliveryLoadSize,
  AutoDeliveryScheduleMode,
  Booking,
  CourierMode,
  Lang,
  ServiceItem,
} from '../types';
import {AutoTrolleyBookingButton, type DeliveryServiceType} from './AutoTrolleyBookingButton';
import {BrandLogo} from './BrandLogo';
import {GoodsAutoTrolleySection} from './GoodsAutoTrolleySection';
import type {RateCardConfig} from '../hooks/useCourierAppConfig';
import {InstallAppCard} from './InstallAppCard';
import {SpotBikeRideBookingPanel, SpotBikeRideCard} from './SpotBikeRideSection';

interface HomeViewProps {
  lang: Lang;
  loggedInPhone?: string | null;
  spotBikeRideEnabled?: boolean;
  rateCard?: RateCardConfig;
  lastConfirmedBooking?: Booking | null;
  onSelectService: (
    service: ServiceItem,
    distanceKm?: number,
    routeInfo?: {courierMode?: CourierMode; notes?: string}
  ) => void;
  onOpenCourierFlow: () => void;
  onOpenTechnicians: () => void;
  onOpenAppInfoRates: () => void;
  onOpenMenuModal?: () => void;
  onNotify?: (message: string) => void;
  onOpenMyBookings?: () => void;
  onOpenLogin?: () => void;
  onSubmitDirectBikeRide?: (input: {
    pickup: string;
    drop: string;
    phone: string;
    pickupLat?: number;
    pickupLng?: number;
  }) => Promise<{ok: boolean; booking?: Booking; error?: string}>;
  onCancelBikeRide?: (
    bookingId: number,
    docId?: string,
    cancelMeta?: {cancelledBy?: 'customer' | 'rider' | 'admin'; cancellationReason?: string}
  ) => Promise<void> | void;
  liveBikeRides?: Booking[];
  defaultName?: string;
  onSubmitAutoDelivery?: (input: {
    customerName: string;
    pickup: string;
    drop: string;
    pickupLat?: number;
    pickupLng?: number;
    dropLat?: number;
    dropLng?: number;
    goodsCategory: string;
    loadSize: AutoDeliveryLoadSize;
    truckSize?: '10-16 ft' | '16-20 ft';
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
  }) => Promise<{ok: boolean; booking?: Booking; error?: string}>;
  onTrackBooking?: (booking: Booking) => void;
}

export function HomeView({
  lang,
  loggedInPhone = null,
  spotBikeRideEnabled = false,
  rateCard,
  lastConfirmedBooking = null,
  onSelectService,
  onOpenCourierFlow,
  onOpenTechnicians,
  onOpenAppInfoRates,
  onOpenMenuModal,
  onNotify,
  onOpenMyBookings,
  onOpenLogin,
  onSubmitDirectBikeRide,
  onCancelBikeRide,
  liveBikeRides = [],
  defaultName = '',
  onSubmitAutoDelivery,
  onTrackBooking,
}: HomeViewProps) {
  const t = translations[lang];
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [evImgErr, setEvImgErr] = useState(false);
  const heroSpotBikeRef = useRef<HTMLDivElement | null>(null);
  const [heroSpotBikeOpen, setHeroSpotBikeOpen] = useState(false);
  const [heroSpotBikeTriggerNonce, setHeroSpotBikeTriggerNonce] = useState(0);
  const [trolleyModalNonce, setTrolleyModalNonce] = useState(0);
  const [trolleyInitialLoadSize, setTrolleyInitialLoadSize] = useState<AutoDeliveryLoadSize>('small');
  const courierService = SERVICES.find((s) => s.id === 'courier') ?? SERVICES[0];
  const evRentalWhatsappText =
    lang === 'te'
      ? 'నమస్కారం! నాకు EV వెహికల్ (ఎలక్ట్రిక్ స్కూటర్) రెంట్ గురించి వివరాలు కావాలి (డైలీ / వీక్లీ / మంత్లీ).'
      : 'Hello! I am interested in EV Vehicle (Electric Scooter) Rental details (Daily / Weekly / Monthly).';
  const evRentalWhatsappUrl = `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(evRentalWhatsappText)}`;

  const handleOpenSpotBikeRide = () => {
    setHeroSpotBikeOpen(true);
    setHeroSpotBikeTriggerNonce((prev) => prev + 1);
    window.setTimeout(() => {
      heroSpotBikeRef.current?.scrollIntoView({behavior: 'smooth', block: 'center'});
    }, 60);
  };

  const handleToggleHeroSpotBike = () => {
    setHeroSpotBikeOpen((prev) => {
      const next = !prev;
      if (next) {
        setHeroSpotBikeTriggerNonce((n) => n + 1);
      }
      return next;
    });
  };

  const handleAction = (mode: 'Courier' | 'SpotDelivery' | 'DeliveryBoy' | 'AllTechnicians') => {
    if (mode === 'Courier' || mode === 'SpotDelivery') {
      onNotify?.(`${t.spotDeliveryCardTitle} ${t.serviceSelectedToastSuffix}`);
      onOpenCourierFlow();
      return;
    }
    if (mode === 'DeliveryBoy') {
      onNotify?.(`${t.deliveryTrackingCardTitle} ${t.serviceSelectedToastSuffix}`);
      onOpenMyBookings?.();
      return;
    }
    onNotify?.(`${t.allTechniciansCardTitle} ${t.serviceSelectedToastSuffix}`);
    onOpenTechnicians();
  };

  const handleAutoTrolleyServiceSelect = (serviceType: DeliveryServiceType) => {
    if (serviceType === 'auto_delivery') {
      setTrolleyInitialLoadSize('small');
      onNotify?.(
        lang === 'te'
          ? 'గూడ్స్ ఆటో ట్రాలీ బుకింగ్ ఓపెన్ అవుతోంది...'
          : 'Opening Goods Auto Trolley booking...'
      );
      setTrolleyModalNonce((n) => n + 1);
      return;
    }
    if (serviceType === 'big_truck_delivery') {
      setTrolleyInitialLoadSize('full');
      onNotify?.(
        lang === 'te'
          ? 'బిగ్ ట్రక్ బుకింగ్ ఓపెన్ అవుతోంది...'
          : 'Opening Big Truck booking...'
      );
      setTrolleyModalNonce((n) => n + 1);
      return;
    }
    onNotify?.(
      lang === 'te'
        ? 'బైక్ డెలివరీ (పార్సెల్ & కొరియర్) ఓపెన్ అవుతోంది...'
        : 'Opening Bike Parcel & Courier Delivery...'
    );
    onOpenCourierFlow();
  };

  return (
    <div className="space-y-6 sm:space-y-8 w-full max-w-full min-w-0 overflow-x-clip box-border pb-24">
      {/* 1–4: S SPOT COURIER Logo & Name, Fast • Safe • Reliable, Delivering Happiness Banner & Courier Illustration */}
      <section className="relative overflow-clip rounded-3xl bg-gradient-to-br from-[#FF6B00] via-[#F97316] to-[#C2410C] text-white shadow-[0_24px_56px_-18px_rgba(43,20,6,0.68)] border border-[#FACC15]/55 w-full min-w-0">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-clip rounded-3xl"
        >
          <div className="absolute -top-24 -left-20 w-72 h-72 rounded-full bg-[#FDE047]/30 blur-3xl" />
          <div className="absolute -bottom-24 right-1/4 w-72 h-72 rounded-full bg-[#2B1406]/30 blur-3xl" />
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-center p-5 sm:p-8">
          <div className="lg:col-span-7 min-w-0 space-y-4">
            {/* 1. Original S SPOT COURIER logo & company name */}
            <div className="flex items-center gap-3.5 min-w-0">
              <BrandLogo className="w-14 h-14 sm:w-16 sm:h-16 ring-2 ring-[#FACC15] shadow-[0_8px_24px_-6px_rgba(43,20,6,0.55)] shrink-0" />
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white uppercase leading-tight drop-shadow-sm truncate">
                  Sspart Courier
                </h1>
                {/* 2. Fast • Safe • Reliable tagline */}
                <p className="text-xs sm:text-sm font-extrabold tracking-wide text-[#2B1406] bg-[#FACC15] inline-block px-2.5 py-0.5 rounded-lg mt-1 shadow-xs">
                  {lang === 'te'
                    ? 'వేగం • భద్రత • నమ్మకం  ·  Fast • Safe • Reliable'
                    : 'Fast • Safe • Reliable'}
                </p>
              </div>
            </div>

            {/* 3. Delivering Happiness banner */}
            <div className="space-y-2 pt-1">
              <p className="text-3xl sm:text-4xl lg:text-[2.6rem] font-black tracking-tight text-white leading-[1.08] drop-shadow-[0_2px_10px_rgba(43,20,6,0.35)]">
                Delivering{' '}
                <span className="text-[#FDE047]">Happiness</span>
              </p>
              <p className="text-sm sm:text-base font-medium text-orange-50 leading-relaxed max-w-xl">
                {lang === 'te'
                  ? 'హైదరాబాద్ అంతటా సేమ్-డే పార్సల్ డెలివరీ, ఆటో ట్రాలీ & వెరిఫైడ్ హోమ్ టెక్నీషియన్ సేవలు.'
                  : t.heroDesc}
              </p>
            </div>

            {/* Location & transparent starting rate line */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs sm:text-[13px] font-bold text-[#FFF7ED]">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-[#FDE047] shrink-0" strokeWidth={2.4} />
                <span>{t.cityTag}</span>
              </span>
              <span className="text-[#FDE047]/70" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-[#FEF08A]">
                {lang === 'te'
                  ? '₹30 / 3 కి.మీ + ₹8/కి.మీ · టెక్నీషియన్ ₹199'
                  : '₹30 / 3 km + ₹8/km · Tech ₹199'}
              </span>
            </div>

            {/* Trust metadata (unboxed) */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-extrabold text-[#2B1406]">
              <span className="inline-flex items-center gap-1.5 text-white">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FDE047] shrink-0" strokeWidth={2.4} />
                <span>{lang === 'te' ? 'వెరిఫైడ్ పార్టనర్' : 'Verified Partner'}</span>
              </span>
              <span className="text-[#FDE047]/80" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center gap-1.5 text-white">
                <Zap className="w-3.5 h-3.5 text-[#FDE047] shrink-0" strokeWidth={2.4} />
                <span>{lang === 'te' ? 'ఇన్‌స్టంట్ బుకింగ్' : 'Instant Booking'}</span>
              </span>
              <span className="text-[#FDE047]/80" aria-hidden="true">
                •
              </span>
              <span className="inline-flex items-center gap-1.5 text-white">
                <Navigation className="w-3.5 h-3.5 text-[#FDE047] shrink-0" strokeWidth={2.4} />
                <span>{lang === 'te' ? 'లైవ్ ట్రాకింగ్' : 'Live Tracking'}</span>
              </span>
            </div>
          </div>

          {/* 4. Courier delivery person illustration */}
          <div className="lg:col-span-5 w-full min-w-0">
            <div className="relative rounded-2xl overflow-clip border-2 border-[#FACC15]/70 bg-[#C2410C] shadow-[0_18px_38px_-14px_rgba(43,20,6,0.7)] aspect-[4/3] w-full">
              {heroImgErr ? (
                <div className="w-full h-full bg-gradient-to-br from-[#FF6B00] via-[#EA580C] to-[#2B1406] flex flex-col items-center justify-center p-6 text-center text-white">
                  <BrandLogo className="w-20 h-20 mx-auto mb-3 ring-2 ring-[#FACC15] shadow-lg" />
                  <p className="text-sm font-black">Sspart Courier</p>
                  <p className="text-xs text-[#FDE047] mt-1">Fast • Safe • Reliable</p>
                </div>
              ) : (
                <img
                  src={orangeMagicCourierImg}
                  alt="Sspart Courier delivery rider holding a parcel beside an orange delivery scooter"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgErr(true)}
                  className="w-full h-full object-cover object-center"
                />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#2B1406]/65 to-transparent"
              />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-xs font-extrabold text-white drop-shadow">
                <span className="truncate">
                  {lang === 'te' ? 'సేమ్-డే & ఇన్‌స్టంట్ కొరియర్' : 'Instant & Same-Day Delivery'}
                </span>
                <span className="text-[#FDE047] whitespace-nowrap shrink-0">sspartcourier.online</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5–10: Quick Booking Section */}
      <section className="space-y-4 w-full min-w-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#2B1406] border border-[#FACC15]/55 text-[#FACC15] flex items-center justify-center shrink-0 shadow-sm">
              <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={2.3} />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black tracking-tight text-white drop-shadow-xs">
                {lang === 'te' ? 'త్వరిత బుకింగ్' : 'Quick Booking'}
              </h2>
              <p className="text-[11px] sm:text-xs font-medium text-orange-100">
                {lang === 'te'
                  ? 'మీకు కావాల్సిన సేవను వెంటనే ఎంచుకోండి'
                  : 'Choose your service for fast doorstep pickup'}
              </p>
            </div>
          </div>
          {onOpenMenuModal && (
            <button
              type="button"
              onClick={onOpenMenuModal}
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#2B1406]/90 hover:bg-[#2B1406] border border-[#FACC15]/50 text-xs font-extrabold text-[#FDE047] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer tap-spring shadow-sm"
            >
              <span>{lang === 'te' ? 'అన్నీ చూడండి' : 'View All'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {spotBikeRideEnabled ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleToggleHeroSpotBike}
              aria-expanded={heroSpotBikeOpen}
              className="min-h-[42px] px-4 py-1.5 rounded-full bg-white hover:bg-orange-50 text-[#2B1406] border-2 border-[#FACC15] font-extrabold text-xs leading-none inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-sm cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              <Bike className="w-[16px] h-[16px] text-[#EA580C] shrink-0" strokeWidth={2.3} />
              <span>{lang === 'te' ? 'స్పాట్ బైక్ రైడ్' : 'Spot Bike Ride'}</span>
            </button>
          </div>
        ) : null}

        {spotBikeRideEnabled && heroSpotBikeOpen && (
          <SpotBikeRideBookingPanel
            compact
            lang={lang}
            defaultPhone={loggedInPhone ?? ''}
            panelRef={heroSpotBikeRef}
            triggerLocationNonce={heroSpotBikeTriggerNonce}
            onNotify={onNotify}
            onSubmitDirectBikeRide={onSubmitDirectBikeRide}
            onCancelBikeRide={onCancelBikeRide}
            liveBikeRides={liveBikeRides}
            onTrackBooking={onTrackBooking}
            onClose={() => setHeroSpotBikeOpen(false)}
          />
        )}

        {/* Quick Booking Grid: 6. Courier, Parcel & Delivery | 7. Technician Booking | 8. Auto Trolley & Truck | 9. App Installed | EV Vehicle Rental */}
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-3.5 w-full min-w-0">
          {/* 6. Courier, Parcel & Delivery Card */}
          <button
            type="button"
            onClick={() => handleAction('Courier')}
            className="group text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-[#FACC15] flex flex-col justify-end gap-1.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <div className="h-[72px] w-full sm:h-[82px] rounded-xl bg-gradient-to-b from-orange-50/80 to-white border border-orange-200/80 overflow-hidden flex items-end justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              <img
                src="/assets/aistudio/file_00000000bc988211a70b1309333298b1_3fc2ab53.png"
                alt="Courier and Delivery"
                className="w-full h-full object-contain object-bottom"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-[#2B1406] leading-snug line-clamp-2 group-hover:text-[#EA580C] transition-colors">
                {lang === 'te' ? 'కొరియర్, పార్సెల్ & Delivery' : 'Courier, Parcel & Delivery'}
              </p>
              <p className="text-[11px] font-mono font-bold tabular-nums text-[#C2410C] mt-0.5">
                {lang === 'te' ? '₹30 / 3 కి.మీ' : '₹30 / 3 km'}
              </p>
            </div>
          </button>

          {/* 7. Technician Booking Card */}
          <button
            type="button"
            onClick={() => handleAction('AllTechnicians')}
            className="group text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-[#FACC15] flex flex-col justify-end gap-1.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <div className="h-[72px] w-full sm:h-[82px] rounded-xl bg-gradient-to-b from-amber-50/80 to-white border border-orange-200/80 overflow-hidden flex items-end justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              <img
                src="/assets/aistudio/file_000000007bfc82118815f6d571ca0320_c4a33f76.png"
                alt="Technician Booking"
                className="w-full h-full object-contain object-bottom"
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-[#2B1406] leading-snug line-clamp-2 group-hover:text-[#EA580C] transition-colors">
                {lang === 'te' ? 'టెక్నీషియన్ బుకింగ్' : 'Technician Booking'}
              </p>
              <p className="text-[11px] font-mono font-bold tabular-nums text-[#C2410C] mt-0.5">
                ₹199 {lang === 'te' ? 'విజిట్' : 'visit'}
              </p>
            </div>
          </button>

          {/* 8. Auto Trolley & Truck Card */}
          <AutoTrolleyBookingButton
            lang={lang}
            onSelectService={handleAutoTrolleyServiceSelect}
          />

          {/* 9. App Installed Card */}
          <InstallAppCard lang={lang} onNotify={onNotify} />

          {/* Preserved EV Vehicle Rental WhatsApp Card */}
          <a
            href={evRentalWhatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              onNotify?.(
                lang === 'te'
                  ? 'EV వెహికల్ రెంట్ కోసం WhatsApp ఓపెన్ అవుతోంది...'
                  : 'Opening WhatsApp for EV Vehicle Rental...'
              )
            }
            className="col-span-2 lg:col-span-1 group text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-[#FACC15] flex flex-row lg:flex-col items-center lg:items-stretch justify-between lg:justify-end gap-3 lg:gap-1.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
          >
            <div className="h-[68px] w-[104px] lg:w-full sm:h-[78px] rounded-xl bg-gradient-to-b from-orange-50/70 to-white border border-orange-200/80 overflow-hidden flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
              {!evImgErr ? (
                <img
                  src={EV_SCOOTER_RENTAL_IMAGE_URL}
                  alt={
                    lang === 'te'
                      ? 'EV వెహికల్ రెంటల్'
                      : 'EV Vehicle Rental'
                  }
                  referrerPolicy="no-referrer"
                  onError={() => setEvImgErr(true)}
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <div className="w-full h-full bg-orange-50 flex items-center justify-center text-[#EA580C]">
                  <Zap className="w-7 h-7" strokeWidth={2.2} />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 lg:flex-none">
              <p className="text-xs sm:text-sm font-extrabold text-[#2B1406] leading-snug line-clamp-2 group-hover:text-emerald-700 transition-colors">
                {lang === 'te' ? 'EV వెహికల్ రెంటల్' : 'EV Vehicle Rental'}
              </p>
              <p className="text-[11px] font-bold text-emerald-700 mt-0.5 inline-flex items-center gap-1">
                <MessageCircle className="w-3.5 h-3.5 text-[#16A34A] shrink-0" strokeWidth={2.4} />
                <span className="truncate">
                  {lang === 'te' ? 'WhatsApp · రెంట్' : 'WhatsApp · Rent'}
                </span>
              </p>
            </div>
          </a>
        </div>

        {/* 10. All Services Banner */}
        {onOpenMenuModal && (
          <button
            type="button"
            onClick={onOpenMenuModal}
            className="group w-full text-left rounded-3xl bg-[#2B1406] hover:bg-[#3A1B08] border-2 border-[#FACC15]/75 p-4 sm:p-5 text-white shadow-[0_18px_40px_-14px_rgba(24,9,2,0.72)] flex items-center justify-between gap-4 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#FF6B00] to-[#F97316] text-white shadow-md flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                <LayoutGrid className="w-5 h-5" strokeWidth={2.3} />
              </div>
              <div className="min-w-0">
                <p className="text-base sm:text-lg font-black tracking-tight text-white leading-tight">
                  {lang === 'te' ? 'అన్ని సేవలు' : 'All Services'}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-[#FDE68A] mt-0.5 truncate">
                  {lang === 'te'
                    ? 'కొరియర్ · పార్సెల్ · ఆటో ట్రాలీ · ట్రక్ · టెక్నీషియన్లు · అన్నీ చూడండి'
                    : 'Courier · Parcel · Auto Trolley · Truck · Technicians & More'}
                </p>
              </div>
            </div>
            <span className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FACC15] group-hover:bg-[#FDE047] text-[#2B1406] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors">
              <span>{lang === 'te' ? 'తెరవండి' : 'Explore'}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </span>
          </button>
        )}
      </section>

      <section aria-label="Sspart Courier Hero Banner" className="bento-card overflow-hidden">
        <div className="relative w-full bg-gradient-to-b from-[#FFF1DB] via-[#FFF7ED] to-white overflow-hidden">
          <img
            src={SCOOTERS_BANNER_IMAGE_URL}
            alt="Sspart Courier delivery scooters with parcel boxes"
            referrerPolicy="no-referrer"
            className="w-full h-[185px] sm:h-[245px] md:h-[285px] object-contain object-center mx-auto block"
          />
        </div>
        <div className="px-5 pb-5 pt-3 sm:px-7 sm:pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border-t border-orange-100">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo className="w-12 h-12 sm:w-13 sm:h-13 ring-1 ring-orange-200 shadow-xs" />
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-extrabold tracking-tight text-[#EA580C] truncate">
                Sspart Courier · sspartcourier.online
              </p>
              <h2 className="text-base sm:text-xl font-black tracking-tight text-[#2B1406] mt-0.5">
                {lang === 'te'
                  ? 'తక్షణ స్పాట్ కొరియర్ & పార్సల్ డెలివరీ (₹30 up to 3 km + ₹8/extra km)'
                  : 'Instant Spot Courier & Parcel Delivery (₹30 up to 3 km + ₹8/extra km)'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleAction('SpotDelivery')}
            className="group min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#FF6B00] via-[#F97316] to-[#EA580C] hover:brightness-110 border-2 border-[#FACC15]/85 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 shadow-[0_10px_24px_-8px_rgba(234,88,12,0.65)] cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <Package className="w-[18px] h-[18px] text-[#FEF08A] shrink-0" strokeWidth={2.3} />
            <span>{lang === 'te' ? 'Sspart Courier బుక్ చేయండి' : 'Book Sspart Courier'}</span>
            <ArrowRight className="w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        </div>
      </section>

      <section aria-labelledby="sspart-hub-heading" className="space-y-6 w-full max-w-full min-w-0 overflow-x-clip box-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="sspart-hub-heading" className="text-xl sm:text-2xl font-black tracking-tight text-white drop-shadow-xs">
              {t.sspartCourierServicesTitle}
            </h2>
            <p className="text-xs sm:text-sm text-orange-100 mt-0.5">
              {lang === 'te'
                ? 'హైదరాబాద్ అంతటా తక్షణ పికప్ · స్పష్టమైన ధరలు'
                : 'Rapid point-to-point pickup across Hyderabad · Transparent pricing'}
            </p>
          </div>
        </div>

        <div id="delivery-courier-services" className="space-y-5 scroll-mt-20">
          <div className="flex items-center gap-2.5 text-base sm:text-lg font-extrabold text-white">
            <div className="w-9 h-9 rounded-xl bg-[#2B1406] border border-[#FACC15]/55 text-[#FACC15] flex items-center justify-center shrink-0">
              <Truck className="w-4.5 h-4.5" strokeWidth={2.2} />
            </div>
            <h3>{t.deliveryCourierSectionTitle}</h3>
          </div>

          <div
            className={`grid gap-3.5 sm:gap-4 ${
              spotBikeRideEnabled ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
            }`}
          >
            {spotBikeRideEnabled && (
              <SpotBikeRideCard lang={lang} onClick={handleOpenSpotBikeRide} />
            )}

            <a
              href="https://play.google.com/store/apps/details?id=com.ridego.passenger"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onNotify?.('Instant Spot Delivery & RideGo Mobility')}
              className="group block text-left rounded-2xl bg-gradient-to-br from-[#FFFBEB] via-[#FEF9C3]/65 to-white border-2 border-[#FACC15] p-4 sm:p-5 shadow-[0_12px_28px_-10px_rgba(43,20,6,0.4)] hover:shadow-[0_18px_36px_-12px_rgba(43,20,6,0.52)] hover:-translate-y-0.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              <div className="w-11 h-11 bg-white border-2 border-[#FACC15] rounded-2xl flex items-center justify-center mb-3.5 shadow-2xs transition-transform duration-150 group-hover:scale-105">
                <span className="font-black text-[10px] text-[#2B1406] leading-none">
                  Ride<span className="text-[#EA580C]">Go</span>
                </span>
              </div>
              <div className="font-black text-[13px] sm:text-base text-[#2B1406] leading-tight">
                Instant Spot Delivery
                <br />
                &amp; RideGo Mobility
              </div>
              <div className="text-[11px] sm:text-xs text-[#9A3412] font-bold mt-1">
                {lang === 'te' ? 'యాప్ ఓపెన్ చేయండి ↗' : 'Tap to open app ↗'}
              </div>
            </a>
          </div>

          <GoodsAutoTrolleySection
            lang={lang}
            defaultName={defaultName}
            defaultPhone={loggedInPhone ?? ''}
            openModalNonce={trolleyModalNonce}
            initialLoadSize={trolleyInitialLoadSize}
            hideCard
            rateCard={rateCard}
            latestBooking={lastConfirmedBooking}
            onSubmitAutoDelivery={onSubmitAutoDelivery}
            onViewOrders={onOpenMyBookings}
            onNotify={onNotify}
          />

          <div className="bento-card p-5 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-12 h-12 bg-orange-50 text-[#EA580C] border border-orange-200 rounded-2xl flex items-center justify-center shrink-0">
                  <Package className="h-6 w-6" strokeWidth={2.2} />
                </div>
                <div className="min-w-0 break-words">
                  <h4 className="text-base sm:text-lg font-black text-[#2B1406] break-words">
                    {t.courierBookingCardTitle}
                  </h4>
                  <p className="text-xs sm:text-sm text-[#6B3A1F] mt-0.5 leading-relaxed break-words">
                    {t.courierBookingCardDesc}
                  </p>
                </div>
              </div>
              <span className="text-xs font-extrabold text-[#C2410C] whitespace-nowrap shrink-0">
                {lang === 'te' ? 'బుకింగ్' : 'Same Day'}
              </span>
            </div>

            <div className="p-4 sm:p-5 bg-[#FFF7ED] rounded-2xl border border-orange-200/80">
              <div className="flex justify-between items-center gap-2 mb-1.5">
                <span className="font-extrabold text-[#2B1406] text-sm sm:text-base">
                  {t.sameDayCardTitle}
                </span>
                <span className="text-sm font-mono font-black tabular-nums text-[#C2410C] shrink-0">
                  ₹30+
                </span>
              </div>
              <p className="text-xs text-[#6B3A1F] mb-3 leading-relaxed">{t.sameDayCardDesc}</p>
              <div className="space-y-2 text-xs text-[#4A2511] border-t border-orange-200/80 pt-3">
                <div className="flex justify-between items-center gap-2">
                  <span>{t.sameDayMinChargeLabel}</span>
                  <span className="font-mono font-bold tabular-nums text-[#2B1406]">₹30</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span>{t.sameDayExtraChargeLabel}</span>
                  <span className="font-mono font-bold tabular-nums text-[#2B1406]">
                    {t.sameDayExtraRateValue}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-semibold text-[#6B3A1F] flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-[#EA580C] shrink-0" strokeWidth={2.1} />
                <span>{t.sameDayPaymentSupported}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNotify?.(`${t.sameDayCardTitle} ${t.serviceSelectedToastSuffix}`);
                  onSelectService(courierService, undefined, {courierMode: 'SameDayDelivery'});
                }}
                className="group w-full sm:w-auto min-h-[52px] px-6 py-3 bg-gradient-to-r from-[#FF6B00] via-[#F97316] to-[#EA580C] hover:brightness-110 border-2 border-[#FACC15]/85 text-white font-extrabold text-sm rounded-2xl shadow-[0_10px_24px_-8px_rgba(234,88,12,0.65)] inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
              >
                <span>{lang === 'te' ? 'సేమ్ డే డెలివరీ బుక్ చేయండి' : 'Book Same Day Delivery'}</span>
                <ArrowRight className="w-[18px] h-[18px] text-[#FEF08A] transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleAction('DeliveryBoy')}
            className="group w-full text-left rounded-3xl bg-gradient-to-r from-[#231107] via-[#34190A] to-[#231107] border-2 border-[#FACC15]/50 hover:border-[#FACC15] text-white p-5 sm:p-6 shadow-[0_20px_44px_-16px_rgba(24,9,2,0.75)] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#FF6B00]/25 border border-[#FB923C]/50 text-[#FACC15] flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base font-black text-white group-hover:text-[#FDE047] transition-colors">
                    {t.deliveryTrackingCardTitle}
                  </h4>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#FACC15]">
                    <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                      <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#FACC15]" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FACC15]" />
                    </span>
                    <span>{lang === 'te' ? 'లైవ్' : 'Live'}</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-orange-100/85 mt-1 leading-relaxed">
                  {t.deliveryTrackingCardDesc}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#FACC15] shrink-0 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAppInfoRates}
          className="group w-full text-left bento-card bento-card-interactive p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-[#FACC15] cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-orange-50 text-[#EA580C] border border-orange-200 flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-black text-[#2B1406] group-hover:text-[#EA580C] transition-colors leading-tight">
                {lang === 'te' ? 'యాప్ సమాచారం & రేట్లు · App Info & Rates' : 'App Info & Rates'}
              </p>
              <p className="text-xs text-[#6B3A1F] mt-0.5 truncate">
                {lang === 'te'
                  ? 'కొరియర్ రేట్లు · ₹199 రిజిస్ట్రేషన్ · టెక్నీషియన్ నిబంధనలు & సేఫ్టీ పాలసీ'
                  : 'Courier Rates · Home Service Registration · Terms & Safety Policy'}
              </p>
            </div>
          </div>
          <span className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-orange-50 group-hover:bg-[#EA580C] text-[#C2410C] group-hover:text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors">
            <span>{lang === 'te' ? 'చూడండి' : 'View'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </button>
      </section>

      <section className="bento-card border-2 border-[#FACC15]/80 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <BrandLogo className="w-11 h-11 ring-1 ring-orange-200 hidden sm:block" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#6B3A1F]">{t.careDirectHelpLabel}</p>
            <p className="text-base sm:text-lg font-black text-[#2B1406] mt-0.5">
              {t.careCallLabel}:{' '}
              <span className="font-mono tabular-nums text-[#C2410C]">{CARE_PHONE}</span>
            </p>
          </div>
        </div>
        <a
          href={`tel:${CARE_PHONE}`}
          className="w-full sm:w-auto min-h-[52px] px-6 py-3 rounded-2xl bg-[#2B1406] hover:bg-[#3A1B08] border-2 border-[#FACC15] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 shadow-[0_10px_24px_-8px_rgba(43,20,6,0.58)] whitespace-nowrap shrink-0 tap-spring"
        >
          <Phone className="w-[18px] h-[18px] text-[#FACC15] shrink-0" strokeWidth={2.2} />
          <span>
            {t.careCallLabel}: {CARE_PHONE}
          </span>
        </a>
      </section>
    </div>
  );
}
