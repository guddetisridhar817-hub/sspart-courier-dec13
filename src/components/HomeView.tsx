import {useRef, useState} from 'react';
import {
  ArrowRight,
  Bike,
  CreditCard,
  Info,
  LayoutGrid,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  Truck,
  Zap,
} from 'lucide-react';
import {
  CARE_PHONE,
  EV_SCOOTER_RENTAL_IMAGE_URL,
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
import {CourierCardWithOptions, type CourierMode as CourierCardMode} from './CourierCardWithOptions';
import {GreenHomePage, type AppTab} from './GreenHomePage';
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
  onOpenCaptain?: () => void;
  onOpenAdmin?: () => void;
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
  onOpenCaptain,
  onOpenAdmin,
  onSubmitDirectBikeRide,
  onCancelBikeRide,
  liveBikeRides = [],
  defaultName = '',
  onSubmitAutoDelivery,
  onTrackBooking,
}: HomeViewProps) {
  const t = translations[lang];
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

  const handleGreenNavigate = (tab: AppTab) => {
    if (tab === 'parcel') {
      handleAction('Courier');
      return;
    }
    if (tab === 'tech') {
      handleAction('AllTechnicians');
      return;
    }
    if (tab === 'captain') {
      onOpenCaptain?.();
      return;
    }
    if (tab === 'admin') {
      onOpenAdmin?.();
      return;
    }
    if (tab === 'orders') {
      if (loggedInPhone) {
        onOpenMyBookings?.();
      } else {
        onOpenLogin?.();
      }
    }
  };

  return (
    <div className="space-y-6 sm:space-y-8 w-full max-w-full min-w-0 overflow-x-clip box-border pb-24">
      {/* 1–4: Green S SPOT SERVICES Hero Banner */}
      <GreenHomePage
        embedded
        lang={lang}
        activeTab="home"
        onNavigate={handleGreenNavigate}
      />

      {/* 5–10: Quick Booking Section */}
      <section className="space-y-4 w-full min-w-0">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#0d5c2d] border border-emerald-900/20 text-[#f6c41c] flex items-center justify-center shrink-0 shadow-sm">
              <LayoutGrid className="w-[18px] h-[18px]" strokeWidth={2.3} />
            </div>
            <div>
              <h2 className="text-[length:var(--font-section)] font-bold tracking-tight text-[#0d2244] leading-snug">
                {lang === 'te' ? 'త్వరిత బుకింగ్' : 'Quick Booking'}
              </h2>
              <p className="text-[length:var(--font-body)] font-medium text-[#1b4332] leading-snug">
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
              className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0d5c2d] hover:bg-[#094722] border border-emerald-900/20 text-xs font-extrabold text-[#f6c41c] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer tap-spring shadow-sm"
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

        {/* 6. Clean Rate-Free Courier, Parcel & Delivery Card with Domestic & International Options */}
        <CourierCardWithOptions
          onOpenBookingPage={(mode: CourierCardMode) => {
            if (mode === 'domestic') {
              onNotify?.(
                lang === 'te'
                  ? 'డొమెస్టిక్ కొరియర్ బుకింగ్ ఓపెన్ అవుతోంది...'
                  : 'Opening Domestic Courier booking...'
              );
              onSelectService(courierService, undefined, {
                courierMode: 'Courier',
                notes: 'Domestic Courier',
              });
              return;
            }
            onNotify?.(
              lang === 'te'
                ? 'ఇంటర్నేషనల్ కొరియర్ బుకింగ్ ఓపెన్ అవుతోంది...'
                : 'Opening International Courier booking...'
            );
            onSelectService(courierService, undefined, {
              courierMode: 'Courier',
              notes: 'International Courier',
            });
          }}
        />

        {/* Quick Booking Grid: 7. Technician Booking | 8. Auto Trolley & Truck | 9. App Installed | EV Vehicle Rental */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 w-full min-w-0">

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
              <p className="text-[length:var(--font-title)] font-bold text-[#2B1406] leading-snug line-clamp-2 group-hover:text-[#EA580C] transition-colors">
                {lang === 'te' ? 'టెక్నీషియన్ బుకింగ్' : 'Technician Booking'}
              </p>
              <p className="text-[length:var(--font-body)] font-mono font-bold tabular-nums text-[#C2410C] mt-0.5">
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
            className="group text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 hover:border-emerald-600/50 flex flex-col justify-end gap-1.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
          >
            <div className="h-[72px] w-full sm:h-[82px] rounded-xl bg-gradient-to-b from-emerald-50/70 to-white border border-emerald-200/80 overflow-hidden flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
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
              <p className="text-[length:var(--font-title)] font-bold text-[#2B1406] leading-snug line-clamp-2 group-hover:text-emerald-700 transition-colors">
                {lang === 'te' ? 'EV వెహికల్ రెంటల్' : 'EV Vehicle Rental'}
              </p>
              <p className="text-[length:var(--font-body)] font-bold text-emerald-700 mt-0.5 inline-flex items-center gap-1">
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
            className="group w-full text-left rounded-3xl bg-[#0d5c2d] hover:bg-[#094722] border-2 border-emerald-900/20 p-4 sm:p-5 text-white shadow-[0_14px_30px_-14px_rgba(13,92,45,0.45)] flex items-center justify-between gap-4 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c41c]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/15 text-[#f6c41c] border border-white/20 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                <LayoutGrid className="w-5 h-5" strokeWidth={2.3} />
              </div>
              <div className="min-w-0">
                <p className="text-base sm:text-lg font-black tracking-tight text-white leading-tight">
                  {lang === 'te' ? 'అన్ని సేవలు' : 'All Services'}
                </p>
                <p className="text-xs sm:text-[13px] font-medium text-emerald-100 mt-0.5 truncate">
                  {lang === 'te'
                    ? 'కొరియర్ · పార్సెల్ · ఆటో ట్రాలీ · ట్రక్ · టెక్నీషియన్లు · అన్నీ చూడండి'
                    : 'Courier · Parcel · Auto Trolley · Truck · Technicians & More'}
                </p>
              </div>
            </div>
            <span className="min-h-[40px] px-4 py-2 rounded-xl bg-[#f6c41c] group-hover:bg-[#fde047] text-[#0d2244] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors">
              <span>{lang === 'te' ? 'తెరవండి' : 'Explore'}</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5" />
            </span>
          </button>
        )}
      </section>

      <section aria-label="Sspart Courier Hero Banner" className="bento-card overflow-hidden">
        <div className="relative w-full bg-gradient-to-b from-[#dff2e2] via-[#eef8ef] to-white overflow-hidden">
          <img
            src={SCOOTERS_BANNER_IMAGE_URL}
            alt="Sspart Courier delivery scooters with parcel boxes"
            referrerPolicy="no-referrer"
            className="w-full h-[185px] sm:h-[245px] md:h-[285px] object-contain object-center mx-auto block"
          />
        </div>
        <div className="px-5 pb-5 pt-3 sm:px-7 sm:pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border-t border-emerald-100">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo className="w-12 h-12 sm:w-13 sm:h-13 ring-1 ring-emerald-200 shadow-xs" />
            <div className="min-w-0">
              <p className="text-[11px] sm:text-xs font-extrabold tracking-tight text-[#0d5c2d] truncate">
                Sspart Courier · sspartcourier.online
              </p>
              <h2 className="text-[length:var(--font-section)] font-bold tracking-tight text-[#0d2244] mt-0.5 leading-snug">
                {lang === 'te'
                  ? 'తక్షణ స్పాట్ కొరియర్ & పార్సల్ డెలివరీ (₹30 up to 3 km + ₹8/extra km)'
                  : 'Instant Spot Courier & Parcel Delivery (₹30 up to 3 km + ₹8/extra km)'}
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={() => handleAction('SpotDelivery')}
            className="group min-h-[52px] px-5 py-3 rounded-2xl bg-[#0d5c2d] hover:bg-[#094722] border border-emerald-900/20 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 shadow-[0_10px_24px_-10px_rgba(13,92,45,0.5)] cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c41c]"
          >
            <Package className="w-[18px] h-[18px] text-[#f6c41c] shrink-0" strokeWidth={2.3} />
            <span>{lang === 'te' ? 'Sspart Courier బుక్ చేయండి' : 'Book Sspart Courier'}</span>
            <ArrowRight className="w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:translate-x-0.5" />
          </button>
        </div>
      </section>

      <section aria-labelledby="sspart-hub-heading" className="space-y-6 w-full max-w-full min-w-0 overflow-x-clip box-border">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="sspart-hub-heading" className="text-xl sm:text-2xl font-black tracking-tight text-[#0d2244]">
              {t.sspartCourierServicesTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[#1b4332] mt-0.5">
              {lang === 'te'
                ? 'హైదరాబాద్ అంతటా తక్షణ పికప్ · స్పష్టమైన ధరలు'
                : 'Rapid point-to-point pickup across Hyderabad · Transparent pricing'}
            </p>
          </div>
        </div>

        <div id="delivery-courier-services" className="space-y-5 scroll-mt-20">
          <div className="flex items-center gap-2.5 text-base sm:text-lg font-extrabold text-[#0d2244]">
            <div className="w-9 h-9 rounded-xl bg-[#0d5c2d] border border-emerald-900/20 text-[#f6c41c] flex items-center justify-center shrink-0">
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
              <div className="text-xs font-semibold text-[#1b4332] flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-[#0d5c2d] shrink-0" strokeWidth={2.1} />
                <span>{t.sameDayPaymentSupported}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onNotify?.(`${t.sameDayCardTitle} ${t.serviceSelectedToastSuffix}`);
                  onSelectService(courierService, undefined, {courierMode: 'SameDayDelivery'});
                }}
                className="group w-full sm:w-auto min-h-[52px] px-6 py-3 bg-[#0d5c2d] hover:bg-[#094722] border border-emerald-900/20 text-white font-extrabold text-sm rounded-2xl shadow-[0_10px_24px_-10px_rgba(13,92,45,0.5)] inline-flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c41c]"
              >
                <span>{lang === 'te' ? 'సేమ్ డే డెలివరీ బుక్ చేయండి' : 'Book Same Day Delivery'}</span>
                <ArrowRight className="w-[18px] h-[18px] text-[#f6c41c] transition-transform duration-150 group-hover:translate-x-0.5" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleAction('DeliveryBoy')}
            className="group w-full text-left rounded-3xl bg-gradient-to-r from-[#0d5c2d] via-[#116b36] to-[#0a4722] border border-emerald-900/20 hover:border-[#f6c41c] text-white p-5 sm:p-6 shadow-[0_18px_36px_-16px_rgba(13,92,45,0.5)] hover:-translate-y-0.5 transition-all duration-150 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c41c] flex items-center justify-between gap-4"
          >
            <div className="flex items-start gap-4 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 text-[#f6c41c] flex items-center justify-center shrink-0">
                <Navigation className="w-5 h-5" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="text-base font-black text-white group-hover:text-[#fde047] transition-colors">
                    {t.deliveryTrackingCardTitle}
                  </h4>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-[#f6c41c]">
                    <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                      <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-[#f6c41c]" />
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-[#f6c41c]" />
                    </span>
                    <span>{lang === 'te' ? 'లైవ్' : 'Live'}</span>
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-emerald-50/90 mt-1 leading-relaxed">
                  {t.deliveryTrackingCardDesc}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#f6c41c] shrink-0 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenAppInfoRates}
          className="group w-full text-left bento-card bento-card-interactive p-4 sm:p-5 flex items-center justify-between gap-4 hover:border-emerald-600/50 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d5c2d]"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#e6f5ea] text-[#0d5c2d] border border-emerald-200 flex items-center justify-center shrink-0">
              <Info className="w-5 h-5" strokeWidth={2.2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-sm sm:text-base font-black text-[#0d2244] group-hover:text-[#0d5c2d] transition-colors leading-tight">
                {lang === 'te' ? 'యాప్ సమాచారం & రేట్లు · App Info & Rates' : 'App Info & Rates'}
              </p>
              <p className="text-xs text-[#1b4332] mt-0.5 truncate">
                {lang === 'te'
                  ? 'కొరియర్ రేట్లు · ₹199 రిజిస్ట్రేషన్ · టెక్నీషియన్ నిబంధనలు & సేఫ్టీ పాలసీ'
                  : 'Courier Rates · Home Service Registration · Terms & Safety Policy'}
              </p>
            </div>
          </div>
          <span className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#e6f5ea] group-hover:bg-[#0d5c2d] text-[#0d5c2d] group-hover:text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors">
            <span>{lang === 'te' ? 'చూడండి' : 'View'}</span>
            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </button>
      </section>

      <section className="bento-card border border-emerald-700/20 p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <BrandLogo className="w-11 h-11 ring-1 ring-emerald-200 hidden sm:block" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1b4332]">{t.careDirectHelpLabel}</p>
            <p className="text-base sm:text-lg font-black text-[#0d2244] mt-0.5">
              {t.careCallLabel}:{' '}
              <span className="font-mono tabular-nums text-[#0d5c2d]">{CARE_PHONE}</span>
            </p>
          </div>
        </div>
        <a
          href={`tel:${CARE_PHONE}`}
          className="w-full sm:w-auto min-h-[52px] px-6 py-3 rounded-2xl bg-[#0d5c2d] hover:bg-[#094722] border border-emerald-900/20 text-white text-sm font-extrabold inline-flex items-center justify-center gap-2.5 shadow-[0_10px_24px_-10px_rgba(13,92,45,0.48)] whitespace-nowrap shrink-0 tap-spring"
        >
          <Phone className="w-[18px] h-[18px] text-[#f6c41c] shrink-0" strokeWidth={2.2} />
          <span>
            {t.careCallLabel}: {CARE_PHONE}
          </span>
        </a>
      </section>
    </div>
  );
}
