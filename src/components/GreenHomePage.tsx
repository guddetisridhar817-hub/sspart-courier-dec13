import React, {useState} from 'react';
import {
  CheckCircle2,
  ClipboardList,
  Home,
  MapPin,
  Package,
  Signal,
  Wrench,
  Zap,
} from 'lucide-react';
import {BRAND_LOGO_URL} from '../constants';
import InstantSameDayButton from './InstantSameDayButton';

export type AppTab = 'home' | 'parcel' | 'truck' | 'tech' | 'orders';

interface GreenHomePageProps {
  lang?: 'en' | 'te';
  onToggleLang?: () => void;
  activeTab?: AppTab;
  onNavigate?: (tab: AppTab) => void;
  heroImageUrl?: string;
  logoUrl?: string;
  /** When true, hides the standalone bottom nav and outer page padding so it embeds cleanly inside HomeView. */
  embedded?: boolean;
}

export const GreenHomePage: React.FC<GreenHomePageProps> = ({
  lang = 'en',
  onToggleLang,
  activeTab = 'home',
  onNavigate,
  logoUrl = BRAND_LOGO_URL,
  embedded = false,
}) => {
  const [logoImgError, setLogoImgError] = useState(false);

  const navItems: Array<{
    id: AppTab;
    label: string;
    icon?: React.ComponentType<{className?: string; strokeWidth?: number}>;
    imgSrc?: string;
  }> = [
    {id: 'home', label: lang === 'te' ? 'హోమ్' : 'Home', icon: Home},
    {id: 'parcel', label: lang === 'te' ? 'పార్సెల్' : 'Parcel', icon: Package},
    {id: 'truck', label: lang === 'te' ? 'ట్రాలీ & ట్రక్' : 'Trolley & Truck', imgSrc: '/images/default-trolley.svg'},
    {id: 'tech', label: lang === 'te' ? 'టెక్' : 'Tech', icon: Wrench},
    {id: 'orders', label: lang === 'te' ? 'ఆర్డర్లు' : 'Orders', icon: ClipboardList},
  ];

  const cardContent = (
    <section className="relative overflow-hidden rounded-3xl border border-emerald-700/20 bg-gradient-to-br from-[#dff2e2] via-[#cbead0] to-[#9ed8ab] p-4 sm:p-6 lg:p-7 shadow-[0_18px_40px_-18px_rgba(13,92,45,0.32)] text-[#0f2447] w-full min-w-0">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-white/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-10 h-60 w-60 rounded-full bg-emerald-400/25 blur-3xl"
      />

      <div className="relative z-10 min-w-0 space-y-4">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {logoImgError ? (
                <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-full border-2 border-white bg-[#fff200] shadow flex items-center justify-center text-[#0d2244] font-black text-lg">
                  M
                </div>
              ) : (
                <img
                  src={logoUrl}
                  alt="MitroSpot Services"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgError(true)}
                  className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-full border-2 border-white object-contain p-0.5 shadow bg-[#fff200]"
                />
              )}
              <div className="min-w-0">
                <h1 className="truncate text-[length:var(--font-hero)] sm:text-2xl font-extrabold tracking-tight text-[#0d2244] leading-tight">
                  MITROSPOT SERVICES
                </h1>
                <span className="mt-1 inline-block rounded-full bg-[#f6c41c] px-3 py-0.5 text-sm font-bold text-[#152238] shadow-xs">
                  {lang === 'te' ? 'వేగం • భద్రత • నమ్మకం' : 'Fast • Safe • Reliable'}
                </span>
              </div>
            </div>

            {onToggleLang && (
              <button
                type="button"
                onClick={onToggleLang}
                className="shrink-0 min-h-[38px] rounded-full border border-emerald-800/30 bg-white/95 px-3.5 py-1.5 text-xs font-bold text-[#0f5132] shadow-xs hover:bg-white cursor-pointer tap-spring"
              >
                {lang === 'te' ? 'EN' : 'తెలుగు'}
              </button>
            )}
          </div>

          {/* Main Headline */}
          <div className="space-y-2 pt-1">
            <h2 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-black tracking-tight text-[#0d2244] leading-[1.08] [text-wrap:balance]">
              {lang === 'te' ? 'సంతోషాన్ని ' : 'Delivering '}
              <span className="relative inline-block text-[#0b6e30]">
                {lang === 'te' ? 'అందిస్తున్నాం' : 'Happiness'}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 220 18"
                  className="absolute left-0 -bottom-1.5 w-full h-3 pointer-events-none"
                  preserveAspectRatio="none"
                >
                  <path
                    d="M4 13 Q 110 1 216 11"
                    fill="none"
                    stroke="#f6c41c"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h2>

            <p className="text-sm sm:text-base font-medium text-[#16324f] leading-relaxed max-w-xl">
              {lang === 'te'
                ? 'హైదరాబాద్ అంతటా వేగవంతమైన పాయింట్-టు-పాయింట్ & స్పాట్ పార్సల్ డెలివరీ, మరియు మీ ఇంటి వద్దే వెరిఫైడ్ హోమ్ టెక్నీషియన్ సేవలు — స్పష్టమైన ధరలతో.'
                : 'Rapid point-to-point and spot parcel delivery across Hyderabad, followed by verified home technician services at your doorstep with upfront, transparent pricing.'}
            </p>
          </div>

          {/* Location & Pricing */}
          <div className="space-y-2.5 pt-0.5">
            <div className="flex items-start gap-2.5 text-sm font-bold text-[#0f2447]">
              <MapPin className="w-5 h-5 text-[#0b6e30] shrink-0 mt-0.5" strokeWidth={2.4} />
              <div className="space-y-1 min-w-0">
                <p className="leading-snug">
                  {lang === 'te'
                    ? 'హైదరాబాద్ · సేమ్-డే & స్పాట్ డెలివరీ'
                    : 'Hyderabad · Same-Day & Spot Delivery'}
                </p>
              </div>
            </div>

            {/* Value Props */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs sm:text-sm font-extrabold text-[#0f2447]">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#0b6e30] shrink-0" strokeWidth={2.4} />
                <span>{lang === 'te' ? 'వెరిఫైడ్ పార్టనర్' : 'Verified Partner'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-[#0b6e30] shrink-0" strokeWidth={2.4} />
                <span>{lang === 'te' ? 'ఇన్‌స్టంట్ బుకింగ్' : 'Instant Booking'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Signal className="w-4 h-4 text-[#0b6e30] shrink-0" strokeWidth={2.4} />
                <span>{lang === 'te' ? 'లైవ్ ట్రాకింగ్' : 'Live Tracking'}</span>
              </span>
            </div>
          </div>

          {/* Primary Actions inside Hero when embedded or interactive */}
          {onNavigate && (
            <div className="space-y-2.5 pt-1 w-full">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => onNavigate('parcel')}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#0d5c2d] hover:bg-[#094722] text-white text-base font-bold inline-flex items-center gap-2 shadow-sm cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c41c]"
                >
                  <Package className="w-5 h-5 text-[#f6c41c]" strokeWidth={2.3} />
                  <span>{lang === 'te' ? 'పార్సెల్ బుక్ చేయండి' : 'Book Parcel Delivery'}</span>
                </button>
                <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold whitespace-nowrap">
                  {lang === 'te' ? 'పార్సెల్ డెలివరీ' : 'Parcel Delivery'}
                </span>
              </div>
              <div className="flex items-center gap-3 w-full">
                <button
                  type="button"
                  onClick={() => onNavigate('tech')}
                  className="flex-1 h-14 rounded-2xl bg-white hover:bg-white/95 border border-emerald-800/25 text-[#0d5c2d] text-base font-bold px-5 flex items-center justify-start gap-3 shadow-sm cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d5c2d] min-w-0"
                >
                  <Wrench className="w-5 h-5 shrink-0" strokeWidth={2.2} />
                  <span className="truncate">{lang === 'te' ? 'టెక్నీషియన్లు' : 'Home Technicians'}</span>
                </button>
                <a
                  href="https://wa.me/919491954341?text=Hello%20MitroSpot%2C%20I%20need%20help%20with%20a%20booking."
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Chat on WhatsApp"
                  title="WhatsApp Support"
                  className="w-14 h-14 rounded-2xl bg-[#25D366] hover:bg-[#1fb858] shrink-0 flex items-center justify-center shadow-sm cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d5c2d]"
                >
                  <svg
                    viewBox="0 0 32 32"
                    className="w-[29px] h-[29px] fill-white"
                    aria-hidden="true"
                  >
                    <path d="M16.004 3.2c-7.06 0-12.8 5.74-12.8 12.8 0 2.256.59 4.46 1.71 6.404L3.1 28.8l6.56-1.72a12.74 12.74 0 0 0 6.344 1.68h.005c7.058 0 12.796-5.74 12.796-12.8 0-3.42-1.332-6.635-3.75-9.052A12.71 12.71 0 0 0 16.004 3.2zm0 23.4h-.004a10.61 10.61 0 0 1-5.41-1.482l-.388-.23-3.892 1.02 1.04-3.794-.253-.39a10.62 10.62 0 0 1-1.63-5.676c0-5.864 4.772-10.636 10.64-10.636 2.842 0 5.512 1.108 7.52 3.118a10.57 10.57 0 0 1 3.114 7.522c0 5.866-4.77 10.638-10.637 10.638zm5.836-7.968c-.32-.16-1.894-.934-2.186-1.04-.294-.107-.507-.16-.72.16-.214.32-.827 1.04-1.014 1.254-.187.213-.374.24-.694.08-.32-.16-1.352-.498-2.574-1.588-.952-.85-1.594-1.9-1.78-2.22-.187-.32-.02-.493.14-.652.144-.144.32-.374.48-.56.16-.187.213-.32.32-.534.107-.213.053-.4-.027-.56-.08-.16-.72-1.734-.987-2.374-.26-.622-.524-.538-.72-.548l-.613-.01c-.214 0-.56.08-.854.4-.294.32-1.12 1.094-1.12 2.668 0 1.573 1.147 3.094 1.307 3.307.16.213 2.257 3.446 5.468 4.832.764.33 1.36.527 1.825.674.767.244 1.465.21 2.017.127.615-.092 1.894-.774 2.16-1.52.267-.747.267-1.387.187-1.52-.08-.133-.293-.213-.613-.374z" />
                  </svg>
                </a>
              </div>
            </div>
          )}
      </div>

      {/* Bottom Green Info Strip */}
      <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-2xl bg-[#0d5c2d] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm">
        <InstantSameDayButton
          variant="inline"
          label={lang === 'te' ? 'ఇన్‌స్టంట్ & సేమ్-డే డెలివరీ...' : 'Instant & Same-Day Delivery...'}
        />
        <span className="text-white/40 hidden sm:inline" aria-hidden="true">
          |
        </span>
        <span className="text-[#f6c41c] font-extrabold whitespace-nowrap shrink-0">
          mitrospot.online
        </span>
      </div>
    </section>
  );

  if (embedded) {
    return cardContent;
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#e8f4ea] text-[#0f2447] flex flex-col justify-between">
      <main className="w-full max-w-6xl mx-auto px-3 pt-3 pb-24">{cardContent}</main>

      <nav
        aria-label="Primary navigation"
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 items-center gap-0.5 border-t border-emerald-900/15 bg-white/95 backdrop-blur-md px-1 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(13,92,45,0.28)]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate?.(item.id)}
              className={`min-h-[48px] px-0.5 py-1 rounded-2xl flex flex-col items-center justify-center text-[11px] leading-tight font-semibold cursor-pointer tap-spring ${
                isActive
                  ? 'bg-[#e6f5ea] text-[#0d5c2d]'
                  : item.id === 'truck'
                    ? 'text-emerald-900 hover:bg-emerald-50'
                    : 'text-[#0f2447]/75 hover:bg-emerald-50 hover:text-[#0d5c2d]'
              }`}
            >
              {item.imgSrc ? (
                <img
                  src={item.imgSrc}
                  alt={item.label}
                  className="w-7 h-4 mb-0.5 object-contain shrink-0"
                />
              ) : Icon ? (
                <Icon className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={isActive ? 2.5 : 2} />
              ) : null}
              <span className="w-full truncate text-center leading-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
