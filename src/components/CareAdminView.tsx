import {useEffect, useMemo, useRef, useState, type FormEvent} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  BellRing,
  Bike,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileBadge,
  FileCheck2,
  FileText,
  Home,
  IdCard,
  IndianRupee,
  KeyRound,
  Lock,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Power,
  RefreshCw,
  Search,
  Share2,
  ShieldCheck,
  Star,
  Truck,
  User,
  UserCheck,
  Users,
  VolumeX,
  Wrench,
  X,
  XCircle,
} from 'lucide-react';
import {CARE_PHONE} from '../constants';
import {getCaptainDutyAccess} from '../utils/captainRecharge';
import {DriverSelfieAvatar} from './DriverSelfieAvatar';
import {formatCacheTime} from '../utils/firestoreCache';
import {
  ADMIN_VERIFIED_EMAIL,
  DEFAULT_ADMIN_EMAIL,
  isReadableAdminAuthError,
  signInAdminWithEmail,
  signOutAdminGoogle,
  verifyAdminWithGoogle,
} from '../utils/adminAuth';
import {translations} from '../i18n';
import type {
  Booking,
  BookingStatus,
  CustomerRecord,
  Lang,
  PartnerProfile,
  ServiceCaptain,
  VehicleDocApprovalStatus,
  VehicleDocKey,
} from '../types';
import {
  AUTO_TROLLEY_MODELS,
  BIG_TRUCK_MODELS,
  formatVehicleModelBadge,
  getCaptainDisplayLabels,
  resolveCaptainType,
} from '../utils/captainTypes';
import {isPdfDocUrl, isSafeDocumentUrl} from '../utils/imageCompress';
import {
  buildQuotaWhatsAppFallbackUrl,
  type DriversSummaryCounts,
} from '../utils/quotaGuard';
import {getPartnerPortalShareUrl, getTechnicianRegistrationShareUrl} from '../utils/routing';
import {AdminCaptainDocVerifier, type CaptainDocItem, type DocKey} from './AdminCaptainDocVerifier';
import {
  AdminDashboardHome,
  AdminNavTabs,
  AdminZonesPanel,
  type AdminSectionTab,
} from './AdminDashboardHome';
import {AdminDriversTable, type DriverEditPayload} from './AdminDriversTable';
import AdminDriversList from './AdminDriversList';
import {AdminPhoneSearch, type DirectoryUser} from './AdminPhoneSearch';
import {AdminCourierRatesPanel} from './AdminCourierRatesPanel';
import {AdminTestBookingsPurgeCard} from './AdminTestBookingsPurgeCard';
import {BrandLogo} from './BrandLogo';
import {RateCardAdminPanel} from './RateCardAdminPanel';
import {ServiceIcon} from './ServiceIcon';
import {SpotBikeRideToggle} from './SpotBikeRideToggle';
import {ZoomableDocImage} from './ZoomableDocViewer';

interface CareAdminViewProps {
  lang: Lang;
  bookings: Booking[];
  partners: PartnerProfile[];
  drivers?: PartnerProfile[];
  driversError?: string | null;
  driversSummary?: DriversSummaryCounts | null;
  isQuotaExceeded?: boolean;
  technicians: PartnerProfile[];
  serviceCaptains?: ServiceCaptain[];
  customers: CustomerRecord[];
  customersTotalCount?: number | null;
  customersError?: string | null;
  isAdminFirebaseVerified?: boolean;
  adminGoogleEmail?: string | null;
  isCareAuthenticated: boolean;
  isRinging: boolean;
  activeAlertBooking: Booking | null;
  alertsReady: boolean;
  onCareLogin: (email: string) => boolean;
  onCareLogout: () => void;
  onEnableAlerts: () => Promise<void> | void;
  onTestAlert: () => void;
  onStopRingtone: () => void;
  onUpdateStatus: (bookingId: number, status: BookingStatus, docId?: string) => void;
  onUpdatePartnerStatus: (
    uid: string,
    status: 'pending' | 'approved' | 'rejected',
    rejectionReason?: string
  ) => Promise<void> | void;
  onVerifyDriverRecharge?: (uid: string) => Promise<void> | void;
  onEnforceRechargeGate?: () => Promise<void> | void;
  onUpdatePartnerVehicleDocStatus?: (
    uid: string,
    docKey: VehicleDocKey,
    status: VehicleDocApprovalStatus
  ) => Promise<void> | void;
  onEditPartner?: (uid: string, updates: DriverEditPayload) => Promise<void> | void;
  onDeletePartner?: (uid: string) => Promise<void> | void;
  onUpdateTechnicianStatus: (uid: string, status: 'pending' | 'approved' | 'rejected') => void;
  onUpdateServiceCaptainStatus?: (uid: string, status: 'pending' | 'approved' | 'rejected') => void;
  onAdminUploadCaptainDoc?: (captainId: string, docKey: DocKey, file: File) => Promise<void> | void;
  onOpenTechRegister?: () => void;
  onCopyPhone: (phone: string) => void;
  onNotify?: (msg: string) => void;
  onBackToCustomer: () => void;
  isRefreshing?: boolean;
  lastUpdatedMs?: number | null;
  onRefreshData?: (scope?: 'all' | 'drivers' | 'orders' | 'customers') => Promise<void> | void;
  onDriverStatusFilterChange?: (status: 'all' | 'pending' | 'approved' | 'rejected') => void;
  onBookingStatusFilterChange?: (status: 'all' | 'pending' | 'accepted' | 'completed') => void;
  onCargoRatesSaved?: () => Promise<void> | void;
}

