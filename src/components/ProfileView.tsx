import {useRef, useState} from 'react';
import {
  Bike,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  Headphones,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Navigation,
  Pencil,
  Phone,
  Plus,
  ReceiptText,
  Share2,
  ShieldCheck,
  Star,
  Trash2,
} from 'lucide-react';
import {CARE_PHONE, HYDERABAD_LOCALITIES} from '../constants';
import {translations} from '../i18n';
import type {Booking, BookingStatus, Lang, SavedAddress, UserProfile} from '../types';
import {BrandLogo} from './BrandLogo';
import {ReferralCoinsAddonCard} from './ReferralCoinsAddonCard';

interface ProfileViewProps {
  lang: Lang;
  profile: UserProfile;
  savedAddresses: SavedAddress[];
  loggedInPhone: string | null;
  coinsBalance?: number;
  referralCode?: string;
  firstDeliveryCoins?: number;
  referralRegCoins?: number;
  welcomeBonusCoins?: number;
  referralsCount?: number;
  completedFirstRideCount?: number;
  bookings?: Booking[];
  onTrackBooking?: (booking: Booking) => void;
  onRateBooking?: (booking: Booking) => void;
  onOpenMyBookings?: () => void;
  onSaveProfile: (profile: UserProfile) => void;
  onAddAddress: (addr: {label: string; locality: string; fullAddress: string}) => void;
  onRemoveAddress: (id: string) => void;
  onSwitchToAdmin: () => void;
  onSwitchToPartner?: () => void;
  onOpenCoinsWallet?: () => void;
  onOpenReferrals?: () => void;
  onRefreshCoins?: () => Promise<void> | void;
  onNotify?: (message: string) => void;
  onOpenLogin: () => void;
  onLogout: () => void;
}

