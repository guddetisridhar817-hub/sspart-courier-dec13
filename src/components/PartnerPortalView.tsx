import {useEffect, useMemo, useState, type FormEvent} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BellRing,
  Bike,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  Clock,
  Eye,
  EyeOff,
  IndianRupee,
  KeyRound,
  LocateFixed,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';
import {
  buildDirectionsUrl,
  CARE_PHONE,
  haversineKm,
  HYDERABAD_LOCALITIES,
  resolveLocalityCoord,
} from '../constants';
import {translations} from '../i18n';
import type {Booking, Coord, CourierDispatch, Lang, PartnerProfile} from '../types';
import {playSoundEffect, startPartnerRingtone, stopPartnerRingtone} from '../utils/audio';
import {BrandLogo} from './BrandLogo';
import {PartnerRouteMap} from './PartnerRouteMap';

interface PartnerPortalViewProps {
  lang: Lang;
  partnerProfile: PartnerProfile | null;
  isPartnerLoggedIn: boolean;
  riderCoords: Coord | null;
  riderGpsStatus: 'idle' | 'acquiring' | 'active' | 'denied' | 'unsupported';
  availableDispatches: CourierDispatch[];
  myDispatches: CourierDispatch[];
  acceptedBookings: Booking[];
  bookingsListenerError?: string | null;
  isSubmittingPartner: boolean;
  claimingDispatchId: string | null;
  onSelectManualAreaCoords: (area: string) => void;
  onRegisterPartner: (payload: {
    name: string;
    phone: string;
    area: string;
    bikeNumber: string;
    password: string;
  }) => Promise<{ok: boolean; partner?: PartnerProfile; error?: string}>;
  onLoginPartner: (
    identifier: string,
    password: string
  ) => Promise<{ok: boolean; partner?: PartnerProfile; error?: string}>;
  onPartnerLogout: () => void;
  onAcceptDispatch: (dispatch: CourierDispatch) => Promise<boolean>;
  onPickupDispatch?: (dispatch: CourierDispatch) => Promise<void>;
  onCompleteDispatch: (dispatch: CourierDispatch) => Promise<void>;
  onBackToCustomer?: () => void;
}