export function CareAdminView({
  lang,
  bookings,
  partners,
  drivers = [],
  driversError = null,
  driversSummary = null,
  isQuotaExceeded = false,
  technicians,
  serviceCaptains = [],
  customers,
  customersTotalCount = null,
  customersError = null,
  isAdminFirebaseVerified = false,
  adminGoogleEmail = null,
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
  onVerifyDriverRecharge,
  onEnforceRechargeGate,
  onUpdatePartnerVehicleDocStatus,
  onEditPartner,
  onDeletePartner,
  onUpdateTechnicianStatus,
  onUpdateServiceCaptainStatus,
  onAdminUploadCaptainDoc,
  onOpenTechRegister,
  onCopyPhone,
  onNotify,
  onBackToCustomer,
  isRefreshing = false,
  lastUpdatedMs = null,
  onRefreshData,
  onDriverStatusFilterChange,
  onBookingStatusFilterChange,
  onCargoRatesSaved,
}: CareAdminViewProps) {
  const t = translations[lang];
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [copiedTechShare, setCopiedTechShare] = useState(false);
  const [copiedTechPortalId, setCopiedTechPortalId] = useState<string | null>(null);
  const [inspectedDocModal, setInspectedDocModal] = useState<{
    profile: PartnerProfile;
    kind:
      | 'aadhaar'
      | 'license'
      | 'rc'
      | 'insurance'
      | 'fitness'
      | 'vehiclePhoto'
      | 'selfiePhoto'
      | 'both';
  } | null>(null);
  const [rejectTarget, setRejectTarget] = useState<PartnerProfile | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [verifierTarget, setVerifierTarget] = useState<{uid: string; isTech: boolean} | null>(null);
  const [driversViewMode, setDriversViewMode] = useState<'directory' | 'table' | 'cards'>('directory');
  const [activeAdminTab, setActiveAdminTab] = useState<AdminSectionTab>('dashboard');
  const [driverStatusFilter, setDriverStatusFilter] = useState<
    'all' | 'pending' | 'approved' | 'rejected'
  >('pending');
  const [driverSearch, setDriverSearch] = useState('');
  const [busyDriverId, setBusyDriverId] = useState<string | null>(null);
  const [bookingCategoryFilter, setBookingCategoryFilter] = useState<
    'all' | 'parcel' | 'trolley' | 'big_truck' | 'technician'
  >('all');
  const [emailInput, setEmailInput] = useState(DEFAULT_ADMIN_EMAIL);
  const [passwordInput, setPasswordInput] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState('');
  const wakeLockRef = useRef<{release: () => Promise<void>} | null>(null);
  const customersSectionRef = useRef<HTMLElement | null>(null);
  const [showCustomers, setShowCustomers] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const [isVerifyingGoogleAdmin, setIsVerifyingGoogleAdmin] = useState(false);
  const [googleVerifyError, setGoogleVerifyError] = useState('');
  const [isEnforcingGate, setIsEnforcingGate] = useState(false);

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
    const isPhoneKeyedDoc = (rec: CustomerRecord) => /^[0-9]{10}$/.test(rec.docId || '');
    const minTimestamp = (...vals: (number | undefined)[]) => {
      const valid = vals.filter((v): v is number => typeof v === 'number' && v > 0);
      return valid.length > 0 ? Math.min(...valid) : undefined;
    };

    const map = new Map<string, CustomerRecord>();
    for (const c of Array.isArray(customers) ? customers : []) {
      if (!c || typeof c !== 'object') continue;
      const phoneDoc = isPhoneKeyedDoc(c);
      const cleanPhone = normalizePhone(c.phone || (phoneDoc ? c.docId : ''));
      const cleanName = (c.name || '').trim();
      const cleanEmail = (c.email ?? '').trim();
      const isGenuineRegistered =
        phoneDoc ||
        c.role === 'customer' ||
        cleanPhone.length === 10 ||
        Boolean(cleanEmail) ||
        (Boolean(cleanName) &&
          (c.source === 'login' || c.source === 'profile' || c.source === 'booking'));
      if (!isGenuineRegistered) {
        continue;
      }

      const key = cleanPhone ? `phone:${cleanPhone}` : `uid:${c.uid || c.docId}`;
      const computedCustomerId =
        c.customerId?.trim() ||
        (cleanPhone ? `CUS-${cleanPhone.slice(-6)}` : c.uid || c.docId);
      const existing = map.get(key);
      if (!existing) {
        map.set(key, {
          ...c,
          phone: cleanPhone || c.phone,
          customerId: computedCustomerId,
          status: c.status || 'active',
        });
        continue;
      }

      const incomingIsCanonical = phoneDoc && !isPhoneKeyedDoc(existing);
      const existingIsCanonical = isPhoneKeyedDoc(existing) && !phoneDoc;
      const preferIncoming =
        incomingIsCanonical ||
        (!existingIsCanonical && (c.lastActiveMs ?? 0) >= (existing.lastActiveMs ?? 0));
      map.set(key, {
        docId: incomingIsCanonical ? c.docId : existingIsCanonical ? existing.docId : existing.docId || c.docId,
        uid: preferIncoming ? c.uid || existing.uid : existing.uid || c.uid,
        customerId:
          (incomingIsCanonical ? c.customerId : existingIsCanonical ? existing.customerId : existing.customerId || c.customerId) ||
          computedCustomerId,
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
        role: c.role || existing.role,
        status: c.status || existing.status || 'active',
        coins: typeof c.coins === 'number' ? c.coins : existing.coins,
        referralCode: c.referralCode || existing.referralCode,
        createdAtLabel: incomingIsCanonical
          ? c.createdAtLabel || existing.createdAtLabel
          : existingIsCanonical
            ? existing.createdAtLabel || c.createdAtLabel
            : existing.createdAtLabel || c.createdAtLabel,
        createdAtMs: minTimestamp(c.createdAtMs, existing.createdAtMs) ?? existing.createdAtMs,
        lastActiveMs: Math.max(c.lastActiveMs ?? 0, existing.lastActiveMs ?? 0),
      });
    }

    return Array.from(map.values()).sort(
      (a, b) =>
        (b.createdAtMs ?? b.lastActiveMs ?? 0) - (a.createdAtMs ?? a.lastActiveMs ?? 0)
    );
  }, [customers]);

  const todayRegistrationsCount = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const startMs = startOfToday.getTime();
    return dedupedCustomers.filter((c) => {
      const ts =
        typeof c.createdAtMs === 'number' && c.createdAtMs > 0
          ? c.createdAtMs
          : c.lastActiveMs;
      return typeof ts === 'number' && ts >= startMs;
    }).length;
  }, [dedupedCustomers]);

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return dedupedCustomers;
    const qDigits = q.replace(/\D/g, '');
    return dedupedCustomers.filter((c) => {
      const nameMatch = (c.name || '').toLowerCase().includes(q);
      const idMatch = (c.customerId || c.docId || c.uid || '').toLowerCase().includes(q);
      const phoneDigits = (c.phone || '').replace(/\D/g, '');
      const phoneMatch = qDigits ? phoneDigits.includes(qDigits) : false;
      return nameMatch || phoneMatch || idMatch;
    });
  }, [dedupedCustomers, customerSearch]);

  const handleVerifyGoogleAdmin = async () => {
    if (isVerifyingGoogleAdmin) return;
    setIsVerifyingGoogleAdmin(true);
    setGoogleVerifyError('');
    try {
      await verifyAdminWithGoogle();
      onNotify?.(
        lang === 'te'
          ? 'అడ్మిన్ Google ఖాతా ధృవీకరించబడింది!'
          : 'Admin Google account verified!'
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not verify Google account.';
      setGoogleVerifyError(msg);
    } finally {
      setIsVerifyingGoogleAdmin(false);
    }
  };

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
    const handleEmailLoginSubmit = async (e: FormEvent) => {
      e.preventDefault();
      if (isLoggingIn) return;
      const cleanEmail = emailInput.trim();
      if (!cleanEmail || !cleanEmail.includes('@')) {
        setLoginError(
          lang === 'te'
            ? 'దయచేసి సరైన అడ్మిన్ ఈమెయిల్ నమోదు చేయండి.'
            : 'Please enter a valid admin email address.'
        );
        return;
      }
      if (!passwordInput) {
        setLoginError(
          lang === 'te'
            ? 'దయచేసి పాస్‌వర్డ్ నమోదు చేయండి.'
            : 'Please enter your password.'
        );
        return;
      }

      setIsLoggingIn(true);
      setLoginError('');
      try {
        const user = await signInAdminWithEmail(cleanEmail, passwordInput);
        if (onCareLogin(user.email || cleanEmail)) {
          setPasswordInput('');
          setShowPassword(false);
        } else {
          setLoginError(
            lang === 'te'
              ? 'ఈ ఈమెయిల్‌కు అడ్మిన్ అనుమతి లేదు.'
              : 'Access denied. This account is not authorized as an admin.'
          );
        }
      } catch (err) {
        setLoginError(isReadableAdminAuthError(err, lang));
      } finally {
        setIsLoggingIn(false);
      }
    };

    return (
      <div data-admin-panel="true" className="admin-panel admin-wrapper max-w-lg mx-auto py-6 sm:py-8">
        <div className="rounded-3xl bg-[#1f120b] border border-amber-500/30 shadow-2xl p-5 sm:p-8 space-y-5 text-amber-50">
          <div className="space-y-4">
            <div className="flex items-center justify-end">
              <button
                type="button"
                onClick={onBackToCustomer}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-amber-500/30 bg-[#2d1a10] hover:bg-[#3a2215] text-xs font-semibold text-amber-100 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span>{t.backToCustomer}</span>
              </button>
            </div>
            <div className="flex items-start gap-3.5">
              <BrandLogo className="w-13 h-13 ring-2 ring-amber-400/60 shadow-xs shrink-0" />
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-extrabold text-amber-300 leading-tight">
                  {lang === 'te' ? 'అడ్మిన్ లాగిన్' : 'Admin Login'}
                </h1>
                <p className="text-xs font-bold text-emerald-400 mt-0.5 break-words">
                  MitroSpot · mitrospot.online
                </p>
                <p className="text-xs text-amber-100/75 mt-1 leading-relaxed">
                  {lang === 'te'
                    ? 'అడ్మిన్ ప్యానెల్ ఓపెన్ చేయడానికి మీ అడ్మిన్ ఈమెయిల్ & పాస్‌వర్డ్‌తో సైన్ ఇన్ చేయండి.'
                    : 'Sign in with your authorized Admin Email and Password to open the Admin Panel.'}
                </p>
              </div>
            </div>
          </div>

          {loginError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-500/50 text-xs font-medium text-rose-100 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{loginError}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleEmailLoginSubmit(e)} className="space-y-4">
            <div>
              <label
                htmlFor="care-email-input"
                className="block text-xs font-semibold text-amber-200 mb-1.5"
              >
                {lang === 'te' ? 'అడ్మిన్ ఈమెయిల్ (Admin Email)' : 'Admin Email'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-amber-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="care-email-input"
                  type="email"
                  autoComplete="username"
                  required
                  value={emailInput}
                  onChange={(e) => {
                    setEmailInput(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder={DEFAULT_ADMIN_EMAIL}
                  className="w-full h-12 pl-10 pr-4 rounded-xl bg-[#2c190f] border border-amber-500/35 text-sm text-white placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="care-password-input"
                className="block text-xs font-semibold text-amber-200 mb-1.5"
              >
                {lang === 'te' ? 'పాస్‌వర్డ్ (Password)' : 'Password'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-amber-400/80 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="care-password-input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  value={passwordInput}
                  onChange={(e) => {
                    setPasswordInput(e.target.value);
                    if (loginError) setLoginError('');
                  }}
                  placeholder={
                    lang === 'te' ? 'పాస్‌వర్డ్ నమోదు చేయండి' : 'Enter password'
                  }
                  className="w-full h-12 pl-10 pr-11 rounded-xl bg-[#2c190f] border border-amber-500/35 text-sm text-white placeholder:text-amber-200/40 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg text-amber-300/80 hover:bg-amber-500/15 flex items-center justify-center cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 disabled:opacity-60 text-[#1f120b] text-sm font-extrabold transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shadow-lg"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {isLoggingIn
                  ? lang === 'te'
                    ? 'సైన్ ఇన్ అవుతోంది...'
                    : 'Signing in...'
                  : lang === 'te'
                    ? 'అడ్మిన్ ప్యానెల్ ఓపెన్ చేయండి'
                    : 'Sign In to Admin Panel'}
              </span>
            </button>
          </form>

          <p className="text-[11px] text-amber-200/65 text-center leading-relaxed">
            {lang === 'te'
              ? 'కస్టమర్ బుకింగ్ మరియు కెప్టెన్ రిజిస్ట్రేషన్‌కు లాగిన్ అవసరం లేదు.'
              : 'Customer Booking and Captain Registration remain open without login.'}
          </p>
        </div>
      </div>
    );
  }

  const isPendingStatus = (s: BookingStatus) =>
    s === 'pending' || s === 'available' || s === 'searching_rider';
  const isAcceptedStatus = (s: BookingStatus) =>
    s === 'accepted' || s === 'picked_up' || s === 'out_for_delivery';
  const isCompletedStatus = (s: BookingStatus) => s === 'delivered' || s === 'completed';

  const safeBookings = useMemo(
    () =>
      (Array.isArray(bookings) ? bookings : []).filter((b): b is Booking =>
        Boolean(b && typeof b === 'object')
      ),
    [bookings]
  );

  const directoryCustomerUsers = useMemo<DirectoryUser[]>(() => {
    const countsByPhone = new Map<string, number>();
    for (const b of safeBookings) {
      const digits = String(b.phone || '').replace(/\D/g, '').slice(-10);
      if (digits.length === 10) {
        countsByPhone.set(digits, (countsByPhone.get(digits) ?? 0) + 1);
      }
    }
    return dedupedCustomers.map((c) => {
      const digits = String(c.phone || '').replace(/\D/g, '').slice(-10);
      return {
        id: c.customerId || c.docId || c.uid,
        name: c.name || '',
        phone: digits || c.phone,
        accountType: 'customer' as const,
        totalBookings: digits.length === 10 ? countsByPhone.get(digits) ?? 0 : undefined,
        createdAt: c.createdAtLabel || undefined,
      };
    });
  }, [dedupedCustomers, safeBookings]);

  const {directoryCaptainUsers, captainActionSourceById} = useMemo(() => {
    const sourceMap = new Map<
      string,
      {kind: 'service_captain' | 'partner' | 'technician'; targetId: string}
    >();
    const list: DirectoryUser[] = [];
    const seenIds = new Set<string>();
    const normalizeStatus = (s?: string) =>
      s === 'approved' ? 'approved' : s === 'rejected' ? 'rejected' : 'pending_verification';

    for (const cap of Array.isArray(serviceCaptains) ? serviceCaptains : []) {
      if (!cap || typeof cap !== 'object') continue;
      const targetId = cap.docId || cap.uid;
      const displayId = cap.captainId || targetId;
      if (!displayId || seenIds.has(displayId)) continue;
      seenIds.add(displayId);
      const labels = getCaptainDisplayLabels(cap.serviceType);
      const resolved = resolveCaptainType(cap.serviceType);
      sourceMap.set(displayId, {kind: 'service_captain', targetId});
      list.push({
        id: displayId,
        name: cap.name || '',
        phone: cap.phone || '',
        accountType: 'captain',
        captainRoleTitle: labels.labelEn,
        captainRoleTitleTe: labels.labelTe,
        vehicleCategory: resolved.vehicleCategory,
        verificationStatus: normalizeStatus(cap.status),
        isOnline: Boolean(cap.isOnline),
      });
    }

    for (const p of Array.isArray(partners) ? partners : []) {
      if (!p || typeof p !== 'object') continue;
      const displayId = p.partnerId || p.uid;
      if (!displayId || seenIds.has(displayId)) continue;
      seenIds.add(displayId);
      sourceMap.set(displayId, {kind: 'partner', targetId: p.uid});
      list.push({
        id: displayId,
        name: p.name || '',
        phone: p.phone || '',
        accountType: 'captain',
        captainRoleTitle: p.specialty || 'Delivery Partner',
        captainRoleTitleTe: p.specialtyTe || 'డెలివరీ పార్ట్‌నర్',
        vehicleCategory: 'bike',
        verificationStatus: normalizeStatus(p.status),
        isOnline: Boolean(p.isOnline),
      });
    }

    for (const tech of Array.isArray(technicians) ? technicians : []) {
      if (!tech || typeof tech !== 'object') continue;
      const displayId = tech.partnerId || tech.uid;
      if (!displayId || seenIds.has(displayId)) continue;
      seenIds.add(displayId);
      sourceMap.set(displayId, {kind: 'technician', targetId: tech.uid});
      list.push({
        id: displayId,
        name: tech.name || '',
        phone: tech.phone || '',
        accountType: 'captain',
        captainRoleTitle: tech.specialty || 'Technician Captain',
        captainRoleTitleTe: tech.specialtyTe || 'టెక్నీషియన్ కెప్టెన్',
        vehicleCategory: 'technician',
        verificationStatus: normalizeStatus(tech.status),
        isOnline: Boolean(tech.isOnline),
      });
    }

    return {directoryCaptainUsers: list, captainActionSourceById: sourceMap};
  }, [serviceCaptains, partners, technicians]);

  const handleDirectoryApproveCaptain = (id: string) => {
    const entry = captainActionSourceById.get(id);
    if (!entry) return;
    if (entry.kind === 'service_captain') {
      onUpdateServiceCaptainStatus?.(entry.targetId, 'approved');
    } else if (entry.kind === 'partner') {
      onUpdatePartnerStatus(entry.targetId, 'approved', '');
    } else {
      onUpdateTechnicianStatus(entry.targetId, 'approved');
    }
  };

  const handleDirectoryRejectCaptain = (id: string) => {
    const entry = captainActionSourceById.get(id);
    if (!entry) return;
    if (entry.kind === 'service_captain') {
      onUpdateServiceCaptainStatus?.(entry.targetId, 'rejected');
    } else if (entry.kind === 'partner') {
      onUpdatePartnerStatus(entry.targetId, 'rejected', '');
    } else {
      onUpdateTechnicianStatus(entry.targetId, 'rejected');
    }
  };

  const isBigTruckBooking = (b: Booking): boolean => {
    const hay = `${b.serviceId || ''} ${b.serviceEn || ''} ${b.serviceTe || ''} ${b.notes || ''}`.toLowerCase();
    return Boolean(b.truckSize) || hay.includes('big truck') || hay.includes('big_truck') || hay.includes('బిగ్ ట్రక్');
  };

  const isAutoTrolleyBooking = (b: Booking): boolean => {
    if (isBigTruckBooking(b)) return false;
    const hay = `${b.serviceId || ''} ${b.serviceEn || ''} ${b.serviceTe || ''}`.toLowerCase();
    return hay.includes('trolley') || hay.includes('auto_delivery') || hay.includes('ఆటో ట్రాలీ');
  };

  const isTechnicianBooking = (b: Booking): boolean => {
    if (isBigTruckBooking(b) || isAutoTrolleyBooking(b)) return false;
    return b.type === 'service';
  };

  const isParcelBooking = (b: Booking): boolean => {
    return !isBigTruckBooking(b) && !isAutoTrolleyBooking(b) && !isTechnicianBooking(b);
  };

  const mergedDriversList = useMemo(() => {
    const normPhone = (val: unknown): string =>
      String(val ?? '')
        .replace(/\D/g, '')
        .slice(-10);

    type EnrichedDriver = PartnerProfile & {
      _source?: 'driver' | 'partner' | 'captain' | 'technician';
    };

    const partnerByDocId = new Map<string, PartnerProfile>();
    const partnerByPhone = new Map<string, PartnerProfile>();
    for (const p of Array.isArray(partners) ? partners : []) {
      if (!p || typeof p !== 'object') continue;
      if (p.docId) partnerByDocId.set(p.docId, p);
      const p10 = normPhone(p.phone || p.mobile || p.whatsappNumber);
      if (p10) partnerByPhone.set(p10, p);
    }

    const seenPhones = new Set<string>();
    const seenDocIds = new Set<string>();
    const seenUids = new Set<string>();
    const merged: EnrichedDriver[] = [];

    const track = (rec: PartnerProfile) => {
      const p10 = normPhone(rec.phone || rec.mobile || rec.whatsappNumber);
      if (p10) seenPhones.add(p10);
      if (rec.docId) seenDocIds.add(rec.docId);
      if (rec.uid) seenUids.add(rec.uid);
    };

    for (const d of Array.isArray(drivers) ? drivers : []) {
      if (!d || typeof d !== 'object') continue;
      const d10 = normPhone(d.phone || d.mobile || d.whatsappNumber);
      const match =
        (d.docId && partnerByDocId.get(d.docId)) ||
        (d10 && partnerByPhone.get(d10)) ||
        undefined;
      const combined: EnrichedDriver = match
        ? {
            ...d,
            _source: 'partner',
            isOnline: match.isOnline ?? d.isOnline,
            subscriptionActive: match.subscriptionActive ?? d.subscriptionActive,
            subscriptionExpiresAt: match.subscriptionExpiresAt ?? d.subscriptionExpiresAt,
            rechargeStatus: match.rechargeStatus ?? d.rechargeStatus,
            rechargePlan: match.rechargePlan ?? d.rechargePlan,
            rechargePaidAtMs: match.rechargePaidAtMs ?? d.rechargePaidAtMs,
            rechargeExpiry: match.rechargeExpiry ?? d.rechargeExpiry,
            planId: match.planId ?? d.planId,
            upiTxnRef: match.upiTxnRef ?? d.upiTxnRef,
            vehicleCategory: d.vehicleCategory || match.vehicleCategory,
            vehicleType: d.vehicleType || match.vehicleType,
            selectedVehicles:
              d.selectedVehicles && d.selectedVehicles.length > 0
                ? d.selectedVehicles
                : match.selectedVehicles,
            lat: match.lat ?? d.lat,
            lng: match.lng ?? d.lng,
            lastLocationAt: match.lastLocationAt ?? d.lastLocationAt,
            selfiePhotoDoc:
              d.selfiePhotoDoc || match.selfiePhotoDoc || d.selfieUrl || match.selfieUrl,
            selfieUrl: d.selfieUrl || match.selfieUrl || d.selfiePhotoDoc || match.selfiePhotoDoc,
            aadhaarDoc: d.aadhaarDoc || match.aadhaarDoc,
            aadhaarBackDoc: d.aadhaarBackDoc || match.aadhaarBackDoc,
            licenseDoc: d.licenseDoc || match.licenseDoc,
            licenseBackDoc: d.licenseBackDoc || match.licenseBackDoc,
            rcDoc: d.rcDoc || match.rcDoc,
            insuranceDoc: d.insuranceDoc || match.insuranceDoc,
            fitnessDoc: d.fitnessDoc || match.fitnessDoc,
            vehiclePhotoDoc: d.vehiclePhotoDoc || match.vehiclePhotoDoc,
            createdAtMs: Math.max(d.createdAtMs || 0, match.createdAtMs || 0) || d.createdAtMs,
          }
        : {...d, _source: 'driver'};
      track(combined);
      merged.push(combined);
    }

    for (const p of Array.isArray(partners) ? partners : []) {
      if (!p || typeof p !== 'object') continue;
      const p10 = normPhone(p.phone || p.mobile || p.whatsappNumber);
      if (p.docId && seenDocIds.has(p.docId)) continue;
      if (p.uid && seenUids.has(p.uid)) continue;
      if (p10 && seenPhones.has(p10)) continue;
      track(p);
      merged.push({...p, _source: 'partner'});
    }

    for (const cap of Array.isArray(serviceCaptains) ? serviceCaptains : []) {
      if (!cap || typeof cap !== 'object') continue;
      const c10 = normPhone(cap.phone || cap.mobile || cap.whatsappNumber);
      if (cap.docId && seenDocIds.has(cap.docId)) continue;
      if (cap.uid && seenUids.has(cap.uid)) continue;
      if (c10 && seenPhones.has(c10)) continue;
      const mappedCap: EnrichedDriver = {
        docId: cap.docId,
        uid: cap.uid,
        partnerId: cap.captainId,
        role: cap.serviceType === 'Technician Captain' ? 'technician' : 'partner',
        name: cap.name,
        phone: c10 || cap.phone,
        area: cap.address || 'Hyderabad',
        bikeNumber: cap.vehicleNo || '',
        vehicleType: cap.serviceType,
        vehicleCategory: cap.serviceType,
        passwordHash: '',
        status: cap.status,
        approvalStatus: cap.approvalStatus,
        isApproved: cap.isApproved,
        approved: cap.approved,
        verified: cap.verified,
        isOnline: cap.isOnline,
        lat: cap.lat,
        lng: cap.lng,
        lastLocationAt: cap.lastLocationAt,
        createdAtMs: cap.createdAtMs,
        updatedAtMs: cap.updatedAtMs,
        _source: 'captain',
      };
      track(mappedCap);
      merged.push(mappedCap);
    }

    for (const tech of Array.isArray(technicians) ? technicians : []) {
      if (!tech || typeof tech !== 'object') continue;
      const t10 = normPhone(tech.phone || tech.mobile || tech.whatsappNumber);
      if (tech.docId && seenDocIds.has(tech.docId)) continue;
      if (tech.uid && seenUids.has(tech.uid)) continue;
      if (t10 && seenPhones.has(t10)) continue;
      track(tech);
      merged.push({
        ...tech,
        vehicleType: tech.vehicleType || tech.specialty || 'Technician',
        _source: 'technician',
      });
    }

    return merged.sort((a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0));
  }, [drivers, partners, serviceCaptains, technicians]);

  const normalizeDriverStatus = (d: PartnerProfile): 'pending' | 'approved' | 'rejected' => {
    const raw = String(d.status ?? '').toLowerCase();
    if (raw === 'rejected') return 'rejected';
    if (raw === 'approved' || d.isApproved === true) return 'approved';
    return 'pending';
  };

  const statusCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const d of mergedDriversList) {
      const st = normalizeDriverStatus(d);
      if (st === 'approved') approved++;
      else if (st === 'rejected') rejected++;
      else pending++;
    }
    return {pending, approved, rejected};
  }, [mergedDriversList]);

  const filteredDriversList = useMemo(() => {
    const norm = (val: unknown = '') =>
      String(val)
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
    const cleanQ = norm(driverSearch);
    return mergedDriversList.filter((d) => {
      // సెర్చ్ టైప్ చేస్తుంటే అన్ని ట్యాబ్‌లలో (Pending/Approved/Rejected) వెతికి చూపిస్తుంది
      if (!cleanQ && driverStatusFilter !== 'all' && normalizeDriverStatus(d) !== driverStatusFilter) {
        return false;
      }
      if (!cleanQ) return true;
      return (
        norm(d.name).includes(cleanQ) ||
        norm(d.phone).includes(cleanQ) ||
        norm(d.bikeNumber).includes(cleanQ) ||
        norm(d.partnerId).includes(cleanQ) ||
        norm(d.area).includes(cleanQ)
      );
    });
  }, [mergedDriversList, driverStatusFilter, driverSearch]);

  const handleQuickDriverStatus = async (
    uid: string,
    nextStatus: 'pending' | 'approved' | 'rejected'
  ) => {
    setBusyDriverId(uid);
    try {
      await onUpdatePartnerStatus(uid, nextStatus, '');
    } finally {
      setBusyDriverId(null);
    }
  };

  const pendingCount = safeBookings.filter((b) => isPendingStatus(b.status)).length;
  const acceptedCount = safeBookings.filter((b) => isAcceptedStatus(b.status)).length;
  const completedCount = safeBookings.filter((b) => isCompletedStatus(b.status)).length;
  const totalDriversCount =
    mergedDriversList.length > 0
      ? mergedDriversList.length
      : (driversSummary?.totalRegistered ?? 0);
  const pendingPartnersCount =
    mergedDriversList.length > 0
      ? statusCounts.pending
      : (driversSummary?.pendingApproval ?? 0);
  const approvedDriversCount =
    mergedDriversList.length > 0
      ? statusCounts.approved
      : (driversSummary?.approved ?? 0);
  const rejectedDriversCount =
    mergedDriversList.length > 0
      ? statusCounts.rejected
      : (driversSummary?.rejected ?? 0);
  const gatedOnlineDriversCount = mergedDriversList.filter(
    (p) =>
      p.status === 'approved' &&
      Boolean(p.isOnline) &&
      getCaptainDutyAccess({
        phone: p.phone,
        approvalStatus: p.status,
        isApproved: p.isApproved,
        subscriptionActive: p.subscriptionActive,
        subscriptionExpiresAt: p.subscriptionExpiresAt,
        rechargeExpiry: p.rechargeExpiry,
        rechargeStatus: p.rechargeStatus,
      }).canGoOnline
  ).length;
  const onlineDriversCount =
    mergedDriversList.length > 0
      ? gatedOnlineDriversCount
      : (driversSummary?.onlineDuty ?? 0);
  const bigTruckBookingsCount = safeBookings.filter(isBigTruckBooking).length;
  const technicianBookingsList = safeBookings.filter(isTechnicianBooking);
  const technicianBookingsCount = technicianBookingsList.length;
  const pendingTechsCount = (Array.isArray(technicians) ? technicians : []).filter(
    (tech) => Boolean(tech && typeof tech === 'object') && tech.status === 'pending'
  ).length;
  const techRegistrationUrl = getTechnicianRegistrationShareUrl();

  const dashboardCounts = {
    totalBookings: safeBookings.length,
    pendingBookings: pendingCount,
    acceptedBookings: acceptedCount,
    completedBookings: completedCount,
    totalDrivers: totalDriversCount,
    pendingDrivers: pendingPartnersCount,
    approvedDrivers: approvedDriversCount,
    bigTruckBookings: bigTruckBookingsCount,
    technicianBookings: technicianBookingsCount,
    totalTechnicians: Array.isArray(technicians) ? technicians.length : 0,
    pendingTechnicians: pendingTechsCount,
  };

  const adminSubHistoryRef = useRef(false);

  const pushAdminHistoryView = (viewName: string) => {
    if (typeof window === 'undefined') return;
    const current = (window.history.state as {sspartView?: string} | null)?.sspartView;
    if (current === viewName) return;
    window.history.pushState({sspartView: viewName}, '');
    adminSubHistoryRef.current = true;
  };

  const openVerifierModal = (target: {uid: string; isTech: boolean}) => {
    setVerifierTarget(target);
    pushAdminHistoryView('doc_viewer');
  };

  const closeVerifierModal = () => {
    setVerifierTarget(null);
    if (
      typeof window !== 'undefined' &&
      (window.history.state as {sspartView?: string} | null)?.sspartView === 'doc_viewer'
    ) {
      window.history.back();
    }
  };

  const selectAdminTab = (tab: AdminSectionTab) => {
    setShowCustomers(false);
    setActiveAdminTab(tab);
    if (tab === 'rates') {
      pushAdminHistoryView('cargo_rates');
    } else if (tab !== 'dashboard') {
      pushAdminHistoryView(`admin_${tab}`);
    }
  };

  const handleAdminStepBack = () => {
    if (verifierTarget) {
      closeVerifierModal();
      return;
    }
    if (showCustomers) {
      setShowCustomers(false);
      return;
    }
    if (activeAdminTab !== 'dashboard') {
      const currentState = (
        typeof window !== 'undefined'
          ? (window.history.state as {sspartView?: string} | null)?.sspartView
          : undefined
      );
      setActiveAdminTab('dashboard');
      if (
        currentState === 'cargo_rates' ||
        (typeof currentState === 'string' && currentState.startsWith('admin_'))
      ) {
        window.history.back();
      }
      return;
    }
    onBackToCustomer();
  };

  useEffect(() => {
    if (!isCareAuthenticated) return;
    const handleAdminPopState = (e: PopStateEvent) => {
      const stateView = (e.state as {sspartView?: string} | null)?.sspartView;
      if (stateView === 'doc_viewer_fullscreen') return;
      if (verifierTarget) {
        setVerifierTarget(null);
        return;
      }
      if (showCustomers) {
        setShowCustomers(false);
        return;
      }
      if (activeAdminTab !== 'dashboard' && stateView !== 'cargo_rates' && !(typeof stateView === 'string' && stateView.startsWith('admin_'))) {
        setActiveAdminTab('dashboard');
      }
    };
    window.addEventListener('popstate', handleAdminPopState);
    return () => window.removeEventListener('popstate', handleAdminPopState);
  }, [isCareAuthenticated, verifierTarget, showCustomers, activeAdminTab]);

  const openBookingsWithCategory = (
    cat: 'all' | 'parcel' | 'trolley' | 'big_truck' | 'technician' = 'all'
  ) => {
    setShowCustomers(false);
    setBookingCategoryFilter(cat);
    setStatusFilter('all');
    setActiveAdminTab('bookings');
    pushAdminHistoryView('admin_bookings');
  };

  const openDriversWithFilter = (
    filter: 'all' | 'pending' | 'approved' | 'rejected' = 'all'
  ) => {
    setShowCustomers(false);
    setDriverStatusFilter(filter);
    setDriversViewMode('table');
    setActiveAdminTab('drivers');
    pushAdminHistoryView('admin_drivers');
  };

  const filteredBookings = safeBookings.filter((b) => {
    const matchesCategory =
      bookingCategoryFilter === 'all' ||
      (bookingCategoryFilter === 'big_truck' && isBigTruckBooking(b)) ||
      (bookingCategoryFilter === 'trolley' && isAutoTrolleyBooking(b)) ||
      (bookingCategoryFilter === 'technician' && isTechnicianBooking(b)) ||
      (bookingCategoryFilter === 'parcel' && isParcelBooking(b));
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'pending' && isPendingStatus(b.status)) ||
      (statusFilter === 'accepted' && isAcceptedStatus(b.status)) ||
      (statusFilter === 'completed' && isCompletedStatus(b.status));
    const q = searchTerm.trim().toLowerCase();
    const matchesQuery =
      !q ||
      (b.customer || '').toLowerCase().includes(q) ||
      (b.phone || '').includes(q) ||
      (b.address || '').toLowerCase().includes(q) ||
      (b.serviceEn || '').toLowerCase().includes(q) ||
      (b.serviceTe || '').toLowerCase().includes(q) ||
      (b.truckSize || '').toLowerCase().includes(q);
    return matchesCategory && matchesStatus && matchesQuery;
  });

  const handleCopy = (id: number, phone: string) => {
    onCopyPhone(phone);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const handleCopyTechLink = (url: string, techKey?: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    if (techKey) {
      setCopiedTechPortalId(techKey);
      window.setTimeout(() => setCopiedTechPortalId(null), 1600);
    } else {
      setCopiedTechShare(true);
      window.setTimeout(() => setCopiedTechShare(false), 1600);
    }
  };

  return (
    <div data-admin-panel="true" className="admin-panel admin-wrapper admin-dashboard space-y-6 pb-28">
      {isQuotaExceeded && (
        <div
          role="alert"
          className="rounded-2xl border border-amber-400/70 bg-amber-950/90 text-amber-100 px-4 py-3 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2.5 min-w-0">
            <AlertTriangle className="w-5 h-5 text-amber-300 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs sm:text-sm">
              <p className="font-extrabold text-amber-200">
                {lang === 'te'
                  ? 'రోజువారీ Firestore కోటా పరిమితి ముగిసింది — చివరి క్యాష్ డేటా చూపిస్తున్నాము'
                  : 'Daily Firestore quota limit reached — showing last cached data'}
              </p>
              <p className="text-amber-100/90">
                {lang === 'te'
                  ? `మొత్తం: ${totalDriversCount} · పెండింగ్: ${pendingPartnersCount} · అప్రూవ్డ్: ${approvedDriversCount} · ఆన్‌లైన్: ${onlineDriversCount}. కోటా రీసెట్ అయ్యే వరకు Approve / Reject తాత్కాలికంగా నిలిపివేయబడ్డాయి.`
                  : `Total: ${totalDriversCount} · Pending: ${pendingPartnersCount} · Approved: ${approvedDriversCount} · Online: ${onlineDriversCount}. Approve / Reject actions are paused until daily quota resets.`}
              </p>
            </div>
          </div>
          <a
            href={buildQuotaWhatsAppFallbackUrl(
              `MitroSpot Admin Quota Alert: Total ${totalDriversCount}, Pending ${pendingPartnersCount}, Approved ${approvedDriversCount}, Online ${onlineDriversCount}`
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="shrink-0 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold whitespace-nowrap"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{lang === 'te' ? 'WhatsApp 9491954341' : 'WhatsApp 9491954341'}</span>
          </a>
        </div>
      )}
      <div className="sticky top-0 z-30 -mx-1 px-1 py-1.5 flex items-center justify-between gap-2 bg-[#160c06]/90 backdrop-blur-xs rounded-2xl border border-amber-500/25 shadow-sm">
        <button
          type="button"
          onClick={handleAdminStepBack}
          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#2a1910] hover:bg-[#3a2215] border border-amber-400/45 text-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>
            {activeAdminTab !== 'dashboard' || showCustomers
              ? lang === 'te'
                ? 'వెనక్కి (Dashboard)'
                : 'Back'
              : lang === 'te'
                ? 'హోమ్‌కు వెనక్కి'
                : 'Back'}
          </span>
        </button>
        <span className="text-[11px] font-bold text-amber-200/80 truncate pr-2">
          {showCustomers
            ? lang === 'te'
              ? 'కస్టమర్లు'
              : 'Customers'
            : activeAdminTab === 'rates'
              ? lang === 'te'
                ? 'కార్గో రేట్ సెట్టింగ్స్'
                : 'Cargo Rate Settings'
              : activeAdminTab === 'dashboard'
                ? lang === 'te'
                  ? 'అడ్మిన్ డాష్‌బోర్డ్'
                  : 'Admin Dashboard'
                : activeAdminTab.toUpperCase()}
        </span>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] border border-[#FACC15]/30 text-white p-5 sm:p-6 shadow-[0_20px_48px_-18px_rgba(2,6,23,0.75)]">
        <div className="flex items-center gap-3.5 min-w-0">
          <BrandLogo className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-[#FACC15]/85 shadow-md" />
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-extrabold text-white truncate">
              {t.carePanelTitle}
            </h1>
            <p className="text-xs font-bold text-[#FDE047]">MitroSpot - mitrospot.online</p>
            <p className="text-xs sm:text-sm font-medium text-emerald-300 mt-0.5 flex flex-wrap items-center gap-2">
              <span>{t.careOnlineStatus}</span>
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

          {onRefreshData && (
            <button
              type="button"
              disabled={isRefreshing}
              onClick={() => void onRefreshData('all')}
              title={formatCacheTime(lastUpdatedMs, lang) || undefined}
              className="min-h-[42px] px-3.5 py-2 rounded-xl border border-amber-400/60 bg-[#231107] hover:bg-[#3A1D0D] disabled:opacity-60 text-[#FACC15] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>
                {isRefreshing
                  ? lang === 'te'
                    ? 'రీఫ్రెష్...'
                    : 'Refreshing...'
                  : lang === 'te'
                    ? 'రీఫ్రెష్'
                    : 'Refresh'}
              </span>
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
                  onUpdateStatus(
                    activeAlertBooking?.id ?? 0,
                    'accepted',
                    activeAlertBooking?.docId ?? activeAlertBooking?.bookingId
                  )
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

      <AdminNavTabs
        activeTab={activeAdminTab}
        showCustomers={showCustomers}
        counts={dashboardCounts}
        lang={lang}
        onSelectTab={selectAdminTab}
      />

      <AdminPhoneSearch
        customers={directoryCustomerUsers}
        captains={directoryCaptainUsers}
        onApproveCaptain={handleDirectoryApproveCaptain}
        onRejectCaptain={handleDirectoryRejectCaptain}
      />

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
              {isAdminFirebaseVerified && adminGoogleEmail && (
                <button
                  type="button"
                  onClick={() => void signOutAdminGoogle()}
                  title={adminGoogleEmail}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">{lang === 'te' ? 'ధృవీకరించబడింది' : 'Verified'}</span>
                </button>
              )}
              {onRefreshData && (
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={() => void onRefreshData('customers')}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-amber-300 bg-[#231107] hover:bg-[#3A1D0D] disabled:opacity-60 text-[#FACC15] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{lang === 'te' ? 'రీఫ్రెష్' : 'Refresh'}</span>
                </button>
              )}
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

          {!isAdminFirebaseVerified ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 sm:p-6 space-y-3 text-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                <Lock className="w-6 h-6" />
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                {lang === 'te'
                  ? 'సురక్షిత అడ్మిన్ ధృవీకరణ అవసరం'
                  : 'Admin Security Verification Required'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 max-w-md mx-auto">
                {lang === 'te'
                  ? `కస్టమర్ డేటాను Firestore సెక్యూరిటీ రూల్స్ ద్వారా రక్షించాము. అన్ని రిజిస్టర్ అయిన కస్టమర్లను చూడటానికి దయచేసి మీ అడ్మిన్ Google ఖాతా (${ADMIN_VERIFIED_EMAIL}) తో ధృవీకరించండి.`
                  : `Customer records are strictly protected by Firestore Security Rules. Verify with your authorized admin Google account (${ADMIN_VERIFIED_EMAIL}) to load all registered customers.`}
              </p>
              {googleVerifyError && (
                <p role="alert" className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 max-w-md mx-auto">
                  {googleVerifyError}
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleVerifyGoogleAdmin()}
                disabled={isVerifyingGoogleAdmin}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#0F172A] hover:bg-[#1E293B] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer tap-spring"
              >
                <ShieldCheck className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span>
                  {isVerifyingGoogleAdmin
                    ? lang === 'te'
                      ? 'ధృవీకరిస్తున్నాము...'
                      : 'Verifying...'
                    : lang === 'te'
                      ? 'Google తో అడ్మిన్ ధృవీకరించండి'
                      : 'Verify Admin with Google'}
                </span>
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-indigo-950 text-white p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-slate-300 font-medium">
                    {t.careTotalCustomersLabel}
                  </p>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-emerald-300 mt-1">
                    {typeof customersTotalCount === 'number'
                      ? customersTotalCount
                      : dedupedCustomers.length}
                  </p>
                  {typeof customersTotalCount === 'number' &&
                    customersTotalCount > customers.length && (
                      <p className="text-[11px] text-slate-300/90 mt-1">
                        {lang === 'te'
                          ? `తాజా ${customers.length} మంది చూపిస్తున్నాము`
                          : `Showing latest ${customers.length} of ${customersTotalCount}`}
                      </p>
                    )}
                </div>
                <div className="rounded-xl bg-emerald-950 text-white p-3.5 sm:p-4">
                  <p className="text-[11px] sm:text-xs text-emerald-200 font-medium">
                    {lang === 'te' ? 'ఈరోజు కొత్త రిజిస్ట్రేషన్లు' : "Today's Registrations"}
                  </p>
                  <p className="font-mono text-2xl sm:text-3xl font-extrabold tabular-nums text-[#FACC15] mt-1">
                    {todayRegistrationsCount}
                  </p>
                </div>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder={
                    lang === 'te'
                      ? 'పేరు, మొబైల్ నంబర్ లేదా కస్టమర్ ID తో వెతకండి...'
                      : 'Search by name, mobile number, or customer ID...'
                  }
                  aria-label="Search registered customers"
                  className="w-full h-11 pl-10 pr-10 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
                {customerSearch && (
                  <button
                    type="button"
                    onClick={() => setCustomerSearch('')}
                    aria-label="Clear customer search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {customersError && (
                <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm text-rose-800">
                  {customersError}
                </div>
              )}

              {filteredCustomers.length === 0 ? (
                <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs sm:text-sm text-slate-500">
                  {customerSearch.trim()
                    ? lang === 'te'
                      ? 'మీ శోధనకు సరిపోలే కస్టమర్లు దొరకలేదు.'
                      : 'No registered customers match your search.'
                    : t.careCustomersEmpty}
                </div>
              ) : (
                <>
                  <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs sm:text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 text-xs font-semibold">
                        <tr>
                          <th className="py-3 px-4">{t.careColCustomerName}</th>
                          <th className="py-3 px-4">{t.careColPhone}</th>
                          <th className="py-3 px-4 whitespace-nowrap">{lang === 'te' ? 'కస్టమర్ ID' : 'Customer ID'}</th>
                          <th className="py-3 px-4 whitespace-nowrap">{t.careColJoinDate}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredCustomers.map((c) => {
                          const cleanPhone = c.phone.replace(/\D/g, '').slice(-10);
                          const hasPhone = cleanPhone.length === 10;
                          const displayName = c.name.trim() || t.careGuestVisitorLabel;
                          const displayEmail = (c.email ?? '').trim();
                          const displayAddr = c.pickupAddress.trim() || c.location.trim();
                          const displayId = c.customerId || c.docId || c.uid;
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
                            <tr key={`${c.docId}-${cleanPhone}`} className="hover:bg-slate-50/70 transition-colors">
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
                              <td className="py-3 px-4">
                                <span className="font-mono text-xs font-semibold text-slate-700 break-all">
                                  {displayId}
                                </span>
                                <span className="block text-[11px] text-emerald-700 font-semibold mt-0.5 capitalize">
                                  {c.status || 'active'}
                                </span>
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
                    {filteredCustomers.map((c) => {
                      const cleanPhone = c.phone.replace(/\D/g, '').slice(-10);
                      const hasPhone = cleanPhone.length === 10;
                      const displayName = c.name.trim() || t.careGuestVisitorLabel;
                      const displayEmail = (c.email ?? '').trim();
                      const displayAddr = c.pickupAddress.trim() || c.location.trim();
                      const displayId = c.customerId || c.docId || c.uid;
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
                          key={`m-${c.docId}-${cleanPhone}`}
                          className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 min-w-0">
                                <User className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                                <span className="text-sm font-bold text-slate-900 truncate">
                                  {displayName}
                                </span>
                              </div>
                              <p className="text-[11px] font-mono text-slate-500 mt-0.5 break-all">
                                ID: {displayId} · <span className="text-emerald-700 font-semibold capitalize">{c.status || 'active'}</span>
                              </p>
                            </div>
                            <span className="text-[11px] text-slate-500 font-mono tabular-nums shrink-0 text-right">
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
            </>
          )}
        </section>
      )}

      {!showCustomers && activeAdminTab === 'dashboard' && (
        <div className="space-y-4">
          <AdminDashboardHome
            counts={dashboardCounts}
            lang={lang}
            onOpenBookings={openBookingsWithCategory}
            onOpenDrivers={openDriversWithFilter}
            onOpenTechnicians={() => selectAdminTab('technicians')}
            onOpenRates={() => selectAdminTab('rates')}
            onOpenZones={() => selectAdminTab('zones')}
          />
          <SpotBikeRideToggle currentUserPhone={CARE_PHONE} onNotify={onNotify} />
          <AdminTestBookingsPurgeCard
            lang={lang}
            onNotify={onNotify}
            onPurgeComplete={onRefreshData}
          />
        </div>
      )}

      {!showCustomers && activeAdminTab === 'rates' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#1e120a] border border-amber-700/55 p-4 sm:p-5 text-white shadow-md">
            <div className="flex flex-wrap items-center gap-2.5 mb-2">
              <button
                type="button"
                onClick={handleAdminStepBack}
                className="min-h-[34px] px-3 py-1 rounded-lg bg-[#2f1d12] hover:bg-[#3f2719] border border-amber-500/45 text-amber-200 text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{lang === 'te' ? 'వెనక్కి' : 'Back'}</span>
              </button>
              <h2 className="text-base sm:text-lg font-extrabold text-[#FACC15]">
                {lang === 'te' ? 'రేట్ కార్డ్ & ధరలు' : 'Rate Card & Pricing'}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
              <div className="rounded-xl bg-[#2a1a10] border border-amber-800/60 p-3">
                <p className="text-[11px] text-amber-300 font-bold">
                  {lang === 'te' ? 'పార్సెల్ / డెలివరీ' : 'Parcel & Delivery'}
                </p>
                <p className="font-mono text-lg font-extrabold text-white mt-0.5">₹30 / 3 km</p>
                <p className="text-[11px] text-emerald-300">+ ₹8 / extra km</p>
              </div>
              <div className="rounded-xl bg-[#2a1a10] border border-amber-800/60 p-3">
                <p className="text-[11px] text-amber-300 font-bold">
                  {lang === 'te' ? 'టెక్నీషియన్ విజిట్' : 'Technician Service'}
                </p>
                <p className="font-mono text-lg font-extrabold text-white mt-0.5">₹199</p>
                <p className="text-[11px] text-amber-200/80">
                  {lang === 'te' ? 'అన్ని హోమ్ సర్వీసులు' : 'Home service visit charge'}
                </p>
              </div>
              <div className="rounded-xl bg-[#2a1a10] border border-amber-800/60 p-3">
                <p className="text-[11px] text-amber-300 font-bold">
                  {lang === 'te' ? 'బిగ్ ట్రక్ సైజులు' : 'Big Truck Sizes'}
                </p>
                <p className="font-mono text-sm font-extrabold text-white mt-1">
                  10–16 Ft &amp; 16–20 Ft
                </p>
                <p className="text-[11px] text-amber-200/80">
                  {lang === 'te' ? 'కింద లైవ్ రేట్లు మార్చండి' : 'Edit live cargo rates below'}
                </p>
              </div>
            </div>
          </div>
          <SpotBikeRideToggle currentUserPhone={CARE_PHONE} onNotify={onNotify} />
          <RateCardAdminPanel
            currentUserPhone={CARE_PHONE}
            onNotify={onNotify}
            onRatesSaved={onCargoRatesSaved}
            defaultExpanded={true}
            onBack={handleAdminStepBack}
          />
          <AdminCourierRatesPanel onNotify={onNotify} />
        </div>
      )}

      {!showCustomers && activeAdminTab === 'zones' && (
        <AdminZonesPanel
          drivers={mergedDriversList}
          technicians={Array.isArray(technicians) ? technicians : []}
          bookings={safeBookings}
          lang={lang}
          onJumpToDrivers={() => openDriversWithFilter('all')}
          onJumpToBookings={(zoneQuery) => {
            setSearchTerm(zoneQuery);
            openBookingsWithCategory('all');
          }}
        />
      )}

      {!showCustomers && activeAdminTab === 'drivers' && (
        <div className="admin-drivers-panel space-y-4 pb-28">
          <section aria-labelledby="partner-approvals-heading" className="bento-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 text-[#1D6FB8] flex items-center justify-center shrink-0">
                  <Bike className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="partner-approvals-heading" className="text-base font-bold text-slate-900">
                    {lang === 'te' ? 'డ్రైవర్లు & కెప్టెన్లు' : 'Drivers & Captains'} ({totalDriversCount})
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">{t.carePartnerApprovalsSub}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                {pendingPartnersCount > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold whitespace-nowrap">
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {pendingPartnersCount} {t.partnerStatusPending}
                    </span>
                  </span>
                )}
                {onRefreshData && (
                  <button
                    type="button"
                    disabled={isRefreshing}
                    onClick={() => void onRefreshData('drivers')}
                    className="min-h-[32px] px-3 py-1 rounded-xl border border-amber-400/50 bg-[#231107] hover:bg-[#3A1D0D] disabled:opacity-60 text-[#FACC15] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                    <span>{lang === 'te' ? 'రీఫ్రెష్' : 'Refresh'}</span>
                  </button>
                )}
                {(drivers.length > 0 || partners.length > 0) && (
                  <div className="inline-flex rounded-lg border border-amber-700/40 bg-[#1e120a] p-0.5 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setDriversViewMode('directory')}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                        driversViewMode === 'directory'
                          ? 'bg-amber-500 text-black'
                          : 'text-amber-200 hover:text-white'
                      }`}
                    >
                      {lang === 'te' ? 'డైరెక్టరీ' : 'Directory'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDriversViewMode('table')}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                        driversViewMode === 'table'
                          ? 'bg-amber-500 text-black'
                          : 'text-amber-200 hover:text-white'
                      }`}
                    >
                      {lang === 'te' ? 'టేబుల్' : 'Table'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDriversViewMode('cards')}
                      className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                        driversViewMode === 'cards'
                          ? 'bg-amber-500 text-black'
                          : 'text-amber-200 hover:text-white'
                      }`}
                    >
                      {lang === 'te' ? 'కార్డ్స్' : 'Cards'}
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Live Registered Drivers Summary Header */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-slate-600">
                  {lang === 'te' ? 'మొత్తం రిజిస్టర్ అయినవారు' : 'Total Registered'}
                </p>
                <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900 mt-0.5">
                  {totalDriversCount}
                </p>
              </div>
              <div className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-amber-800">
                  {lang === 'te' ? 'పెండింగ్ అప్రూవల్' : 'Pending Approval'}
                </p>
                <p className="text-xl font-extrabold font-mono tabular-nums text-amber-900 mt-0.5">
                  {pendingPartnersCount}
                </p>
              </div>
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-emerald-800">
                  {lang === 'te' ? 'అప్రూవ్డ్ డ్రైవర్లు' : 'Approved'}
                </p>
                <p className="text-xl font-extrabold font-mono tabular-nums text-emerald-900 mt-0.5">
                  {approvedDriversCount}
                </p>
              </div>
              <div className="rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5">
                <p className="text-[11px] font-semibold text-sky-800">
                  {lang === 'te' ? 'ఆన్‌లైన్ డ్యూటీ' : 'Online Duty'}
                </p>
                <p className="text-xl font-extrabold font-mono tabular-nums text-sky-900 mt-0.5">
                  {onlineDriversCount}
                </p>
              </div>
            </div>

            {/* Separated Driver Approval Status Tabs (no mixing between Pending, Approved, and Rejected) */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setDriverStatusFilter('pending');
                    onDriverStatusFilterChange?.('pending');
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                    driverStatusFilter === 'pending'
                      ? 'bg-[#d97706] border-[#d97706] text-white shadow-sm'
                      : 'bg-[#fffbeb] border-[#d97706] text-[#92400e] hover:bg-amber-100'
                  }`}
                >
                  {lang === 'te'
                    ? `పెండింగ్ (అప్రూవల్ కానివి) — ${pendingPartnersCount}`
                    : `Pending (Unapproved) — ${pendingPartnersCount}`}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDriverStatusFilter('approved');
                    onDriverStatusFilterChange?.('approved');
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                    driverStatusFilter === 'approved'
                      ? 'bg-[#16a34a] border-[#16a34a] text-white shadow-sm'
                      : 'bg-[#f0fdf4] border-[#16a34a] text-[#166534] hover:bg-emerald-100'
                  }`}
                >
                  {lang === 'te'
                    ? `అప్రూవ్ అయిన డ్రైవర్లు — ${approvedDriversCount}`
                    : `Approved Drivers — ${approvedDriversCount}`}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDriverStatusFilter('rejected');
                    onDriverStatusFilterChange?.('rejected');
                  }}
                  className={`px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border transition cursor-pointer ${
                    driverStatusFilter === 'rejected'
                      ? 'bg-[#dc2626] border-[#dc2626] text-white shadow-sm'
                      : 'bg-[#fef2f2] border-[#dc2626] text-[#991b1b] hover:bg-rose-100'
                  }`}
                >
                  {lang === 'te'
                    ? `రిజెక్ట్ / హోల్డ్ — ${rejectedDriversCount}`
                    : `Rejected / Hold — ${rejectedDriversCount}`}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDriverStatusFilter('all');
                    onDriverStatusFilterChange?.('all');
                  }}
                  className={`px-3 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                    driverStatusFilter === 'all'
                      ? 'bg-[#1e120a] border-amber-500 text-[#FACC15]'
                      : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'te' ? `అందరూ (${totalDriversCount})` : `All (${totalDriversCount})`}
                </button>

                {onEnforceRechargeGate && (
                  <button
                    type="button"
                    disabled={isQuotaExceeded || isEnforcingGate}
                    onClick={async () => {
                      setIsEnforcingGate(true);
                      try {
                        await onEnforceRechargeGate();
                      } finally {
                        setIsEnforcingGate(false);
                      }
                    }}
                    className="sm:ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-[#0d2244] text-xs font-extrabold border border-amber-600/40 shadow-sm transition cursor-pointer whitespace-nowrap"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isEnforcingGate
                        ? 'Enforcing...'
                        : 'Enforce ₹399 Gate (Set Unpaid Online Drivers Offline)'}
                    </span>
                  </button>
                )}
              </div>

              {/* Search Drivers (16px mobile-safe input) */}
              <div className="relative max-w-md w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={driverSearch}
                  onChange={(e) => setDriverSearch(e.target.value)}
                  placeholder={
                    lang === 'te'
                      ? 'పేరు, ఫోన్ లేదా బండి నంబర్ సెర్చ్ చేయండి...'
                      : 'Search by name, phone, or vehicle number...'
                  }
                  aria-label="Search drivers"
                  className="w-full rounded-xl border border-slate-300 bg-white pl-10 pr-9 py-2.5 text-base font-medium text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
                />
                {driverSearch && (
                  <button
                    type="button"
                    onClick={() => setDriverSearch('')}
                    aria-label="Clear driver search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {driversError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2 text-xs text-red-700 font-medium">
                {driversError}
              </div>
            )}

            {driversViewMode === 'directory' ? (
              <AdminDriversList
                isRefreshing={isRefreshing}
                onRefresh={onRefreshData ? () => onRefreshData('drivers') : undefined}
                drivers={mergedDriversList.map((d) => ({
                  id: d.docId || d.uid,
                  uid: d.uid,
                  docId: d.docId,
                  partnerId: d.partnerId || d.driverId,
                  name: d.name,
                  phone: d.phone,
                  area: d.area,
                  registerDate: d.registerDate,
                  createdAtMs: d.createdAtMs,
                  status: normalizeDriverStatus(d),
                  isApproved: d.isApproved,
                  isOnline: d.isOnline,
                  rechargeStatus: d.rechargeStatus,
                  source: d._source,
                  vehicleNumber: d.bikeNumber,
                  bikeNumber: d.bikeNumber,
                  vehicleType: d.vehicleType,
                  vehicleCategory: d.vehicleCategory,
                  aadhaarDoc: d.aadhaarDoc,
                  licenseDoc: d.licenseDoc,
                  selfieUrl: d.selfieUrl || d.selfiePhotoDoc,
                  vehiclePhotoDoc: d.vehiclePhotoDoc,
                  rcDoc: d.rcDoc,
                  insuranceDoc: d.insuranceDoc,
                  fitnessDoc: d.fitnessDoc,
                  rcStatus: d.vehicleDocsStatus?.rc || (d.rcDoc ? 'Uploaded' : '-'),
                  permitStatus: d.vehicleDocsStatus?.permit || '-',
                  insuranceStatus:
                    d.vehicleDocsStatus?.insurance || (d.insuranceDoc ? 'Uploaded' : '-'),
                  fitnessStatus: d.vehicleDocsStatus?.fitness || (d.fitnessDoc ? 'Uploaded' : '-'),
                  vehicleDocsStatus: d.vehicleDocsStatus,
                }))}
                onApprove={(driver) => {
                  const targetId = driver.uid || driver.docId || driver.id;
                  if (!targetId) return;
                  if (driver.source === 'captain') {
                    onUpdateServiceCaptainStatus?.(driver.docId || targetId, 'approved');
                  } else if (driver.source === 'technician') {
                    onUpdateTechnicianStatus(targetId, 'approved');
                  } else {
                    void handleQuickDriverStatus(targetId, 'approved');
                  }
                }}
                onReject={(driver) => {
                  const targetId = driver.uid || driver.docId || driver.id;
                  if (!targetId) return;
                  if (driver.source === 'captain') {
                    onUpdateServiceCaptainStatus?.(driver.docId || targetId, 'rejected');
                    return;
                  }
                  if (driver.source === 'technician') {
                    onUpdateTechnicianStatus(targetId, 'rejected');
                    return;
                  }
                  const found = mergedDriversList.find(
                    (d) => d.uid === targetId || d.docId === targetId
                  );
                  if (found) {
                    setRejectTarget(found);
                    setRejectReason(found.rejectionReason || '');
                  } else {
                    void handleQuickDriverStatus(targetId, 'rejected');
                  }
                }}
                onResetPending={(driver) => {
                  const targetId = driver.uid || driver.docId || driver.id;
                  if (!targetId) return;
                  if (driver.source === 'captain') {
                    onUpdateServiceCaptainStatus?.(driver.docId || targetId, 'pending');
                  } else if (driver.source === 'technician') {
                    onUpdateTechnicianStatus(targetId, 'pending');
                  } else {
                    void handleQuickDriverStatus(targetId, 'pending');
                  }
                }}
              />
            ) : filteredDriversList.length === 0 ? (
              <div className="border border-dashed border-slate-300 rounded-xl bg-slate-50 p-6 text-center text-sm font-medium text-slate-600">
                {lang === 'te'
                  ? 'ఈ విభాగంలో డ్రైవర్లు ఎవరూ లేరు.'
                  : driverStatusFilter === 'pending'
                    ? 'No pending driver approvals in this section.'
                    : 'No drivers found in this section.'}
              </div>
            ) : driversViewMode === 'table' ? (
              <AdminDriversTable
                drivers={filteredDriversList}
                lang={lang}
                isQuotaExceeded={isQuotaExceeded}
                summaryCounts={{
                  total: totalDriversCount,
                  pending: pendingPartnersCount,
                  approved: approvedDriversCount,
                  online: onlineDriversCount,
                }}
                onUpdateDriverStatus={onUpdatePartnerStatus}
                onVerifyDriverRecharge={onVerifyDriverRecharge}
                onUpdateVehicleDocStatus={(uid, docKey, status) =>
                  onUpdatePartnerVehicleDocStatus?.(uid, docKey, status)
                }
                onEditDriver={(uid, updates) => onEditPartner?.(uid, updates)}
                onDeleteDriver={(uid) => onDeletePartner?.(uid)}
                onOpenFullVerifier={(driver) =>
                  openVerifierModal({uid: driver.uid, isTech: false})
                }
              />
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredDriversList
                  .map((p) => {
                    const cardTone =
                      p.status === 'pending'
                        ? 'border-amber-300 bg-amber-50/40'
                        : p.status === 'approved'
                          ? 'border-emerald-200 bg-emerald-50/25'
                          : 'border-rose-200 bg-rose-50/30';
                    const partnerDocEntries = [
                      {
                        key: 'aadhaar' as const,
                        label: lang === 'te' ? 'ఆధార్' : 'Aadhaar',
                        fullLabel: t.careAadhaarLabel,
                        url: p.aadhaarDoc,
                        docType: p.aadhaarDocType,
                        accent: 'text-[#1D6FB8]',
                        hoverBorder: 'hover:border-[#1D6FB8]',
                        pdfBg: 'bg-blue-50/70',
                        Icon: IdCard,
                      },
                      {
                        key: 'license' as const,
                        label: lang === 'te' ? 'లైసెన్స్' : 'DL',
                        fullLabel: t.careLicenseLabel,
                        url: p.licenseDoc,
                        docType: p.licenseDocType,
                        accent: 'text-[#EA580C]',
                        hoverBorder: 'hover:border-[#EA580C]',
                        pdfBg: 'bg-orange-50/70',
                        Icon: FileBadge,
                      },
                      {
                        key: 'rc' as const,
                        label: 'RC',
                        fullLabel: lang === 'te' ? 'ఆర్.సి (RC)' : 'RC Copy',
                        url: p.rcDoc,
                        docType: p.rcDocType,
                        accent: 'text-indigo-700',
                        hoverBorder: 'hover:border-indigo-500',
                        pdfBg: 'bg-indigo-50/70',
                        Icon: FileText,
                      },
                      {
                        key: 'insurance' as const,
                        label: lang === 'te' ? 'ఇన్సూరెన్స్' : 'Insurance',
                        fullLabel: lang === 'te' ? 'ఇన్సూరెన్స్' : 'Vehicle Insurance',
                        url: p.insuranceDoc,
                        docType: p.insuranceDocType,
                        accent: 'text-emerald-700',
                        hoverBorder: 'hover:border-emerald-500',
                        pdfBg: 'bg-emerald-50/70',
                        Icon: ShieldCheck,
                      },
                      {
                        key: 'fitness' as const,
                        label: lang === 'te' ? 'ఫిట్‌నెస్' : 'Fitness',
                        fullLabel: lang === 'te' ? 'ఫిట్‌నెస్ సర్టిఫికెట్' : 'Fitness Certificate',
                        url: p.fitnessDoc,
                        docType: p.fitnessDocType,
                        accent: 'text-teal-700',
                        hoverBorder: 'hover:border-teal-500',
                        pdfBg: 'bg-teal-50/70',
                        Icon: FileCheck2,
                      },
                      {
                        key: 'vehiclePhoto' as const,
                        label: lang === 'te' ? 'వెహికల్ ఫోటో' : 'Vehicle',
                        fullLabel: lang === 'te' ? 'వెహికల్ ఫోటో' : 'Vehicle Photo',
                        url: p.vehiclePhotoDoc,
                        docType: p.vehiclePhotoDocType,
                        accent: 'text-amber-700',
                        hoverBorder: 'hover:border-amber-500',
                        pdfBg: 'bg-amber-50/70',
                        Icon: Truck,
                      },
                      {
                        key: 'selfiePhoto' as const,
                        label: lang === 'te' ? 'సెల్ఫీ' : 'Selfie',
                        fullLabel: lang === 'te' ? 'సెల్ఫీ ఫోటో' : 'Selfie Photo',
                        url: p.selfiePhotoDoc,
                        docType: p.selfiePhotoDocType,
                        accent: 'text-rose-700',
                        hoverBorder: 'hover:border-rose-500',
                        pdfBg: 'bg-rose-50/70',
                        Icon: Camera,
                      },
                    ] as const;
                    const uploadedDocCount = partnerDocEntries.filter((d) =>
                      isSafeDocumentUrl(d.url)
                    ).length;
                    return (
                      <article
                        key={p.uid}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${cardTone}`}
                      >
                        <div className="space-y-2.5">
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
                                {formatVehicleModelBadge(p, lang) && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-sky-100 border border-sky-200 px-1.5 py-0.5 text-[10px] font-bold text-sky-800">
                                    {formatVehicleModelBadge(p, lang)}
                                  </span>
                                )}
                                {p.truckSize && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-[#231107] border border-[#FACC15]/60 px-1.5 py-0.5 text-[10px] font-bold text-[#FACC15]">
                                    {p.truckSize}
                                  </span>
                                )}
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

                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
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

                              {(p.kycStatus === 'pending_offline' || p.kycMode === 'offline') &&
                                p.status === 'pending' && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-200/80 text-amber-950 border border-amber-400 whitespace-nowrap">
                                    Offline KYC Pending
                                  </span>
                                )}

                              {p.status === 'approved' && (() => {
                                const rcGate = getCaptainDutyAccess({
                                  phone: p.phone,
                                  approvalStatus: p.status,
                                  isApproved: p.isApproved,
                                  subscriptionActive: p.subscriptionActive,
                                  subscriptionExpiresAt: p.subscriptionExpiresAt,
                                  rechargeExpiry: p.rechargeExpiry,
                                  rechargeStatus: p.rechargeStatus,
                                });
                                const isActiveRecharge = rcGate.canGoOnline;
                                return (
                                  <>
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border whitespace-nowrap ${
                                        isActiveRecharge
                                          ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                                          : 'bg-amber-100 text-amber-950 border-amber-300'
                                      }`}
                                    >
                                      <IndianRupee className="w-3 h-3 shrink-0" />
                                      <span>
                                        {rcGate.reason === 'DEV_TEST_BYPASS'
                                          ? 'Test Mode (Free)'
                                          : isActiveRecharge
                                            ? `Recharge: Active (${rcGate.daysLeft}d)`
                                            : rcGate.isExpired
                                              ? 'Recharge: Expired'
                                              : 'Recharge: Pending ₹399'}
                                      </span>
                                    </span>
                                    <span
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                        p.isOnline && isActiveRecharge
                                          ? 'bg-emerald-600 text-white border-emerald-700'
                                          : 'bg-slate-100 text-slate-600 border-slate-200'
                                      }`}
                                    >
                                      <Power className="w-3 h-3" />
                                      <span>
                                        {p.isOnline && isActiveRecharge
                                          ? t.partnerDutyOnLabel
                                          : t.partnerDutyOffLabel}
                                      </span>
                                    </span>
                                  </>
                                );
                              })()}
                            </div>
                          </div>

                          {p.status === 'rejected' && p.rejectionReason?.trim() && (
                            <div className="rounded-lg bg-rose-100/80 border border-rose-300 px-3 py-2 text-xs text-rose-900 font-semibold">
                              <span className="font-bold">
                                {lang === 'te' ? 'రిజెక్ట్ కారణం: ' : 'Rejection Reason: '}
                              </span>
                              <span>{p.rejectionReason.trim()}</span>
                            </div>
                          )}

                          {p.houseAddress && (
                            <div className="rounded-lg bg-white/90 border border-slate-200 p-2.5 text-xs text-slate-700 flex items-start gap-2">
                              <Home className="w-3.5 h-3.5 text-[#1D6FB8] shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block">
                                  {t.careHouseAddressLabel}:
                                </span>
                                <span className="break-words">{p.houseAddress}</span>
                              </div>
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                              <span>
                                {lang === 'te'
                                  ? 'అప్‌లోడ్ చేసిన డాక్యుమెంట్లు'
                                  : 'Uploaded Documents'}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  uploadedDocCount === 7
                                    ? 'bg-emerald-100 text-emerald-800'
                                    : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {uploadedDocCount} / 7
                              </span>
                            </div>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                              {partnerDocEntries.map((docItem) => {
                                const hasDoc = isSafeDocumentUrl(docItem.url);
                                const isPdf =
                                  hasDoc && isPdfDocUrl(docItem.url, docItem.docType);
                                const DocIcon = docItem.Icon;
                                return hasDoc ? (
                                  <button
                                    key={docItem.key}
                                    type="button"
                                    onClick={() =>
                                      setInspectedDocModal({profile: p, kind: docItem.key})
                                    }
                                    className={`text-left rounded-lg border border-slate-200 bg-white overflow-hidden transition-colors cursor-pointer ${docItem.hoverBorder}`}
                                  >
                                    {isPdf ? (
                                      <div
                                        className={`w-full h-16 ${docItem.pdfBg} flex flex-col items-center justify-center gap-0.5 ${docItem.accent}`}
                                      >
                                        <FileText className="w-5 h-5" />
                                        <span className="text-[9px] font-extrabold uppercase tracking-wider">
                                          PDF
                                        </span>
                                      </div>
                                    ) : (
                                      <img
                                        src={docItem.url}
                                        alt={docItem.fullLabel}
                                        className="w-full h-16 object-cover"
                                      />
                                    )}
                                    <p className="px-2 py-1 text-[10px] font-bold text-slate-700 truncate flex items-center gap-1">
                                      <DocIcon className={`w-3 h-3 shrink-0 ${docItem.accent}`} />
                                      <span className="truncate">{docItem.label}</span>
                                    </p>
                                  </button>
                                ) : (
                                  <div
                                    key={docItem.key}
                                    className="rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-2 flex flex-col items-center justify-center gap-1 text-slate-400 min-h-[82px]"
                                  >
                                    <DocIcon className="w-4 h-4 opacity-50" />
                                    <span className="text-[10px] font-bold truncate max-w-full">
                                      {docItem.label}
                                    </span>
                                    <span className="text-[9px] uppercase font-semibold text-rose-500">
                                      {lang === 'te' ? 'లేదు' : 'Missing'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                          <button
                            type="button"
                            disabled={uploadedDocCount === 0}
                            onClick={() =>
                              setInspectedDocModal({
                                profile: p,
                                kind:
                                  partnerDocEntries.find((d) => isSafeDocumentUrl(d.url))?.key ??
                                  'aadhaar',
                              })
                            }
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                              uploadedDocCount > 0
                                ? 'bg-white border-blue-200 hover:bg-blue-50 text-[#1D6FB8] cursor-pointer'
                                : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>
                              {lang === 'te'
                                ? `డాక్యుమెంట్లు (${uploadedDocCount}/7)`
                                : `Inspect Docs (${uploadedDocCount}/7)`}
                            </span>
                          </button>
                          {onAdminUploadCaptainDoc && (
                            <button
                              type="button"
                              onClick={() => setVerifierTarget({uid: p.uid, isTech: false})}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                              <span>{lang === 'te' ? 'వెరిఫై / అప్‌లోడ్' : 'Verify / Upload'}</span>
                            </button>
                          )}
                          {normalizeDriverStatus(p) !== 'approved' && (
                            <button
                              type="button"
                              disabled={isQuotaExceeded || busyDriverId === p.uid}
                              onClick={() => void handleQuickDriverStatus(p.uid, 'approved')}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#16a34a] hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>Approve</span>
                            </button>
                          )}
                          {normalizeDriverStatus(p) !== 'pending' && (
                            <button
                              type="button"
                              disabled={isQuotaExceeded || busyDriverId === p.uid}
                              onClick={() => void handleQuickDriverStatus(p.uid, 'pending')}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <Clock className="w-3.5 h-3.5" />
                              <span>{lang === 'te' ? 'పెండింగ్‌కు మార్చు' : 'Move to Pending'}</span>
                            </button>
                          )}
                          {normalizeDriverStatus(p) === 'approved' &&
                            onVerifyDriverRecharge &&
                            !getCaptainDutyAccess({
                              phone: p.phone,
                              approvalStatus: p.status,
                              isApproved: p.isApproved,
                              subscriptionActive: p.subscriptionActive,
                              subscriptionExpiresAt: p.subscriptionExpiresAt,
                              rechargeExpiry: p.rechargeExpiry,
                              rechargeStatus: p.rechargeStatus,
                            }).canGoOnline && (
                              <button
                                type="button"
                                disabled={isQuotaExceeded}
                                onClick={() => void onVerifyDriverRecharge(p.uid)}
                                className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#f6c41c] hover:bg-[#eab308] disabled:opacity-50 text-[#0d2244] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                              >
                                <IndianRupee className="w-3.5 h-3.5 shrink-0" />
                                <span>Verify ₹399 Recharge</span>
                              </button>
                            )}
                          {normalizeDriverStatus(p) !== 'rejected' && (
                            <button
                              type="button"
                              disabled={isQuotaExceeded || busyDriverId === p.uid}
                              onClick={() => {
                                setRejectTarget(p);
                                setRejectReason(p.rejectionReason ?? '');
                              }}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#dc2626] hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{t.careCourierRejectBtn}</span>
                            </button>
                          )}
                          <a
                            href={`tel:${p.phone}`}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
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
        </div>
      )}

      {!showCustomers && activeAdminTab === 'technicians' && (
        <div className="space-y-4">
          <section className="rounded-2xl bg-[#1e120a] border border-amber-700/55 p-4 sm:p-5 space-y-3 text-white shadow-md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold text-[#FACC15] flex items-center gap-2">
                  <Wrench className="w-4 h-4" />
                  <span>
                    {lang === 'te'
                      ? `టెక్నీషియన్ బుకింగ్‌లు (₹199 రిక్వెస్ట్‌లు) (${technicianBookingsCount})`
                      : `Technician Bookings (₹199 Requests) (${technicianBookingsCount})`}
                  </span>
                </h2>
                <p className="text-xs text-amber-200/80 mt-0.5">
                  {lang === 'te'
                    ? 'లైవ్ కస్టమర్ హోమ్ సర్వీస్ రిక్వెస్ట్‌లు'
                    : 'Live customer technician & home service requests'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openBookingsWithCategory('technician')}
                className="px-3 py-1.5 rounded-lg bg-amber-500 text-black text-xs font-bold hover:bg-amber-400 cursor-pointer"
              >
                {lang === 'te' ? 'అన్నీ ఆర్డర్స్‌లో చూడండి' : 'Open in Orders View'}
              </button>
            </div>
            {technicianBookingsList.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-800/70 p-6 text-center text-xs text-amber-200/70">
                {lang === 'te'
                  ? 'ఇంకా టెక్నీషియన్ బుకింగ్‌లు లేవు.'
                  : 'No technician service bookings yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {technicianBookingsList.slice(0, 12).map((b, idx) => (
                  <div
                    key={b.docId || b.bookingId || b.id || idx}
                    className="rounded-xl bg-[#2a1a10] border border-amber-800/60 p-3 flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate">
                        {lang === 'te' ? b.serviceTe : b.serviceEn}
                      </p>
                      <p className="text-xs text-amber-200 mt-0.5">
                        {b.customer} •{' '}
                        <a href={`tel:${b.phone}`} className="underline">
                          {b.phone}
                        </a>
                      </p>
                      <p className="text-[11px] text-amber-100/70 truncate mt-0.5">{b.address}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-bold uppercase shrink-0">
                      {b.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section aria-labelledby="tech-approvals-heading" className="bento-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="tech-approvals-heading" className="text-base font-bold text-slate-900">
                    {t.careTechApprovalsTitle} ({technicians.length})
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">{t.careTechApprovalsSub}</p>
                </div>
              </div>

              {pendingTechsCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold self-start sm:self-auto whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {pendingTechsCount} {t.partnerStatusPending}
                  </span>
                </span>
              )}
            </div>

            <div className="rounded-xl bg-blue-50/75 border border-blue-200 p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-extrabold text-blue-950 flex items-center gap-1.5">
                  <Share2 className="w-3.5 h-3.5 text-[#1D6FB8] shrink-0" />
                  <span>{t.techShareLinkTitle}</span>
                </p>
                <p className="font-mono text-xs text-[#1D6FB8] bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 truncate">
                  {techRegistrationUrl}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyTechLink(techRegistrationUrl)}
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white hover:bg-blue-100 border border-blue-200 text-[#1D6FB8] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedTechShare ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedTechShare ? t.upiCopiedToast : t.techCopyLinkBtn}</span>
                </button>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(
                    `🛠️ MitroSpot Technician Registration Form:\n${techRegistrationUrl}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{t.techShareWhatsappBtn}</span>
                </a>
                {onOpenTechRegister && (
                  <button
                    type="button"
                    onClick={onOpenTechRegister}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t.techOpenRegisterBtn}</span>
                  </button>
                )}
              </div>
            </div>

            {technicians.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs sm:text-sm text-slate-500">
                {t.careTechEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {[...technicians]
                  .sort((a, b) => {
                    const rank: Record<PartnerProfile['status'], number> = {
                      pending: 0,
                      approved: 1,
                      rejected: 2,
                    };
                    return rank[a.status] - rank[b.status];
                  })
                  .map((tech) => {
                    const cardTone =
                      tech.status === 'pending'
                        ? 'border-amber-300 bg-amber-50/40'
                        : tech.status === 'approved'
                          ? 'border-emerald-200 bg-emerald-50/25'
                          : 'border-rose-200 bg-rose-50/30';
                    const portalLink = getPartnerPortalShareUrl('technician', tech.partnerId);
                    const hasAadhaar = isSafeDocumentUrl(tech.aadhaarDoc);
                    const hasLicense = isSafeDocumentUrl(tech.licenseDoc);
                    const hasVehiclePhoto = isSafeDocumentUrl(tech.vehiclePhotoDoc);
                    const isAadhaarPdf = hasAadhaar && isPdfDocUrl(tech.aadhaarDoc, tech.aadhaarDocType);
                    const isLicensePdf = hasLicense && isPdfDocUrl(tech.licenseDoc, tech.licenseDocType);
                    return (
                      <article
                        key={tech.uid}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${cardTone}`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">{tech.name}</p>
                              <p className="text-xs font-bold text-[#EA580C] mt-0.5 truncate">
                                {lang === 'te' ? tech.specialtyTe || tech.specialty : tech.specialty}
                              </p>
                              <p className="text-xs font-mono text-[#1D6FB8] font-semibold mt-0.5 flex items-center gap-1.5 flex-wrap">
                                <span>{tech.partnerId}</span>
                                <span className="text-slate-300" aria-hidden="true">
                                  ·
                                </span>
                                <span className="inline-flex items-center gap-1 text-slate-700 font-sans">
                                  <MapPin className="w-3.5 h-3.5 text-[#EA580C] shrink-0" />
                                  <span>{tech.area}</span>
                                </span>
                              </p>
                              <p className="text-xs text-slate-600 mt-1 flex items-center gap-2 flex-wrap">
                                <a
                                  href={`tel:${tech.phone}`}
                                  className="font-mono font-semibold tabular-nums text-slate-800 underline inline-flex items-center gap-1"
                                >
                                  <Phone className="w-3 h-3 shrink-0" />
                                  <span>{tech.phone}</span>
                                </a>
                              </p>
                            </div>

                            <div className="flex flex-col items-end gap-1.5 shrink-0">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                  tech.status === 'approved'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : tech.status === 'rejected'
                                      ? 'bg-rose-50 text-rose-800 border-rose-200'
                                      : 'bg-amber-100 text-amber-900 border-amber-300'
                                }`}
                              >
                                {tech.status === 'approved' ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>{t.partnerStatusApproved}</span>
                                  </>
                                ) : tech.status === 'rejected' ? (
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

                              {tech.status === 'approved' && (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                    tech.isOnline
                                      ? 'bg-emerald-600 text-white border-emerald-700'
                                      : 'bg-slate-100 text-slate-600 border-slate-200'
                                  }`}
                                >
                                  <Power className="w-3 h-3" />
                                  <span>
                                    {tech.isOnline ? t.partnerDutyOnLabel : t.partnerDutyOffLabel}
                                  </span>
                                </span>
                              )}
                            </div>
                          </div>

                          {tech.houseAddress && (
                            <div className="rounded-lg bg-white/90 border border-slate-200 p-2.5 text-xs text-slate-700 flex items-start gap-2">
                              <Home className="w-3.5 h-3.5 text-[#1D6FB8] shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <span className="font-bold text-slate-900 block">
                                  {t.careHouseAddressLabel}:
                                </span>
                                <span className="break-words">{tech.houseAddress}</span>
                              </div>
                            </div>
                          )}

                          {(hasAadhaar || hasLicense || hasVehiclePhoto) && (
                            <div className={`grid gap-2 ${hasVehiclePhoto ? 'grid-cols-3' : 'grid-cols-2'}`}>
                              {hasAadhaar && (
                                <button
                                  type="button"
                                  onClick={() => setInspectedDocModal({profile: tech, kind: 'aadhaar'})}
                                  className="text-left rounded-lg border border-slate-200 bg-white overflow-hidden hover:border-[#1D6FB8] transition-colors cursor-pointer"
                                >
                                  {isAadhaarPdf ? (
                                    <div className="w-full h-20 bg-blue-50/70 flex flex-col items-center justify-center gap-1 text-[#1D6FB8]">
                                      <FileText className="w-6 h-6" />
                                      <span className="text-[10px] font-extrabold uppercase tracking-wider">
                                        PDF
                                      </span>
                                    </div>
                                  ) : (
                                    <img
                                      src={tech.aadhaarDoc}
                                      alt={t.careAadhaarLabel}
                                      className="w-full h-20 object-cover"
                                    />
                                  )}
                                  <p className="px-2 py-1 text-[10px] font-bold text-slate-700 truncate flex items-center gap-1">
                                    <IdCard className="w-3 h-3 text-[#1D6FB8] shrink-0" />
                                    <span className="truncate">{t.careAadhaarLabel}</span>
                                  </p>
                                </button>
                              )}
                              {hasLicense && (
                                <button
                                  type="button"
                                  onClick={() => setInspectedDocModal({profile: tech, kind: 'license'})}
                                  className="text-left rounded-lg border border-slate-200 bg-white overflow-hidden hover:border-[#EA580C] transition-colors cursor-pointer"
                                >
                                  {isLicensePdf ? (
                                    <div className="w-full h-20 bg-orange-50/70 flex flex-col items-center justify-center gap-1 text-[#EA580C]">
                                      <FileText className="w-6 h-6" />
                                      <span className="text-[10px] font-extrabold uppercase tracking-wider">
                                        PDF
                                      </span>
                                    </div>
                                  ) : (
                                    <img
                                      src={tech.licenseDoc}
                                      alt={t.careLicenseLabel}
                                      className="w-full h-20 object-cover"
                                    />
                                  )}
                                  <p className="px-2 py-1 text-[10px] font-bold text-slate-700 truncate flex items-center gap-1">
                                    <FileBadge className="w-3 h-3 text-[#EA580C] shrink-0" />
                                    <span className="truncate">{t.careLicenseLabel}</span>
                                  </p>
                                </button>
                              )}
                              {hasVehiclePhoto && (
                                <button
                                  type="button"
                                  onClick={() => setInspectedDocModal({profile: tech, kind: 'vehiclePhoto'})}
                                  className="text-left rounded-lg border border-amber-200 bg-white overflow-hidden hover:border-amber-500 transition-colors cursor-pointer"
                                >
                                  <img
                                    src={tech.vehiclePhotoDoc}
                                    alt={lang === 'te' ? 'వెహికల్ ఇమేజ్' : 'Vehicle Image'}
                                    className="w-full h-20 object-cover"
                                  />
                                  <p className="px-2 py-1 text-[10px] font-bold text-slate-700 truncate flex items-center gap-1">
                                    <Truck className="w-3 h-3 text-amber-700 shrink-0" />
                                    <span className="truncate">
                                      {lang === 'te' ? 'వెహికల్ ఫోటో' : 'Vehicle'}
                                    </span>
                                  </p>
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                          <button
                            type="button"
                            disabled={!hasAadhaar}
                            onClick={() => setInspectedDocModal({profile: tech, kind: 'aadhaar'})}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                              hasAadhaar
                                ? 'bg-white border-blue-200 hover:bg-blue-50 text-[#1D6FB8] cursor-pointer'
                                : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                            title={hasAadhaar ? t.careViewAadhaarBtn : t.careMissingDocLabel}
                          >
                            <IdCard className="w-3.5 h-3.5" />
                            <span>{t.careViewAadhaarBtn}</span>
                          </button>
                          <button
                            type="button"
                            disabled={!hasLicense}
                            onClick={() => setInspectedDocModal({profile: tech, kind: 'license'})}
                            className={`min-h-[38px] px-3 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${
                              hasLicense
                                ? 'bg-white border-orange-200 hover:bg-orange-50 text-[#EA580C] cursor-pointer'
                                : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                            title={hasLicense ? t.careViewLicenseBtn : t.careMissingDocLabel}
                          >
                            <FileBadge className="w-3.5 h-3.5" />
                            <span>{t.careViewLicenseBtn}</span>
                          </button>
                          {tech.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => onUpdateTechnicianStatus(tech.uid, 'approved')}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{t.careApproveTechBtn}</span>
                            </button>
                          )}
                          {tech.status !== 'rejected' && (
                            <button
                              type="button"
                              onClick={() => onUpdateTechnicianStatus(tech.uid, 'rejected')}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{t.careRejectTechBtn}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setInspectedDocModal({profile: tech, kind: 'both'})}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>{t.careViewDocsBtn}</span>
                          </button>
                          {onAdminUploadCaptainDoc && (
                            <button
                              type="button"
                              onClick={() => setVerifierTarget({uid: tech.uid, isTech: true})}
                              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-300 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                            >
                              <ShieldCheck className="w-3.5 h-3.5 text-amber-700" />
                              <span>{lang === 'te' ? 'వెరిఫై / అప్‌లోడ్' : 'Verify / Upload'}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleCopyTechLink(portalLink, tech.uid)}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1D6FB8] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                          >
                            {copiedTechPortalId === tech.uid ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>{t.techCopyLinkBtn}</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
              </div>
            )}
          </section>
        </div>
      )}

      {!showCustomers && activeAdminTab === 'drivers' && (
          <section aria-labelledby="captain-approvals-heading" className="bento-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 text-[#0284C7] flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 id="captain-approvals-heading" className="text-base font-bold text-slate-900">
                    {lang === 'te' ? 'సర్వీస్ కెప్టెన్ అప్రూవల్స్' : 'Service Captain Approvals'} ({serviceCaptains.length})
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {lang === 'te'
                      ? 'ఆటో ట్రాలీ, బిగ్ ట్రక్, టెక్నీషియన్ మరియు డెలివరీ బాయ్ (కొరియర్ / డెలివరీ) కెప్టెన్ రిజిస్ట్రేషన్లను అప్రూవ్ చేయండి'
                      : 'Approve Auto Trolley, Big Truck, Technician, and Delivery Boy (Courier / Delivery) Captain registrations'}
                  </p>
                </div>
              </div>

              {serviceCaptains.filter((c) => c.status === 'pending').length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold self-start sm:self-auto whitespace-nowrap">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    {serviceCaptains.filter((c) => c.status === 'pending').length} {t.partnerStatusPending}
                  </span>
                </span>
              )}
            </div>

            {serviceCaptains.length === 0 ? (
              <div className="border border-dashed border-slate-200 rounded-xl p-6 text-center text-xs sm:text-sm text-slate-500">
                {lang === 'te'
                  ? 'ఇంకా సర్వీస్ కెప్టెన్ రిజిస్ట్రేషన్లు లేవు.'
                  : 'No Service Captain registrations yet.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {[...serviceCaptains]
                  .sort((a, b) => {
                    const rank: Record<ServiceCaptain['status'], number> = {
                      pending: 0,
                      approved: 1,
                      rejected: 2,
                    };
                    return rank[a.status] - rank[b.status];
                  })
                  .map((cap) => {
                    const resolvedCaptain = getCaptainDisplayLabels(cap.serviceType);
                    const cardTone =
                      cap.status === 'pending'
                        ? 'border-amber-300 bg-amber-50/40'
                        : cap.status === 'approved'
                          ? 'border-emerald-200 bg-emerald-50/25'
                          : 'border-rose-200 bg-rose-50/30';
                    return (
                      <article
                        key={cap.docId || cap.uid}
                        className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${cardTone}`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-slate-900 truncate">{cap.name}</p>
                            <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-100 text-[#0369A1] text-[11px] font-bold">
                                {lang === 'te' ? resolvedCaptain.badgeTe : resolvedCaptain.badgeEn}
                              </span>
                              <span className="text-[11px] font-semibold text-slate-600 truncate">
                                {lang === 'te' ? resolvedCaptain.labelTe : resolvedCaptain.labelEn}
                              </span>
                            </div>
                            <p className="text-xs font-mono text-slate-700 font-semibold mt-0.5 flex items-center gap-1.5 flex-wrap">
                              <span className="text-[#1D6FB8]">{cap.captainId}</span>
                              <span className="text-slate-300" aria-hidden="true">
                                ·
                              </span>
                              <span>{cap.vehicleNo}</span>
                            </p>
                            <p className="text-xs text-slate-600 mt-1">
                              <a
                                href={`tel:${cap.phone}`}
                                className="font-mono font-semibold tabular-nums text-slate-800 underline inline-flex items-center gap-1"
                              >
                                <Phone className="w-3 h-3 shrink-0" />
                                <span>{cap.phone}</span>
                              </a>
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                                cap.status === 'approved'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : cap.status === 'rejected'
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : 'bg-amber-100 text-amber-900 border-amber-300'
                              }`}
                            >
                              {cap.status === 'approved' ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>{t.partnerStatusApproved}</span>
                                </>
                              ) : cap.status === 'rejected' ? (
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

                            {cap.status === 'approved' && (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                  cap.isOnline
                                    ? 'bg-emerald-600 text-white border-emerald-700'
                                    : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                <Power className="w-3 h-3" />
                                <span>{cap.isOnline ? t.partnerDutyOnLabel : t.partnerDutyOffLabel}</span>
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200/70">
                          {cap.status !== 'approved' && onUpdateServiceCaptainStatus && (
                            <button
                              type="button"
                              onClick={() => onUpdateServiceCaptainStatus(cap.docId || cap.uid, 'approved')}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              <span>{t.careCourierApproveBtn}</span>
                            </button>
                          )}
                          {cap.status !== 'rejected' && onUpdateServiceCaptainStatus && (
                            <button
                              type="button"
                              onClick={() => onUpdateServiceCaptainStatus(cap.docId || cap.uid, 'rejected')}
                              className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>{t.careCourierRejectBtn}</span>
                            </button>
                          )}
                          <a
                            href={`tel:${cap.phone}`}
                            className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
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
      )}

      {!showCustomers && activeAdminTab === 'bookings' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5 rounded-2xl bg-[#1e120a] border border-amber-700/50 p-2">
            {(
              [
                {id: 'all', labelEn: 'All Bookings', labelTe: 'అన్ని బుకింగ్‌లు', count: safeBookings.length},
                {
                  id: 'parcel',
                  labelEn: 'Parcel & Delivery',
                  labelTe: 'పార్సెల్ / డెలివరీ',
                  count: safeBookings.filter(isParcelBooking).length,
                },
                {
                  id: 'trolley',
                  labelEn: 'Auto Trolley',
                  labelTe: 'ఆటో ట్రాలీ',
                  count: safeBookings.filter(isAutoTrolleyBooking).length,
                },
                {
                  id: 'big_truck',
                  labelEn: 'Big Truck (10–16 / 16–20 Ft)',
                  labelTe: 'బిగ్ ట్రక్',
                  count: bigTruckBookingsCount,
                },
                {
                  id: 'technician',
                  labelEn: 'Technician ₹199',
                  labelTe: 'టెక్నీషియన్ ₹199',
                  count: technicianBookingsCount,
                },
              ] as const
            ).map((cat) => {
              const active = bookingCategoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setBookingCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FACC15] text-[#1e120a]'
                      : 'text-amber-100 hover:bg-[#2a1a10] hover:text-white'
                  }`}
                >
                  {lang === 'te' ? cat.labelTe : cat.labelEn} ({cat.count})
                </button>
              );
            })}
          </div>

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

            <div className="inline-flex items-center gap-1 p-1 bg-white/10 border border-white/15 rounded-xl self-start md:self-auto overflow-x-auto max-w-full">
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
                  onClick={() => {
                    setStatusFilter(tab.id);
                    onBookingStatusFilterChange?.(tab.id);
                  }}
                  className={`min-h-[38px] px-3 py-1.5 text-xs font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-[#FACC15] text-slate-950 shadow-xs'
                      : 'text-slate-200 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <section aria-labelledby="leads-heading">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 id="leads-heading" className="text-base font-bold text-white">
                {t.newBookings} ({filteredBookings.length})
              </h2>
              {onRefreshData && (
                <button
                  type="button"
                  disabled={isRefreshing}
                  onClick={() => void onRefreshData('orders')}
                  className="min-h-[34px] px-3 py-1.5 rounded-xl border border-amber-400/50 bg-[#231107] hover:bg-[#3A1D0D] disabled:opacity-60 text-[#FACC15] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>{lang === 'te' ? 'రీఫ్రెష్ ఆర్డర్లు' : 'Refresh Orders'}</span>
                </button>
              )}
            </div>

            {filteredBookings.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center text-sm text-slate-500">
                {t.careWaitingEmpty}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredBookings.map((booking, idx) => {
                  if (!booking || typeof booking !== 'object') return null;
                  const bookingOrderId = booking?.id ?? booking?.orderNumber ?? idx;
                  const bookingDocKey = booking?.docId ?? booking?.bookingId;
                  const isCourier = booking.type === 'courier';
                  const toneClass = isPendingStatus(booking.status)
                    ? 'bg-amber-50/50 border-amber-300'
                    : isAcceptedStatus(booking.status)
                      ? 'bg-blue-50/30 border-blue-200'
                      : isCompletedStatus(booking.status)
                        ? 'bg-emerald-50/40 border-emerald-300'
                        : 'bg-white border-slate-200';
                  return (
                    <article
                      key={bookingDocKey || bookingOrderId}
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
                                · <span className="font-mono tabular-nums">#{bookingOrderId}</span> ·{' '}
                                <span className="font-mono font-semibold tabular-nums text-slate-700">
                                  ₹{booking.estimatedAmount}
                                </span>
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {isPendingStatus(booking.status) ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                                <Clock className="w-3.5 h-3.5" />
                                <span>
                                  {booking.status === 'available' ? t.statusAvailable : t.careStatusNew}
                                </span>
                              </span>
                            ) : booking.status === 'picked_up' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700">
                                <Bike className="w-3.5 h-3.5" />
                                <span>{t.statusPickedUp}</span>
                              </span>
                            ) : booking.status === 'out_for_delivery' ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-orange-700">
                                <Bike className="w-3.5 h-3.5" />
                                <span>{t.statusOutForDelivery}</span>
                              </span>
                            ) : isAcceptedStatus(booking.status) ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D6FB8]">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{t.careStatusAccepted}</span>
                              </span>
                            ) : isCompletedStatus(booking.status) ? (
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {booking.status === 'delivered'
                                    ? t.statusDelivered
                                    : t.careStatusCompleted}
                                </span>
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
                        {isPendingStatus(booking.status) && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(bookingOrderId, 'accepted', bookingDocKey)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                          >
                            {t.acceptBtn}
                          </button>
                        )}
                        {(isPendingStatus(booking.status) || isAcceptedStatus(booking.status)) && (
                          <button
                            type="button"
                            onClick={() => onUpdateStatus(bookingOrderId, 'completed', bookingDocKey)}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{t.careMarkCompletedBtn}</span>
                          </button>
                        )}
                        {isCompletedStatus(booking.status) && (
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
                          onClick={() => handleCopy(bookingOrderId, booking.phone)}
                          className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                        >
                          {copiedId === bookingOrderId ? (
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
        </div>
      )}

      {inspectedDocModal &&
        (() => {
          const {profile, kind} = inspectedDocModal;
          const isTech = profile.role === 'technician' || profile.partnerId.startsWith('TECH-');
          const handleStatusAction = (nextStatus: 'approved' | 'rejected') => {
            if (isTech) {
              onUpdateTechnicianStatus(profile.uid, nextStatus);
              setInspectedDocModal(null);
            } else if (nextStatus === 'rejected') {
              setInspectedDocModal(null);
              setRejectTarget(profile);
              setRejectReason(profile.rejectionReason ?? '');
            } else {
              onUpdatePartnerStatus(profile.uid, 'approved', '');
              setInspectedDocModal(null);
            }
          };

          const modalDocTabs = isTech
            ? ([
                {
                  key: 'aadhaar' as const,
                  label: t.careAadhaarLabel,
                  url: profile.aadhaarDoc,
                  docType: profile.aadhaarDocType,
                  activeClass: 'bg-[#1D6FB8] text-white',
                  accentClass: 'text-sky-300',
                },
                {
                  key: 'license' as const,
                  label: t.careLicenseLabel,
                  url: profile.licenseDoc,
                  docType: profile.licenseDocType,
                  activeClass: 'bg-[#EA580C] text-white',
                  accentClass: 'text-orange-300',
                },
                ...(isSafeDocumentUrl(profile.vehiclePhotoDoc)
                  ? [
                      {
                        key: 'vehiclePhoto' as const,
                        label: lang === 'te' ? 'వెహికల్ ఇమేజ్' : 'Vehicle Photo',
                        url: profile.vehiclePhotoDoc,
                        docType: profile.vehiclePhotoDocType,
                        activeClass: 'bg-amber-600 text-white',
                        accentClass: 'text-amber-300',
                      },
                    ]
                  : []),
              ] as const)
            : ([
                {
                  key: 'aadhaar' as const,
                  label: lang === 'te' ? 'ఆధార్' : 'Aadhaar',
                  url: profile.aadhaarDoc,
                  docType: profile.aadhaarDocType,
                  activeClass: 'bg-[#1D6FB8] text-white',
                  accentClass: 'text-sky-300',
                },
                {
                  key: 'license' as const,
                  label: lang === 'te' ? 'లైసెన్స్' : 'DL',
                  url: profile.licenseDoc,
                  docType: profile.licenseDocType,
                  activeClass: 'bg-[#EA580C] text-white',
                  accentClass: 'text-orange-300',
                },
                {
                  key: 'rc' as const,
                  label: 'RC',
                  url: profile.rcDoc,
                  docType: profile.rcDocType,
                  activeClass: 'bg-indigo-600 text-white',
                  accentClass: 'text-indigo-300',
                },
                {
                  key: 'insurance' as const,
                  label: lang === 'te' ? 'ఇన్సూరెన్స్' : 'Insurance',
                  url: profile.insuranceDoc,
                  docType: profile.insuranceDocType,
                  activeClass: 'bg-emerald-600 text-white',
                  accentClass: 'text-emerald-300',
                },
                {
                  key: 'fitness' as const,
                  label: lang === 'te' ? 'ఫిట్‌నెస్' : 'Fitness',
                  url: profile.fitnessDoc,
                  docType: profile.fitnessDocType,
                  activeClass: 'bg-teal-600 text-white',
                  accentClass: 'text-teal-300',
                },
                {
                  key: 'vehiclePhoto' as const,
                  label: lang === 'te' ? 'వెహికల్' : 'Vehicle',
                  url: profile.vehiclePhotoDoc,
                  docType: profile.vehiclePhotoDocType,
                  activeClass: 'bg-amber-600 text-white',
                  accentClass: 'text-amber-300',
                },
                {
                  key: 'selfiePhoto' as const,
                  label: lang === 'te' ? 'సెల్ఫీ' : 'Selfie',
                  url: profile.selfiePhotoDoc,
                  docType: profile.selfiePhotoDocType,
                  activeClass: 'bg-rose-600 text-white',
                  accentClass: 'text-rose-300',
                },
              ] as const);

          const activeDocTab = modalDocTabs.find((tab) => tab.key === kind) ?? modalDocTabs[0];

          const renderDocumentPane = (
            label: string,
            rawUrl: string | undefined,
            docType: 'image' | 'pdf' | undefined,
            accentClass: string
          ) => {
            const safe = isSafeDocumentUrl(rawUrl);
            const isPdf = safe && isPdfDocUrl(rawUrl, docType);
            return (
              <div className="flex flex-col gap-2.5 h-full">
                <div className="flex items-center justify-between gap-2">
                  <p className={`text-xs sm:text-sm font-bold flex items-center gap-1.5 ${accentClass}`}>
                    {isPdf ? <FileText className="w-4 h-4 shrink-0" /> : <IdCard className="w-4 h-4 shrink-0" />}
                    <span>{label}</span>
                  </p>
                  {safe && (
                    <a
                      href={rawUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      download={isPdf ? `${profile.partnerId}_${label.replace(/\s+/g, '_')}.pdf` : undefined}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>{isPdf ? t.careOpenPdfTabBtn : t.careViewDocsBtn}</span>
                    </a>
                  )}
                </div>

                {!safe || !rawUrl ? (
                  <div className="flex-1 min-h-[260px] rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 flex items-center justify-center p-6 text-center text-sm text-slate-400">
                    {t.careMissingDocLabel}
                  </div>
                ) : isPdf ? (
                  <iframe
                    title={`${profile.name} - ${label}`}
                    src={rawUrl}
                    className="w-full h-[64vh] min-h-[420px] rounded-2xl border border-slate-700 bg-white"
                  />
                ) : (
                  <ZoomableDocImage
                    src={rawUrl}
                    alt={`${profile.name} - ${label}`}
                    lang={lang}
                  />
                )}
              </div>
            );
          };

          return (
            <div
              role="dialog"
              aria-modal="true"
              aria-label={t.careDocModalFullscreenTitle}
              onClick={() => setInspectedDocModal(null)}
              className="fixed inset-0 z-[120] bg-slate-950/92 backdrop-blur-xs flex flex-col"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex flex-col h-full w-full max-w-6xl mx-auto p-3 sm:p-5 gap-3"
              >
                <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900 border border-slate-700/80 rounded-2xl px-4 py-3 text-white shrink-0">
                  <div className="flex items-start justify-between gap-3 min-w-0">
                    <div className="min-w-0">
                      <p className="text-[11px] font-mono font-bold text-sky-300 flex items-center gap-2 flex-wrap">
                        <span>{t.careDocModalFullscreenTitle}</span>
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                        <span>{profile.partnerId}</span>
                        <span className="text-slate-500" aria-hidden="true">
                          ·
                        </span>
                        <a href={`tel:${profile.phone}`} className="underline text-amber-300">
                          {profile.phone}
                        </a>
                      </p>
                      <h3 className="text-base sm:text-lg font-extrabold text-white truncate mt-0.5">
                        {profile.name}{' '}
                        <span className="text-xs font-semibold text-orange-300">
                          {isTech
                            ? `(${lang === 'te' ? profile.specialtyTe || profile.specialty : profile.specialty})`
                            : `(${profile.bikeNumber}${formatVehicleModelBadge(profile, lang) ? ` • ${formatVehicleModelBadge(profile, lang)}` : ''})`}
                        </span>
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedDocModal(null)}
                      aria-label="Close"
                      className="sm:hidden min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white flex items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-800 border border-slate-700 shrink-0">
                      {modalDocTabs.map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setInspectedDocModal({profile, kind: tab.key})}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            kind === tab.key
                              ? tab.activeClass
                              : isSafeDocumentUrl(tab.url)
                                ? 'text-slate-200 hover:text-white'
                                : 'text-slate-500 hover:text-slate-300'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => setInspectedDocModal({profile, kind: 'both'})}
                        className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer hidden sm:inline-flex items-center whitespace-nowrap ${
                          kind === 'both'
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-300 hover:text-white'
                        }`}
                      >
                        {t.careSideBySideBtn}
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => setInspectedDocModal(null)}
                      aria-label="Close"
                      className="hidden sm:flex min-h-[40px] min-w-[40px] rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white items-center justify-center cursor-pointer shrink-0"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </header>

                {profile.houseAddress && (
                  <div className="rounded-xl bg-slate-900/90 border border-slate-700/80 px-4 py-2.5 text-xs sm:text-sm text-slate-200 flex items-start gap-2 shrink-0">
                    <Home className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <span className="font-bold text-white mr-1.5">{t.careHouseAddressLabel}:</span>
                      <span className="break-words">{profile.houseAddress}</span>
                    </div>
                  </div>
                )}

                <div className="flex-1 overflow-y-auto min-h-0">
                  {kind === 'both' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-full">
                      {renderDocumentPane(
                        t.careAadhaarLabel,
                        profile.aadhaarDoc,
                        profile.aadhaarDocType,
                        'text-sky-300'
                      )}
                      {renderDocumentPane(
                        t.careLicenseLabel,
                        profile.licenseDoc,
                        profile.licenseDocType,
                        'text-orange-300'
                      )}
                    </div>
                  ) : (
                    renderDocumentPane(
                      activeDocTab.label,
                      activeDocTab.url,
                      activeDocTab.docType,
                      activeDocTab.accentClass
                    )
                  )}
                </div>

                <footer className="flex flex-wrap items-center justify-end gap-2.5 bg-slate-900 border border-slate-700/80 rounded-2xl px-4 py-3 shrink-0">
                  {profile.status !== 'approved' && (
                    <button
                      type="button"
                      disabled={isQuotaExceeded}
                      onClick={() => handleStatusAction('approved')}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <UserCheck className="w-4 h-4" />
                      <span>{isTech ? t.careApproveTechBtn : t.careCourierApproveBtn}</span>
                    </button>
                  )}
                  {profile.status !== 'rejected' && (
                    <button
                      type="button"
                      disabled={isQuotaExceeded}
                      onClick={() => handleStatusAction('rejected')}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <XCircle className="w-4 h-4" />
                      <span>{isTech ? t.careRejectTechBtn : t.careCourierRejectBtn}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInspectedDocModal(null)}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-600 bg-slate-800 hover:bg-slate-700 text-white text-xs sm:text-sm font-bold cursor-pointer"
                  >
                    {t.cancelBtn}
                  </button>
                </footer>
              </div>
            </div>
          );
        })()}

      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lang === 'te' ? 'రిజెక్ట్ కారణం' : 'Rejection Reason'}
          onClick={() => setRejectTarget(null)}
          className="fixed inset-0 z-[130] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {lang === 'te' ? 'అప్లికేషన్ రిజెక్ట్ కారణం' : 'Reject Partner Application'}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {rejectTarget.name} · <span className="font-mono">{rejectTarget.partnerId}</span>
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setRejectTarget(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(lang === 'te'
                ? [
                    'RC స్పష్టంగా లేదు',
                    'ఇన్సూరెన్స్ గడువు ముగిసింది',
                    'సెల్ఫీ ఫోటో స్పష్టంగా లేదు',
                    'డ్రైవింగ్ లైసెన్స్ అస్పష్టంగా ఉంది',
                    'ఫిట్‌నెస్ సర్టిఫికెట్ గడువు ముగిసింది',
                  ]
                : [
                    'RC copy unclear',
                    'Insurance expired',
                    'Selfie photo unclear',
                    'Driving License blurred',
                    'Fitness certificate expired',
                  ]
              ).map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setRejectReason(chip)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                    rejectReason === chip
                      ? 'bg-rose-600 text-white border-rose-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-rose-50 hover:border-rose-200'
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>

            <div>
              <label
                htmlFor="partner-reject-reason"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                {lang === 'te' ? 'కారణం వివరాలు' : 'Reason details'}
              </label>
              <textarea
                id="partner-reject-reason"
                rows={3}
                maxLength={400}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder={
                  lang === 'te'
                    ? 'ఉదా: RC & ఇన్సూరెన్స్ స్పష్టంగా మళ్ళీ అప్‌లోడ్ చేయండి.'
                    : 'e.g. RC photo is blurry, please upload clearly.'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={isQuotaExceeded}
                onClick={() => {
                  const reason =
                    rejectReason.trim() ||
                    (lang === 'te' ? 'డాక్యుమెంట్లు స్పష్టంగా లేవు.' : 'Documents unclear.');
                  onUpdatePartnerStatus(rejectTarget.uid, 'rejected', reason);
                  setRejectTarget(null);
                  setRejectReason('');
                }}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-4 h-4" />
                <span>{lang === 'te' ? 'రిజెక్ట్ కన్ఫర్మ్' : 'Confirm Reject'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {verifierTarget &&
        onAdminUploadCaptainDoc &&
        (() => {
          const liveProfile = verifierTarget.isTech
            ? technicians.find((tech) => tech.uid === verifierTarget.uid)
            : partners.find((p) => p.uid === verifierTarget.uid);
          if (!liveProfile) return null;
          const docItems: CaptainDocItem[] = verifierTarget.isTech
            ? [
                {
                  key: 'aadhaar',
                  labelTe: 'ఆధార్ కార్డు',
                  labelEn: 'Aadhaar Card',
                  url: isSafeDocumentUrl(liveProfile.aadhaarDoc) ? liveProfile.aadhaarDoc : undefined,
                  docType: liveProfile.aadhaarDocType,
                },
                {
                  key: 'drivingLicense',
                  labelTe: 'డ్రైవింగ్ లైసెన్స్',
                  labelEn: 'Driving License',
                  url: isSafeDocumentUrl(liveProfile.licenseDoc) ? liveProfile.licenseDoc : undefined,
                  docType: liveProfile.licenseDocType,
                },
                ...(isSafeDocumentUrl(liveProfile.vehiclePhotoDoc)
                  ? [
                      {
                        key: 'vehiclePhoto' as const,
                        labelTe: 'వెహికల్ ఇమేజ్ / వాహన ఫోటో',
                        labelEn: 'Vehicle Photo',
                        url: liveProfile.vehiclePhotoDoc,
                        docType: liveProfile.vehiclePhotoDocType,
                      },
                    ]
                  : []),
              ]
            : [
                {
                  key: 'aadhaar',
                  labelTe: 'ఆధార్ కార్డు',
                  labelEn: 'Aadhaar Card',
                  url: isSafeDocumentUrl(liveProfile.aadhaarDoc) ? liveProfile.aadhaarDoc : undefined,
                  docType: liveProfile.aadhaarDocType,
                },
                {
                  key: 'drivingLicense',
                  labelTe: 'డ్రైవింగ్ లైసెన్స్',
                  labelEn: 'Driving License',
                  url: isSafeDocumentUrl(liveProfile.licenseDoc) ? liveProfile.licenseDoc : undefined,
                  docType: liveProfile.licenseDocType,
                },
                {
                  key: 'rc',
                  labelTe: 'ఆర్‌సి (RC)',
                  labelEn: 'Vehicle RC',
                  url: isSafeDocumentUrl(liveProfile.rcDoc) ? liveProfile.rcDoc : undefined,
                  docType: liveProfile.rcDocType,
                },
                {
                  key: 'insurance',
                  labelTe: 'ఇన్సూరెన్స్',
                  labelEn: 'Insurance',
                  url: isSafeDocumentUrl(liveProfile.insuranceDoc) ? liveProfile.insuranceDoc : undefined,
                  docType: liveProfile.insuranceDocType,
                },
                {
                  key: 'fitness',
                  labelTe: 'ఫిట్‌నెస్ సర్టిఫికెట్',
                  labelEn: 'Fitness Certificate',
                  url: isSafeDocumentUrl(liveProfile.fitnessDoc) ? liveProfile.fitnessDoc : undefined,
                  docType: liveProfile.fitnessDocType,
                },
                {
                  key: 'vehiclePhoto',
                  labelTe: 'వాహన ఫోటో',
                  labelEn: 'Vehicle Photo',
                  url: isSafeDocumentUrl(liveProfile.vehiclePhotoDoc) ? liveProfile.vehiclePhotoDoc : undefined,
                  docType: liveProfile.vehiclePhotoDocType,
                },
                {
                  key: 'selfie',
                  labelTe: 'కెప్టెన్ సెల్ఫీ',
                  labelEn: 'Selfie Photo',
                  url: isSafeDocumentUrl(liveProfile.selfiePhotoDoc) ? liveProfile.selfiePhotoDoc : undefined,
                  docType: liveProfile.selfiePhotoDocType,
                },
              ];

          return (
            <div
              role="dialog"
              aria-modal="true"
              onClick={closeVerifierModal}
              className="fixed inset-0 z-[125] bg-slate-950/85 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-5 overflow-y-auto"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl space-y-2 my-auto"
              >
                <div className="sticky top-0 z-10 flex items-center justify-between gap-2 py-1">
                  <button
                    type="button"
                    onClick={closeVerifierModal}
                    className="min-h-[38px] px-3.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>{lang === 'te' ? 'వెనక్కి' : 'Back'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={closeVerifierModal}
                    className="min-h-[38px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>{lang === 'te' ? 'మూసివేయండి' : 'Close'}</span>
                  </button>
                </div>
                <AdminCaptainDocVerifier
                  captainId={liveProfile.uid}
                  captainName={liveProfile.name}
                  vehicleModelBadge={
                    [formatVehicleModelBadge(liveProfile, lang), liveProfile.truckSize]
                      .filter(Boolean)
                      .join(' · ') || null
                  }
                  vehicleNumber={verifierTarget.isTech ? undefined : liveProfile.bikeNumber}
                  docs={docItems}
                  disabled={isQuotaExceeded}
                  onAdminUploadDoc={onAdminUploadCaptainDoc}
                  onApproveAll={(id) => {
                    if (verifierTarget.isTech) {
                      onUpdateTechnicianStatus(id, 'approved');
                    } else {
                      onUpdatePartnerStatus(id, 'approved', '');
                    }
                    closeVerifierModal();
                  }}
                  onRejectAll={(id, reason) => {
                    const cleanReason =
                      reason.trim() ||
                      (lang === 'te' ? 'డాక్యుమెంట్లు స్పష్టంగా లేవు.' : 'Documents unclear.');
                    if (verifierTarget.isTech) {
                      onUpdateTechnicianStatus(id, 'rejected');
                    } else {
                      onUpdatePartnerStatus(id, 'rejected', cleanReason);
                    }
                    closeVerifierModal();
                  }}
                />
              </div>
            </div>
          );
        })()}
    </div>
  );
}
