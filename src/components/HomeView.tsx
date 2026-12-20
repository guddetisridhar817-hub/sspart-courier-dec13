import {useRef, useState} from 'react';
import {
  ArrowRight,
  Bike,
  CreditCard,
  Gift,
  Info,
  LayoutGrid,
  MapPin,
  Navigation,
  Package,
  Phone,
  Share2,
  ShieldCheck,
  Truck,
  Wallet,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  CARE_PHONE,
  HERO_BANNER_IMAGE_URL,
  SCOOTERS_BANNER_IMAGE_URL,
  SERVICES,
} from '../constants';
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
import {EvScooterRentalSection} from './EvScooterRentalSection';
import {GoldCoinStackIcon} from './CoinsPopupModal';
import {GoodsAutoTrolleySection} from './GoodsAutoTrolleySection';
import type {RateCardConfig} from '../hooks/useCourierAppConfig';
import {InstallAppCard} from './InstallAppCard';
import {MyCoinsBadge} from './MyCoinsBadge';
import {ReferralCoinsAddonCard} from './ReferralCoinsAddonCard';
import {ServiceIcon} from './ServiceIcon';
import {SpotBikeRideBookingPanel, SpotBikeRideCard} from './SpotBikeRideSection';

interface HomeViewProps {
  lang: Lang;
  loggedInPhone?: string | null;
  spotBikeRideEnabled?: boolean;
  rateCard?: RateCardConfig;
  coinsBalance?: number;
  referralCode?: string;
  welcomeBonusCoins?: number;
  referralRegCoins?: number;
  firstDeliveryCoins?: number;
  conversionCoins?: number;
  conversionDiscountInr?: number;
  referralsCount?: number;
  completedFirstRideCount?: number;
  onRefreshCoins?: () => Promise<void> | void;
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
  onOpenCoinsWallet?: () => void;
  onOpenReferrals?: () => void;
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
    goodsCategory: string;
    loadSize: AutoDeliveryLoadSize;
    helperNeeded: boolean;
    scheduleMode: AutoDeliveryScheduleMode;
    scheduledAt?: string;
    senderPhone: string;
    receiverPhone: string;
    distanceKm: number;
    isEstimatedDistance: boolean;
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
  coinsBalance = 0,
  referralCode = '',
  welcomeBonusCoins = 20,
  referralRegCoins = 20,
  firstDeliveryCoins = 40,
  conversionCoins = 60,
  conversionDiscountInr = 20,
  referralsCount = 0,
  completedFirstRideCount = 0,
  onRefreshCoins,
  onSelectService,
  onOpenCourierFlow,
  onOpenTechnicians,
  onOpenAppInfoRates,
  onOpenMenuModal,
  onNotify,
  onOpenMyBookings,
  onOpenLogin,
  onOpenCoinsWallet,
  onOpenReferrals,
  onSubmitDirectBikeRide,
  onCancelBikeRide,
  liveBikeRides = [],
  defaultName = '',
  onSubmitAutoDelivery,
  onTrackBooking,
}: HomeViewProps) {
  const t = translations[lang];
  const [heroImgErr, setHeroImgErr] = useState(false);
  const heroSpotBikeRef = useRef<HTMLDivElement | null>(null);
  const [heroSpotBikeOpen, setHeroSpotBikeOpen] = useState(false);
  const [heroSpotBikeTriggerNonce, setHeroSpotBikeTriggerNonce] = useState(0);
  const [trolleyModalNonce, setTrolleyModalNonce] = useState(0);
  const [trolleyInitialLoadSize, setTrolleyInitialLoadSize] = useState<AutoDeliveryLoadSize>('small');
  const courierService = SERVICES.find((s) => s.id === 'courier') ?? SERVICES[0];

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
  const approxDiscountInr =
    conversionCoins > 0 ? Math.floor((coinsBalance / conversionCoins) * conversionDiscountInr) : 0;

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
    <div className="space-y-8 sm:space-y-10 w-full max-w-full min-w-0 overflow-x-clip">
      {!loggedInPhone && onOpenLogin && (
        <section
          aria-label="New customer welcome bonus"
          className="rounded-3xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#0B1120] border-2 border-[#FACC15]/85 p-4 sm:p-5 text-white shadow-[0_20px_44px_-16px_rgba(250,204,21,0.22)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-14 h-14 rounded-2xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center shrink-0">
              <GoldCoinStackIcon className="w-12 h-12" />
            </div>
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-black tracking-tight text-[#FDE047] leading-snug">
                {t.coinsWelcomeBannerHeadline}
              </p>
              <p className="text-xs text-slate-200 mt-1 leading-snug">
                {t.coinsWelcomeBannerSubTe}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenLogin}
            className="min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#FACC15] to-[#F59E0B] hover:from-[#FDE047] hover:to-[#FACC15] border-2 border-[#FEF08A]/85 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 shadow-[0_10px_24px_-8px_rgba(250,204,21,0.45)] cursor-pointer tap-spring"
          >
            <Gift className="w-[18px] h-[18px] shrink-0" strokeWidth={2.2} />
            <span>{t.coinsRegisterClaimBtn}</span>
          </button>
        </section>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-stretch w-full min-w-0">
        <div className="lg:col-span-7 w-full max-w-full min-w-0 relative overflow-clip rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white p-3.5 sm:p-8 flex flex-col justify-between gap-6 shadow-[0_24px_54px_-18px_rgba(2,6,23,0.85)] border border-[#FACC15]/25">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-clip rounded-3xl"
          >
            <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-500/20 blur-3xl" />
            <div className="absolute -bottom-24 -left-20 w-64 h-64 rounded-full bg-emerald-500/15 blur-3xl" />
          </div>

          {/* 1. Booking Options, All Services & Install App (Clean Bento Grid) */}
          <div className="relative z-20 w-full max-w-full min-w-0 space-y-3.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 text-[#FACC15] flex items-center justify-center shrink-0">
                  <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={2.2} />
                </div>
                <h2 className="text-base sm:text-lg font-extrabold tracking-tight text-white truncate">
                  {lang === 'te' ? 'త్వరిత బుకింగ్' : 'Quick Booking'}
                </h2>
              </div>
              {onOpenMenuModal && (
                <button
                  type="button"
                  onClick={onOpenMenuModal}
                  className="min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-bold text-[#FDE047] hover:bg-white/10 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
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
                  className="min-h-[40px] px-3.5 py-1.5 rounded-full bg-white hover:bg-slate-50 text-[#0369a1] border border-slate-200 font-extrabold text-xs leading-none inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                >
                  <Bike className="w-[16px] h-[16px] shrink-0" strokeWidth={2.2} />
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

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full min-w-0">
              <button
                type="button"
                onClick={() => handleAction('Courier')}
                className="group text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-orange-300/90 flex flex-col justify-between gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
              >
                <div className="h-10 w-[86px] sm:h-11 sm:w-[96px] rounded-xl bg-white border border-orange-200/80 overflow-hidden flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <img
                    src="/assets/aistudio/file_00000000bc988211a70b1309333298b1_3fc2ab53.png"
                    alt="Courier and Delivery"
                    className="w-full h-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#EA580C] transition-colors">
                    {lang === 'te' ? 'కొరియర్, పార్సెల్ & Delivery' : 'Courier, Parcel & Delivery'}
                  </p>
                  <p className="text-[11px] font-mono font-bold tabular-nums text-emerald-700 mt-1">
                    {lang === 'te' ? '₹30 / 3 కి.మీ' : '₹30 / 3 km'}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => handleAction('AllTechnicians')}
                className="group text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-orange-300/90 flex flex-col justify-end gap-1 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
              >
                <div className="h-[68px] w-[88px] sm:h-[76px] sm:w-[98px] rounded-xl bg-white border border-orange-200/70 overflow-hidden flex items-end justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <img
                    src="/assets/aistudio/file_000000007bfc82118815f6d571ca0320_c4a33f76.png"
                    alt="Technician Booking"
                    className="w-full h-full object-contain object-bottom"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#EA580C] transition-colors">
                    {lang === 'te' ? 'టెక్నీషియన్ బుకింగ్' : 'Technician Booking'}
                  </p>
                  <p className="text-[11px] font-mono font-bold tabular-nums text-emerald-700 mt-0.5">
                    ₹199 {lang === 'te' ? 'విజిట్' : 'visit'}
                  </p>
                </div>
              </button>

              <AutoTrolleyBookingButton
                lang={lang}
                onSelectService={handleAutoTrolleyServiceSelect}
              />

              <MyCoinsBadge
                coins={loggedInPhone ? coinsBalance : welcomeBonusCoins}
                subLabel={t.coinsHeroBadgeLabel}
                valueLabel={loggedInPhone ? `${coinsBalance} Coins` : `${welcomeBonusCoins} Free`}
                onOpenCoins={() => (onOpenCoinsWallet ? onOpenCoinsWallet() : onOpenLogin?.())}
              />

              <InstallAppCard lang={lang} onNotify={onNotify} />

              {onOpenMenuModal && (
                <button
                  type="button"
                  onClick={onOpenMenuModal}
                  className="group text-left rounded-2xl bg-gradient-to-br from-orange-50 via-amber-50/70 to-white border border-orange-200/90 p-3.5 sm:p-4 shadow-[0_8px_24px_-12px_rgba(234,88,12,0.2)] hover:border-orange-400 flex flex-col justify-between gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                      {lang === 'te' ? 'అన్ని సేవలు' : 'All Services'}
                    </p>
                    <p className="text-[11px] font-semibold text-[#EA580C] mt-1">
                      {lang === 'te' ? 'అన్నీ చూడండి →' : 'Explore all →'}
                    </p>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* 2. Hero Brand & Description Matter Moved Below */}
          <div className="relative z-10">
            <div className="flex items-center gap-3.5 mb-4">
              <BrandLogo className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-white/85 shadow-lg" />
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                  S Spot Courier{' '}
                  <span className="text-slate-400 font-semibold" aria-hidden="true">
                    ·
                  </span>{' '}
                  <span className="text-sky-300">sspartcourier.online</span>
                </p>
                <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-medium text-slate-300 mt-0.5">
                  <MapPin className="w-3.5 h-3.5 shrink-0 text-emerald-400" strokeWidth={2.2} />
                  <span className="truncate">{t.cityTag}</span>
                </div>
              </div>
            </div>

            <h1 className="text-2xl sm:text-3xl lg:text-[2.25rem] font-extrabold tracking-tight text-white text-balance leading-[1.15]">
              {t.heroTitle}
            </h1>
            <p className="mt-2.5 text-sm sm:text-base text-slate-300 leading-relaxed max-w-2xl">
              {t.heroDesc}
            </p>
            <p className="mt-2.5 text-xs sm:text-sm font-semibold text-sky-300">
              {lang === 'te'
                ? 'కొరియర్ రేటు: ₹30 (3 కి.మీ వరకు) + ₹8/అదనపు కి.మీ · హోమ్ టెక్నీషియన్ విజిట్: ₹199'
                : 'Courier: ₹30 up to 3 km + ₹8/extra km · Technician Visit: ₹199'}
            </p>
            <div className="mt-3.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <ShieldCheck className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                <span>{lang === 'te' ? 'వెరిఫైడ్ పార్టనర్' : 'Verified Partner'}</span>
              </span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-sky-300">
                <Zap className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
                <span>{lang === 'te' ? 'ఇన్‌స్టంట్ బుకింగ్' : 'Instant Booking'}</span>
              </span>
              <span className="text-slate-500" aria-hidden="true">
                ·
              </span>
              <span className="inline-flex items-center gap-1.5 text-amber-300">
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-amber-300" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-300" />
                </span>
                <span>{lang === 'te' ? 'లైవ్ ట్రాకింగ్' : 'Live Tracking'}</span>
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 w-full min-w-0 relative rounded-3xl overflow-clip border border-white/15 bg-slate-900 min-h-[250px] sm:min-h-[300px] lg:min-h-full shadow-[0_24px_54px_-18px_rgba(2,6,23,0.75)]">
          {heroImgErr ? (
            <div className="w-full h-full min-h-[260px] bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 flex items-center justify-center p-6">
              <div className="text-center text-white">
                <BrandLogo className="w-20 h-20 mx-auto mb-3 ring-2 ring-white/80 shadow-lg" />
                <p className="text-sm font-bold">S Spot Courier - sspartcourier.online</p>
                <p className="text-xs text-sky-200 mt-1">{t.cityTag}</p>
              </div>
            </div>
          ) : (
            <img
              src={HERO_BANNER_IMAGE_URL}
              alt="S Spot Courier delivery partner and home service technician with scooter in Hyderabad"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgErr(true)}
              className="w-full h-full object-cover object-[55%_center] lg:absolute lg:inset-0"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/25 to-transparent pointer-events-none" />
          <div className="absolute bottom-3.5 left-3.5 right-3.5 rounded-2xl bg-slate-950/65 backdrop-blur-md border border-white/15 px-4 py-3 text-white">
            <p className="text-[11px] font-semibold text-sky-300">{t.cityTag}</p>
            <p className="text-sm font-bold mt-0.5">
              {lang === 'te'
                ? 'సేమ్-డే పార్సల్ డెలివరీ · వెరిఫైడ్ టెక్నీషియన్లు'
                : 'Same-Day Parcel Delivery · Verified Technicians'}
            </p>
          </div>
        </div>
      </section>

      <section aria-label="S Spot Courier Hero Banner" className="bento-card overflow-hidden">
        <div className="relative w-full bg-gradient-to-b from-[#d9ecff] via-[#ecf6ff] to-white overflow-hidden">
          <img
            src={SCOOTERS_BANNER_IMAGE_URL}
            alt="S Spot Courier blue and orange delivery scooters with parcel boxes"
            referrerPolicy="no-referrer"
            className="w-full h-[185px] sm:h-[245px] md:h-[285px] object-contain object-center mx-auto block"
          />
        </div>
        <div className="px-5 pb-5 pt-2 sm:px-7 sm:pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border-t border-slate-100">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo className="w-12 h-12 sm:w-13 sm:h-13 ring-1 ring-slate-200 shadow-xs" />
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-bold tracking-tight text-[#2563EB] truncate">
                S Spot Courier · sspartcourier.online
              </p>
              <h2 className="text-base sm:text-xl font-extrabold tracking-tight text-slate-900 mt-0.5">
                {lang === 'te'
                  ? 'తక్షణ స్పాట్ కొరియర్ & పార్సల్ డెలివరీ (₹30 up to 3 km + ₹8/extra km)'
                  : 'Instant Spot Courier & Parcel Delivery (₹30 up to 3 km + ₹8/extra km)'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleAction('SpotDelivery')}
            className="group min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:brightness-110 border-2 border-[#FACC15]/80 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 shadow-[0_10px_24px_-8px_rgba(37,99,235,0.6)] cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <Package className="w-[18px] h-[18px] text-[#FACC15] shrink-0" strokeWidth={2.2} />
            <span>{lang === 'te' ? 'S Spot Courier బుక్ చేయండి' : 'S Spot Courier'}</span>
            <ArrowRight className="w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        </div>
      </section>

      {/* MY S SPOT COINS Home Wallet Card */}
      <section
        aria-label={t.coinsWalletCardTitle}
        className="rounded-2xl bg-gradient-to-br from-[#0F172A] via-[#172554] to-[#0B1120] border border-[#FACC15]/55 text-white p-3.5 sm:p-5 shadow-[0_14px_34px_-16px_rgba(2,6,23,0.75)] space-y-3"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center shrink-0">
              <GoldCoinStackIcon className="w-9 h-9" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <p className="text-[11px] font-black tracking-wider uppercase text-[#FDE047]">
                  {t.coinsWalletCardTitle}
                </p>
                <span className="text-[11px] font-semibold text-emerald-300 font-mono tabular-nums">
                  ({t.coinsApproxDiscountLabel}: ₹{loggedInPhone ? approxDiscountInr : 0})
                </span>
              </div>
              <div className="flex flex-wrap items-baseline gap-2 mt-0.5">
                <span className="font-mono text-xl sm:text-2xl font-black tabular-nums text-white leading-none">
                  {loggedInPhone ? coinsBalance : 0}
                </span>
                <span className="text-xs font-bold text-[#FDE047]">{t.coinsUnitLabel}</span>
                <span className="text-[11px] text-slate-300 truncate">
                  · {conversionCoins} {t.coinsUnitLabel} = ₹{conversionDiscountInr}
                </span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => (onOpenCoinsWallet ? onOpenCoinsWallet() : onOpenLogin?.())}
              className="min-h-[40px] px-2 sm:px-3 py-1.5 rounded-xl bg-[#0F172A] hover:bg-[#172554] border border-[#FACC15]/80 text-white text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring"
            >
              <Wallet className="w-3.5 h-3.5 text-[#FACC15] shrink-0" strokeWidth={2.2} />
              <span className="truncate">{t.coinsViewMyCoinsBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => (onOpenReferrals ? onOpenReferrals() : onOpenLogin?.())}
              className="min-h-[40px] px-2 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#059669] to-[#10B981] hover:brightness-110 border border-[#FACC15]/60 text-white text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring"
            >
              <Share2 className="w-3.5 h-3.5 text-[#FDE047] shrink-0" strokeWidth={2.2} />
              <span className="truncate">{t.coinsInviteFriendsBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => handleAction('Courier')}
              className="min-h-[40px] px-2 sm:px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FACC15] to-[#F59E0B] hover:from-[#FDE047] hover:to-[#FACC15] border border-[#FEF08A]/85 text-slate-950 text-[11px] sm:text-xs font-extrabold inline-flex items-center justify-center gap-1 cursor-pointer tap-spring"
            >
              <span className="truncate">{t.coinsRedeemCoinsBtn}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        <div className="pt-2.5 border-t border-white/15">
          <ReferralCoinsAddonCard
            lang={lang}
            loggedInPhone={loggedInPhone}
            referralCode={referralCode}
            firstDeliveryCoins={firstDeliveryCoins}
            referralRegCoins={referralRegCoins}
            welcomeBonusCoins={welcomeBonusCoins}
            referralsCount={referralsCount}
            completedFirstRideCount={completedFirstRideCount}
            variant="dark"
            compact
            onOpenLogin={onOpenLogin}
            onOpenReferrals={onOpenReferrals}
            onRefreshDashboard={onRefreshCoins}
            onNotify={onNotify}
          />
        </div>
      </section>

      <section aria-labelledby="sspart-hub-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="sspart-hub-heading" className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              {t.sspartCourierServicesTitle}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
              {lang === 'te'
                ? 'హైదరాబాద్ అంతటా తక్షణ పికప్ · స్పష్టమైన ధరలు'
                : 'Rapid point-to-point pickup across Hyderabad · Transparent pricing'}
            </p>
          </div>
        </div>

        <div id="delivery-courier-services" className="space-y-5 scroll-mt-20">
          <div className="flex items-center gap-2.5 text-base sm:text-lg font-bold text-white">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-[#FACC15]/45 text-[#FACC15] flex items-center justify-center shrink-0">
              <Truck className="w-4.5 h-4.5" strokeWidth={2.2} />
            </div>
            <h3>{t.deliveryCourierSectionTitle}</h3>
          </div>

          <div
            className={`grid gap-3.5 sm:gap-4 ${
              spotBikeRideEnabled ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'
            }`}
          >
            <button
              type="button"
              onClick={() => handleAction('Courier')}
              className={`${
                spotBikeRideEnabled ? 'col-span-2 sm:col-span-1' : 'col-span-1'
              } group text-left bento-card bento-card-interactive rounded-2xl p-4 sm:p-5 hover:border-blue-300 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]`}
            >
              <div className="flex items-center justify-between gap-2 mb-3.5">
                <div className="w-11 h-11 bg-gradient-to-br from-[#2563EB] to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-[0_8px_18px_-6px_rgba(37,99,235,0.5)] transition-transform duration-150 group-hover:scale-105">
                  <Package className="w-5 h-5" strokeWidth={2.2} />
                </div>
                <span className="text-[11px] font-bold text-[#2563EB] whitespace-nowrap">
                  {lang === 'te' ? 'ఇన్‌స్టంట్' : 'Instant'}
                </span>
              </div>
              <div className="font-bold text-sm sm:text-base text-slate-900 leading-snug">
                {lang === 'te' ? 'S Spot Courier · పార్సల్' : 'S Spot Courier'}
              </div>
              <div className="text-[11px] sm:text-xs text-slate-500 mt-1">
                {lang === 'te' ? 'లైవ్ మ్యాప్‌తో తక్షణ డెలివరీ' : 'Instant delivery with live map'}
              </div>
            </button>

            {spotBikeRideEnabled && (
              <SpotBikeRideCard lang={lang} onClick={handleOpenSpotBikeRide} />
            )}

            <a
              href="https://play.google.com/store/apps/details?id=com.ridego.passenger"
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onNotify?.('Instant Spot Delivery & RideGo Mobility')}
              className="group block text-left rounded-2xl bg-gradient-to-br from-[#FFFBEB] via-[#FEF9C3]/40 to-white border-2 border-[#facc15] p-4 sm:p-5 shadow-[0_8px_26px_-8px_rgba(234,179,8,0.22)] hover:shadow-[0_18px_36px_-12px_rgba(234,179,8,0.34)] hover:-translate-y-0.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#facc15]"
            >
              <div className="w-11 h-11 bg-white border-2 border-[#facc15] rounded-2xl flex items-center justify-center mb-3.5 shadow-2xs transition-transform duration-150 group-hover:scale-105">
                <span className="font-black text-[10px] text-slate-900 leading-none">
                  Ride<span className="text-[#eab308]">Go</span>
                </span>
              </div>
              <div className="font-extrabold text-[13px] sm:text-base text-slate-900 leading-tight">
                Instant Spot Delivery
                <br />
                &amp; RideGo Mobility
              </div>
              <div className="text-[11px] sm:text-xs text-amber-900/80 font-medium mt-1">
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
            onSubmitAutoDelivery={onSubmitAutoDelivery}
            onViewOrders={onOpenMyBookings}
            onNotify={onNotify}
          />

          <EvScooterRentalSection lang={lang} onNotify={onNotify} />

          <div className="space-y-3.5 pt-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 text-base sm:text-lg font-bold text-white min-w-0">
                <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-[#FACC15]/45 text-[#FACC15] flex items-center justify-center shrink-0">
                  <Wrench className="w-4.5 h-4.5" strokeWidth={2.2} />
                </div>
                <h3 className="truncate">{t.homeTechSectionTitle}</h3>
              </div>
              <button
                type="button"
                onClick={() => handleAction('AllTechnicians')}
                className="min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold text-[#FDE047] hover:bg-white/10 inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
              >
                <span>{lang === 'te' ? 'అన్నీ చూడండి' : 'View All'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {SERVICES.filter((s) => ['elec', 'plumb', 'ac', 'carp', 'wash'].includes(s.id)).map(
                (svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => {
                      onNotify?.(`${lang === 'te' ? svc.te : svc.en} ${t.serviceSelectedToastSuffix}`);
                      onSelectService(svc);
                    }}
                    className="group text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-orange-300/90 flex flex-col justify-between gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                  >
                    <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200/80 text-[#EA580C] flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                      <ServiceIcon serviceId={svc.id} className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 leading-snug line-clamp-2 group-hover:text-[#EA580C] transition-colors">
                        {lang === 'te' ? svc.te : svc.en}
                      </p>
                      <p className="text-[11px] font-mono font-bold tabular-nums text-emerald-700 mt-1">
                        ₹199 {lang === 'te' ? 'విజిట్' : 'visit'}
                      </p>
                    </div>
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => handleAction('AllTechnicians')}
                className="group text-left rounded-2xl bg-gradient-to-br from-orange-50 via-amber-50/70 to-white border border-orange-200/90 p-3.5 sm:p-4 shadow-[0_8px_24px_-12px_rgba(234,88,12,0.2)] hover:border-orange-400 flex flex-col justify-between gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
              >
                <div className="w-10 h-10 rounded-xl bg-[#EA580C] text-white flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <ArrowRight className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-slate-900 leading-snug">
                    {t.allTechniciansCardTitle}
                  </p>
                  <p className="text-[11px] font-semibold text-[#EA580C] mt-1">
                    {lang === 'te' ? 'అన్ని సర్వీసులు →' : 'Explore all →'}
                  </p>
                </div>
              </button>
            </div>
          </div>

          <div className="bento-card p-5 sm:p-7 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="w-12 h-12 bg-blue-50 text-[#2563EB] border border-blue-200/80 rounded-2xl flex items-center justify-center shrink-0">
                  <Package className="h-6 w-6" strokeWidth={2.1} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-base sm:text-lg font-bold text-slate-900">
                    {t.courierBookingCardTitle}
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                    {t.courierBookingCardDesc}
                  </p>
                </div>
              </div>
              <span className="text-xs font-semibold text-[#2563EB] whitespace-nowrap shrink-0">
                {lang === 'te' ? 'బుకింగ్' : 'Same Day'}
              </span>
            </div>

            <div className="p-4 sm:p-5 bg-slate-50/90 rounded-2xl border border-slate-200/75">
              <div className="flex justify-between items-center gap-2 mb-1.5">
                <span className="font-bold text-slate-900 text-sm sm:text-base">
                  {t.sameDayCardTitle}
                </span>
                <span className="text-sm font-mono font-extrabold tabular-nums text-emerald-700 shrink-0">
                  ₹30+
                </span>
              </div>
              <p className="text-xs text-slate-600 mb-3 leading-relaxed">{t.sameDayCardDesc}</p>
              <div className="space-y-2 text-xs text-slate-700 border-t border-slate-200/80 pt-3">
                <div className="flex justify-between items-center gap-2">
                  <span>{t.sameDayMinChargeLabel}</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900">₹30</span>
                </div>
                <div className="flex justify-between items-center gap-2">
                  <span>{t.sameDayExtraChargeLabel}</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900">
                    {t.sameDayExtraRateValue}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-emerald-600 shrink-0" strokeWidth={2.1} />
                <span>{t.sameDayPaymentSupported}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNotify?.(`${t.sameDayCardTitle} ${t.serviceSelectedToastSuffix}`);
                  onSelectService(courierService, undefined, {courierMode: 'SameDayDelivery'});
                }}
                className="group w-full sm:w-auto min-h-[52px] px-6 py-3 bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:brightness-110 border-2 border-[#FACC15]/80 text-white font-extrabold text-sm rounded-2xl shadow-[0_10px_24px_-8px_rgba(37,99,235,0.6)] inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
              >
                <span>{lang === 'te' ? 'సేమ్ డే డెలివరీ బుక్ చేయండి' : 'Book Same Day Delivery'}</span>
                <ArrowRight className="w-[18px] h-[18px] text-[#FACC15] transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleAction('DeliveryBoy')}
            className="group w-full text-left rounded-3xl bg-gradient-to-r from-[#0B1120] via-[#172554] to-[#1E293B] border border-[#FACC15]/35 hover:border-[#FACC15]/75 text-white p-5 sm:p-6 shadow-[0_20px_44px_-16px_rgba(2,6,23,0.75)] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/20 border border-blue-400/30 text-sky-300 flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base font-bold text-white group-hover:text-sky-300 transition-colors">
                    {t.deliveryTrackingCardTitle}
                  </h4>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                    <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                      <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-400" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                    </span>
                    <span>{lang === 'te' ? 'లైవ్' : 'Live'}</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
                  {t.deliveryTrackingCardDesc}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-sky-300 shrink-0 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAppInfoRates}
          className="group w-full text-left bento-card bento-card-interactive p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-blue-300 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#2563EB] border border-blue-200/80 flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-[#2563EB] transition-colors leading-tight">
                {lang === 'te' ? 'యాప్ సమాచారం & రేట్లు · App Info & Rates' : 'App Info & Rates'}
              </p>
              <p className="text-xs text-slate-500 mt-0.5 truncate">
                {lang === 'te'
                  ? 'కొరియర్ రేట్లు · ₹199 రిజిస్ట్రేషన్ · టెక్నీషియన్ నిబంధనలు & సేఫ్టీ పాలసీ'
                  : 'Courier Rates · Home Service Registration · Terms & Safety Policy'}
              </p>
            </div>
          </div>
          <span className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-blue-50 group-hover:bg-[#2563EB] text-[#2563EB] group-hover:text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors">
            <span>{lang === 'te' ? 'చూడండి' : 'View'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </button>
      </section>

      <section className="bento-card border-2 border-[#FACC15]/55 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <BrandLogo className="w-11 h-11 ring-1 ring-slate-200 hidden sm:block" />
          <div className="min-w-0">
            <p className="text-xs font-semibold text-slate-600">{t.careDirectHelpLabel}</p>
            <p className="text-base sm:text-lg font-extrabold text-slate-900 mt-0.5">
              {t.careCallLabel}:{' '}
              <span className="font-mono tabular-nums text-[#1D4ED8]">{CARE_PHONE}</span>
            </p>
          </div>
        </div>
        <a
          href={`tel:${CARE_PHONE}`}
          className="w-full sm:w-auto min-h-[52px] px-6 py-3 rounded-2xl bg-gradient-to-r from-[#059669] via-[#10B981] to-[#047857] hover:brightness-110 border-2 border-[#FACC15]/75 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 shadow-[0_10px_24px_-8px_rgba(16,185,129,0.58)] whitespace-nowrap shrink-0 tap-spring"
        >
          <Phone className="w-[18px] h-[18px] text-[#FDE047] shrink-0" strokeWidth={2.2} />
          <span>
            {t.careCallLabel}: {CARE_PHONE}
          </span>
        </a>
      </section>
    </div>
  );
}