export function PartnerPortalView({
  lang,
  partnerProfile,
  isPartnerLoggedIn,
  riderCoords,
  riderGpsStatus,
  availableDispatches,
  myDispatches,
  acceptedBookings,
  bookingsListenerError,
  isSubmittingPartner,
  claimingDispatchId,
  onSelectManualAreaCoords,
  onRegisterPartner,
  onLoginPartner,
  onPartnerLogout,
  onAcceptDispatch,
  onPickupDispatch,
  onCompleteDispatch,
  onBackToCustomer,
}: PartnerPortalViewProps) {
  const t = translations[lang];
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [workTab, setWorkTab] = useState<'mine' | 'available'>('available');
  const [bookingFilter, setBookingFilter] = useState<'all' | 'accepted' | 'completed'>('all');
  const [showPendingInfo, setShowPendingInfo] = useState(false);

  const [loginIdOrPhone, setLoginIdOrPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regArea, setRegArea] = useState('');
  const [regBike, setRegBike] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);

  const [authError, setAuthError] = useState('');
  const [newlyRegisteredPartner, setNewlyRegisteredPartner] = useState<PartnerProfile | null>(null);
  const [declinedBookingIds, setDeclinedBookingIds] = useState<string[]>([]);
  const [manualArea, setManualArea] = useState('');
  const [highlightedBookingId, setHighlightedBookingId] = useState<string | null>(null);

  const isAssignedActive = (status: CourierDispatch['status']) =>
    status === 'accepted' || status === 'picked_up';
  const isDeliveredDone = (status: CourierDispatch['status']) =>
    status === 'delivered' || status === 'completed';

  const activeAcceptedDispatches = useMemo(
    () => myDispatches.filter((d) => isAssignedActive(d.status)),
    [myDispatches]
  );
  const activeCount = activeAcceptedDispatches.length;
  const completedCount = useMemo(
    () => myDispatches.filter((d) => isDeliveredDone(d.status)).length,
    [myDispatches]
  );
  const totalEarnings = useMemo(
    () =>
      myDispatches.reduce(
        (sum, d) =>
          isAssignedActive(d.status) || isDeliveredDone(d.status)
            ? sum + (d.estimatedAmount || 0)
            : sum,
        0
      ),
    [myDispatches]
  );
  const filteredMyDispatches = useMemo(() => {
    if (bookingFilter === 'all') return myDispatches;
    if (bookingFilter === 'accepted') return myDispatches.filter((d) => isAssignedActive(d.status));
    return myDispatches.filter((d) => isDeliveredDone(d.status));
  }, [myDispatches, bookingFilter]);

  const isApprovedPartner = Boolean(isPartnerLoggedIn && partnerProfile?.status === 'approved');

  const nearbyAvailable = useMemo(() => {
    const mapped = availableDispatches.map((order) => ({
      order,
      awayKm:
        riderCoords && typeof order.pickupLat === 'number' && typeof order.pickupLng === 'number'
          ? haversineKm(riderCoords.lat, riderCoords.lng, order.pickupLat, order.pickupLng)
          : null,
    }));
    mapped.sort((a, b) =>
      a.awayKm !== null && b.awayKm !== null
        ? a.awayKm - b.awayKm
        : (b.order.createdAtMs ?? 0) - (a.order.createdAtMs ?? 0)
    );
    return mapped;
  }, [availableDispatches, riderCoords]);

  const incomingAlertItem = useMemo(
    () =>
      isApprovedPartner
        ? nearbyAvailable.find((item) => !declinedBookingIds.includes(item.order.bookingId)) ?? null
        : null,
    [isApprovedPartner, nearbyAvailable, declinedBookingIds]
  );

  useEffect(() => {
    if (incomingAlertItem) {
      startPartnerRingtone();
    } else {
      stopPartnerRingtone();
    }
  }, [incomingAlertItem?.order.bookingId]);

  useEffect(() => () => stopPartnerRingtone(), []);

  const handleDeclineIncoming = (bookingId: string) => {
    stopPartnerRingtone();
    setDeclinedBookingIds((prev) => (prev.includes(bookingId) ? prev : [...prev, bookingId]));
  };

  const handleAcceptOrder = async (order: CourierDispatch) => {
    stopPartnerRingtone();
    const ok = await onAcceptDispatch(order);
    if (ok) {
      setHighlightedBookingId(order.bookingId);
      setWorkTab('mine');
      setBookingFilter('accepted');
      window.setTimeout(() => {
        document
          .getElementById('partner-active-delivery-panel')
          ?.scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 80);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const name = regName.trim();
    const phone = regPhone.replace(/\D/g, '');
    const area = regArea.trim();
    const bikeNumber = regBike.trim().toUpperCase();
    const password = regPassword;

    if (!name || phone.length !== 10 || !area || bikeNumber.length < 2) {
      setAuthError(t.validationError);
      return;
    }
    if (password.length < 6) {
      setAuthError(t.partnerPasswordMinError);
      return;
    }
    const res = await onRegisterPartner({name, phone, area, bikeNumber, password});
    if (res.ok && res.partner) {
      setNewlyRegisteredPartner(res.partner);
      setRegName('');
      setRegPhone('');
      setRegArea('');
      setRegBike('');
      setRegPassword('');
    } else if (res.error) {
      setAuthError(res.error);
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!loginIdOrPhone.trim() || !loginPassword) {
      setAuthError(t.partnerInvalidCredentialsError);
      return;
    }
    const res = await onLoginPartner(loginIdOrPhone, loginPassword);
    if (res.ok) {
      playSoundEffect('login');
      setLoginIdOrPhone('');
      setLoginPassword('');
    } else {
      setAuthError(res.error || t.partnerInvalidCredentialsError);
    }
  };

  const buildNewIdWhatsappUrl = (partner: PartnerProfile) => {
    const msg = `🛵 *S Spot Courier - కొత్త డెలివరీ పార్టనర్ ID*\n🆔 ID: ${partner.partnerId}\n👤 పేరు: ${partner.name}\n📞 ఫోన్: ${partner.phone}\n📍 ప్రాంతం: ${partner.area}\n🏍️ బైక్: ${partner.bikeNumber}`;
    return `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(msg)}`;
  };

  const buildOrderAcceptWhatsappUrl = (order: CourierDispatch, partner: PartnerProfile) => {
    const msg = `✅ *డెలివరీ ఆర్డర్ యాక్సెప్ట్ చేయబడింది!*\n📦 ఆర్డర్ ID: #ORD-${order.orderNumber}\n🛵 రైడర్: ${partner.name} (${partner.partnerId})\n📞 ఫోన్: ${partner.phone}\n📍 రూట్: ${order.pickupLocality} ➔ ${order.dropLocality}\n💰 ఛార్జ్: ₹${order.estimatedAmount}`;
    return `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(msg)}`;
  };

  const hasSession = Boolean(partnerProfile && isPartnerLoggedIn);

  const renderDispatchCard = (dispatch: CourierDispatch, prefix: string) => {
    if (!partnerProfile) return null;
    const matchedBooking = acceptedBookings.find(
      (b) => b.docId === dispatch.bookingId || b.orderNumber === dispatch.orderNumber
    );
    const pickupLabel = matchedBooking?.pickupLocality || dispatch.pickupLocality || dispatch.pickup || '';
    const dropLabel = matchedBooking?.dropLocality || dispatch.dropLocality || dispatch.drop || '';
    const itemNotes = matchedBooking?.notes || dispatch.itemSummary || dispatch.courierMode;
    const customerNameDisplay = matchedBooking?.customer || dispatch.customerName || 'Customer';
    const customerPhoneDisplay = matchedBooking?.phone || dispatch.customerPhone || '';
    const isHighlighted = highlightedBookingId === dispatch.bookingId;

    const pickupLat =
      typeof matchedBooking?.pickupLat === 'number'
        ? matchedBooking.pickupLat
        : typeof dispatch.pickupLat === 'number'
          ? dispatch.pickupLat
          : resolveLocalityCoord(pickupLabel).lat;
    const pickupLng =
      typeof matchedBooking?.pickupLng === 'number'
        ? matchedBooking.pickupLng
        : typeof dispatch.pickupLng === 'number'
          ? dispatch.pickupLng
          : resolveLocalityCoord(pickupLabel).lng;
    const dropLat =
      typeof matchedBooking?.dropLat === 'number'
        ? matchedBooking.dropLat
        : typeof dispatch.dropLat === 'number'
          ? dispatch.dropLat
          : resolveLocalityCoord(dropLabel).lat;
    const dropLng =
      typeof matchedBooking?.dropLng === 'number'
        ? matchedBooking.dropLng
        : typeof dispatch.dropLng === 'number'
          ? dispatch.dropLng
          : resolveLocalityCoord(dropLabel).lng;

    const pickupCoord: Coord = {lat: pickupLat, lng: pickupLng};
    const dropCoord: Coord = {lat: dropLat, lng: dropLng};
    const fullRouteUrl = riderCoords
      ? buildDirectionsUrl(riderCoords, dropCoord, [pickupCoord])
      : buildDirectionsUrl(pickupCoord, dropCoord);
    const pickupNavUrl = buildDirectionsUrl(riderCoords ?? undefined, pickupCoord);

    return (
      <article
        key={`${prefix}-${dispatch.bookingId}`}
        className={`bento-card bento-card-interactive p-5 sm:p-6 flex flex-col justify-between gap-4 ${
          isHighlighted
            ? 'border-emerald-500 ring-2 ring-emerald-200'
            : isAssignedActive(dispatch.status)
              ? 'border-emerald-300'
              : ''
        }`}
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900">
                #{dispatch.trackingId || `SSP-${dispatch.orderNumber}`}
              </span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-slate-600">
                {dispatch.distanceKm} km
              </span>
              {dispatch.status === 'accepted' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'te' ? 'యాక్టివ్ డెలివరీ' : 'Active Delivery'}</span>
                </span>
              )}
              {dispatch.status === 'picked_up' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700">
                  <Bike className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'te' ? 'పికప్ అయింది (On Way)' : 'Picked Up'}</span>
                </span>
              )}
            </div>
            <span className="font-mono text-base font-extrabold tabular-nums text-emerald-700">
              ₹{dispatch.estimatedAmount}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-2.5 text-xs">
            <div className="flex items-center gap-1.5 font-extrabold text-emerald-950">
              <User className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{t.partnerCustomerDetailsHeading}</span>
            </div>

            {matchedBooking || dispatch.customerName || dispatch.customerPhone ? (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg p-2.5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-slate-500">
                      {lang === 'te' ? 'కస్టమర్ / పంపినవారి పేరు' : 'Sender / Receiver Name'}
                    </p>
                    <p className="text-sm font-bold text-slate-900 truncate">
                      {customerNameDisplay}
                    </p>
                    {customerPhoneDisplay && (
                      <p className="font-mono text-xs font-semibold text-slate-700 mt-0.5">
                        {t.partnerSenderReceiverPhoneLabel}: {customerPhoneDisplay}
                      </p>
                    )}
                  </div>
                  {customerPhoneDisplay && (
                    <a
                      href={`tel:${customerPhoneDisplay}`}
                      className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>{t.partnerCallCustomerBtn}</span>
                    </a>
                  )}
                </div>

                <div className="space-y-2 text-slate-800">
                  <p className="flex items-start gap-2">
                    <CircleDot className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                    <span>
                      <strong>{t.partnerPickupLabel}:</strong> {pickupLabel}
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                    <span>
                      <strong>{t.partnerDropLabel}:</strong> {dropLabel}
                    </span>
                  </p>
                  {matchedBooking?.address && (
                    <p className="flex items-start gap-2 text-slate-600">
                      <Navigation className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                      <span>
                        <strong>{t.partnerFullAddressLabel}:</strong> {matchedBooking.address}
                      </span>
                    </p>
                  )}
                  {itemNotes && (
                    <p className="flex items-start gap-2 text-slate-700">
                      <Package className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                      <span>
                        <strong>{t.partnerItemLabel}:</strong> {itemNotes}
                      </span>
                    </p>
                  )}
                </div>

                {isAssignedActive(dispatch.status) && (
                  <p className="flex items-center gap-1.5 text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 font-semibold">
                    <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>{t.partnerPickupOtpAskLabel}</span>
                  </p>
                )}
              </div>
            ) : (
              <div className="space-y-2 text-slate-800">
                <p className="flex items-start gap-2">
                  <CircleDot className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                  <span>
                    <strong>{t.partnerPickupLabel}:</strong> {pickupLabel}
                  </span>
                </p>
                <p className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                  <span>
                    <strong>{t.partnerDropLabel}:</strong> {dropLabel}
                  </span>
                </p>
                <p className="text-[11px] font-medium text-emerald-800">
                  {t.partnerLoadingCustomerDetails}
                </p>
              </div>
            )}
          </div>

          {isAssignedActive(dispatch.status) && (
            <PartnerRouteMap
              pickupCoord={pickupCoord}
              dropCoord={dropCoord}
              pickupLabel={pickupLabel}
              dropLabel={dropLabel}
              riderCoord={riderCoords}
              lang={lang}
              mapKey={String(dispatch.orderNumber)}
            />
          )}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <p className="text-xs font-bold text-emerald-700">
            {isDeliveredDone(dispatch.status)
              ? t.partnerCompletedBadge
              : dispatch.status === 'picked_up'
                ? lang === 'te'
                  ? '🛵 పార్సల్ పికప్ అయింది · డ్రాప్ లొకేషన్‌కు వెళ్తోంది'
                  : '🛵 Parcel Picked Up · En route to drop'
                : t.partnerAcceptedBadge}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {dispatch.status === 'accepted' && onPickupDispatch && (
              <button
                type="button"
                disabled={claimingDispatchId === dispatch.bookingId}
                onClick={() => void onPickupDispatch(dispatch)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-400 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                {lang === 'te' ? 'పికప్ అయింది (Picked Up)' : 'Mark Picked Up'}
              </button>
            )}
            {isAssignedActive(dispatch.status) && (
              <button
                type="button"
                disabled={claimingDispatchId === dispatch.bookingId}
                onClick={() => void onCompleteDispatch(dispatch)}
                className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.partnerMarkDeliveredBtn}
              </button>
            )}
            <a
              href={fullRouteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{t.partnerOpenMapsNavBtn}</span>
            </a>
            <a
              href={pickupNavUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1D6FB8] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>{lang === 'te' ? 'పికప్ మ్యాప్' : 'Pickup Maps'}</span>
            </a>
            <a
              href={buildOrderAcceptWhatsappUrl(dispatch, partnerProfile)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{t.partnerSendWhatsappConfirmBtn}</span>
            </a>
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#172554] to-[#1D4ED8] text-white p-5 sm:p-7 shadow-[0_20px_48px_-18px_rgba(15,23,42,0.55)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <BrandLogo className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-white/90 shadow-lg" />
          <div className="min-w-0">
            <p className="text-xs font-bold text-sky-300 truncate">
              S Spot Courier · sspartcourier.online
            </p>
            <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
              {t.partnerPortalTitle}
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/90 mt-0.5">{t.partnerPortalSub}</p>
          </div>
        </div>

        {onBackToCustomer && (
          <button
            type="button"
            onClick={onBackToCustomer}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-white/12 hover:bg-white/22 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start sm:self-auto transition-colors whitespace-nowrap shrink-0 cursor-pointer tap-spring"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backToCustomer}</span>
          </button>
        )}
      </section>

      {hasSession && partnerProfile ? (
        <div className="space-y-6">
          <div className="bento-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200/80 text-[#1D6FB8] flex items-center justify-center">
                  <ShieldCheck className="w-6 h-6" strokeWidth={2.1} />
                </div>
                <BrandLogo className="w-5 h-5 ring-2 ring-white absolute -bottom-1 -right-1 shadow-xs" />
              </div>

              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {t.partnerWelcomePrefix} {partnerProfile.name}!
                </h2>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600 mt-1">
                  <span className="font-mono font-bold text-[#1D6FB8] tabular-nums">
                    {partnerProfile.partnerId}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                    <Bike className="w-3.5 h-3.5 text-slate-500" />
                    <span>{partnerProfile.bikeNumber}</span>
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#EA580C]" />
                    <span>{partnerProfile.area}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2.5 text-xs font-semibold">
                  <span
                    className={`inline-flex items-center gap-1.5 ${
                      partnerProfile.status === 'approved'
                        ? 'text-emerald-700'
                        : partnerProfile.status === 'rejected'
                          ? 'text-rose-700'
                          : 'text-amber-700'
                    }`}
                  >
                    {partnerProfile.status === 'approved' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{t.partnerApprovedBadge}</span>
                      </>
                    ) : partnerProfile.status === 'rejected' ? (
                      <>
                        <XCircle className="w-4 h-4 shrink-0" />
                        <span>{t.partnerStatusRejected}</span>
                      </>
                    ) : (
                      <>
                        <Clock className="w-4 h-4 shrink-0" />
                        <span>{t.partnerStatusPending}</span>
                      </>
                    )}
                  </span>

                  {partnerProfile.status === 'approved' && (
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        riderCoords ? 'text-[#1D6FB8]' : 'text-slate-500'
                      }`}
                    >
                      <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {riderCoords ? t.partnerGpsLiveBadge : t.partnerGpsSearchingBadge}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                stopPartnerRingtone();
                playSoundEffect('logout');
                setNewlyRegisteredPartner(null);
                setShowPendingInfo(false);
                onPartnerLogout();
              }}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap shrink-0 cursor-pointer tap-spring shadow-xs"
            >
              <LogOut className="w-4 h-4" />
              <span>{t.partnerDutyOffLogoutBtn}</span>
            </button>
          </div>

          {partnerProfile.status === 'approved' && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="dashboard-stat-card p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-500">
                  {lang === 'te' ? 'సమీప ఆర్డర్లు' : 'Nearby Orders'}
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-[#2563EB] mt-1">
                  {nearbyAvailable.length}
                </p>
              </div>
              <div className="dashboard-stat-card p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-500">
                  {lang === 'te' ? 'యాక్టివ్ డెలివరీలు' : 'Active Assigned'}
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-amber-600 mt-1">
                  {activeCount}
                </p>
              </div>
              <div className="dashboard-stat-card p-4 sm:p-5">
                <p className="text-xs font-medium text-slate-500">
                  {lang === 'te' ? 'పూర్తయినవి' : 'Completed'}
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-emerald-700 mt-1">
                  {completedCount}
                </p>
              </div>
              <div className="rounded-2xl bg-[#0F172A] text-white p-4 sm:p-5 shadow-xs">
                <p className="text-xs font-medium text-slate-300 flex items-center gap-1">
                  <IndianRupee className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{lang === 'te' ? 'మొత్తం ఆదాయం' : 'Total Earnings'}</span>
                </p>
                <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-white mt-1">
                  ₹{totalEarnings}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                if (partnerProfile.status === 'approved') {
                  setWorkTab('mine');
                  window.setTimeout(() => {
                    document
                      .getElementById('partner-my-bookings-panel')
                      ?.scrollIntoView({behavior: 'smooth', block: 'start'});
                  }, 50);
                } else {
                  setShowPendingInfo((prev) => !prev);
                }
              }}
              className="group w-full sm:w-auto sm:min-w-[340px] text-left bento-card bento-card-interactive bg-gradient-to-r from-blue-50/80 via-white to-emerald-50/70 hover:border-[#2563EB] p-4 sm:p-5 flex items-center justify-between gap-4 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-[#2563EB] text-white flex items-center justify-center shrink-0 shadow-xs">
                  <ClipboardList className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-extrabold text-slate-900 leading-tight">My Bookings</p>
                  <p className="text-xs font-medium font-mono tabular-nums text-slate-600 mt-0.5 truncate">
                    {lang === 'te'
                      ? `అసైన్ అయినవి: ${activeCount} · పూర్తయినవి: ${completedCount}`
                      : `Assigned: ${activeCount} · Completed: ${completedCount}`}
                  </p>
                </div>
              </div>
              <ArrowRight
                className="w-4 h-4 text-[#2563EB] shrink-0 transition-transform duration-150 group-hover:translate-x-1"
                aria-hidden="true"
              />
            </button>

            {showPendingInfo && partnerProfile.status !== 'approved' && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-950">
                {lang === 'te'
                  ? 'మీ అకౌంట్ అప్రూవల్ పూర్తయిన తర్వాత మీకు అసైన్ అయిన మరియు పూర్తయిన డెలివరీలు ఇక్కడ కనిపిస్తాయి.'
                  : 'Your assigned and completed deliveries will appear here once your partner account is approved.'}
              </div>
            )}
          </div>

          {partnerProfile.status === 'approved' &&
            (riderGpsStatus === 'denied' || riderGpsStatus === 'unsupported' || !riderCoords) && (
              <div className="p-3.5 rounded-2xl bg-blue-50/70 border border-blue-200 flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-semibold text-blue-950 flex items-center gap-1.5">
                  <LocateFixed className="w-4 h-4 text-[#1D6FB8]" />
                  {t.partnerGpsManualFallbackTitle}
                </span>
                <div className="flex items-center gap-2">
                  <select
                    value={manualArea || partnerProfile.area}
                    onChange={(e) => {
                      const area = e.target.value;
                      setManualArea(area);
                      if (area) onSelectManualAreaCoords(area);
                    }}
                    className="h-9 px-3 rounded-lg bg-white border border-blue-200 text-xs font-medium text-slate-800"
                  >
                    <option value="">{t.partnerGpsManualSelectLabel}</option>
                    {HYDERABAD_LOCALITIES.map((loc) => (
                      <option key={loc} value={loc}>
                        {loc}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

          {newlyRegisteredPartner && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-emerald-950">
                    {t.partnerRegisteredToast}{' '}
                    <span className="font-mono">{newlyRegisteredPartner.partnerId}</span>
                  </p>
                </div>
              </div>
              <a
                href={buildNewIdWhatsappUrl(newlyRegisteredPartner)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.partnerSendNewIdWhatsappBtn}</span>
              </a>
            </div>
          )}

          {partnerProfile.status === 'pending' ? (
            <div className="bg-amber-50 border border-amber-300 rounded-2xl p-6 sm:p-7 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-amber-950">
                    {t.partnerPendingApprovalTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-900 mt-1 leading-relaxed">
                    {t.partnerPendingApprovalDesc}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={buildNewIdWhatsappUrl(partnerProfile)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>{t.partnerSendNewIdWhatsappBtn}</span>
                </a>
                <a
                  href={`tel:${CARE_PHONE}`}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-white border border-amber-300 hover:bg-amber-100 text-amber-950 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Phone className="w-4 h-4" />
                  <span>
                    {t.careCallLabel}: {CARE_PHONE}
                  </span>
                </a>
              </div>
            </div>
          ) : partnerProfile.status === 'rejected' ? (
            <div className="bg-rose-50 border border-rose-300 rounded-2xl p-6 sm:p-7 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-xl bg-white border border-rose-200 text-rose-700 flex items-center justify-center shrink-0">
                  <XCircle className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-rose-950">{t.partnerRejectedTitle}</h3>
                  <p className="text-xs sm:text-sm text-rose-900 mt-1 leading-relaxed">
                    {t.partnerRejectedDesc}
                  </p>
                </div>
              </div>
              <a
                href={`tel:${CARE_PHONE}`}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Phone className="w-4 h-4" />
                <span>
                  {t.careCallLabel}: {CARE_PHONE}
                </span>
              </a>
            </div>
          ) : (
            <>
              {activeAcceptedDispatches.length > 0 && (
                <section
                  id="partner-active-delivery-panel"
                  aria-label={
                    lang === 'te'
                      ? 'ప్రస్తుత యాక్టివ్ డెలివరీ ఆర్డర్'
                      : 'Active Accepted Parcel Delivery'
                  }
                  className="space-y-4 rounded-3xl bg-emerald-50/75 border-2 border-emerald-400 p-4 sm:p-6 scroll-mt-20"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                        <Navigation className="w-4 h-4" strokeWidth={2.2} />
                      </div>
                      <h3 className="text-sm sm:text-base font-extrabold text-emerald-950">
                        {lang === 'te'
                          ? `యాక్టివ్ డెలివరీ పార్సల్ (${activeAcceptedDispatches.length})`
                          : `Active Accepted Delivery (${activeAcceptedDispatches.length})`}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-emerald-800">
                      {lang === 'te'
                        ? 'డెలివరీ పూర్తయ్యే వరకు ఇక్కడ కనిపిస్తుంది'
                        : 'Visible until marked delivered'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {activeAcceptedDispatches.map((order) => renderDispatchCard(order, 'pinned'))}
                  </div>
                </section>
              )}

              <div className="inline-flex items-center gap-1 p-1.5 bg-white border border-slate-200/90 rounded-2xl shadow-xs overflow-x-auto max-w-full">
                <button
                  type="button"
                  onClick={() => setWorkTab('available')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer tap-spring ${
                    workTab === 'available'
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  {t.partnerAvailableOrdersTitle} ({nearbyAvailable.length})
                </button>
                <button
                  type="button"
                  onClick={() => setWorkTab('mine')}
                  className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer tap-spring ${
                    workTab === 'mine'
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
                  }`}
                >
                  My Bookings ({myDispatches.length})
                </button>
              </div>

              {bookingsListenerError && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-start gap-2"
                >
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{bookingsListenerError}</span>
                </div>
              )}

              {workTab === 'available' ? (
                nearbyAvailable.length === 0 ? (
                  <div className="bento-card border-dashed p-10 text-center text-sm text-slate-500">
                    {t.partnerNoAvailableOrders}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
                    {nearbyAvailable.map(({order, awayKm}) => (
                      <article
                        key={order.docId || order.bookingId}
                        className="bento-card bento-card-interactive p-5 sm:p-6 flex flex-col justify-between gap-4"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-3.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900">
                                #{order.trackingId || `SSP-${order.orderNumber}`}
                              </span>
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold">
                                <Clock className="w-3 h-3" />
                                <span>{t.statusPending}</span>
                              </span>
                              <span className="font-mono text-xs font-semibold tabular-nums text-slate-600">
                                {order.distanceKm} km
                              </span>
                              {awayKm !== null && (
                                <span className="text-xs font-bold text-[#1D6FB8]">
                                  · {awayKm} {t.partnerKmAwayLabel}
                                </span>
                              )}
                            </div>
                            <span className="font-mono text-base font-extrabold tabular-nums text-emerald-700">
                              ₹{order.estimatedAmount}
                            </span>
                          </div>

                          <div className="space-y-2 text-xs sm:text-sm text-slate-700">
                            {(order.customerName || order.customerPhone) && (
                              <p className="flex items-center gap-2 text-slate-800 font-semibold">
                                <User className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                                <span className="truncate">
                                  {order.customerName || 'Customer'}
                                  {order.customerPhone ? ` · ${order.customerPhone}` : ''}
                                </span>
                              </p>
                            )}
                            <p className="flex items-start gap-2">
                              <CircleDot
                                className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                                strokeWidth={2.3}
                              />
                              <span>
                                <strong>{t.partnerPickupLabel}:</strong> {order.pickupLocality}
                              </span>
                            </p>
                            <p className="flex items-start gap-2">
                              <MapPin
                                className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                                strokeWidth={2.3}
                              />
                              <span>
                                <strong>{t.partnerDropLabel}:</strong> {order.dropLocality}
                              </span>
                            </p>
                            <p className="flex items-start gap-2">
                              <Package className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                              <span>
                                <strong>{t.partnerItemLabel}:</strong>{' '}
                                {order.itemSummary || order.courierMode}
                              </span>
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={
                            claimingDispatchId === order.docId ||
                            claimingDispatchId === order.bookingId
                          }
                          onClick={() => void handleAcceptOrder(order)}
                          className="w-full min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-xs sm:text-sm font-bold shadow-[0_8px_20px_-6px_rgba(5,150,105,0.45)] transition-colors cursor-pointer tap-spring"
                        >
                          {claimingDispatchId === order.docId ||
                          claimingDispatchId === order.bookingId
                            ? t.partnerAcceptingLabel
                            : t.partnerAcceptBtn}
                        </button>
                      </article>
                    ))}
                  </div>
                )
              ) : (
                <div id="partner-my-bookings-panel" className="space-y-4 scroll-mt-20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      {lang === 'te'
                        ? 'నా బుకింగ్స్ (అసైన్ అయినవి & పూర్తయినవి)'
                        : 'My Bookings (Assigned & Completed)'}
                    </h3>
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                      <button
                        type="button"
                        onClick={() => setBookingFilter('all')}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          bookingFilter === 'all'
                            ? 'bg-white text-slate-900 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lang === 'te' ? 'అన్నీ' : 'All'} ({myDispatches.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingFilter('accepted')}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          bookingFilter === 'accepted'
                            ? 'bg-white text-[#1D6FB8] shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lang === 'te' ? 'అసైన్ అయినవి' : 'Assigned'} ({activeCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingFilter('completed')}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                          bookingFilter === 'completed'
                            ? 'bg-white text-emerald-700 shadow-2xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {lang === 'te' ? 'పూర్తయినవి' : 'Completed'} ({completedCount})
                      </button>
                    </div>
                  </div>

                  {filteredMyDispatches.length === 0 ? (
                    <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-8 text-center text-sm text-slate-500">
                      {t.partnerNoAcceptedOrders}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {filteredMyDispatches.map((order) => renderDispatchCard(order, 'list'))}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="max-w-lg mx-auto bento-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-center gap-3.5 pb-1">
            <BrandLogo className="w-14 h-14 ring-1 ring-slate-200 shadow-xs" />
            <div className="text-left">
              <p className="text-base font-extrabold text-slate-900 leading-tight">
                <span className="text-[#1D6FB8]">S Spot</span>{' '}
                <span className="text-[#EA580C]">Courier</span>
              </p>
              <p className="text-xs font-bold text-[#1D6FB8]">sspartcourier.online</p>
            </div>
          </div>

          <div className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200/80 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                setAuthTab('login');
                setAuthError('');
              }}
              className={`min-h-[40px] py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer tap-spring ${
                authTab === 'login'
                  ? 'bg-white text-[#1D6FB8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.partnerLoginTab}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthTab('register');
                setAuthError('');
              }}
              className={`min-h-[40px] py-2 text-xs sm:text-sm font-bold rounded-xl transition-all cursor-pointer tap-spring ${
                authTab === 'register'
                  ? 'bg-white text-[#1D6FB8] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.partnerRegisterTab}
            </button>
          </div>

          {authError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}

          {authTab === 'login' ? (
            <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                <span>{t.partnerLoginSubNote}</span>
              </p>

              <div>
                <label
                  htmlFor="partner-login-id"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t.partnerIdOrPhoneLabel}
                </label>
                <input
                  id="partner-login-id"
                  type="text"
                  required
                  value={loginIdOrPhone}
                  onChange={(e) => {
                    setLoginIdOrPhone(e.target.value);
                    if (authError) setAuthError('');
                  }}
                  placeholder={t.partnerIdOrPhonePlaceholder}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-login-password"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t.partnerPasswordLabel}
                </label>
                <div className="relative">
                  <input
                    id="partner-login-password"
                    type={showLoginPwd ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => {
                      setLoginPassword(e.target.value);
                      if (authError) setAuthError('');
                    }}
                    placeholder={t.partnerPasswordPlaceholder}
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                  />
                  <button
                    type="button"
                    aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                    onClick={() => setShowLoginPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800"
                  >
                    {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmittingPartner}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] disabled:bg-slate-400 text-white text-sm font-bold transition-colors"
              >
                {t.partnerLoginBtn}
              </button>
            </form>
          ) : (
            <form onSubmit={(e) => void handleRegisterSubmit(e)} className="space-y-4">
              <div>
                <label
                  htmlFor="partner-reg-name"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t.partnerNameLabel}
                </label>
                <input
                  id="partner-reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  placeholder={t.partnerNamePlaceholder}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-reg-phone"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t.partnerPhoneLabel}
                </label>
                <input
                  id="partner-reg-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder={t.partnerPhonePlaceholder}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-reg-area"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t.partnerAreaLabel}
                </label>
                <input
                  id="partner-reg-area"
                  type="text"
                  required
                  value={regArea}
                  onChange={(e) => setRegArea(e.target.value)}
                  placeholder={t.partnerAreaPlaceholder}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-reg-bike"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t.partnerBikeLabel}
                </label>
                <input
                  id="partner-reg-bike"
                  type="text"
                  required
                  value={regBike}
                  onChange={(e) => setRegBike(e.target.value.toUpperCase())}
                  placeholder={t.partnerBikePlaceholder}
                  className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
              </div>

              <div>
                <label
                  htmlFor="partner-reg-password"
                  className="block text-xs font-bold text-slate-700 mb-1.5"
                >
                  {t.partnerPasswordLabel}
                </label>
                <div className="relative">
                  <input
                    id="partner-reg-password"
                    type={showRegPwd ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder={t.partnerPasswordPlaceholder}
                    className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                  />
                  <button
                    type="button"
                    aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                    onClick={() => setShowRegPwd((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800"
                  >
                    {showRegPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmittingPartner}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] disabled:bg-slate-400 text-white text-sm font-bold transition-colors"
              >
                {t.partnerRegisterBtn}
              </button>
            </form>
          )}
        </div>
      )}

      {incomingAlertItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="incoming-rider-order-title"
          className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border-2 border-emerald-500 overflow-hidden animate-[slideUpModal_0.22s_cubic-bezier(0.16,1,0.3,1)]">
            <div className="bg-gradient-to-br from-[#0B1120] via-[#172554] to-emerald-700 text-white p-5 text-center space-y-2">
              <div className="flex items-center justify-center gap-2.5">
                <BrandLogo className="w-11 h-11 ring-2 ring-white/85 shadow-md" />
                <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
                  <BellRing className="w-6 h-6 text-white" />
                </div>
              </div>
              <h2 id="incoming-rider-order-title" className="text-xl font-extrabold tracking-tight">
                {t.partnerIncomingModalTitle}
              </h2>
              <p className="text-xs text-sky-100">{t.partnerIncomingModalSub}</p>
            </div>

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-600 px-1">
                <span className="tabular-nums">#ORD-{incomingAlertItem.order.orderNumber}</span>
                <span className="text-slate-800">{incomingAlertItem.order.courierMode}</span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-2xl bg-blue-50/80 border border-blue-200/80 text-center">
                  <span className="block text-[11px] font-semibold text-blue-900">
                    {t.partnerDistanceLabel}
                  </span>
                  <span className="font-mono text-2xl font-black tabular-nums text-[#1D6FB8]">
                    {incomingAlertItem.order.distanceKm} km
                  </span>
                  {incomingAlertItem.awayKm !== null && (
                    <span className="block text-[11px] font-bold text-blue-800 mt-0.5 tabular-nums">
                      ({incomingAlertItem.awayKm} {t.partnerKmAwayLabel})
                    </span>
                  )}
                </div>

                <div className="p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 text-center flex flex-col justify-center">
                  <span className="block text-[11px] font-semibold text-emerald-800">
                    {t.partnerEarningsLabel}
                  </span>
                  <span className="font-mono text-2xl font-black tabular-nums text-emerald-800">
                    ₹{incomingAlertItem.order.estimatedAmount}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-sm">
                <p className="flex items-start gap-2.5">
                  <CircleDot className="w-4 h-4 text-emerald-600 shrink-0 mt-1" strokeWidth={2.3} />
                  <span>
                    <strong className="block text-xs text-slate-500">
                      {t.partnerPickupLabel}
                    </strong>
                    <span className="font-semibold text-slate-900">
                      {incomingAlertItem.order.pickupLocality}
                    </span>
                  </span>
                </p>
                <p className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-1" strokeWidth={2.3} />
                  <span>
                    <strong className="block text-xs text-slate-500">{t.partnerDropLabel}</strong>
                    <span className="font-semibold text-slate-900">
                      {incomingAlertItem.order.dropLocality}
                    </span>
                  </span>
                </p>
                {incomingAlertItem.order.itemSummary && (
                  <p className="flex items-start gap-2.5 text-xs text-slate-700 pt-2 border-t border-slate-200">
                    <Package className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                    <span>{incomingAlertItem.order.itemSummary}</span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => handleDeclineIncoming(incomingAlertItem.order.bookingId)}
                  className="min-h-[52px] px-4 py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 border-2 border-rose-300 text-rose-800 text-sm font-extrabold transition-colors cursor-pointer tap-spring"
                >
                  {t.partnerDeclineActionBtn}
                </button>
                <button
                  type="button"
                  disabled={
                    claimingDispatchId === incomingAlertItem.order.docId ||
                    claimingDispatchId === incomingAlertItem.order.bookingId
                  }
                  onClick={() => void handleAcceptOrder(incomingAlertItem.order)}
                  className="min-h-[52px] px-4 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-sm font-extrabold shadow-lg shadow-emerald-600/30 transition-colors cursor-pointer tap-spring"
                >
                  {claimingDispatchId === incomingAlertItem.order.docId ||
                  claimingDispatchId === incomingAlertItem.order.bookingId
                    ? t.partnerAcceptingLabel
                    : t.partnerAcceptActionBtn}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