export function ProfileView({
  lang,
  profile,
  savedAddresses,
  loggedInPhone,
  coinsBalance = 0,
  referralCode = '',
  firstDeliveryCoins = 40,
  referralRegCoins = 20,
  welcomeBonusCoins = 20,
  referralsCount = 0,
  completedFirstRideCount = 0,
  bookings = [],
  onTrackBooking,
  onRateBooking,
  onOpenMyBookings,
  onSaveProfile,
  onAddAddress,
  onRemoveAddress,
  onSwitchToAdmin,
  onSwitchToPartner,
  onOpenCoinsWallet,
  onOpenReferrals,
  onRefreshCoins,
  onNotify,
  onOpenLogin,
  onLogout,
}: ProfileViewProps) {
  const t = translations[lang];
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(profile.name);
  const [phoneInput, setPhoneInput] = useState(profile.phone);
  const [emailInput, setEmailInput] = useState(profile.email ?? '');
  const [localityInput, setLocalityInput] = useState(profile.defaultLocality ?? '');
  const [addingAddr, setAddingAddr] = useState(false);
  const [addrLabel, setAddrLabel] = useState('');
  const [addrLocality, setAddrLocality] = useState(HYDERABAD_LOCALITIES[0]);
  const [addrDetails, setAddrDetails] = useState('');
  const [helpOpen, setHelpOpen] = useState(false);
  const [tripFilter, setTripFilter] = useState<'all' | 'active' | 'completed'>('all');
  const tripDetailsRef = useRef<HTMLElement | null>(null);

  const safeTrips = (Array.isArray(bookings) ? bookings : [])
    .filter((b): b is Booking =>
      Boolean(b && typeof b === 'object' && (b.id !== undefined || b.docId || b.bookingId))
    )
    .slice()
    .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));

  const isCompletedTrip = (s: BookingStatus) => s === 'completed' || s === 'delivered';
  const isActiveTrip = (s: BookingStatus) =>
    s === 'pending' ||
    s === 'available' ||
    s === 'searching_rider' ||
    s === 'accepted' ||
    s === 'picked_up' ||
    s === 'out_for_delivery';

  const filteredTrips = safeTrips.filter((b) => {
    if (tripFilter === 'active') return isActiveTrip(b.status);
    if (tripFilter === 'completed') return isCompletedTrip(b.status);
    return true;
  });

  const openTripDetailsSection = () => {
    tripDetailsRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
  };

  const getTripStatusLabel = (status: BookingStatus) => {
    switch (status) {
      case 'available':
      case 'pending':
      case 'searching_rider':
        return {
          text: lang === 'te' ? 'బుక్ అయింది' : 'Booked',
          cls: 'bg-blue-50 text-[#1D4ED8] border-blue-200',
        };
      case 'accepted':
        return {
          text: lang === 'te' ? 'డ్రైవర్ అసైన్' : 'Accepted',
          cls: 'bg-sky-50 text-[#0369A1] border-sky-200',
        };
      case 'picked_up':
      case 'out_for_delivery':
        return {
          text: lang === 'te' ? 'రైడ్ / డెలివరీ కొనసాగుతోంది' : 'In Progress',
          cls: 'bg-amber-50 text-amber-800 border-amber-200',
        };
      case 'delivered':
      case 'completed':
        return {
          text: lang === 'te' ? 'పూర్తయింది' : 'Completed',
          cls: 'bg-emerald-50 text-emerald-800 border-emerald-200',
        };
      case 'cancelled':
      default:
        return {
          text: lang === 'te' ? 'రద్దు అయింది' : 'Cancelled',
          cls: 'bg-slate-100 text-slate-600 border-slate-200',
        };
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-5">
        <section id="profile-section" className="scroll-mt-24 bento-card p-6 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-4 mb-4 border-b border-slate-100">
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#2563EB] truncate">{t.profileHeader}</p>
              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                {lang === 'te' ? 'మీ బుకింగ్ & ట్రిప్ చరిత్ర' : 'Your bookings & trip history'}
              </p>
            </div>
            <button
              type="button"
              onClick={openTripDetailsSection}
              className="min-h-[42px] px-4 py-2 rounded-full bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0284C7]"
            >
              <ReceiptText className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'te'
                  ? `ట్రిప్ డీటెయిల్స్ (${safeTrips.length})`
                  : `Trip Details (${safeTrips.length})`}
              </span>
            </button>
          </div>

          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <BrandLogo className="w-14 h-14 ring-2 ring-blue-100 shadow-xs" />
              <div className="min-w-0">
                <h1 className="customer-header-name text-lg font-extrabold text-slate-900 truncate">
                  {profile.name || t.guestCustomerLabel}
                </h1>
                {profile.phone && (
                  <p className="customer-header-phone text-xs font-mono tabular-nums text-slate-500 mt-0.5">
                    +91 {profile.phone}
                  </p>
                )}
                {(profile.email || profile.defaultLocality) && (
                  <p className="text-xs text-slate-600 mt-0.5 truncate">
                    {[profile.email, profile.defaultLocality].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setNameInput(profile.name);
                setPhoneInput(profile.phone);
                setEmailInput(profile.email ?? '');
                setLocalityInput(profile.defaultLocality ?? '');
                setEditing((v) => !v);
              }}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 shrink-0 tap-spring"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{t.editProfile}</span>
            </button>
          </div>

          {editing && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!nameInput.trim() || phoneInput.trim().length < 10) return;
                onSaveProfile({
                  ...profile,
                  name: nameInput.trim(),
                  phone: phoneInput.replace(/\D/g, '').slice(-10),
                  email: emailInput.trim(),
                  defaultLocality: localityInput.trim(),
                });
                setEditing(false);
              }}
              className="mt-5 pt-4 border-t border-slate-100 space-y-3"
            >
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.fullNameLabel}
                </label>
                <input
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="మీ పూర్తి పేరు రాయండి (Enter Full Name)"
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.mobileNumberLabel}
                </label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10 అంకెల మొబైల్ నంబర్ (Enter Mobile Number)"
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.emailLabel}
                </label>
                <input
                  type="email"
                  maxLength={160}
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.addressInputLabel}
                </label>
                <input
                  type="text"
                  maxLength={400}
                  value={localityInput}
                  onChange={(e) => setLocalityInput(e.target.value)}
                  placeholder={t.addressInputPlaceholder}
                  className="w-full h-11 px-3 rounded-lg border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditing(false)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-1.5 rounded-lg bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800"
                >
                  {t.saveProfile}
                </button>
              </div>
            </form>
          )}

          <div className="mt-5 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            {loggedInPhone ? (
              <>
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>
                    {t.loggedInAccountLabel}
                    <span className="customer-header-phone font-mono tabular-nums">
                      {' '}· +91 {loggedInPhone}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 whitespace-nowrap tap-spring"
                  >
                    {t.changeNumberBtn}
                  </button>
                  <button
                    type="button"
                    onClick={onLogout}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-rose-200 hover:bg-rose-50 text-xs font-semibold text-rose-700 inline-flex items-center gap-1.5 whitespace-nowrap tap-spring"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{t.logoutBtn}</span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <span className="text-xs text-slate-500">{t.notSignedInLabel}</span>
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="min-h-[42px] px-4 py-1.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shadow-[0_8px_18px_-6px_rgba(37,99,235,0.45)] tap-spring"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>{t.signInWithOtpBtn}</span>
                </button>
              </>
            )}
          </div>
        </section>

        {(onOpenCoinsWallet || onOpenReferrals) && (
          <section className="rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#172554] to-[#1E3A8A] text-white p-5 sm:p-6 shadow-md space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-400/20 border border-amber-300/40 text-amber-300 flex items-center justify-center shrink-0">
                  <Coins className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                    {t.coinsWalletCardTitle}
                  </p>
                  <p className="font-mono text-xl font-black tabular-nums text-white">
                    {loggedInPhone ? `${coinsBalance} Coins` : '20 Free Coins'}
                  </p>
                </div>
              </div>
              {referralCode && (
                <span className="px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 font-mono text-xs font-bold text-sky-200">
                  {referralCode}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {onOpenCoinsWallet && (
                <button
                  type="button"
                  onClick={onOpenCoinsWallet}
                  className="min-h-[42px] px-3 py-2 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5 text-amber-300" />
                  <span>{t.coinsNavLabel}</span>
                </button>
              )}
              {onOpenReferrals && (
                <button
                  type="button"
                  onClick={onOpenReferrals}
                  className="min-h-[42px] px-3 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>{t.coinsInviteFriendsBtn}</span>
                </button>
              )}
            </div>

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
              onOpenLogin={onOpenLogin}
              onOpenReferrals={onOpenReferrals}
              onRefreshDashboard={onRefreshCoins}
              onNotify={onNotify}
            />
          </section>
        )}

        {onSwitchToPartner && (
          <button
            type="button"
            onClick={onSwitchToPartner}
            className="w-full text-left bg-gradient-to-br from-[#064E3B] via-[#065F46] to-[#047857] hover:from-[#047857] hover:to-[#059669] text-white rounded-3xl p-6 shadow-[0_14px_30px_-12px_rgba(5,150,105,0.45)] transition-all flex items-center justify-between gap-4 tap-spring cursor-pointer"
          >
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
                <Bike className="w-5 h-5 text-emerald-200" />
              </div>
              <div>
                <h2 className="text-sm sm:text-base font-bold">{t.partnerPortalTitle}</h2>
                <p className="text-xs text-emerald-100 mt-1 leading-relaxed">
                  {t.partnerPortalSwitcherDesc}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-emerald-200 shrink-0" />
          </button>
        )}

        <button
          type="button"
          onClick={onSwitchToAdmin}
          className="w-full text-left bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#1E293B] hover:from-[#0F172A] hover:to-[#334155] text-white rounded-3xl p-6 shadow-[0_14px_30px_-12px_rgba(15,23,42,0.45)] transition-all flex items-center justify-between gap-4 tap-spring cursor-pointer"
        >
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-blue-300" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-bold">{t.techAdminMode}</h2>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">{t.techAdminDesc}</p>
            </div>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
        </button>
      </div>

      <div className="lg:col-span-7 space-y-5">
        <section
          id="trip-details-section"
          ref={tripDetailsRef}
          className="scroll-mt-24 bento-card p-6 sm:p-7 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-sky-50 border border-sky-200 text-[#0284C7] flex items-center justify-center shrink-0">
                <ReceiptText className="w-4.5 h-4.5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-slate-900">
                  {lang === 'te' ? 'ట్రిప్ డీటెయిల్స్ (Trip Details)' : 'Trip Details'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'te'
                    ? 'మీరు చేసిన ప్రతి బుకింగ్ & పూర్తయిన రైడ్స్ ఇక్కడ ఉంటాయి'
                    : 'Every booking you place & completed rides are stored here'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  {id: 'all', label: lang === 'te' ? 'అన్నీ' : 'All'},
                  {id: 'active', label: lang === 'te' ? 'యాక్టివ్' : 'Active'},
                  {id: 'completed', label: lang === 'te' ? 'పూర్తయినవి' : 'Completed'},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTripFilter(tab.id)}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    tripFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredTrips.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 text-center space-y-1.5">
              <p className="text-sm font-bold text-slate-800">
                {lang === 'te'
                  ? 'ఈ విభాగంలో ట్రిప్ బుకింగ్స్ ఇంకా లేవు'
                  : 'No trip bookings in this view yet'}
              </p>
              <p className="text-xs text-slate-500">
                {lang === 'te'
                  ? 'మీరు బైక్ రైడ్, కొరియర్ లేదా టెక్నీషియన్ బుకింగ్ చేసిన వెంటనే వివరాలు ఇక్కడ ఫీడ్ అవుతాయి.'
                  : 'As soon as you place a bike ride, courier, or technician booking, details appear here.'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredTrips.map((trip) => {
                const displayOrderId =
                  trip.trackingId || `SSP-${trip.orderNumber ?? trip.id ?? '0000'}`;
                const tripKey = trip.docId || trip.bookingId || String(displayOrderId);
                const statusBadge = getTripStatusLabel(trip.status);
                const pickupText = trip.pickup || trip.pickupLocality || trip.address;
                const dropText = trip.drop || trip.dropLocality || '';
                const canTrack =
                  trip.type === 'courier' &&
                  isActiveTrip(trip.status) &&
                  (trip.status === 'accepted' ||
                    trip.status === 'picked_up' ||
                    trip.status === 'out_for_delivery') &&
                  Boolean(onTrackBooking);
                const canRate =
                  isCompletedTrip(trip.status) &&
                  !trip.rating &&
                  Boolean(trip.docId) &&
                  Boolean(onRateBooking);

                return (
                  <article key={tripKey} className="py-3.5 first:pt-0 last:pb-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 truncate">
                          {lang === 'te' ? trip.serviceTe : trip.serviceEn}
                        </p>
                        <p className="text-[11px] font-mono tabular-nums text-slate-500">
                          #{displayOrderId} · {trip.createdAtLabel}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900">
                          ₹{trip.estimatedAmount}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${statusBadge.cls}`}
                        >
                          {statusBadge.text}
                        </span>
                      </div>
                    </div>

                    <div className="text-xs text-slate-700 space-y-1">
                      {pickupText && (
                        <p className="truncate">
                          <strong className="text-slate-900">
                            {lang === 'te' ? 'పికప్ / అడ్రస్' : 'Pickup / Address'}:
                          </strong>{' '}
                          {pickupText}
                        </p>
                      )}
                      {dropText && (
                        <p className="truncate">
                          <strong className="text-slate-900">
                            {lang === 'te' ? 'డ్రాప్ / వివరాలు' : 'Drop / Details'}:
                          </strong>{' '}
                          {dropText}
                        </p>
                      )}
                      {trip.notes && !dropText && (
                        <p className="truncate text-slate-600">
                          <strong className="text-slate-800">
                            {lang === 'te' ? 'వివరాలు' : 'Details'}:
                          </strong>{' '}
                          {trip.notes}
                        </p>
                      )}
                      {trip.status === 'cancelled' &&
                        (trip.cancellationReason || trip.cancelledBy) && (
                          <p className="text-[11px] font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-2.5 py-1 rounded-lg">
                            {lang === 'te' ? 'క్యాన్సల్' : 'Cancelled'} (
                            {trip.cancelledBy === 'rider'
                              ? lang === 'te'
                                ? 'రైడర్'
                                : 'Rider'
                              : trip.cancelledBy === 'admin'
                                ? lang === 'te'
                                  ? 'అడ్మిన్'
                                  : 'Admin'
                                : lang === 'te'
                                  ? 'కస్టమర్'
                                  : 'Customer'}
                            )
                            {trip.cancellationReason ? `: ${trip.cancellationReason}` : ''}
                          </p>
                        )}
                    </div>

                    {(trip.acceptedByName ||
                      trip.acceptedByPhone ||
                      (trip.pickupOtp &&
                        isActiveTrip(trip.status) &&
                        trip.status !== 'picked_up' &&
                        trip.status !== 'out_for_delivery') ||
                      canTrack ||
                      canRate) && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <div className="flex flex-wrap items-center gap-2 text-[11px]">
                          {trip.acceptedByName && (
                            <span className="inline-flex items-center gap-1 font-semibold text-slate-700">
                              <Bike className="w-3.5 h-3.5 text-[#0284C7] shrink-0" />
                              <span>
                                {trip.acceptedByName}
                                {trip.acceptedByBikeNumber &&
                                trip.acceptedByBikeNumber.toUpperCase() !== 'N/A' &&
                                trip.acceptedByBikeNumber.toUpperCase() !== 'NA'
                                  ? ` · ${trip.acceptedByBikeNumber}`
                                  : ''}
                              </span>
                            </span>
                          )}
                          {trip.pickupOtp &&
                            isActiveTrip(trip.status) &&
                            trip.status !== 'picked_up' &&
                            trip.status !== 'out_for_delivery' && (
                              <span className="inline-flex items-center gap-1 font-mono font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                                <KeyRound className="w-3 h-3 text-amber-700 shrink-0" />
                                <span>OTP: {trip.pickupOtp}</span>
                              </span>
                            )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {trip.acceptedByPhone && isActiveTrip(trip.status) && (
                            <a
                              href={`tel:${trip.acceptedByPhone}`}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{lang === 'te' ? 'కాల్' : 'Call'}</span>
                            </a>
                          )}
                          {canTrack && onTrackBooking && (
                            <button
                              type="button"
                              onClick={() => onTrackBooking(trip)}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Navigation className="w-3 h-3" />
                              <span>{t.trackingLiveTrackBtn}</span>
                            </button>
                          )}
                          {canRate && onRateBooking && (
                            <button
                              type="button"
                              onClick={() => onRateBooking(trip)}
                              className="min-h-[34px] px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Star className="w-3 h-3 fill-white" />
                              <span>{t.rateServiceBtn}</span>
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {onOpenMyBookings && safeTrips.length > 0 && (
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
              <span className="text-slate-500 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {lang === 'te'
                    ? `మొత్తం ${safeTrips.length} ట్రిప్స్ నమోదయ్యాయి`
                    : `${safeTrips.length} total booking(s) recorded`}
                </span>
              </span>
              <button
                type="button"
                onClick={onOpenMyBookings}
                className="font-bold text-[#0284C7] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{lang === 'te' ? 'ఆర్డర్స్ పేజీ చూడండి' : 'Open Orders Page'}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </section>

        <section className="bento-card p-6 sm:p-7">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#2563EB]" />
              <h2 className="text-base font-extrabold text-slate-900">{t.savedAddresses}</h2>
            </div>
            <button
              type="button"
              onClick={() => setAddingAddr((v) => !v)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-xs font-bold text-slate-800 hover:text-[#2563EB] inline-flex items-center gap-1.5 transition-colors tap-spring"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addAddress}</span>
            </button>
          </div>

          {addingAddr && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (addrLabel.trim() && addrDetails.trim()) {
                  onAddAddress({
                    label: addrLabel.trim(),
                    locality: addrLocality,
                    fullAddress: addrDetails.trim(),
                  });
                  setAddrLabel('');
                  setAddrDetails('');
                  setAddingAddr(false);
                }
              }}
              className="mb-4 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.addressLabelInput}
                  </label>
                  <input
                    type="text"
                    required
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    placeholder={lang === 'te' ? 'ఇల్లు / ఆఫీస్' : 'Home / Shop'}
                    className="w-full h-11 px-3 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.localityInput}
                  </label>
                  <select
                    value={addrLocality}
                    onChange={(e) => setAddrLocality(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  >
                    {HYDERABAD_LOCALITIES.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.fullAddressInput}
                </label>
                <input
                  type="text"
                  required
                  value={addrDetails}
                  onChange={(e) => setAddrDetails(e.target.value)}
                  placeholder={t.fullAddressInput}
                  className="w-full h-11 px-3 rounded-lg bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-600"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAddingAddr(false)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-600"
                >
                  {t.cancelBtn}
                </button>
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-1.5 rounded-lg bg-indigo-700 text-white text-xs font-semibold hover:bg-indigo-800"
                >
                  {t.saveAddressBtn}
                </button>
              </div>
            </form>
          )}

          <div className="divide-y divide-slate-100">
            {(Array.isArray(savedAddresses) ? savedAddresses : [])
              .filter((addr) => Boolean(addr && typeof addr === 'object' && addr.id))
              .map((addr) => (
              <div
                key={addr.id}
                className="py-3.5 first:pt-0 last:pb-0 flex items-start justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                    <span>{addr.label}</span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-indigo-700">{addr.locality}</span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">{addr.fullAddress}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onRemoveAddress(addr.id)}
                  aria-label={t.removeBtn}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="bento-card overflow-hidden">
          <button
            type="button"
            onClick={() => setHelpOpen((v) => !v)}
            className="w-full p-6 flex items-center justify-between gap-4 text-left hover:bg-slate-50/80 transition-colors"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-blue-50 text-[#2563EB] flex items-center justify-center shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">{t.supportHelp}</h2>
                <p className="text-xs text-slate-500 mt-0.5">{t.supportDesc}</p>
              </div>
            </div>
            <ChevronDown
              className={`w-5 h-5 text-slate-400 transition-transform ${helpOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {helpOpen && (
            <div className="px-6 pb-6 pt-1 border-t border-slate-100 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <p className="text-xs text-slate-500">{t.helplineLabel}</p>
                  <p className="font-mono text-sm font-bold tabular-nums text-slate-900 mt-0.5">
                    {CARE_PHONE}
                  </p>
                </div>
                <a
                  href={`tel:${CARE_PHONE}`}
                  className="min-h-[42px] px-4 py-2 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 tap-spring"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>{t.callBtn}</span>
                </a>
              </div>
              <div className="space-y-3">
                <div>
                  <h3 className="text-xs font-bold text-slate-900">{t.faq1Q}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.faq1A}</p>
                </div>
                <div className="pt-3 border-t border-slate-100">
                  <h3 className="text-xs font-bold text-slate-900">{t.faq2Q}</h3>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{t.faq2A}</p>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
