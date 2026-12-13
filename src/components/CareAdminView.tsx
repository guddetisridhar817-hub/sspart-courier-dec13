import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellRing,
  Bike,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Star,
  User,
  UserCheck,
  Users,
  VolumeX,
  X,
  XCircle,
} from 'lucide-react';
import {CARE_PHONE} from '../constants';
import {translations} from '../i18n';
import type {Booking, BookingStatus, CustomerRecord, Lang, PartnerProfile} from '../types';
import {BrandLogo} from './BrandLogo';
import {ServiceIcon} from './ServiceIcon';

interface CareAdminViewProps {
  lang: Lang;
  bookings: Booking[];
  partners: PartnerProfile[];
  customers: CustomerRecord[];
  isCareAuthenticated: boolean;
  isRinging: boolean;
  activeAlertBooking: Booking | null;
  alertsReady: boolean;
  onCareLogin: (phone: string) => boolean;
  onCareLogout: () => void;
  onEnableAlerts: () => Promise<void> | void;
  onTestAlert: () => void;
  onStopRingtone: () => void;
  onUpdateStatus: (bookingId: number, status: BookingStatus, docId?: string) => void;
  onUpdatePartnerStatus: (uid: string, status: 'approved' | 'rejected') => void;
  onCopyPhone: (phone: string) => void;
  onBackToCustomer: () => void;
}

