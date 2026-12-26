import React, {useState} from 'react';
import {
  Bike,
  CheckCircle2,
  ClipboardList,
  Clock,
  Home,
  MapPin,
  Package,
  ShieldCheck,
  Signal,
  Wrench,
  Zap,
} from 'lucide-react';
import {BRAND_LOGO_URL} from '../constants';

export type AppTab = 'home' | 'parcel' | 'tech' | 'captain' | 'admin' | 'orders';

export const GREEN_POSTER_IMAGE_URL =
  '/assets/aistudio/file_000000006b1492118b3698cff65178f4_e60b5839.png';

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
  heroImageUrl = GREEN_POSTER_IMAGE_URL,
  logoUrl = BRAND_LOGO_URL,
  embedded = false,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);
  const [logoImgError, setLogoImgError] = useState(false);

  const navItems: Array<{id: AppTab; label: string; icon: React.ComponentType<{className?: string; strokeWidth?: number}>}> = [
    {id: 'home', label: lang === 'te' ? 'హోమ్' : 'Home', icon: Home},
    {id: 'parcel', label: lang === 'te' ? 'పార్సెల్ డెలివరీ' : 'Parcel Delivery', icon: Package},
    {id: 'tech', label: lang === 'te' ? 'టెక్' : 'Tech', icon: Wrench},
    {id: 'captain', label: lang === 'te' ? 'కెప్టెన్' : 'Captain', icon: Bike},
    {id: 'admin', label: lang === 'te' ? 'అడ్మిన్' : 'Admin', icon: ShieldCheck},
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

      <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-center">
        {/* Left Copy Column */}
        <div className="lg:col-span-7 min-w-0 space-y-4">
          {/* Header Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {logoImgError ? (
                <div className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-full border-2 border-white bg-white shadow flex items-center justify-center text-[#0d5c2d] font-black text-lg">
                  S
                </div>
              ) : (
                <img
                  src={logoUrl}
                  alt="S Spot Services"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgError(true)}
                  className="h-14 w-14 sm:h-16 sm:w-16 shrink-0 rounded-full border-2 border-white object-cover shadow bg-white"
                />
              )}
              <div className="min-w-0">
                <h1 className="truncate text-lg sm:text-2xl font-black tracking-tight text-[#0d2244] leading-tight">
                  S SPOT SERVICES
                </h1>
                <span className="mt-1 inline-block rounded-full bg-[#f6c41c] px-3 py-0.5 text-[11px] sm:text-xs font-extrabold text-[#152238] shadow-xs">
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
                ? 'హైదరాబాద్ అంతటా వేగవంతమైన పాయింట్-టు-పాయింట్ కొరియర్ & స్పాట్ పార్సల్ డెలివరీ, మరియు మీ ఇంటి వద్దే వెరిఫైడ్ హోమ్ టెక్నీషియన్ సేవలు — స్పష్టమైన ధరలతో.'
                : 'Rapid point-to-point courier and spot parcel delivery across Hyderabad, followed by verified home technician services at your doorstep with upfront, transparent pricing.'}
            </p>
          </div>

          {/* Location & Pricing */}
          <div className="space-y-2.5 pt-0.5">
            <div className="flex items-start gap-2.5 text-sm font-bold text-[#0f2447]">
              <MapPin className="w-5 h-5 text-[#0b6e30] shrink-0 mt-0.5" strokeWidth={2.4} />
              <div className="space-y-1.5 min-w-0">
                <p className="leading-snug">
                  {lang === 'te'
                    ? 'హైదరాబాద్ · సేమ్-డే కొరియర్ & స్పాట్ డెలివరీ'
                    : 'Hyderabad · Same-Day Courier & Spot Delivery'}
                </p>
                <span className="inline-block rounded-full bg-[#0d5c2d] px-3.5 py-1 text-xs sm:text-sm font-mono font-extrabold tabular-nums text-white shadow-xs">
                  {lang === 'te' ? '₹30 / 3 కి.మీ + ₹8/కి.మీ' : '₹30 / 3 km + ₹8/km'}
                </span>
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
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('parcel')}
                className="min-h-[44px] px-5 py-2.5 rounded-2xl bg-[#0d5c2d] hover:bg-[#094722] text-white text-sm font-extrabold inline-flex items-center gap-2 shadow-sm cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f6c41c]"
              >
                <Package className="w-4 h-4 text-[#f6c41c]" strokeWidth={2.3} />
                <span>{lang === 'te' ? 'పార్సెల్ బుక్ చేయండి' : 'Book Parcel Delivery'}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('tech')}
                className="min-h-[44px] px-4 py-2.5 rounded-2xl bg-white/90 hover:bg-white border border-emerald-800/25 text-[#0d5c2d] text-sm font-extrabold inline-flex items-center gap-2 shadow-xs cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d5c2d]"
              >
                <Wrench className="w-4 h-4" strokeWidth={2.2} />
                <span>{lang === 'te' ? 'టెక్నీషియన్లు' : 'Home Technicians'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Poster / Visual Column */}
        <div className="lg:col-span-5 w-full min-w-0 flex justify-center">
          <div className="relative w-full max-w-[360px] lg:max-w-none overflow-hidden rounded-2xl border-2 border-white/80 bg-[#e8f4ea] shadow-[0_14px_30px_-14px_rgba(13,92,45,0.42)]">
            {heroImgError ? (
              <div className="aspect-[4/3] w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#dff2e2] to-[#9ed8ab]">
                <Bike className="w-12 h-12 text-[#0d5c2d] mb-2" strokeWidth={2} />
                <p className="text-sm font-black text-[#0d2244]">S SPOT SERVICES</p>
                <p className="text-xs font-bold text-[#0b6e30] mt-0.5">Fast • Safe • Reliable</p>
              </div>
            ) : (
              <img
                src={heroImageUrl}
                alt="S Spot Services green delivery rider poster"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-auto max-h-[340px] lg:max-h-[360px] object-contain mx-auto block"
              />
            )}
          </div>
        </div>
      </div>

      {/* Bottom Green Info Strip */}
      <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-2xl bg-[#0d5c2d] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm">
        <span className="inline-flex items-center gap-1.5 min-w-0">
          <Clock className="w-4 h-4 text-[#f6c41c] shrink-0" strokeWidth={2.2} />
          <span className="truncate">
            {lang === 'te' ? 'ఇన్‌స్టంట్ & సేమ్-డే డెలివరీ...' : 'Instant & Same-Day Delivery...'}
          </span>
        </span>
        <span className="text-white/40 hidden sm:inline" aria-hidden="true">
          |
        </span>
        <span className="text-[#f6c41c] font-extrabold whitespace-nowrap shrink-0">
          sspartcourier.online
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
        className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-6 items-center gap-0.5 border-t border-emerald-900/15 bg-white/95 backdrop-blur-md px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_-12px_rgba(13,92,45,0.28)]"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate?.(item.id)}
              className={`min-h-[46px] px-1 py-1 rounded-2xl flex flex-col items-center justify-center text-[10px] font-extrabold cursor-pointer tap-spring ${
                isActive
                  ? 'bg-[#e6f5ea] text-[#0d5c2d]'
                  : 'text-[#0f2447]/75 hover:bg-emerald-50 hover:text-[#0d5c2d]'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={isActive ? 2.5 : 2} />
              <span className="w-full truncate text-center leading-tight">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