export function CareAdminView({
  lang,
  bookings,
  partners,
  customers,
  isCareAuthenticated,
  isRinging,
  activeAlertBooking,
  alertsReady,
  onCareLogin,
  onCareLogout,
  onEnableAlerts,
  onTestAlert,
  onStopRingtone,
  onUpdateStatus,
  onUpdatePartnerStatus,
  onCopyPhone,
  onBackToCustomer,
}: CareAdminViewProps) {
  const t = translations[lang];
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [phoneInput, setPhoneInput] = useState('');
  const [otpStep, setOtpStep] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [loginError, setLoginError] = useState('');
  const wakeLockRef = useRef<{release: () => Promise<void>} | null>(null);
  const customersSectionRef = useRef<HTMLElement | null>(null);
  const [showCustomers, setShowCustomers] = useState(false);

  const toggleCustomers = () => {
    setShowCustomers((prev) => {
      const next = !prev;
      if (next) {
        window.setTimeout(() => {
          customersSectionRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
        }, 60);
      }
      return next;
    });
  };

  const dedupedCustomers = useMemo(() => {
    const normalizePhone = (raw: string) => {
      const digits = (raw ?? '').replace(/\D/g, '');
      return digits.length >= 10 ? digits.slice(-10) : '';
    };
    const minTimestamp = (...vals: (number | undefined)[]) => {
      const valid = vals.filter((v): v is number => typeof v === 'number' && v > 0);
      return valid.length > 0 ? Math.min(...valid) : undefined;
    };

    const map = new Map<string, CustomerRecord>();
    for (const c of customers) {
      const cleanPhone = normalizePhone(c.phone);
      const cleanName = c.name.trim();
      const cleanEmail = (c.email ?? '').trim();
      if (
        !(
          cleanPhone.length === 10 ||
          cleanEmail ||
          (cleanName && (c.source === 'login' || c.source === 'profile' || c.source === 'booking'))
        )
      ) {
        continue;
      }

      const key = cleanPhone ? `phone:${cleanPhone}` : `uid:${c.uid}`;
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {...c, phone: cleanPhone || c.phone});
        continue;
      }

      const preferIncoming = (c.lastActiveMs ?? 0) >= (existing.lastActiveMs ?? 0);
      map.set(key, {
        docId: existing.docId || c.docId,
        uid: c.uid || existing.uid,
        name: (preferIncoming ? cleanName : existing.name.trim()) || cleanName || existing.name,
        phone: cleanPhone || existing.phone,
        email: (preferIncoming ? cleanEmail : (existing.email ?? '').trim()) || cleanEmail || existing.email || '',
        location: (preferIncoming ? c.location : existing.location) || c.location || existing.location,
        pickupAddress:
          (preferIncoming ? c.pickupAddress : existing.pickupAddress) ||
          c.pickupAddress ||
          existing.pickupAddress,
        lat: c.lat ?? existing.lat,
        lng: c.lng ?? existing.lng,
        source: preferIncoming ? c.source || existing.source : existing.source || c.source,
        createdAtLabel: existing.createdAtLabel || c.createdAtLabel,
        createdAtMs: minTimestamp(c.createdAtMs, existing.createdAtMs) ?? existing.createdAtMs,
        lastActiveMs: Math.max(c.lastActiveMs ?? 0, existing.lastActiveMs ?? 0),
      });
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        (b.createdAtMs ?? b.lastActiveMs ?? 0) - (a.createdAtMs ?? a.lastActiveMs ?? 0)
    );
  }, [customers]);

  useEffect(() => {
    if (!isCareAuthenticated) {
      if (wakeLockRef.current !== null) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      return;
    }

    let cancelled = false;
    const navWithWakeLock = navigator as Navigator & {
      wakeLock?: {request: (type: 'screen') => Promise<{release: () => Promise<void>}>};
    };

    const requestWakeLock = async () => {
      try {
        if (navWithWakeLock.wakeLock && !cancelled) {
          wakeLockRef.current = await navWithWakeLock.wakeLock.request('screen');
        }
      } catch {
        // Ignore wakeLock failures on unsupported browsers
      }
    };

    void requestWakeLock();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        void requestWakeLock();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onVisibility);
      if (wakeLockRef.current !== null) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, [isCareAuthenticated]);

  if (!isCareAuthenticated) {
    const handleOtpSubmit = (e: FormEvent) => {
      e.preventDefault();
      if (otpInput.trim() === generatedOtp && generatedOtp.length === 4) {
        if (onCareLogin(CARE_PHONE)) {
          setLoginError('');
          setPhoneInput('');
          setOtpInput('');
          setGeneratedOtp('');
          setOtpStep(false);
        } else {
          setLoginError(t.careUnauthorizedError);
        }
      } else {
        setLoginError(t.wrongOtpMsg);
      }
    };

    const handlePhoneSubmit = (e: FormEvent) => {
      e.preventDefault();
      const digits = phoneInput.replace(/\D/g, '').slice(-10);
      if (digits === CARE_PHONE && onCareLogin(CARE_PHONE)) {
        setLoginError('');
        setPhoneInput('');
        setOtpInput('');
        setGeneratedOtp('');
        setOtpStep(false);
      } else {
        setLoginError(t.careUnauthorizedError);
      }
    };

    return (
      <div className="max-w-lg mx-auto py-8">
        <div className="bento-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <BrandLogo className="w-13 h-13 ring-1 ring-slate-200 shadow-xs" />
              <div className="min-w-0">
                <h1 className="text-lg sm:text-xl font-extrabold text-slate-900 truncate">
                  {t.careLoginTitle}
                </h1>
                <p className="text-xs font-bold text-[#1D6FB8]">S Spot Courier - sspartcourier.online</p>
                <p className="text-xs text-slate-500 mt-0.5">{t.careLoginSub}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onBackToCustomer}
              className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{t.backToCustomer}</span>
            </button>
          </div>

          {loginError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          {otpStep ? (
            <form onSubmit={handleOtpSubmit} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-center space-y-1">
                <p className="text-xs text-blue-900">
                  {t.careOtpSentInfo} <strong className="font-mono tabular-nums">{CARE_PHONE}</strong>
                </p>
                <p className="text-xs text-[#1D6FB8] font-medium">
                  {t.careOtpTestHint}{' '}
                  <strong className="font-mono text-sm tracking-widest tabular-nums text-blue-950">
                    {generatedOtp}
                  </strong>
                </p>
              </div>

              <div>
                <label
                  htmlFor="care-otp-input"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {t.careEnterOtpLabel}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="care-otp-input"
                    type="tel"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    value={otpInput}
                    onChange={(e) => {
                      setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                      if (loginError) setLoginError('');
                    }}
                    placeholder={t.otpPlaceholder}
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-slate-300 text-center text-lg font-mono font-bold tracking-[0.35em] tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors"
              >
                {t.careVerifyLoginBtn}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOtpStep(false);
                  setOtpInput('');
                  setGeneratedOtp('');
                  setLoginError('');
                }}
                className="w-full min-h-[40px] text-xs font-medium text-slate-600 hover:text-slate-900 underline text-center"
              >
                {t.careBackToPhoneBtn}
              </button>
            </form>
          ) : (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="care-phone-input"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {t.carePhoneLabel}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="care-phone-input"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={phoneInput}
                    onChange={(e) => {
                      setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10));
                      if (loginError) setLoginError('');
                    }}
                    placeholder={t.carePinPlaceholder}
                    className="w-full h-12 pl-10 pr-4 rounded-xl bg-white border border-slate-300 text-base font-mono tracking-wider tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-sm font-bold transition-colors"
              >
                {t.careSendOtpBtn}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const acceptedCount = bookings.filter((b) => b.status === 'accepted').length;
  const completedCount = bookings.filter((b) => b.status === 'completed').length;
  const pendingPartnersCount = partners.filter((p) => p.status === 'pending').length;

  const filteredBookings = bookings.filter((b) => {
    const matchesStatus = statusFilter === 'all' || b.status === statusFilter;
    const q = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !q ||
      b.customer.toLowerCase().includes(q) ||
      b.phone.includes(q) ||
      b.address.toLowerCase().includes(q) ||
      b.serviceEn.toLowerCase().includes(q) ||
      b.serviceTe.toLowerCase().includes(q);
    return matchesStatus && matchesQuery;
  });

  const handleCopy = (id: number, phone: string) => {
    onCopyPhone(phone);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white p-5 sm:p-6 shadow-[0_20px_48px_-18px_rgba(15,23,42,0.5)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <BrandLogo className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-white/90 shadow-md" />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-white truncate">
              {t.carePanelTitle}
            </h1>
            <p className="text-xs font-bold text-sky-300">S Spot Courier - sspartcourier.online</p>
            <p className="text-xs sm:text-sm font-medium text-emerald-300 mt-0.5 flex flex-wrap items-center gap-2">
              <span>
                {t.careOnlineStatus} · <span className="font-mono tabular-nums">{CARE_PHONE}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-200">
                <Cloud className="w-3.5 h-3.5" />
                <span>{t.firestoreLiveSyncedLabel}</span>
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={() => void onEnableAlerts()}
            className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
              alertsReady
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <Bell className="w-4 h-4" />
            <span>{alertsReady ? t.alertsEnabledLabel : t.enableAlertsBtn}</span>
          </button>

          <button
            type="button"
            onClick={onTestAlert}
            className="min-h-[42px] px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <BellRing className="w-4 h-4" />
            <span>{t.testAlertBtn}</span>
          </button>

          {isRinging && (
            <button
              type="button"
              onClick={onStopRingtone}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <VolumeX className="w-4 h-4" />
              <span>{t.stopRingtoneBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onCareLogout}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <LogOut className="w-4 h-4" />
            <span>{t.careLogoutBtn}</span>
          </button>

          <button
            type="button"
            onClick={toggleCustomers}
            aria-pressed={showCustomers}
            className={`min-h-[42px] px-4 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              showCustomers
                ? 'border-indigo-300 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-300/60'
                : 'border-slate-200 bg-white hover:bg-slate-50 text-indigo-700'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{t.careRegisteredCustomersBtn}</span>
          </button>

          <button
            type="button"
            onClick={onBackToCustomer}
            className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-indigo-700 inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.careBackHomeBtn}</span>
          </button>
        </div>
      </div>

      {isRinging && (
        <div
          role="alert"
          className="p-4 sm:p-5 rounded-2xl bg-rose-600 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md"
        >
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-white/15 text-white flex items-center justify-center shrink-0">
              <BellRing className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm sm:text-base font-bold">{t.incomingAlertTitle}</p>
              <p className="text-xs sm:text-sm text-rose-100 mt-0.5">
                {activeAlertBooking
                  ? `${lang === 'te' ? activeAlertBooking.serviceTe : activeAlertBooking.serviceEn} · ${activeAlertBooking.customer} (${activeAlertBooking.phone}) — ${activeAlertBooking.address}`
                  : t.ringingStatus}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {activeAlertBooking && activeAlertBooking.status === 'pending' && (
              <button
                type="button"
                onClick={() =>
                  onUpdateStatus(activeAlertBooking.id, 'accepted', activeAlertBooking.docId)
                }
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white text-rose-700 hover:bg-rose-50 text-xs font-bold whitespace-nowrap"
              >
                {t.acceptAndSilenceBtn}
              </button>
            )}
            <button
              type="button"
              onClick={onStopRingtone}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-rose-800 hover:bg-rose-900 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <VolumeX className="w-4 h-4" />
              <span>{t.stopRingtoneBtn}</span>
            </button>
          </div>
        </div>
      )}

      {showCustomers && (
        <section
          id="registered-customers-section"
          ref={customersSectionRef}
          aria-labelledby="customers-list-heading"
          className="scroll-mt-24 bg-white border border-slate-200 rounded-2xl p-5 space-y-4 shadow-xs"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 id="customers-list-heading" className="text-base sm:text-lg font-bold text-slate-900">
                  {t.careCustomersListTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">{t.careCustomersListSub}</p>
              </div>
            </div>

            <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-950 text-white text-xs sm:text-sm font-bold whitespace-nowrap">
                <span>{t.careTotalCustomersLabel}:</span>
                <span className="font-mono tabular-nums text-emerald-300">
                  {dedupedCustomers.length}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowCustomers(false)}
                aria-label={t.cancelBtn}
                className="min-h-[38px] min-w-[38px] p-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 inline-flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {dedupedCustomers.length === 0 ? (
            <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs sm:text-sm text-slate-500">
              {t.careCustomersEmpty}
            </div>
          ) : (
            <>
              <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold">
                    <tr>
                      <th className="py-3 px-4">{t.careColCustomerName}</th>
                      <th className="py-3 px-4">{t.careColPhone}</th>
                      <th className="py-3 px-4 whitespace-nowrap">{t.careColJoinDate}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {dedupedCustomers.map((c) => {
                      const cleanPhone = c.phone.replace(/\D/g, '').slice(-10);
                      const hasPhone = cleanPhone.length === 10;
                      const displayName = c.name.trim() || t.careGuestVisitorLabel;
                      const displayEmail = (c.email ?? '').trim();
                      const displayAddr = c.pickupAddress.trim() || c.location.trim();
                      const tsMs =
                        typeof c.createdAtMs === 'number' && c.createdAtMs > 0
                          ? c.createdAtMs
                          : c.lastActiveMs;
                      const joinDate =
                        c.createdAtLabel?.trim() ||
                        (typeof tsMs === 'number' && tsMs > 0
                          ? new Date(tsMs).toLocaleString([], {
                              day: '2-digit',
                              month: 'short',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '-');
                      return (
                        <tr key={`${c.uid}-${cleanPhone}`} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-4 font-semibold text-slate-900">
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                              <span>{displayName}</span>
                            </div>
                          </td>
                          <td className="py-3 px-4 space-y-1.5">
                            {hasPhone ? (
                              <div className="flex flex-wrap items-center gap-2">
                                <a
                                  href={`tel:${cleanPhone}`}
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#1D6FB8] font-mono font-bold tabular-nums inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                                >
                                  <Phone className="w-3.5 h-3.5 shrink-0" />
                                  <span>{cleanPhone}</span>
                                </a>
                                <a
                                  href={`https://wa.me/91${cleanPhone}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                                >
                                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{t.careWhatsappBtn}</span>
                                </a>
                              </div>
                            ) : (
                              <span className="text-xs text-slate-400">{t.careNoPhoneLabel}</span>
                            )}

                            {displayEmail && (
                              <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                                <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                                <span className="truncate max-w-xs">{displayEmail}</span>
                              </div>
                            )}

                            {displayAddr && displayAddr.toLowerCase() !== 'hyderabad' && (
                              <div className="flex items-start gap-1.5 text-xs text-slate-600">
                                <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                                <span className="line-clamp-2 max-w-xs">{displayAddr}</span>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-600 font-mono tabular-nums whitespace-nowrap">
                            {joinDate}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="md:hidden space-y-3">
                {dedupedCustomers.map((c) => {
                  const cleanPhone = c.phone.replace(/\D/g, '').slice(-10);
                  const hasPhone = cleanPhone.length === 10;
                  const displayName = c.name.trim() || t.careGuestVisitorLabel;
                  const displayEmail = (c.email ?? '').trim();
                  const displayAddr = c.pickupAddress.trim() || c.location.trim();
                  const tsMs =
                    typeof c.createdAtMs === 'number' && c.createdAtMs > 0
                      ? c.createdAtMs
                      : c.lastActiveMs;
                  const joinDate =
                    c.createdAtLabel?.trim() ||
                    (typeof tsMs === 'number' && tsMs > 0
                      ? new Date(tsMs).toLocaleString([], {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '-');
                  return (
                    <article
                      key={`m-${c.uid}-${cleanPhone}`}
                      className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <User className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {displayName}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 font-mono tabular-nums shrink-0">
                          {joinDate}
                        </span>
                      </div>

                      {displayEmail && (
                        <div className="flex items-center gap-1.5 text-xs text-slate-700 font-medium">
                          <Mail className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                          <span className="truncate">{displayEmail}</span>
                        </div>
                      )}

                      {displayAddr && displayAddr.toLowerCase() !== 'hyderabad' && (
                        <div className="flex items-start gap-1.5 text-xs text-slate-600">
                          <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0 mt-0.5" />
                          <span>{displayAddr}</span>
                        </div>
                      )}

                      <div className="pt-1 flex flex-wrap items-center gap-2">
                        {hasPhone ? (
                          <>
                            <a
                              href={`tel:${cleanPhone}`}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#1D6FB8] text-white font-mono text-xs font-bold tabular-nums inline-flex items-center gap-1.5"
                            >
                              <Phone className="w-3.5 h-3.5 shrink-0" />
                              <span>{cleanPhone}</span>
                            </a>
                            <a
                              href={`https://wa.me/91${cleanPhone}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                            >
                              <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{t.careWhatsappBtn}</span>
                            </a>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400">{t.careNoPhoneLabel}</span>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </>
          )}
        </section>
      )}

      {!showCustomers && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-[#0F172A] text-white p-4 sm:p-5 shadow-xs">
              <p className="text-xs text-slate-300">{t.totalLeads}</p>
              <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums mt-1">
                {bookings.length}
              </p>
            </div>
            <div className="dashboard-stat-card p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">{t.pendingLeads}</p>
              <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-amber-600 mt-1">
                {pendingCount}
              </p>
            </div>
            <div className="dashboard-stat-card p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">{t.acceptedJobs}</p>
              <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-[#2563EB] mt-1">
                {acceptedCount}
              </p>
            </div>
            <div className="dashboard-stat-card p-4 sm:p-5">
              <p className="text-xs font-medium text-slate-500">{t.completedLeads}</p>
              <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-emerald-700 mt-1">
                {completedCount}
              </p>
            </div>
          </div>

          <section aria-labelledby="partner-approvals-heading" className="bento-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#1D6FB8] flex items-center justify-center shrink-0">
                  <Bike className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="partner-approvals-heading" className="text-base font-bold text-slate-900">
                    {t.carePartnerApprovalsTitle} ({partners.length})
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">{t.carePartnerApprovalsSub}</p>
                </div>
              </div>
              {pendingPartnersCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold self-start sm:self-auto whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {pendingPartnersCount} {t.partnerStatusPending}
                  </span>
                </span>
              )}
            </div>

            {partners.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs sm:text-sm text-slate-500">
                {t.carePartnerPendingEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {[...partners]
                  .sort((a, b) => {
                    const rank: Record<PartnerProfile['status'], number> = {
                      pending: 0,
                      approved: 1,
                      rejected: 2,
                    };
                    return rank[a.status] - rank[b.status];
                  })
                  .map((p) => {
                    const cardTone =
                      p.status === 'pending'
                        ? 'border-amber-300 bg-amber-50/40'
                        : p.status === 'approved'
                          ? 'border-emerald-200 bg-emerald-50/25'
                          : 'border-rose-200 bg-rose-50/30';
                    return (
                      <article
                        key={p.uid}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${cardTone}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{p.name}</p>
                            <p className="text-xs font-mono text-[#1D6FB8] font-semibold mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span>{p.partnerId}</span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Bike className="w-3.5 h-3.5 shrink-0" />
                                <span>{p.bikeNumber}</span>
                              </span>
                            </p>
                            <p className="text-xs text-slate-600 mt-1 flex items-center gap-2 flex-wrap">
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                                <span>{p.area}</span>
                              </span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <a
                                href={`tel:${p.phone}`}
                                className="font-mono font-semibold tabular-nums text-slate-800 underline inline-flex items-center gap-1"
                              >
                                <Phone className="w-3 h-3 shrink-0" />
                                <span>{p.phone}</span>
                              </a>
                            </p>
                          </div>

                          <span
                            className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                              p.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : p.status === 'rejected'
                                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                                  : 'bg-amber-100 text-amber-900 border-amber-300'
                            }`}
                          >
                            {p.status === 'approved' ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{t.partnerStatusApproved}</span>
                              </>
                            ) : p.status === 'rejected' ? (
                              <>
                                <XCircle className="w-3.5 h-3.5" />
                                <span>{t.partnerStatusRejected}</span>
                              </>
                            ) : (
                              <>
                                <Clock className="w-3.5 h-3.5" />
                                <span>{t.partnerStatusPending}</span>
                              </>
                            )}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                          {p.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => onUpdatePartnerStatus(p.uid, 'approved')}
                              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{t.careApprovePartnerBtn}</span>
                            </button>
                          )}
                          {p.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => onUpdatePartnerStatus(p.uid, 'rejected')}
                              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{t.careRejectPartnerBtn}</span>
                            </button>
                          )}
                          <a
                            href={`tel:${p.phone}`}
                            className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{t.callBtn}</span>
                          </a>
                        </div>
                      </article>
                    );
                  })}
              </div>
            )}
          </section>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="w-full h-11 pl-10 pr-3 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl self-start md:self-auto overflow-x-auto max-w-full">
              {(
                [
                  {id: 'all', label: t.statusAll},
                  {id: 'pending', label: t.careStatusNew},
                  {id: 'accepted', label: t.careStatusAccepted},
                  {id: 'completed', label: t.careStatusCompleted},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <section aria-labelledby="leads-heading">
            <h2 id="leads-heading" className="text-base font-bold text-slate-900 mb-3">
              {t.newBookings} ({filteredBookings.length})
            </h2>

            {filteredBookings.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
                {t.careWaitingEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredBookings.map((booking) => {
                  const isCourier = booking.type === 'courier';
                  const toneClass =
                    booking.status === 'pending'
                      ? 'bg-amber-50/50 border-amber-300'
                      : booking.status === 'accepted'
                        ? 'bg-blue-50/30 border-blue-200'
                        : booking.status === 'completed'
                          ? 'bg-emerald-50/40 border-emerald-300'
                          : 'bg-white border-slate-200';
                  return (
                    <article
                      key={booking.id}
                      className={`rounded-2xl p-5 flex flex-col justify-between gap-4 border ${toneClass}`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                                isCourier
                                  ? 'bg-orange-50 text-orange-600 border border-orange-200'
                                  : 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              }`}
                            >
                              <ServiceIcon serviceId={booking.serviceId} className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                                {lang === 'te' ? booking.serviceTe : booking.serviceEn}
                              </h3>
                              <p className="text-xs text-slate-500 mt-0.5">
                                <span
                                  className={
                                    isCourier
                                      ? 'text-orange-700 font-medium'
                                      : 'text-indigo-700 font-medium'
                                  }
                                >
                                  {isCourier ? 'Courier' : 'Service'}
                                </span>{' '}
                                · <span className="font-mono tabular-nums">#{booking.id}</span> ·{' '}
                                <span className="font-mono font-semibold tabular-nums text-slate-700">
                                  ₹{booking.estimatedAmount}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {booking.status === 'pending' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                                <Clock className="w-3.5 h-3.5" />
                                <span>{t.careStatusNew}</span>
                              </span>
                            ) : booking.status === 'accepted' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D6FB8]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{t.careStatusAccepted}</span>
                              </span>
                            ) : booking.status === 'completed' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{t.careStatusCompleted}</span>
                              </span>
                            ) : (
                              <span className="text-xs font-semibold text-slate-500">
                                {t.statusCancelled}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="mt-4 space-y-2 text-xs text-slate-600">
                          <div className="flex items-center gap-2">
                            <User className="w-4 h-4 text-slate-400 shrink-0" />
                            <span className="font-medium text-slate-800">
                              {t.customerLabel}: {booking.customer}
                            </span>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-mono tabular-nums">{booking.phone}</span>
                          </div>
                          <div className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                            <span className="leading-relaxed">
                              {t.addressLabel}: {booking.address}
                            </span>
                          </div>
                          {booking.acceptedByPartnerId && (
                            <div className="flex items-center gap-2 text-xs font-semibold text-[#1D6FB8]">
                              <Bike className="w-4 h-4 shrink-0" />
                              <span>
                                {t.partnerAssignedLabel}: {booking.acceptedByName} (
                                <span className="font-mono">{booking.acceptedByPartnerId}</span>)
                                {booking.acceptedByPhone ? ` · ${booking.acceptedByPhone}` : ''}
                              </span>
                            </div>
                          )}
                          {booking.rating && (
                            <div className="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 space-y-0.5">
                              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                                <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                                <span>
                                  {booking.rating}/5
                                  {booking.ratingTags && booking.ratingTags.length > 0
                                    ? ` · ${booking.ratingTags.join(' · ')}`
                                    : ''}
                                </span>
                              </div>
                              {booking.ratingComment && (
                                <p className="text-[11px] text-slate-700 italic">
                                  &ldquo;{booking.ratingComment}&rdquo;
                                </p>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                        {booking.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(booking.id, 'accepted', booking.docId)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            {t.acceptBtn}
                          </button>
                        )}
                        {(booking.status === 'pending' || booking.status === 'accepted') && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(booking.id, 'completed', booking.docId)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.careMarkCompletedBtn}</span>
                          </button>
                        )}
                        {booking.status === 'completed' && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 px-1 py-1.5">
                            <CheckCircle2 className="w-4 h-4" />
                            <span>{t.careStatusCompleted}</span>
                          </span>
                        )}
                        <a
                          href={`tel:${booking.phone}`}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-slate-100 hover:bg-indigo-50 text-indigo-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{t.callBtn}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => handleCopy(booking.id, booking.phone)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          {copiedId === booking.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          <span>{t.copyPhone}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
