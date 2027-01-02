import {useCallback, useEffect, useMemo, useRef, useState, type ReactNode} from 'react';
import {getCountFromServer} from 'firebase/firestore';
import {
  Bike,
  CheckCircle2,
  ClipboardList,
  Home,
  Languages,
  Package,
  Phone,
  ShieldCheck,
  User,
  Wrench,
  X,
} from 'lucide-react';
import {
  AdminOnlyPanelGate,
  BottomNavCareCallButton,
  useHeaderPrivacy,
} from './components/AdminPrivacyControls';
import {AppInfoRatesModal} from './components/AppInfoRatesModal';
import {BookingModal, type BookingFormConfirmPayload} from './components/BookingModal';
import {BrandLogo} from './components/BrandLogo';
import {AdminRouteGate} from './components/AdminRouteGate';
import AdminSplashGate from './components/AdminSplashGate';
import {isCaptainDirectExitSearch} from './components/CaptainDirectControls';
import {CareAdminView} from './components/CareAdminView';
import {ChooseCourierTypeSheet} from './components/ChooseCourierTypeSheet';
import {CustomerLoginModal} from './components/CustomerLoginModal';
import {formatDriverVehicleSummary} from './components/DefaultTrolleyBadge';
import {DraggableOnlineLogo} from './components/DraggableOnlineLogo';
import {HomeView} from './components/HomeView';
import {InstantCourierCardModal} from './components/InstantCourierCardModal';
import {LiveTrackingModal} from './components/LiveTrackingModal';
import {MenuModal} from './components/MenuModal';
import {MyBookingsView} from './components/MyBookingsView';
import {PartnerPortalChooserModal} from './components/PartnerPortalChooserModal';
import {PartnerPortalView, type PartnerAuthPortalTab} from './components/PartnerPortalView';
import {ProfileView} from './components/ProfileView';
import {RatingModal} from './components/RatingModal';
import RoleEntryGate from './components/RoleEntryGate';
import {SpotCourierModal} from './components/SpotCourierModal';
import {fetchActualRoadDistance} from './components/SpotCourierMapSection';
import {SplashScreen} from './components/SplashScreen';
import {TechniciansPage} from './components/TechniciansPage';
import {
  AUTO_DELIVERY_DEFAULT_DISTANCE_KM,
  calculateAutoDeliveryFare,
  calculateBikeRideFare,
  CARE_PHONE,
  CELEBRATION_BANNER_URL,
  DEFAULT_ADDRESSES,
  DEFAULT_USER_PROFILE,
  DEV_BYPASS_PHONE,
  DEV_DELIVERY_UID,
  DEV_TECH_UID,
  generateOtp,
  haversineKm,
  PARTNER_TEST_ID,
  PARTNER_TEST_PASSWORD,
  PARTNER_TEST_PHONE,
  PARTNER_TEST_TECH_ID,
  PARTNER_TEST_UID,
  resolveLocalityCoord,
  RIDEGO_LOGO_URL,
  SERVICES,
  tryResolveLocalityCoord,
  type MenuDeliveryItem,
} from './constants';
import {
  addDoc,
  auth,
  BOOKING_EPOCH,
  BOOKINGS_COLLECTION,
  buildBookingPayload,
  buildDispatchPayload,
  buildDriverRecordPayload,
  buildLegacyBookingPayload,
  buildOfflinePartnerPayload,
  buildPartnerPayload,
  buildServiceCaptainPayload,
  buildTechnicianPayload,
  collection,
  CUSTOMERS_COLLECTION,
  db,
  deleteDoc,
  doc,
  DRIVERS_COLLECTION,
  formatTodayRegisterDate,
  generateNextDriverId,
  getDoc,
  getDocFromServer,
  getDocs,
  handleFirestoreError,
  limit,
  mapBookingDoc,
  mapCustomerDoc,
  mapDispatchDoc,
  mapDriverDoc,
  mapPartnerDoc,
  mapServiceCaptainDoc,
  onSnapshot,
  OperationType,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  SERVICE_CAPTAINS_COLLECTION,
  serviceCaptainToPartnerProfile,
  setDoc,
  SSPART_BOOKINGS_COLLECTION,
  SSPART_COURIER_DISPATCH_COLLECTION,
  SSPART_PARTNERS_COLLECTION,
  SSPART_TECHNICIANS_COLLECTION,
  syncCustomerDirectory,
  updateDoc,
  uploadKycDocument,
  type PartnerKycDocKind,
  where,
  writeBatch,
} from './firebase';
import {useCourierAppConfig} from './hooks/useCourierAppConfig';
import {useAutoDriverLocation} from './hooks/useAutoDriverLocation';
import {
  clearCachedCustomerProfile,
  getCachedCustomerProfile,
  saveCachedCustomerProfile,
} from './customerAuth';
import {buildUpdatedBottomNav, type NavSlotItem} from './utils/bottomNav';
import {
  approveDriverAndActivateBooking,
  hardDeleteDriverByPhone,
  isPhoneAlreadyActiveDriver,
  normalizePhone10,
} from './utils/driverAdminOps';
import {translations} from './i18n';
import type {
  Booking,
  BookingStatus,
  Coord,
  CourierDispatch,
  CourierMode,
  CustomerRecord,
  DualTestRoleFilter,
  Lang,
  PartnerProfile,
  SavedAddress,
  ServiceCaptain,
  ServiceCaptainType,
  AutoDeliveryFareBreakdown,
  AutoDeliveryLoadSize,
  AutoDeliveryScheduleMode,
  ServiceItem,
  UserProfile,
  ViewMode,
} from './types';
import {
  applyRetroactiveRechargeGate,
  doesCargoBookingMatchCaptain,
  getCaptainDisplayLabels,
  getCargoPickupDistanceKm,
  hasActiveDriverRecharge,
  resolveBookingVehicleCategory,
  resolveCaptainVehicleCategory,
  type CaptainTypeId,
} from './utils/captainTypes';
import {CAPTAIN_MONTHLY_PLAN, getCaptainDutyAccess} from './utils/captainRecharge';
import {inferTsApStateFromCoord, NEARBY_CARGO_RADIUS_KM} from './utils/tsApGeo';
import {
  playDutySound,
  playIncomingRingtone,
  playSoundEffect,
  playTripSound,
  requestAlertPermissions,
  showBrowserNotification,
  stopIncomingRingtone,
  stopPartnerRingtone,
  triggerAlertVibration,
  unlockAudioContext,
} from './utils/audio';
import {
  ADMIN_DRIVERS_FETCH_LIMIT,
  CACHE_KEYS,
  CACHE_PREFIX,
  clearCache,
  clearCachePrefix,
  FIRESTORE_PAGE_LIMIT,
  getBookingStatusQueryValues,
  getDriverStatusQueryValues,
  readCache,
  updateCachePrefix,
  writeCache,
  type BookingStatusFilter,
  type DriverStatusFilter,
} from './utils/firestoreCache';
import {
  getCachedData,
  onAppDataSync,
  swrFetch,
} from './utils/swrLiveSync';
import {
  ADMIN_STATS_COLLECTION,
  computeNextDriversSummary,
  DRIVERS_SUMMARY_DOC_ID,
  enqueuePendingSubmission,
  isQuotaExceededError,
  normalizeDriverStatusKey,
  type DriversSummaryCounts,
} from './utils/quotaGuard';
import {
  disableDriverScreenLockOnLogout,
  enableDriverScreenKeepAwake,
} from './utils/screenWakeLock';
import {onAuthStateChanged} from 'firebase/auth';
import {isVerifiedAdminFirebaseUser, signOutAdminGoogle} from './utils/adminAuth';
import {hashPartnerPassword, verifyPartnerPassword} from './utils/crypto';
import {prepareKycDocument, type PreparedKycDocument} from './utils/imageCompress';
import type {DocKey} from './components/AdminCaptainDocVerifier';
import {
  getCanonicalPathForView,
  isAdminDirectPathname,
  isCaptainDirectLink,
  normalizePathname,
  resolveViewFromLocation,
} from './utils/routing';
import {
  getOrCreateClientId,
  getOrCreateDeviceId,
  loadFromStorage,
  STORAGE_KEYS,
} from './utils/storage';
import {
  applyPromoToBooking,
  fetchPromoConfig,
  getPromoWallet,
  grantWelcomeBonusOnce,
  MAX_PROMO_PER_ORDER_INR,
} from './services/promoWallet';
import {
  getBookingMatchKeys,
  isBookingCleared,
  isTestBookingRecord,
} from './utils/testBookings';

interface BookingModalPrefill {
  service: ServiceItem;
  distanceKm?: number;
  pickupLabel?: string;
  dropLabel?: string;
  pickupCoord?: Coord;
  dropCoord?: Coord;
  courierMode?: CourierMode;
  notes?: string;
}

const VALID_BOOKING_STATUSES: BookingStatus[] = [
  'pending',
  'available',
  'searching_rider',
  'accepted',
  'picked_up',
  'out_for_delivery',
  'delivered',
  'completed',
  'cancelled',
];

const VALID_PARTNER_STATUSES: PartnerProfile['status'][] = ['pending', 'approved', 'rejected'];
const REG_CHOICE_DISMISSED_KEY = 'sspart_reg_choice_dismissed_v1';
const REG_COMPLETED_KEY = 'sspart_user_registered_v1';

function hasStoredRegistrationFlag(): boolean {
  try {
    return Boolean(
      localStorage.getItem(REG_COMPLETED_KEY) ||
        localStorage.getItem(STORAGE_KEYS.authPhone) ||
        localStorage.getItem(STORAGE_KEYS.customerLogin) ||
        localStorage.getItem(STORAGE_KEYS.partnerSession) ||
        localStorage.getItem(STORAGE_KEYS.partnerDocId)
    );
  } catch {
    return false;
  }
}

export function App() {
  const [lang, setLang] = useState<Lang>(() => loadFromStorage<Lang>(STORAGE_KEYS.lang, 'en'));
  const t = translations[lang];

  const [isCaptainSarathiMode] = useState<boolean>(() => isCaptainDirectExitSearch());
  const [view, setViewState] = useState<ViewMode>(() =>
    isCaptainDirectExitSearch() ? 'partner' : resolveViewFromLocation()
  );
  const navStackRef = useRef<ViewMode[]>([
    isCaptainDirectExitSearch() ? 'partner' : resolveViewFromLocation(),
  ]);
  const isDeliveryPortal = isCaptainSarathiMode || view === 'partner' || view === 'tech-register';
  const setView = useCallback(
    (nextView: ViewMode) => {
      if (isCaptainSarathiMode && nextView !== 'partner' && nextView !== 'tech-register') {
        setViewState('partner');
        return;
      }
      setViewState(nextView);
      const stack = navStackRef.current;
      if (stack[stack.length - 1] !== nextView) {
        stack.push(nextView);
      }
      if (typeof window !== 'undefined') {
        const nextPath = getCanonicalPathForView(nextView, window.location.pathname);
        if (isCaptainSarathiMode) {
          return;
        }
        if (
          normalizePathname(window.location.pathname) !== nextPath ||
          window.location.search ||
          (window.history.state as {sspartView?: string} | null)?.sspartView !== nextView
        ) {
          window.history.pushState({sspartView: nextView}, '', nextPath);
        }
      }
    },
    [isCaptainSarathiMode]
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!isCaptainSarathiMode && !(window.history.state as {sspartView?: string} | null)?.sspartView) {
      window.history.replaceState({sspartView: view}, '', window.location.href);
    }
    const handlePopState = (e: PopStateEvent) => {
      const params = new URLSearchParams(window.location.search);
      if (
        params.get('role') === 'captain' ||
        params.get('view') === 'sarathi' ||
        params.get('source') === 'homescreen'
      ) {
        return;
      }
      const stateView = (e.state as {sspartView?: string} | null)?.sspartView;
      if (
        stateView === 'doc_viewer' ||
        stateView === 'doc_viewer_fullscreen' ||
        stateView === 'cargo_rates' ||
        (typeof stateView === 'string' && stateView.startsWith('admin_'))
      ) {
        setViewState('admin');
        return;
      }
      const stack = navStackRef.current;
      if (stack.length > 1) {
        stack.pop();
        const prev = stack[stack.length - 1] || 'customer';
        setViewState(prev);
        return;
      }
      const nextView = resolveViewFromLocation(window.location.pathname, window.location.search);
      setViewState(nextView);
      if (isCaptainDirectLink(window.location.pathname, window.location.search)) {
        setPartnerAuthTabRequest({tab: 'register', nonce: Date.now()});
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const [showSplash, setShowSplash] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [showRegistrationChoice, setShowRegistrationChoice] = useState(false);
  const hasEvaluatedRegChoiceRef = useRef(false);

  const markUserRegistered = useCallback(
    (role: 'customer' | 'captain' | 'partner' | 'technician') => {
      setShowRegistrationChoice(false);
      hasEvaluatedRegChoiceRef.current = true;
      try {
        localStorage.setItem(REG_COMPLETED_KEY, role);
      } catch {
        // Ignore storage errors
      }
    },
    []
  );

  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadFromStorage<UserProfile>(STORAGE_KEYS.profile, DEFAULT_USER_PROFILE)
  );
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>(() =>
    loadFromStorage<SavedAddress[]>(STORAGE_KEYS.addresses, DEFAULT_ADDRESSES).filter(
      (a): a is SavedAddress => Boolean(a && typeof a === 'object' && a.id)
    )
  );
  const [loggedInPhone, setLoggedInPhone] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.authPhone) || null;
    } catch {
      return null;
    }
  });
  const [clientId] = useState<string>(() => getOrCreateClientId());
  const [deviceId] = useState<string>(() => getOrCreateDeviceId());
  const [promoBalance, setPromoBalance] = useState<number>(0);
  const [withdrawableBalance, setWithdrawableBalance] = useState<number>(0);
  const [maxPromoPerOrder, setMaxPromoPerOrder] = useState<number>(MAX_PROMO_PER_ORDER_INR);
  const [promoLoading, setPromoLoading] = useState<boolean>(false);
  const [promoClaiming, setPromoClaiming] = useState<boolean>(false);
  const [promoAlreadyClaimed, setPromoAlreadyClaimed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.welcomePromoChecked) === '1';
    } catch {
      return false;
    }
  });

  const [clearedTestKeys, setClearedTestKeys] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.clearedTestBookings, []).filter(
      (k): k is string => typeof k === 'string' && k.length > 0
    )
  );
  const clearedTestKeysSet = useMemo(() => new Set(clearedTestKeys), [clearedTestKeys]);

  const [bookings, setBookings] = useState<Booking[]>(() =>
    loadFromStorage<Booking[]>(STORAGE_KEYS.bookings, []).filter(
      (b): b is Booking =>
        Boolean(b && typeof b === 'object' && (b.id !== undefined || b.docId || b.bookingId)) &&
        (b?.bookingEpoch ?? 0) >= BOOKING_EPOCH
    )
  );
  const [legacyBookings, setLegacyBookings] = useState<Booking[]>([]);
  const [partners, setPartners] = useState<PartnerProfile[]>(() =>
    loadFromStorage<PartnerProfile[]>(STORAGE_KEYS.partners, []).filter(
      (p): p is PartnerProfile => Boolean(p && typeof p === 'object')
    )
  );
  const [technicians, setTechnicians] = useState<PartnerProfile[]>([]);
  const [serviceCaptains, setServiceCaptains] = useState<ServiceCaptain[]>([]);
  const [dispatches, setDispatches] = useState<CourierDispatch[]>([]);
  const [livePendingBookingsDispatches, setLivePendingBookingsDispatches] = useState<CourierDispatch[]>([]);
  const [liveMyLegacyDispatches, setLiveMyLegacyDispatches] = useState<CourierDispatch[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [customersTotalCount, setCustomersTotalCount] = useState<number | null>(null);
  const [customersError, setCustomersError] = useState<string | null>(null);
  const [drivers, setDrivers] = useState<PartnerProfile[]>([]);
  const [driversError, setDriversError] = useState<string | null>(null);
  const [driversSummary, setDriversSummary] = useState<DriversSummaryCounts | null>(() => {
    const hit = readCache<DriversSummaryCounts>(CACHE_KEYS.driversSummary(), Number.MAX_SAFE_INTEGER);
    return hit?.data ?? null;
  });
  const [isQuotaExceeded, setIsQuotaExceeded] = useState<boolean>(false);
  const [isAdminFirebaseVerified, setIsAdminFirebaseVerified] = useState<boolean>(() =>
    isVerifiedAdminFirebaseUser(auth.currentUser)
  );
  const [adminGoogleEmail, setAdminGoogleEmail] = useState<string | null>(() =>
    isVerifiedAdminFirebaseUser(auth.currentUser) ? auth.currentUser?.email ?? null : null
  );

  const [isCareAuthenticated, setIsCareAuthenticated] = useState<boolean>(false);
  const [partnerSession, setPartnerSession] = useState<PartnerProfile | null>(() => {
    const stored = loadFromStorage<PartnerProfile | null>(STORAGE_KEYS.partnerSession, null);
    if (!stored || typeof stored !== 'object' || Array.isArray(stored)) return null;
    const sanitized = applyRetroactiveRechargeGate(stored);
    if (sanitized !== stored) {
      try {
        localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(stripDataUrlDocs(sanitized)));
      } catch {
        // Ignore storage errors
      }
    }
    return sanitized;
  });
  const [testPortalRole, setTestPortalRole] = useState<DualTestRoleFilter>('all');

  const [riderCoords, setRiderCoords] = useState<Coord | null>(null);
  const [riderGpsStatus, setRiderGpsStatus] = useState<
    'idle' | 'acquiring' | 'active' | 'denied' | 'unsupported'
  >('idle');

  const [showCourierModeChooser, setShowCourierModeChooser] = useState(false);
  const [truckOpenNonce, setTruckOpenNonce] = useState(0);
  const [showInstantCourierModal, setShowInstantCourierModal] = useState(false);
  const [showSpotCourierModal, setShowSpotCourierModal] = useState(false);
  const [spotCourierInitialMode, setSpotCourierInitialMode] =
    useState<CourierMode>('SpotDelivery');
  const [spotCourierInitialRoute, setSpotCourierInitialRoute] = useState<{
    pickupLabel: string;
    dropLabel: string;
    pickupCoord: Coord;
    dropCoord: Coord;
  } | null>(null);
  const [showMenuModal, setShowMenuModal] = useState(false);
  const [showAppInfoRates, setShowAppInfoRates] = useState(false);
  const [showPartnerPortalChooser, setShowPartnerPortalChooser] = useState(false);

  const handleWelcomeVideoEnd = useCallback(() => {
    setShowSplash(false);
    hasEvaluatedRegChoiceRef.current = true;
    setShowRegistrationChoice(false);
  }, []);
  const [partnerAuthTabRequest, setPartnerAuthTabRequest] = useState<{
    tab: PartnerAuthPortalTab;
    nonce: number;
    captainTypeId?: CaptainTypeId;
    serviceScope?: 'delivery_and_courier';
    partnerRole?:
      | 'bike_delivery'
      | 'auto_trolley'
      | 'truck'
      | 'technician'
      | 'courier_boy'
      | 'delivery_and_courier';
  } | null>(() => {
    if (
      typeof window !== 'undefined' &&
      isCaptainDirectLink(window.location.pathname, window.location.search)
    ) {
      return {tab: 'register', nonce: Date.now()};
    }
    return null;
  });
  const [bookingPrefill, setBookingPrefill] = useState<BookingModalPrefill | null>(null);
  const [pendingLoginBooking, setPendingLoginBooking] = useState<BookingModalPrefill | null>(null);
  const [showBookingSignInPrompt, setShowBookingSignInPrompt] = useState(false);

  const [lastConfirmedBooking, setLastConfirmedBooking] = useState<Booking | null>(null);
  const [trackingBooking, setTrackingBooking] = useState<Booking | null>(null);
  const [ratingBooking, setRatingBooking] = useState<Booking | null>(null);

  const [isSubmittingBooking, setIsSubmittingBooking] = useState(false);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);
  const [isSubmittingPartner, setIsSubmittingPartner] = useState(false);
  const [claimingDispatchId, setClaimingDispatchId] = useState<string | null>(null);
  const [bookingsListenerError, setBookingsListenerError] = useState<string | null>(null);

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<number | null>(null);

  const {spotBikeRideEnabled, rateCard, refreshConfig} = useCourierAppConfig();

  const [alertsReady, setAlertsReady] = useState(false);
  const [isRinging, setIsRinging] = useState(false);
  const [activeAlertBooking, setActiveAlertBooking] = useState<Booking | null>(null);
  const knownPendingIdsRef = useRef<Set<string>>(new Set());
  const alertedPendingIdsRef = useRef<Set<string>>(new Set());
  const isPollingPendingRef = useRef(false);
  const livePendingBookingsRef = useRef<CourierDispatch[]>([]);
  const riderCoordsRef = useRef<Coord | null>(null);
  const partnerSessionRef = useRef<PartnerProfile | null>(null);
  const approvedOnlineToastKeyRef = useRef<string>('');
  const firstBookingsLoadRef = useRef(true);
  const lastPartnerGpsWriteRef = useRef(0);
  const previousMyBookingsStatusRef = useRef<Map<string, BookingStatus>>(new Map());
  const myBookingsWatcherReadyRef = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMsg('');
    }, 3800);
  }, []);

  const isAdminUser = useHeaderPrivacy(loggedInPhone);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
    try {
      localStorage.setItem(STORAGE_KEYS.lang, JSON.stringify(lang));
    } catch {
      // Ignore storage errors
    }
  }, [lang]);

  const handleToggleLanguage = useCallback(() => {
    setLang((prev) => {
      const next: Lang = prev === 'te' ? 'en' : 'te';
      showToast(next === 'te' ? 'భాష తెలుగులోకి మార్చబడింది' : 'Language switched to English');
      return next;
    });
  }, [showToast]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(userProfile));
    } catch {
      // Ignore storage errors
    }
  }, [userProfile]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.addresses, JSON.stringify(savedAddresses));
    } catch {
      // Ignore storage errors
    }
  }, [savedAddresses]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
    } catch {
      // Ignore storage errors
    }
  }, [bookings]);

  const stripDataUrlDocs = (p: PartnerProfile): PartnerProfile => ({
    ...p,
    aadhaarDoc: p.aadhaarDoc?.startsWith('data:') ? undefined : p.aadhaarDoc,
    licenseDoc: p.licenseDoc?.startsWith('data:') ? undefined : p.licenseDoc,
    rcDoc: p.rcDoc?.startsWith('data:') ? undefined : p.rcDoc,
    insuranceDoc: p.insuranceDoc?.startsWith('data:') ? undefined : p.insuranceDoc,
    fitnessDoc: p.fitnessDoc?.startsWith('data:') ? undefined : p.fitnessDoc,
    vehiclePhotoDoc: p.vehiclePhotoDoc?.startsWith('data:') ? undefined : p.vehiclePhotoDoc,
    selfiePhotoDoc: p.selfiePhotoDoc?.startsWith('data:') ? undefined : p.selfiePhotoDoc,
  });

  useEffect(() => {
    try {
      const compactPartners = partners.map(stripDataUrlDocs);
      localStorage.setItem(STORAGE_KEYS.partners, JSON.stringify(compactPartners));
    } catch {
      // Ignore storage errors
    }
  }, [partners]);

  useEffect(() => {
    if (
      showSplash ||
      showRegistrationChoice ||
      showPartnerPortalChooser ||
      isDeliveryPortal ||
      view === 'admin' ||
      view === 'login'
    ) {
      return;
    }
    const dismissed = loadFromStorage<boolean>(STORAGE_KEYS.celebrationDismissed, false);
    if (dismissed) return;
    setShowCelebration(true);
    const hideTimer = window.setTimeout(() => {
      setShowCelebration(false);
      try {
        localStorage.setItem(STORAGE_KEYS.celebrationDismissed, JSON.stringify(true));
      } catch {
        // Ignore storage errors
      }
    }, 6000);
    return () => window.clearTimeout(hideTimer);
  }, [showSplash, showRegistrationChoice, showPartnerPortalChooser, isDeliveryPortal, view]);

  // Do not read/write Firestore on app_open: logged-in profiles stay cached in localStorage
  useEffect(() => {
    if (isDeliveryPortal) return;
    const cached = getCachedCustomerProfile();
    if (!cached) return;
    if (!loggedInPhone) {
      setLoggedInPhone(cached.phone);
    }
    if (!userProfile.phone && cached.phone) {
      setUserProfile((prev) => ({
        ...prev,
        name: prev.name || cached.name,
        phone: cached.phone,
      }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDeliveryPortal]);

  const [adminDriverStatusFilter, setAdminDriverStatusFilter] =
    useState<DriverStatusFilter>('all');
  const [adminBookingStatusFilter, setAdminBookingStatusFilter] =
    useState<BookingStatusFilter>('all');
  const [isRefreshingAdmin, setIsRefreshingAdmin] = useState(false);
  const [isRefreshingCaptain, setIsRefreshingCaptain] = useState(false);
  const [isRefreshingBookings, setIsRefreshingBookings] = useState(false);
  const [lastAdminUpdatedMs, setLastAdminUpdatedMs] = useState<number | null>(null);
  const [lastCaptainUpdatedMs, setLastCaptainUpdatedMs] = useState<number | null>(null);
  const [lastBookingsUpdatedMs, setLastBookingsUpdatedMs] = useState<number | null>(null);

  const inFlightFetchesRef = useRef<Set<string>>(new Set());
  const fetchedKeysRef = useRef<Set<string>>(new Set());
  const completedTripSoundRef = useRef<Set<string>>(new Set());

  const partnerSessionKey = partnerSession?.uid || partnerSession?.partnerId || '';
  const isLocalSyntheticPartnerSession =
    partnerSessionKey === PARTNER_TEST_UID ||
    partnerSessionKey === DEV_DELIVERY_UID ||
    partnerSessionKey === DEV_TECH_UID;

  const partnerSessionUid = partnerSession?.uid;
  const partnerSessionIdCode = partnerSession?.partnerId;
  const partnerSessionStatus = partnerSession?.status;
  const partnerSessionDocId = partnerSession?.docId;
  const partnerSessionIsOnline = partnerSession?.isOnline;
  const partnerSessionRole = partnerSession?.role;
  const partnerSessionArea = partnerSession?.area;
  const partnerSessionCaptainType = partnerSession?.captainType;
  const partnerSessionSpecialty = partnerSession?.specialty;
  const partnerSessionServiceScope = partnerSession?.serviceScope;
  const partnerSessionIsDualRoleTest = Boolean(
    partnerSession?.isDualRoleTest || partnerSession?.uid === PARTNER_TEST_UID
  );

  const fetchBookings = useCallback(
    async (forceRefresh = false, statusFilter: BookingStatusFilter = 'all') => {
      const cacheKey = CACHE_KEYS.bookings(statusFilter);
      if (inFlightFetchesRef.current.has(cacheKey)) return;

      if (!forceRefresh) {
        const hit = readCache<Booking[]>(cacheKey);
        if (hit) {
          setBookings(hit.data);
          setLastBookingsUpdatedMs(hit.savedAt);
          setLastAdminUpdatedMs((prev) => prev ?? hit.savedAt);
          fetchedKeysRef.current.add(cacheKey);
          return;
        }
        if (fetchedKeysRef.current.has(cacheKey)) return;
      }

      inFlightFetchesRef.current.add(cacheKey);
      try {
        await swrFetch(
          cacheKey,
          async () => {
            const allowedStatuses =
              statusFilter === 'all'
                ? VALID_BOOKING_STATUSES
                : getBookingStatusQueryValues(statusFilter);
            const qBookings = query(
              collection(db, SSPART_BOOKINGS_COLLECTION),
              where('status', 'in', allowedStatuses),
              limit(FIRESTORE_PAGE_LIMIT)
            );
            const snap = await getDocs(qBookings);
            return snap.docs
              .map((d) => mapBookingDoc(d))
              .filter(
                (b): b is Booking =>
                  Boolean(b && typeof b === 'object') && (b?.bookingEpoch ?? 0) >= BOOKING_EPOCH
              )
              .sort((a, b) => (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0));
          },
          (data, meta) => {
            if (!Array.isArray(data)) return;
            setBookings(data);
            if (!meta.fromCache) {
              const savedAt = writeCache(cacheKey, data);
              setLastBookingsUpdatedMs(savedAt);
              setLastAdminUpdatedMs(savedAt);
              fetchedKeysRef.current.add(cacheKey);
              firstBookingsLoadRef.current = false;
              setIsQuotaExceeded(false);
            }
          }
        );
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setIsQuotaExceeded(true);
        }
        console.error('Firestore bookings getDocs error (sspart_bookings):', err);
      } finally {
        inFlightFetchesRef.current.delete(cacheKey);
      }
    },
    []
  );

  const fetchLegacyBookings = useCallback(
    async (forceRefresh = false, statusFilter: BookingStatusFilter = 'all') => {
      const cacheKey = CACHE_KEYS.legacyBookings(statusFilter);
      if (inFlightFetchesRef.current.has(cacheKey)) return;

      if (!forceRefresh) {
        const hit = readCache<Booking[]>(cacheKey);
        if (hit) {
          setLegacyBookings(hit.data);
          fetchedKeysRef.current.add(cacheKey);
          return;
        }
        if (fetchedKeysRef.current.has(cacheKey)) return;
      }

      inFlightFetchesRef.current.add(cacheKey);
      try {
        await swrFetch(
          cacheKey,
          async () => {
            const allowedStatuses =
              statusFilter === 'all'
                ? VALID_BOOKING_STATUSES
                : getBookingStatusQueryValues(statusFilter);
            const qLegacy = query(
              collection(db, BOOKINGS_COLLECTION),
              where('status', 'in', allowedStatuses),
              limit(FIRESTORE_PAGE_LIMIT)
            );
            const snap = await getDocs(qLegacy);
            return snap.docs
              .map((d) => mapBookingDoc(d))
              .filter(
                (b): b is Booking =>
                  Boolean(b && typeof b === 'object') && (b?.bookingEpoch ?? 0) >= BOOKING_EPOCH
              )
              .sort((a, b) => (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0));
          },
          (data, meta) => {
            if (!Array.isArray(data)) return;
            setLegacyBookings(data);
            if (!meta.fromCache) {
              writeCache(cacheKey, data);
              fetchedKeysRef.current.add(cacheKey);
            }
          }
        );
      } catch (err) {
        console.error('Firestore bookings getDocs error (bookings):', err);
      } finally {
        inFlightFetchesRef.current.delete(cacheKey);
      }
    },
    []
  );

  const fetchDispatches = useCallback(async (forceRefresh = false) => {
    const cacheKey = CACHE_KEYS.dispatches();
    if (inFlightFetchesRef.current.has(cacheKey)) return;

    if (!forceRefresh) {
      const hit = readCache<CourierDispatch[]>(cacheKey);
      if (hit) {
        setDispatches(hit.data);
        setLastCaptainUpdatedMs((prev) => prev ?? hit.savedAt);
        fetchedKeysRef.current.add(cacheKey);
        return;
      }
      if (fetchedKeysRef.current.has(cacheKey)) return;
    }

    inFlightFetchesRef.current.add(cacheKey);
    try {
      await swrFetch(
        cacheKey,
        async () => {
          const qDispatches = query(
            collection(db, SSPART_COURIER_DISPATCH_COLLECTION),
            where('status', 'in', VALID_BOOKING_STATUSES),
            limit(FIRESTORE_PAGE_LIMIT)
          );
          const snap = await getDocs(qDispatches);
          return snap.docs
            .map((d) => mapDispatchDoc(d))
            .filter(
              (d): d is CourierDispatch =>
                Boolean(d && typeof d === 'object') && (d?.bookingEpoch ?? 0) >= BOOKING_EPOCH
            )
            .sort((a, b) => (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0));
        },
        (data, meta) => {
          if (!Array.isArray(data)) return;
          setDispatches(data);
          if (!meta.fromCache) {
            const savedAt = writeCache(cacheKey, data);
            setLastCaptainUpdatedMs(savedAt);
            fetchedKeysRef.current.add(cacheKey);
          }
        }
      );
    } catch (err) {
      console.error('Firestore dispatches getDocs error (sspart_courier_dispatch):', err);
    } finally {
      inFlightFetchesRef.current.delete(cacheKey);
    }
  }, []);

  const fetchPartners = useCallback(
    async (forceRefresh = false, statusFilter: DriverStatusFilter = 'all') => {
      const cacheKey = CACHE_KEYS.partners(statusFilter);
      if (inFlightFetchesRef.current.has(cacheKey)) return;

      if (!forceRefresh) {
        const hit = readCache<PartnerProfile[]>(cacheKey);
        if (hit) {
          setPartners(hit.data.map((p) => (p && typeof p === 'object' ? applyRetroactiveRechargeGate(p) : p)));
          setLastAdminUpdatedMs((prev) => prev ?? hit.savedAt);
          fetchedKeysRef.current.add(cacheKey);
          return;
        }
        if (fetchedKeysRef.current.has(cacheKey)) return;
      }

      inFlightFetchesRef.current.add(cacheKey);
      try {
        await swrFetch(
          cacheKey,
          async () => {
            let snap;
            try {
              const qPartners =
                statusFilter === 'all'
                  ? query(
                      collection(db, SSPART_PARTNERS_COLLECTION),
                      limit(ADMIN_DRIVERS_FETCH_LIMIT)
                    )
                  : query(
                      collection(db, SSPART_PARTNERS_COLLECTION),
                      where('status', 'in', getDriverStatusQueryValues(statusFilter)),
                      limit(ADMIN_DRIVERS_FETCH_LIMIT)
                    );
              snap = await getDocs(qPartners);
            } catch {
              const statuses =
                statusFilter === 'all'
                  ? VALID_PARTNER_STATUSES
                  : getDriverStatusQueryValues(statusFilter);
              snap = await getDocs(
                query(
                  collection(db, SSPART_PARTNERS_COLLECTION),
                  where('status', 'in', statuses),
                  limit(ADMIN_DRIVERS_FETCH_LIMIT)
                )
              );
            }
            return snap.docs
              .map((d) => mapPartnerDoc(d, 'partner'))
              .filter((p): p is PartnerProfile => Boolean(p))
              .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
          },
          (data, meta) => {
            if (!Array.isArray(data)) return;
            setPartners(
              meta.fromCache
                ? data.map((p) => (p && typeof p === 'object' ? applyRetroactiveRechargeGate(p) : p))
                : data
            );
            if (!meta.fromCache) {
              const savedAt = writeCache(cacheKey, data);
              setLastAdminUpdatedMs(savedAt);
              fetchedKeysRef.current.add(cacheKey);
              setIsQuotaExceeded(false);
            }
          }
        );
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setIsQuotaExceeded(true);
        }
        console.error('Firestore partners getDocs error (sspart_partners):', err);
      } finally {
        inFlightFetchesRef.current.delete(cacheKey);
      }
    },
    []
  );

  const fetchTechnicians = useCallback(
    async (forceRefresh = false, statusFilter: DriverStatusFilter = 'all') => {
      const cacheKey = CACHE_KEYS.technicians(statusFilter);
      if (inFlightFetchesRef.current.has(cacheKey)) return;

      if (!forceRefresh) {
        const hit = readCache<PartnerProfile[]>(cacheKey);
        if (hit) {
          setTechnicians(hit.data);
          fetchedKeysRef.current.add(cacheKey);
          return;
        }
        if (fetchedKeysRef.current.has(cacheKey)) return;
      }

      inFlightFetchesRef.current.add(cacheKey);
      try {
        await swrFetch(
          cacheKey,
          async () => {
            let snap;
            try {
              const qTechs =
                statusFilter === 'all'
                  ? query(
                      collection(db, SSPART_TECHNICIANS_COLLECTION),
                      limit(ADMIN_DRIVERS_FETCH_LIMIT)
                    )
                  : query(
                      collection(db, SSPART_TECHNICIANS_COLLECTION),
                      where('status', 'in', getDriverStatusQueryValues(statusFilter)),
                      limit(ADMIN_DRIVERS_FETCH_LIMIT)
                    );
              snap = await getDocs(qTechs);
            } catch {
              const statuses =
                statusFilter === 'all'
                  ? VALID_PARTNER_STATUSES
                  : getDriverStatusQueryValues(statusFilter);
              snap = await getDocs(
                query(
                  collection(db, SSPART_TECHNICIANS_COLLECTION),
                  where('status', 'in', statuses),
                  limit(ADMIN_DRIVERS_FETCH_LIMIT)
                )
              );
            }
            return snap.docs
              .map((d) => mapPartnerDoc(d, 'technician'))
              .filter((p): p is PartnerProfile => Boolean(p))
              .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
          },
          (data, meta) => {
            if (!Array.isArray(data)) return;
            setTechnicians(data);
            if (!meta.fromCache) {
              writeCache(cacheKey, data);
              fetchedKeysRef.current.add(cacheKey);
            }
          }
        );
      } catch (err) {
        console.error('Firestore technicians getDocs error (sspart_technicians):', err);
      } finally {
        inFlightFetchesRef.current.delete(cacheKey);
      }
    },
    []
  );

  const fetchServiceCaptains = useCallback(
    async (forceRefresh = false, statusFilter: DriverStatusFilter = 'all') => {
      const cacheKey = CACHE_KEYS.captains(statusFilter);
      if (inFlightFetchesRef.current.has(cacheKey)) return;

      if (!forceRefresh) {
        const hit = readCache<ServiceCaptain[]>(cacheKey);
        if (hit) {
          setServiceCaptains(hit.data);
          fetchedKeysRef.current.add(cacheKey);
          return;
        }
        if (fetchedKeysRef.current.has(cacheKey)) return;
      }

      inFlightFetchesRef.current.add(cacheKey);
      try {
        await swrFetch(
          cacheKey,
          async () => {
            let snap;
            try {
              const qCaptains =
                statusFilter === 'all'
                  ? query(
                      collection(db, SERVICE_CAPTAINS_COLLECTION),
                      limit(ADMIN_DRIVERS_FETCH_LIMIT)
                    )
                  : query(
                      collection(db, SERVICE_CAPTAINS_COLLECTION),
                      where('status', 'in', getDriverStatusQueryValues(statusFilter)),
                      limit(ADMIN_DRIVERS_FETCH_LIMIT)
                    );
              snap = await getDocs(qCaptains);
            } catch {
              const statuses =
                statusFilter === 'all'
                  ? VALID_PARTNER_STATUSES
                  : getDriverStatusQueryValues(statusFilter);
              snap = await getDocs(
                query(
                  collection(db, SERVICE_CAPTAINS_COLLECTION),
                  where('status', 'in', statuses),
                  limit(ADMIN_DRIVERS_FETCH_LIMIT)
                )
              );
            }
            return snap.docs
              .map((d) => mapServiceCaptainDoc(d))
              .filter((c): c is ServiceCaptain => Boolean(c))
              .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
          },
          (data, meta) => {
            if (!Array.isArray(data)) return;
            setServiceCaptains(data);
            if (!meta.fromCache) {
              writeCache(cacheKey, data);
              fetchedKeysRef.current.add(cacheKey);
            }
          }
        );
      } catch (err) {
        console.error('Firestore service_captains getDocs error:', err);
      } finally {
        inFlightFetchesRef.current.delete(cacheKey);
      }
    },
    []
  );

  const fetchDrivers = useCallback(
    async (forceRefresh = false, statusFilter: DriverStatusFilter = 'all') => {
      const cacheKey = CACHE_KEYS.drivers(statusFilter);
      if (inFlightFetchesRef.current.has(cacheKey)) return;

      if (!forceRefresh) {
        const hit = readCache<PartnerProfile[]>(cacheKey);
        if (hit) {
          setDriversError(null);
          setDrivers(hit.data.map((d) => (d && typeof d === 'object' ? applyRetroactiveRechargeGate(d) : d)));
          setLastAdminUpdatedMs((prev) => prev ?? hit.savedAt);
          fetchedKeysRef.current.add(cacheKey);
          return;
        }
        if (fetchedKeysRef.current.has(cacheKey)) return;
      }

      inFlightFetchesRef.current.add(cacheKey);
      try {
        setDriversError(null);
        await swrFetch(
          cacheKey,
          async () => {
            // Query without orderBy('createdAt') when loading 'all' so legacy driver docs missing createdAt are never excluded
            const qDrivers =
              statusFilter === 'all'
                ? query(collection(db, DRIVERS_COLLECTION), limit(ADMIN_DRIVERS_FETCH_LIMIT))
                : query(
                    collection(db, DRIVERS_COLLECTION),
                    where('status', 'in', getDriverStatusQueryValues(statusFilter)),
                    limit(ADMIN_DRIVERS_FETCH_LIMIT)
                  );
            const snap = await getDocs(qDrivers);
            return snap.docs
              .map((d) => mapDriverDoc(d))
              .filter((p): p is PartnerProfile => Boolean(p))
              .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0));
          },
          (data, meta) => {
            if (!Array.isArray(data)) return;
            setDrivers(
              meta.fromCache
                ? data.map((d) => (d && typeof d === 'object' ? applyRetroactiveRechargeGate(d) : d))
                : data
            );
            if (!meta.fromCache) {
              const savedAt = writeCache(cacheKey, data);
              setLastAdminUpdatedMs(savedAt);
              fetchedKeysRef.current.add(cacheKey);
              setIsQuotaExceeded(false);
            }
          }
        );
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setIsQuotaExceeded(true);
          setDriversError(
            lang === 'te'
              ? 'Firestore రోజువారీ కోటా పూర్తయింది. క్యాష్ చేసిన చివరి డేటా చూపుతున్నాము.'
              : 'Firestore daily quota reached. Showing last cached data.'
          );
        } else {
          console.error('Firestore drivers getDocs error (drivers):', err);
          setDriversError(
            err instanceof Error && err.message
              ? err.message
              : 'Could not load drivers list.'
          );
        }
      } finally {
        inFlightFetchesRef.current.delete(cacheKey);
      }
    },
    [lang]
  );

  // Read single pre-aggregated summary document adminStats/driversSummary (1 read!)
  const fetchDriversSummary = useCallback(
    async (forceRefresh = false) => {
      const cacheKey = CACHE_KEYS.driversSummary();
      if (inFlightFetchesRef.current.has(cacheKey)) return;
      if (!forceRefresh) {
        const hit = readCache<DriversSummaryCounts>(cacheKey);
        if (hit) {
          setDriversSummary(hit.data);
          return;
        }
      }
      inFlightFetchesRef.current.add(cacheKey);
      try {
        const cachedSummary = getCachedData<DriversSummaryCounts>(cacheKey);
        if (cachedSummary && typeof cachedSummary === 'object') {
          setDriversSummary(cachedSummary);
        }
        const snap = await getDoc(doc(db, ADMIN_STATS_COLLECTION, DRIVERS_SUMMARY_DOC_ID));
        if (snap.exists()) {
          const d = snap.data() as Partial<DriversSummaryCounts>;
          const summary: DriversSummaryCounts = {
            totalRegistered: Math.max(0, Number(d.totalRegistered) || 0),
            pendingApproval: Math.max(0, Number(d.pendingApproval) || 0),
            approved: Math.max(0, Number(d.approved) || 0),
            rejected: Math.max(0, Number(d.rejected) || 0),
            onlineDuty: Math.max(0, Number(d.onlineDuty) || 0),
            updatedAtMs: Date.now(),
          };
          setDriversSummary(summary);
          writeCache(cacheKey, summary);
          setIsQuotaExceeded(false);
        }
      } catch (err) {
        if (isQuotaExceededError(err)) {
          setIsQuotaExceeded(true);
        }
        console.warn('Firestore driversSummary getDoc warning:', err);
      } finally {
        inFlightFetchesRef.current.delete(cacheKey);
      }
    },
    []
  );

  const fetchCustomers = useCallback(async (forceRefresh = false) => {
    const cacheKey = CACHE_KEYS.customers();
    const countCacheKey = CACHE_KEYS.customersTotalCount();
    if (inFlightFetchesRef.current.has(cacheKey)) return;

    if (!forceRefresh) {
      const hit = readCache<CustomerRecord[]>(cacheKey);
      const countHit = readCache<number>(countCacheKey);
      if (hit && countHit) {
        setCustomersError(null);
        setCustomers(hit.data);
        setCustomersTotalCount(countHit.data);
        setLastAdminUpdatedMs((prev) => prev ?? Math.max(hit.savedAt, countHit.savedAt));
        fetchedKeysRef.current.add(cacheKey);
        return;
      }
      if (hit && fetchedKeysRef.current.has(cacheKey)) return;
    }

    inFlightFetchesRef.current.add(cacheKey);
    try {
      setCustomersError(null);
      const cachedCustomers = getCachedData<CustomerRecord[]>(cacheKey);
      const cachedCount = getCachedData<number>(countCacheKey);
      if (Array.isArray(cachedCustomers)) {
        setCustomers(cachedCustomers);
      }
      if (typeof cachedCount === 'number' && Number.isFinite(cachedCount)) {
        setCustomersTotalCount(cachedCount);
      }
      const colRef = collection(db, CUSTOMERS_COLLECTION);
      const latestQuery = query(
        colRef,
        orderBy('createdAt', 'desc'),
        limit(FIRESTORE_PAGE_LIMIT)
      );
      const [docsResult, countResult] = await Promise.allSettled([
        getDocs(latestQuery).catch(() =>
          getDocs(query(colRef, limit(FIRESTORE_PAGE_LIMIT)))
        ),
        getCountFromServer(colRef),
      ]);

      let savedAt = Date.now();
      if (docsResult.status === 'fulfilled') {
        const list = docsResult.value.docs
          .map((d) => mapCustomerDoc(d))
          .filter((c): c is CustomerRecord => Boolean(c))
          .sort(
            (a, b) =>
              (b.createdAtMs ?? b.lastActiveMs ?? 0) - (a.createdAtMs ?? a.lastActiveMs ?? 0)
          );
        setCustomers(list);
        savedAt = writeCache(cacheKey, list, savedAt);
      } else {
        throw docsResult.reason;
      }

      if (countResult.status === 'fulfilled') {
        const total = countResult.value.data().count;
        setCustomersTotalCount(total);
        writeCache(countCacheKey, total, savedAt);
      }

      setLastAdminUpdatedMs(savedAt);
      fetchedKeysRef.current.add(cacheKey);
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setIsQuotaExceeded(true);
        setCustomersError(
          lang === 'te'
            ? 'Firestore కోటా పూర్తయింది. క్యాష్ డేటా చూపుతున్నాము.'
            : 'Firestore daily quota reached. Showing last cached data.'
        );
      } else {
        console.error('Firestore customers directory getDocs error:', err);
        setCustomers([]);
        setCustomersTotalCount(null);
        setCustomersError(
          err instanceof Error && err.message
            ? err.message
            : 'Could not load customer records.'
        );
      }
    } finally {
      inFlightFetchesRef.current.delete(cacheKey);
    }
  }, [lang]);

  const fetchPartnerLiveDispatches = useCallback(
    async (forceRefresh = false) => {
      if (!partnerSessionUid || partnerSessionStatus !== 'approved') {
        setLivePendingBookingsDispatches([]);
        setLiveMyLegacyDispatches([]);
        setBookingsListenerError(null);
        return;
      }
      const pendingScope = 'all';
      const pendingKey = CACHE_KEYS.partnerLivePending(pendingScope);
      const mineKey = CACHE_KEYS.partnerLiveMine(partnerSessionUid);
      if (inFlightFetchesRef.current.has(pendingKey) || inFlightFetchesRef.current.has(mineKey)) {
        return;
      }

      const pendingCache = !forceRefresh ? readCache<CourierDispatch[]>(pendingKey) : null;
      const mineCache = !forceRefresh ? readCache<CourierDispatch[]>(mineKey) : null;

      if (!forceRefresh && pendingCache && mineCache) {
        const cachedPending = pendingCache.data;
        cachedPending.forEach((item) => {
          const id = item.bookingId || item.docId || String(item.orderNumber);
          if (id) alertedPendingIdsRef.current.add(id);
        });
        livePendingBookingsRef.current = cachedPending;
        setLivePendingBookingsDispatches(cachedPending);
        setLiveMyLegacyDispatches(mineCache.data);
        setLastCaptainUpdatedMs(Math.max(pendingCache.savedAt, mineCache.savedAt));
        setBookingsListenerError(null);
        fetchedKeysRef.current.add(pendingKey);
        fetchedKeysRef.current.add(mineKey);
        return;
      }
      if (
        !forceRefresh &&
        fetchedKeysRef.current.has(pendingKey) &&
        fetchedKeysRef.current.has(mineKey)
      ) {
        return;
      }

      inFlightFetchesRef.current.add(pendingKey);
      inFlightFetchesRef.current.add(mineKey);
      try {
        setBookingsListenerError(null);
        const pendingQuery = query(
          collection(db, BOOKINGS_COLLECTION),
          where('status', 'in', ['pending', 'available', 'searching_rider']),
          limit(FIRESTORE_PAGE_LIMIT)
        );
        const [pendingSnap, mineSnap] = await Promise.all([
          getDocs(pendingQuery),
          getDocs(
            query(
              collection(db, BOOKINGS_COLLECTION),
              where('status', 'in', [
                'accepted',
                'picked_up',
                'out_for_delivery',
                'delivered',
                'completed',
              ]),
              limit(FIRESTORE_PAGE_LIMIT)
            )
          ),
        ]);
        const pendingMapped = pendingSnap.docs
          .map((d) => mapDispatchDoc(d))
          .filter((d): d is CourierDispatch => {
            if (!d || typeof d !== 'object') return false;
            return (d?.bookingEpoch ?? 0) >= BOOKING_EPOCH;
          })
          .sort((a, b) => (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0));
        const mineMapped = mineSnap.docs
          .map((d) => mapDispatchDoc(d))
          .filter(
            (d): d is CourierDispatch =>
              Boolean(d && typeof d === 'object') &&
              (d?.bookingEpoch ?? 0) >= BOOKING_EPOCH &&
              (d?.acceptedByUid === partnerSessionUid ||
                Boolean(partnerSessionIdCode && d?.acceptedByPartnerId === partnerSessionIdCode))
          )
          .sort((a, b) => (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0));

        pendingMapped.forEach((item) => {
          const id = item.bookingId || item.docId || String(item.orderNumber);
          if (id) alertedPendingIdsRef.current.add(id);
        });
        livePendingBookingsRef.current = pendingMapped;
        setLivePendingBookingsDispatches(pendingMapped);
        setLiveMyLegacyDispatches(mineMapped);
        const t1 = writeCache(pendingKey, pendingMapped);
        writeCache(mineKey, mineMapped, t1);
        setLastCaptainUpdatedMs(t1);
        fetchedKeysRef.current.add(pendingKey);
        fetchedKeysRef.current.add(mineKey);
      } catch (err) {
        console.error('Delivery Boy bookings getDocs error:', err);
        setBookingsListenerError(t.partnerSyncWarningToast);
      } finally {
        inFlightFetchesRef.current.delete(pendingKey);
        inFlightFetchesRef.current.delete(mineKey);
      }
    },
    [
      partnerSessionUid,
      partnerSessionIdCode,
      partnerSessionStatus,
      partnerSessionCaptainType,
      partnerSessionRole,
      partnerSessionSpecialty,
      partnerSessionServiceScope,
      partnerSessionIsDualRoleTest,
      t.partnerSyncWarningToast,
    ]
  );

  // Refresh the logged-in Captain's own single record (1 read, cached 10 min) instead of fetching all 150 captains
  const refreshOwnPartnerSessionDoc = useCallback(async () => {
    if (!isDeliveryPortal || !partnerSessionDocId || isLocalSyntheticPartnerSession) return;
    const key = `own_session_${partnerSessionDocId}`;
    if (inFlightFetchesRef.current.has(key) || fetchedKeysRef.current.has(key)) return;
    inFlightFetchesRef.current.add(key);
    try {
      const isCaptainSession =
        partnerSessionUid?.startsWith('cap_') ||
        (partnerSessionIdCode ?? '').toUpperCase().startsWith('CAP-');
      const targetCol = isCaptainSession
        ? SERVICE_CAPTAINS_COLLECTION
        : partnerSessionRole === 'technician' ||
            (partnerSessionIdCode ?? '').toUpperCase().startsWith('TECH-')
          ? SSPART_TECHNICIANS_COLLECTION
          : SSPART_PARTNERS_COLLECTION;
      const snap = await getDoc(doc(db, targetCol, partnerSessionDocId));
      if (snap.exists()) {
        const updated = isCaptainSession
          ? (() => {
              const cap = mapServiceCaptainDoc(snap as never);
              return cap ? serviceCaptainToPartnerProfile(cap) : null;
            })()
          : mapPartnerDoc(
              snap as never,
              targetCol === SSPART_TECHNICIANS_COLLECTION ? 'technician' : 'partner'
            );
        if (updated) {
          setPartnerSession(updated);
          if (
            updated.status === 'approved' &&
            updated.isApproved !== false &&
            updated.isOnline === true &&
            getCaptainDutyAccess(updated).canGoOnline &&
            approvedOnlineToastKeyRef.current !== `${updated.uid}:approved_online`
          ) {
            approvedOnlineToastKeyRef.current = `${updated.uid}:approved_online`;
            showToast('మీరు ఇప్పుడు ఆన్‌లైన్‌లో ఉన్నారు — బుకింగ్స్ తీసుకోవడానికి సిద్ధం');
          }
          try {
            localStorage.setItem(
              STORAGE_KEYS.partnerSession,
              JSON.stringify(stripDataUrlDocs(updated))
            );
          } catch {
            // Ignore storage errors
          }
        }
      }
      fetchedKeysRef.current.add(key);
    } catch {
      // Ignore transient read errors
    } finally {
      inFlightFetchesRef.current.delete(key);
    }
  }, [
    isDeliveryPortal,
    isLocalSyntheticPartnerSession,
    partnerSessionDocId,
    partnerSessionUid,
    partnerSessionIdCode,
    partnerSessionRole,
    showToast,
  ]);

  const handleRefreshCustomerBookings = useCallback(async () => {
    if (isRefreshingBookings) return;
    setIsRefreshingBookings(true);
    try {
      await Promise.all([fetchBookings(true, 'all'), fetchLegacyBookings(true, 'all')]);
      showToast(lang === 'te' ? 'ఆర్డర్లు అప్‌డేట్ అయ్యాయి.' : 'Orders refreshed.');
    } finally {
      setIsRefreshingBookings(false);
    }
  }, [fetchBookings, fetchLegacyBookings, isRefreshingBookings, lang, showToast]);

  const handleRefreshCaptainData = useCallback(async () => {
    if (isRefreshingCaptain) return;
    setIsRefreshingCaptain(true);
    try {
      if (partnerSessionDocId) {
        fetchedKeysRef.current.delete(`own_session_${partnerSessionDocId}`);
      }
      await Promise.all([
        fetchPartnerLiveDispatches(true),
        fetchDispatches(true),
        refreshOwnPartnerSessionDoc(),
      ]);
      showToast(lang === 'te' ? 'కొత్త బుకింగ్స్ లోడ్ అయ్యాయి.' : 'Jobs refreshed.');
    } finally {
      setIsRefreshingCaptain(false);
    }
  }, [
    fetchDispatches,
    fetchPartnerLiveDispatches,
    isRefreshingCaptain,
    lang,
    partnerSessionDocId,
    refreshOwnPartnerSessionDoc,
    showToast,
  ]);

  const handleRefreshAdminData = useCallback(
    async (scope: 'all' | 'drivers' | 'orders' | 'customers' = 'all') => {
      if (isRefreshingAdmin) return;
      setIsRefreshingAdmin(true);
      try {
        const tasks: Promise<void>[] = [];
        if (scope === 'all' || scope === 'orders') {
          tasks.push(fetchBookings(true, adminBookingStatusFilter));
          tasks.push(fetchLegacyBookings(true, adminBookingStatusFilter));
        }
        if (scope === 'all' || scope === 'drivers') {
          tasks.push(fetchDriversSummary(true));
          tasks.push(fetchDrivers(true, 'all'));
          tasks.push(fetchPartners(true, 'all'));
          tasks.push(fetchTechnicians(true, 'all'));
          tasks.push(fetchServiceCaptains(true, 'all'));
        }
        if (scope === 'all' || scope === 'customers') {
          tasks.push(fetchCustomers(true));
        }
        await Promise.all(tasks);
        showToast(lang === 'te' ? 'డేటా రీఫ్రెష్ అయ్యింది.' : 'Admin data refreshed.');
      } finally {
        setIsRefreshingAdmin(false);
      }
    },
    [
      adminBookingStatusFilter,
      adminDriverStatusFilter,
      fetchBookings,
      fetchCustomers,
      fetchDrivers,
      fetchDriversSummary,
      fetchLegacyBookings,
      fetchPartners,
      fetchServiceCaptains,
      fetchTechnicians,
      isRefreshingAdmin,
      lang,
      showToast,
    ]
  );

  const handleAdminDriverStatusChange = useCallback(
    (status: DriverStatusFilter) => {
      setAdminDriverStatusFilter(status);
      if (view === 'admin' && isCareAuthenticated && isAdminFirebaseVerified) {
        void Promise.all([
          fetchDrivers(false, status),
          fetchPartners(false, status),
          fetchTechnicians(false, status),
          fetchServiceCaptains(false, status),
        ]);
      }
    },
    [
      fetchDrivers,
      fetchPartners,
      fetchServiceCaptains,
      fetchTechnicians,
      isAdminFirebaseVerified,
      isCareAuthenticated,
      view,
    ]
  );

  const handleAdminBookingStatusChange = useCallback(
    (status: BookingStatusFilter) => {
      setAdminBookingStatusFilter(status);
      if (view === 'admin' && isCareAuthenticated && isAdminFirebaseVerified) {
        void Promise.all([
          fetchBookings(false, status),
          fetchLegacyBookings(false, status),
        ]);
      }
    },
    [fetchBookings, fetchLegacyBookings, isAdminFirebaseVerified, isCareAuthenticated, view]
  );

  // Firebase Auth state listener (zero Firestore reads)
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      const verified = isVerifiedAdminFirebaseUser(user);
      setIsAdminFirebaseVerified(verified);
      setAdminGoogleEmail(verified ? user?.email ?? null : null);
      setIsCareAuthenticated(verified);
      if (!verified) {
        setCustomers([]);
        setCustomersTotalCount(null);
        setDrivers([]);
      }
    });
    return () => unsubAuth();
  }, []);

  // Load ONLY cached bookings for Customer Orders / Profile view (getDocs if cache expired)
  useEffect(() => {
    if (isDeliveryPortal) return;
    if (view === 'my-bookings' || view === 'profile') {
      void fetchBookings(false, 'all');
      void fetchLegacyBookings(false, 'all');
    }
  }, [isDeliveryPortal, view, fetchBookings, fetchLegacyBookings]);

  const refreshPromoWallet = useCallback(async () => {
    setPromoLoading(true);
    try {
      const [wallet, config] = await Promise.all([
        getPromoWallet(clientId),
        fetchPromoConfig(),
      ]);
      setPromoBalance(wallet.promoBalance);
      setWithdrawableBalance(wallet.withdrawableBalance);
      setMaxPromoPerOrder(config.maxPromoPerOrderInr);
      if (wallet.exists && wallet.promoBalance > 0) {
        setPromoAlreadyClaimed(true);
      }
    } catch {
      // Fail quietly to keep UI responsive when offline or quota-limited
    } finally {
      setPromoLoading(false);
    }
  }, [clientId]);

  const handleClaimWelcomeBonus = useCallback(async () => {
    if (promoClaiming) return;
    setPromoClaiming(true);
    try {
      const res = await grantWelcomeBonusOnce(clientId, deviceId);
      try {
        localStorage.setItem(STORAGE_KEYS.welcomePromoChecked, '1');
      } catch {
        // Ignore storage errors
      }
      setPromoAlreadyClaimed(true);
      if (res.granted) {
        setPromoBalance((prev) => prev + (res.credited ?? 100));
        showToast(
          lang === 'te'
            ? '₹100 వెల్‌కమ్ ప్రోమో బోనస్ మీ వాలెట్‌లో క్రెడిట్ అయింది (సర్వీస్ బుకింగ్స్ మాత్రమే).'
            : '₹100 Welcome Promo Bonus credited to your wallet (service bookings only).'
        );
      } else {
        await refreshPromoWallet();
        showToast(
          lang === 'te'
            ? 'ఈ డివైజ్‌లో వెల్‌కమ్ బోనస్ ఇప్పటికే క్లెయిమ్ చేయబడింది.'
            : 'Welcome bonus has already been claimed on this device.'
        );
      }
    } catch {
      showToast(
        lang === 'te'
          ? 'ప్రోమో బోనస్ క్లెయిమ్ చేయడంలో సమస్య వచ్చింది. మళ్ళీ ప్రయత్నించండి.'
          : 'Could not claim welcome bonus right now. Please try again.'
      );
    } finally {
      setPromoClaiming(false);
    }
  }, [clientId, deviceId, lang, promoClaiming, refreshPromoWallet, showToast]);

  // Load promo wallet & auto-grant ₹100 welcome bonus once per device for customers
  useEffect(() => {
    if (isDeliveryPortal || view === 'admin') return;
    let cancelled = false;
    void (async () => {
      try {
        const checked = localStorage.getItem(STORAGE_KEYS.welcomePromoChecked) === '1';
        if (!checked) {
          const res = await grantWelcomeBonusOnce(clientId, deviceId);
          if (cancelled) return;
          try {
            localStorage.setItem(STORAGE_KEYS.welcomePromoChecked, '1');
          } catch {
            // Ignore storage errors
          }
          setPromoAlreadyClaimed(true);
          if (res.granted) {
            setPromoBalance((prev) => prev + (res.credited ?? 100));
            showToast(
              lang === 'te'
                ? '₹100 వెల్‌కమ్ ప్రోమో బోనస్ మీ వాలెట్‌లో క్రెడిట్ అయింది!'
                : '₹100 Welcome Promo Bonus credited (Service bookings only)!'
            );
          }
        }
      } catch {
        // Ignore offline/quota errors during initial promo check
      } finally {
        if (!cancelled) {
          await refreshPromoWallet();
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [isDeliveryPortal, view === 'admin', clientId, deviceId, refreshPromoWallet, lang, showToast]);

  // Load ONLY Captain live dispatches & own session doc when inside Captain Portal
  useEffect(() => {
    if (!isDeliveryPortal) return;
    void refreshOwnPartnerSessionDoc();
    if (partnerSessionUid && partnerSessionStatus === 'approved') {
      void fetchPartnerLiveDispatches(false);
      void fetchDispatches(false);
    } else {
      setLivePendingBookingsDispatches([]);
      setLiveMyLegacyDispatches([]);
      setBookingsListenerError(null);
    }
  }, [
    isDeliveryPortal,
    partnerSessionUid,
    partnerSessionStatus,
    fetchPartnerLiveDispatches,
    fetchDispatches,
    refreshOwnPartnerSessionDoc,
  ]);

  // Single-document real-time listener ONLY while a driver is waiting for Admin approval
  useEffect(() => {
    if (
      !isDeliveryPortal ||
      !partnerSessionDocId ||
      isLocalSyntheticPartnerSession ||
      partnerSessionStatus !== 'pending'
    ) {
      return;
    }
    const isCaptainSession =
      partnerSessionUid?.startsWith('cap_') ||
      (partnerSessionIdCode ?? '').toUpperCase().startsWith('CAP-');
    const targetCol = isCaptainSession
      ? SERVICE_CAPTAINS_COLLECTION
      : partnerSessionRole === 'technician' ||
          (partnerSessionIdCode ?? '').toUpperCase().startsWith('TECH-')
        ? SSPART_TECHNICIANS_COLLECTION
        : SSPART_PARTNERS_COLLECTION;
    const unsubscribe = onSnapshot(
      doc(db, targetCol, partnerSessionDocId),
      (snap) => {
        if (!snap.exists()) return;
        const updated = isCaptainSession
          ? (() => {
              const cap = mapServiceCaptainDoc(snap as never);
              return cap ? serviceCaptainToPartnerProfile(cap) : null;
            })()
          : mapPartnerDoc(
              snap as never,
              targetCol === SSPART_TECHNICIANS_COLLECTION ? 'technician' : 'partner'
            );
        if (!updated) return;
        if (updated.status === 'approved' || updated.status === 'rejected') {
          setPartnerSession(updated);
          try {
            localStorage.setItem(
              STORAGE_KEYS.partnerSession,
              JSON.stringify(stripDataUrlDocs(updated))
            );
          } catch {
            // Ignore storage errors
          }
          if (
            updated.status === 'approved' &&
            updated.isApproved !== false &&
            updated.isOnline === true &&
            getCaptainDutyAccess(updated).canGoOnline
          ) {
            approvedOnlineToastKeyRef.current = `${updated.uid}:approved_online`;
            showToast('మీరు ఇప్పుడు ఆన్‌లైన్‌లో ఉన్నారు — బుకింగ్స్ తీసుకోవడానికి సిద్ధం');
            void requestAlertPermissions();
            void enableDriverScreenKeepAwake();
          }
        }
      },
      () => {
        // Ignore transient listener errors while waiting for approval
      }
    );
    return () => unsubscribe();
  }, [
    isDeliveryPortal,
    isLocalSyntheticPartnerSession,
    partnerSessionDocId,
    partnerSessionUid,
    partnerSessionIdCode,
    partnerSessionRole,
    partnerSessionStatus,
    showToast,
  ]);

  // Keep latest live pending list, riderCoords, and partnerSession in refs synchronously (no extra post-commit effects)
  livePendingBookingsRef.current = livePendingBookingsDispatches;
  riderCoordsRef.current = riderCoords;
  partnerSessionRef.current = partnerSession;

  // Lightweight smart poll every 20s ONLY while Captain is ONLINE, in Captain view, and tab is visible.
  // Stops immediately when OFFLINE or tab is hidden (Spark Free friendly: where('status','==','pending') + limit(5)).
  useEffect(() => {
    const isTechActive =
      partnerSessionRole === 'technician' ||
      (partnerSessionIdCode ?? '').toUpperCase().startsWith('TECH-');
    const isCaptainActiveAndOnline =
      isDeliveryPortal &&
      Boolean(partnerSessionUid) &&
      partnerSessionStatus === 'approved' &&
      partnerSessionIsOnline === true &&
      (isTechActive || getCaptainDutyAccess(partnerSessionRef.current ?? undefined).canGoOnline);

    if (!isCaptainActiveAndOnline) {
      return;
    }

    let cancelled = false;
    let pollTimerId: number | null = null;

    const stopPolling = () => {
      if (pollTimerId !== null) {
        window.clearInterval(pollTimerId);
        pollTimerId = null;
      }
    };

    const pollPendingBookings = async () => {
      if (cancelled || document.visibilityState === 'hidden' || isPollingPendingRef.current) {
        return;
      }
      isPollingPendingRef.current = true;
      try {
        const currentCaptain = partnerSessionRef.current;
        const pollQuery = query(
          collection(db, BOOKINGS_COLLECTION),
          where('status', '==', 'pending'),
          limit(5)
        );
        const snap = await getDocs(pollQuery);
        if (cancelled) return;

        const mapped = snap.docs
          .map((d) => mapDispatchDoc(d))
          .filter(
            (d): d is CourierDispatch =>
              Boolean(d && typeof d === 'object') && (d?.bookingEpoch ?? 0) >= BOOKING_EPOCH
          )
          .filter((d) =>
            doesCargoBookingMatchCaptain(d, currentCaptain, riderCoordsRef.current, {
              nearbyRadiusKm: NEARBY_CARGO_RADIUS_KM,
              haversineKmFn: haversineKm,
              inferStateFn: inferTsApStateFromCoord,
            })
          )
          .sort((a, b) => {
            const distA = getCargoPickupDistanceKm(
              a,
              partnerSessionRef.current,
              riderCoordsRef.current,
              haversineKm
            );
            const distB = getCargoPickupDistanceKm(
              b,
              partnerSessionRef.current,
              riderCoordsRef.current,
              haversineKm
            );
            if (distA !== null && distB !== null && distA !== distB) return distA - distB;
            return (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0);
          });

        const newlyArrived = mapped.filter((item) => {
          const id = item.bookingId || item.docId || String(item.orderNumber);
          return Boolean(id) && !alertedPendingIdsRef.current.has(id);
        });

        if (newlyArrived.length > 0) {
          for (const item of newlyArrived) {
            const id = item.bookingId || item.docId || String(item.orderNumber);
            if (id) alertedPendingIdsRef.current.add(id);
          }

          const byId = new Map<string, CourierDispatch>();
          for (const item of newlyArrived) {
            const id = item.bookingId || item.docId || String(item.orderNumber);
            if (id) byId.set(id, item);
          }
          for (const item of livePendingBookingsRef.current) {
            const id = item.bookingId || item.docId || String(item.orderNumber);
            if (id && !byId.has(id)) {
              byId.set(id, item);
            }
          }
          const merged = Array.from(byId.values()).sort((a, b) => {
            const distA = getCargoPickupDistanceKm(
              a,
              partnerSessionRef.current,
              riderCoordsRef.current,
              haversineKm
            );
            const distB = getCargoPickupDistanceKm(
              b,
              partnerSessionRef.current,
              riderCoordsRef.current,
              haversineKm
            );
            if (distA !== null && distB !== null && distA !== distB) return distA - distB;
            return (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0);
          });

          livePendingBookingsRef.current = merged;
          setLivePendingBookingsDispatches(merged);
          const updatedAt = writeCache(CACHE_KEYS.partnerLivePending('all'), merged);
          setLastCaptainUpdatedMs(updatedAt);
          // PartnerPortalView's deduplicated incomingAlertItem effect triggers ringtone,
          // vibration, browser notification, and Accept/Skip popup exactly once per order.
        }
      } catch (err) {
        console.warn('Captain 20s pending poll skipped:', err);
      } finally {
        isPollingPendingRef.current = false;
      }
    };

    const startPolling = () => {
      stopPolling();
      if (cancelled || document.visibilityState === 'hidden') return;
      pollTimerId = window.setInterval(() => {
        void pollPendingBookings();
      }, 20_000);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        stopPolling();
      } else if (document.visibilityState === 'visible') {
        void pollPendingBookings();
        startPolling();
      }
    };

    if (document.visibilityState === 'visible') {
      startPolling();
    }
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      cancelled = true;
      stopPolling();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isDeliveryPortal, partnerSessionUid, partnerSessionStatus, partnerSessionIsOnline, partnerSessionRole, partnerSessionIdCode]);

  // Load Admin Panel collections ONLY when verified Admin Panel is open.
  // Uses one-time cached getDocs queries (limit 20, 3-minute TTL) plus a single
  // adminStats/driversSummary summary doc to avoid Firestore free-tier quota exhaustion.
  useEffect(() => {
    if (!isCareAuthenticated || view !== 'admin' || !isAdminFirebaseVerified) {
      setCustomersError(null);
      setDriversError(null);
      return;
    }
    void fetchDriversSummary(true);
    void fetchBookings(false, adminBookingStatusFilter);
    void fetchLegacyBookings(false, adminBookingStatusFilter);
    void fetchDrivers(true, 'all');
    void fetchPartners(true, 'all');
    void fetchTechnicians(true, 'all');
    void fetchServiceCaptains(true, 'all');
    void fetchCustomers(false);
  }, [
    isCareAuthenticated,
    isAdminFirebaseVerified,
    view,
    adminBookingStatusFilter,
    adminDriverStatusFilter,
    fetchDriversSummary,
    fetchBookings,
    fetchLegacyBookings,
    fetchDrivers,
    fetchPartners,
    fetchTechnicians,
    fetchServiceCaptains,
    fetchCustomers,
  ]);

  // Cross-tab live sync via BroadcastChannel("mitrospot_live_sync")
  useEffect(() => {
    return onAppDataSync((msg) => {
      if (msg.type === 'CLEAR') {
        clearCache(msg.key, false);
        return;
      }
      if (msg.type === 'CLEAR_PREFIX') {
        clearCachePrefix(msg.key, false);
        return;
      }
      if (msg.type !== 'UPDATE') return;
      const {key, data, t} = msg;
      writeCache(key, data, t, false);
      if (key === CACHE_KEYS.bookings('all') && Array.isArray(data)) {
        setBookings(data as Booking[]);
        setLastBookingsUpdatedMs(t);
        setLastAdminUpdatedMs(t);
      } else if (key === CACHE_KEYS.legacyBookings('all') && Array.isArray(data)) {
        setLegacyBookings(data as Booking[]);
      } else if (key === CACHE_KEYS.dispatches() && Array.isArray(data)) {
        setDispatches(data as CourierDispatch[]);
        setLastCaptainUpdatedMs(t);
      } else if (key === CACHE_KEYS.drivers('all') && Array.isArray(data)) {
        setDrivers(
          (data as PartnerProfile[]).map((d) =>
            d && typeof d === 'object' ? applyRetroactiveRechargeGate(d) : d
          )
        );
        setLastAdminUpdatedMs(t);
      } else if (key === CACHE_KEYS.partners('all') && Array.isArray(data)) {
        setPartners(
          (data as PartnerProfile[]).map((p) =>
            p && typeof p === 'object' ? applyRetroactiveRechargeGate(p) : p
          )
        );
        setLastAdminUpdatedMs(t);
      } else if (key === CACHE_KEYS.technicians('all') && Array.isArray(data)) {
        setTechnicians(data as PartnerProfile[]);
      } else if (key === CACHE_KEYS.captains('all') && Array.isArray(data)) {
        setServiceCaptains(data as ServiceCaptain[]);
      } else if (key === CACHE_KEYS.driversSummary() && data && typeof data === 'object') {
        setDriversSummary(data as DriversSummaryCounts);
      } else if (key === CACHE_KEYS.customers() && Array.isArray(data)) {
        setCustomers(data as CustomerRecord[]);
        setLastAdminUpdatedMs(t);
      } else if (
        key === CACHE_KEYS.customersTotalCount() &&
        typeof data === 'number' &&
        Number.isFinite(data)
      ) {
        setCustomersTotalCount(data);
      }
    });
  }, []);

  const isPartnerTechActive =
    partnerSessionRole === 'technician' ||
    (partnerSessionIdCode ?? '').toUpperCase().startsWith('TECH-');
  const isPartnerCaptainSession =
    Boolean(partnerSessionUid?.startsWith('cap_')) ||
    (partnerSessionIdCode ?? '').toUpperCase().startsWith('CAP-');
  const activePartnerCollection = isPartnerCaptainSession
    ? SERVICE_CAPTAINS_COLLECTION
    : isPartnerTechActive
      ? SSPART_TECHNICIANS_COLLECTION
      : SSPART_PARTNERS_COLLECTION;
  const shouldAutoTrackDriverGps = Boolean(
    isDeliveryPortal &&
      partnerSessionDocId &&
      partnerSessionStatus === 'approved' &&
      partnerSessionIsOnline === true &&
      (isPartnerTechActive || getCaptainDutyAccess(partnerSessionRef.current ?? undefined).canGoOnline)
  );

  useAutoDriverLocation(
    db,
    partnerSessionDocId,
    shouldAutoTrackDriverGps,
    {
      collectionName: activePartnerCollection,
      minWriteIntervalMs: 10000,
      canWrite: () => {
        const current = partnerSessionRef.current;
        const currentIsTech =
          current?.role === 'technician' ||
          (current?.partnerId ?? '').toUpperCase().startsWith('TECH-');
        return Boolean(
          current &&
            current.isOnline === true &&
            (currentIsTech || getCaptainDutyAccess(current).canGoOnline)
        );
      },
      onCoords: (next) => {
        lastPartnerGpsWriteRef.current = Date.now();
        setRiderCoords({lat: next.lat, lng: next.lng});
        setRiderGpsStatus('active');
      },
      onError: () => {
        setRiderGpsStatus('denied');
        setRiderCoords((prev) => prev ?? resolveLocalityCoord(partnerSessionArea));
      },
    }
  );

  useEffect(() => {
    if (!shouldAutoTrackDriverGps || !partnerSessionDocId) {
      return;
    }
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setRiderGpsStatus('unsupported');
      setRiderCoords(resolveLocalityCoord(partnerSessionArea));
      return;
    }
    setRiderGpsStatus((prev) => (prev === 'active' ? prev : 'acquiring'));

    const handleCaptainGpsGranted = (evt: Event) => {
      const detail = (evt as CustomEvent<{lat?: number; lng?: number}>).detail;
      if (typeof detail?.lat === 'number' && typeof detail?.lng === 'number') {
        const current = partnerSessionRef.current;
        const currentIsTech =
          current?.role === 'technician' ||
          (current?.partnerId ?? '').toUpperCase().startsWith('TECH-');
        if (
          !current ||
          current.isOnline !== true ||
          (!currentIsTech && !getCaptainDutyAccess(current).canGoOnline)
        ) {
          return;
        }
        setRiderCoords({lat: detail.lat, lng: detail.lng});
        setRiderGpsStatus('active');
        lastPartnerGpsWriteRef.current = Date.now();
        void updateDoc(doc(db, activePartnerCollection, partnerSessionDocId), {
          lat: detail.lat,
          lng: detail.lng,
          isOnline: true,
          lastLocationAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        }).catch((err) => {
          console.error('Partner GPS update Firestore error:', err);
        });
      }
    };

    window.addEventListener('sspart-captain-gps', handleCaptainGpsGranted);
    return () => {
      window.removeEventListener('sspart-captain-gps', handleCaptainGpsGranted);
    };
  }, [shouldAutoTrackDriverGps, partnerSessionDocId, activePartnerCollection, partnerSessionArea]);

  useEffect(() => {
    const isTechActive =
      partnerSessionRole === 'technician' ||
      (partnerSessionIdCode ?? '').toUpperCase().startsWith('TECH-');
    const shouldKeepScreenAwake = Boolean(
      partnerSessionStatus === 'approved' &&
        partnerSessionIsOnline === true &&
        (isTechActive || getCaptainDutyAccess(partnerSessionRef.current ?? undefined).canGoOnline)
    );
    if (shouldKeepScreenAwake) {
      void enableDriverScreenKeepAwake();
    } else {
      void disableDriverScreenLockOnLogout();
    }
  }, [partnerSessionStatus, partnerSessionIsOnline]);

  useEffect(() => {
    return () => {
      void disableDriverScreenLockOnLogout();
    };
  }, []);

  const statusRank: Record<BookingStatus, number> = useMemo(
    () => ({
      pending: 1,
      available: 1,
      searching_rider: 2,
      accepted: 3,
      picked_up: 4,
      out_for_delivery: 5,
      delivered: 6,
      completed: 7,
      cancelled: 8,
    }),
    []
  );

  const syncedBookings = useMemo(() => {
    const safeBookings = bookings.filter((b): b is Booking => Boolean(b && typeof b === 'object'));
    const safeLegacy = legacyBookings.filter((b): b is Booking => Boolean(b && typeof b === 'object'));
    const safeDispatches = dispatches.filter(
      (d): d is CourierDispatch => Boolean(d && typeof d === 'object')
    );

    const dispatchByBookingId = new Map<string, CourierDispatch>();
    const dispatchByOrderNum = new Map<number, CourierDispatch>();
    for (const d of safeDispatches) {
      if (d?.bookingId) dispatchByBookingId.set(d.bookingId, d);
      if (d?.orderNumber) dispatchByOrderNum.set(d.orderNumber, d);
    }

    const legacyByBookingId = new Map<string, Booking>();
    const legacyByOrderNum = new Map<number, Booking>();
    for (const lb of safeLegacy) {
      if (lb?.docId) legacyByBookingId.set(lb.docId, lb);
      if (lb?.bookingId) legacyByBookingId.set(lb.bookingId, lb);
      if (lb?.orderNumber) legacyByOrderNum.set(lb.orderNumber, lb);
    }

    const partnerSelfieByKey = new Map<string, string>();
    const partnerVehicleByKey = new Map<string, string>();
    for (const p of Array.isArray(partners) ? partners : []) {
      if (!p || typeof p !== 'object') continue;
      const selfie = (p.selfieUrl || p.selfiePhotoDoc || '').trim();
      const vehicleLabel = formatDriverVehicleSummary(p);
      const last10 = p.phone ? p.phone.replace(/\D/g, '').slice(-10) : '';
      if (selfie) {
        if (p.uid) partnerSelfieByKey.set(p.uid, selfie);
        if (p.partnerId) partnerSelfieByKey.set(p.partnerId, selfie);
        if (p.driverId) partnerSelfieByKey.set(p.driverId, selfie);
        if (last10.length === 10) partnerSelfieByKey.set(last10, selfie);
      }
      if (vehicleLabel) {
        if (p.uid) partnerVehicleByKey.set(p.uid, vehicleLabel);
        if (p.partnerId) partnerVehicleByKey.set(p.partnerId, vehicleLabel);
        if (p.driverId) partnerVehicleByKey.set(p.driverId, vehicleLabel);
        if (last10.length === 10) partnerVehicleByKey.set(last10, vehicleLabel);
      }
    }

    const seenKeys = new Set<string>();
    const merged: Booking[] = safeBookings.map((b): Booking => {
      const key = b?.docId || b?.bookingId || String(b?.orderNumber ?? b?.id ?? '');
      if (key) seenKeys.add(key);
      const matchedDispatch =
        (b?.docId ? dispatchByBookingId.get(b.docId) : undefined) ||
        (b?.bookingId ? dispatchByBookingId.get(b.bookingId) : undefined) ||
        dispatchByOrderNum.get(b.orderNumber);
      const matchedLegacy =
        (b?.docId ? legacyByBookingId.get(b.docId) : undefined) ||
        (b?.bookingId ? legacyByBookingId.get(b.bookingId) : undefined) ||
        legacyByOrderNum.get(b.orderNumber);

      let nextStatus = b.status;
      if (matchedDispatch && statusRank[matchedDispatch.status] > statusRank[nextStatus]) {
        nextStatus = matchedDispatch.status;
      }
      if (matchedLegacy && statusRank[matchedLegacy.status] > statusRank[nextStatus]) {
        nextStatus = matchedLegacy.status;
      }

      const resolvedUid =
        b.acceptedByUid || matchedDispatch?.acceptedByUid || matchedLegacy?.acceptedByUid;
      const resolvedPartnerId =
        b.acceptedByPartnerId ||
        matchedDispatch?.acceptedByPartnerId ||
        matchedLegacy?.acceptedByPartnerId;
      const resolvedPhone =
        b.acceptedByPhone || matchedDispatch?.acceptedByPhone || matchedLegacy?.acceptedByPhone;
      const resolvedPhone10 = resolvedPhone ? resolvedPhone.replace(/\D/g, '').slice(-10) : '';
      const resolvedSelfie =
        b.acceptedBySelfieUrl ||
        matchedDispatch?.acceptedBySelfieUrl ||
        matchedLegacy?.acceptedBySelfieUrl ||
        (resolvedUid ? partnerSelfieByKey.get(resolvedUid) : undefined) ||
        (resolvedPartnerId ? partnerSelfieByKey.get(resolvedPartnerId) : undefined) ||
        (resolvedPhone10.length === 10 ? partnerSelfieByKey.get(resolvedPhone10) : undefined);
      const fallbackBookingVehicle = [
        b.vehicleCategory === 'big_truck' || b.loadSize === 'full'
          ? 'Truck'
          : b.vehicleCategory === 'auto_trolley'
            ? 'Auto Trolley / Goods Auto'
            : b.serviceEn || '',
        b.truckSize || '',
      ]
        .filter(Boolean)
        .join(' · ');
      const resolvedVehicleLabel =
        b.acceptedByVehicleLabel ||
        (resolvedUid ? partnerVehicleByKey.get(resolvedUid) : undefined) ||
        (resolvedPartnerId ? partnerVehicleByKey.get(resolvedPartnerId) : undefined) ||
        (resolvedPhone10.length === 10 ? partnerVehicleByKey.get(resolvedPhone10) : undefined) ||
        fallbackBookingVehicle ||
        undefined;

      return {
        ...b,
        status: nextStatus,
        acceptedByUid: resolvedUid,
        acceptedByPartnerId: resolvedPartnerId,
        acceptedByName:
          b.acceptedByName || matchedDispatch?.acceptedByName || matchedLegacy?.acceptedByName,
        acceptedByPhone: resolvedPhone,
        acceptedByBikeNumber:
          b.acceptedByBikeNumber ||
          matchedDispatch?.acceptedByBikeNumber ||
          matchedLegacy?.acceptedByBikeNumber,
        acceptedBySelfieUrl: resolvedSelfie,
        acceptedByVehicleLabel: resolvedVehicleLabel,
      };
    });

    for (const lb of safeLegacy) {
      const key = lb?.docId || lb?.bookingId || String(lb?.orderNumber ?? lb?.id ?? '');
      if (!seenKeys.has(key) && !safeBookings.some((b) => b?.orderNumber === lb.orderNumber)) {
        if (key) seenKeys.add(key);
        merged.push(lb);
      }
    }

    return merged
      .filter((b) => !(isTestBookingRecord(b) && isBookingCleared(b, clearedTestKeysSet)))
      .sort((a, b) => (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0));
  }, [bookings, dispatches, legacyBookings, partners, statusRank, clearedTestKeysSet]);

  const liveTrackingBooking = useMemo(() => {
    if (!trackingBooking) return null;
    return (
      syncedBookings.find(
        (b) =>
          Boolean(b && typeof b === 'object') &&
          ((trackingBooking?.docId && b?.docId === trackingBooking.docId) ||
            b?.id === trackingBooking?.id)
      ) ?? trackingBooking
    );
  }, [trackingBooking, syncedBookings]);

  const myBookings = useMemo(() => {
    const cleanPhone = (loggedInPhone || userProfile.phone || '').replace(/\D/g, '').slice(-10);
    return syncedBookings.filter((b) => {
      if (!b || typeof b !== 'object') return false;
      if (b.ownerUid === clientId) return true;
      const bookingPhone = (b.phone ?? b.customerPhone ?? '').replace(/\D/g, '').slice(-10);
      if (cleanPhone && bookingPhone === cleanPhone) return true;
      return false;
    });
  }, [syncedBookings, clientId, loggedInPhone, userProfile.phone]);

  const effectiveLastConfirmedBooking = useMemo(() => {
    if (!lastConfirmedBooking || typeof lastConfirmedBooking !== 'object') return null;
    return (
      myBookings.find(
        (b) =>
          Boolean(b && typeof b === 'object') &&
          ((lastConfirmedBooking.docId && b.docId === lastConfirmedBooking.docId) ||
            (lastConfirmedBooking.bookingId && b.bookingId === lastConfirmedBooking.bookingId) ||
            (lastConfirmedBooking.orderNumber && b.orderNumber === lastConfirmedBooking.orderNumber) ||
            (lastConfirmedBooking.id && b.id === lastConfirmedBooking.id))
      ) ??
      syncedBookings.find(
        (b) =>
          Boolean(b && typeof b === 'object') &&
          ((lastConfirmedBooking.docId && b.docId === lastConfirmedBooking.docId) ||
            (lastConfirmedBooking.bookingId && b.bookingId === lastConfirmedBooking.bookingId) ||
            (lastConfirmedBooking.orderNumber && b.orderNumber === lastConfirmedBooking.orderNumber) ||
            (lastConfirmedBooking.id && b.id === lastConfirmedBooking.id))
      ) ??
      lastConfirmedBooking
    );
  }, [lastConfirmedBooking, myBookings, syncedBookings]);

  useEffect(() => {
    if (isDeliveryPortal) return;
    const prevMap = previousMyBookingsStatusRef.current;
    const nextMap = new Map<string, BookingStatus>();
    let acceptedAlert: Booking | null = null;

    for (const b of myBookings) {
      if (!b || typeof b !== 'object') continue;
      const key = b.docId || b.bookingId || String(b.orderNumber ?? b.id ?? '');
      if (!key) continue;
      nextMap.set(key, b.status);
      if (myBookingsWatcherReadyRef.current) {
        const prevStatus = prevMap.get(key);
        const wasPending =
          prevStatus === 'pending' ||
          prevStatus === 'available' ||
          prevStatus === 'searching_rider';
        if (wasPending && b.status === 'accepted') {
          acceptedAlert = b;
        }
      }
    }

    previousMyBookingsStatusRef.current = nextMap;
    if (!myBookingsWatcherReadyRef.current) {
      if (myBookings.length > 0) {
        myBookingsWatcherReadyRef.current = true;
      }
      return;
    }

    if (acceptedAlert) {
      const riderName =
        acceptedAlert.acceptedByName ||
        (acceptedAlert.type === 'courier' ? 'MitroSpot Rider' : 'MitroSpot Technician');
      const riderCode = acceptedAlert.acceptedByPartnerId
        ? ` (${acceptedAlert.acceptedByPartnerId})`
        : '';
      const bikeInfo =
        acceptedAlert.acceptedByBikeNumber &&
        acceptedAlert.acceptedByBikeNumber.toUpperCase() !== 'N/A'
          ? ` · ${acceptedAlert.acceptedByBikeNumber}`
          : '';
      const phoneInfo = acceptedAlert.acceptedByPhone ? ` · 📞 ${acceptedAlert.acceptedByPhone}` : '';
      playSoundEffect('success');
      showToast(
        lang === 'te'
          ? `ఆర్డర్ #SSP-${acceptedAlert.orderNumber ?? acceptedAlert.id} యాక్సెప్ట్ అయింది: ${riderName}${riderCode}${bikeInfo}${phoneInfo}`
          : `Order #SSP-${acceptedAlert.orderNumber ?? acceptedAlert.id} accepted by ${riderName}${riderCode}${bikeInfo}${phoneInfo}`
      );
    }
  }, [myBookings, isDeliveryPortal, lang, showToast]);

  const isDualRoleTestSession = Boolean(
    partnerSession?.isDualRoleTest || partnerSession?.uid === PARTNER_TEST_UID
  );

  const availableDispatches = useMemo(() => {
    if (!isDeliveryPortal || !partnerSession || partnerSession.status !== 'approved') {
      return [];
    }
    const isTechSession =
      partnerSession.role === 'technician' ||
      (partnerSession.partnerId ?? '').toUpperCase().startsWith('TECH-');
    const effectiveRole: DualTestRoleFilter = isDualRoleTestSession
      ? testPortalRole
      : isTechSession
        ? 'technician'
        : 'partner';

    const combinedByKey = new Map<string, CourierDispatch>();
    const seenOrderNumbers = new Set<number>();

    const isAvailableStatus = (s: BookingStatus) =>
      s === 'pending' || s === 'available' || s === 'searching_rider';

    for (const b of livePendingBookingsDispatches) {
      if (!b || typeof b !== 'object') continue;
      const key = b?.docId || b?.bookingId || String(b?.orderNumber ?? '');
      if (!key) continue;
      combinedByKey.set(key, b);
      if (b.orderNumber) seenOrderNumbers.add(b.orderNumber);
    }

    const bookingStatusByDocId = new Map<string, BookingStatus>();
    for (const b of syncedBookings) {
      if (b?.docId) bookingStatusByDocId.set(b.docId, b.status);
      if (b?.bookingId) bookingStatusByDocId.set(b.bookingId, b.status);
    }

    for (const d of dispatches) {
      if (!d || typeof d !== 'object') continue;
      const key = d?.bookingId || d?.docId || String(d?.orderNumber ?? '');
      if (!key || combinedByKey.has(key) || (d.orderNumber && seenOrderNumbers.has(d.orderNumber))) {
        continue;
      }
      const linkedStatus = d.bookingId ? bookingStatusByDocId.get(d.bookingId) : undefined;
      const effectiveStatus =
        linkedStatus && statusRank[linkedStatus] > statusRank[d.status] ? linkedStatus : d.status;
      if (isAvailableStatus(effectiveStatus)) {
        combinedByKey.set(key, d);
        if (d.orderNumber) seenOrderNumbers.add(d.orderNumber);
      }
    }

    for (const b of syncedBookings) {
      if (!b || typeof b !== 'object') continue;
      const key = b?.bookingId || b?.docId || String(b?.orderNumber ?? b?.id ?? '');
      if (!key || combinedByKey.has(key) || (b.orderNumber && seenOrderNumbers.has(b.orderNumber))) {
        continue;
      }
      if (isAvailableStatus(b.status)) {
        combinedByKey.set(key, {
          docId: b.docId || key,
          orderNumber: b.orderNumber,
          bookingId: b.bookingId || b.docId || key,
          trackingId: b.trackingId || `SSP-${b.orderNumber}`,
          ownerUid: b.ownerUid || '',
          bookingType: b.type,
          serviceId: b.serviceId,
          serviceEn: b.serviceEn,
          serviceTe: b.serviceTe,
          timeSlot: b.timeSlot,
          address: b.address,
          customerName: b.customer,
          customerPhone: b.phone,
          pickup: b.pickupLocality || b.address,
          drop: b.dropLocality || b.address,
          pickupLocality: b.pickupLocality || b.address || 'Hyderabad',
          dropLocality: b.dropLocality || b.address || 'Hyderabad',
          pickupLat: b.pickupLat,
          pickupLng: b.pickupLng,
          dropLat: b.dropLat,
          dropLng: b.dropLng,
          pickupOtp: b.pickupOtp,
          courierMode: b.courierMode || 'SpotDelivery',
          distanceKm: b.distanceKm || 3,
          estimatedAmount: b.estimatedAmount,
          fare: b.estimatedAmount,
          itemSummary: b.notes || b.serviceEn,
          status: b.status,
          createdAtLabel: b.createdAtLabel,
          createdAtMs: b.createdAtMs,
          bookingEpoch: b.bookingEpoch,
          vehicleCategory: b.vehicleCategory,
          pickupCoords: b.pickupCoords,
          dropCoords: b.dropCoords,
          assignedCaptainId: b.assignedCaptainId,
        });
        if (b.orderNumber) seenOrderNumbers.add(b.orderNumber);
      }
    }

    const captainVehicleCategory = resolveCaptainVehicleCategory(partnerSession);

    const baseList = Array.from(combinedByKey.values()).filter((d) => {
      if (!d || typeof d !== 'object') return false;
      if (isTestBookingRecord(d) && isBookingCleared(d, clearedTestKeysSet)) return false;
      if (
        !doesCargoBookingMatchCaptain(d, partnerSession, riderCoords, {
          nearbyRadiusKm: NEARBY_CARGO_RADIUS_KM,
          haversineKmFn: haversineKm,
          inferStateFn: inferTsApStateFromCoord,
        })
      ) {
        return false;
      }
      if (effectiveRole === 'all') return true;
      return effectiveRole === 'technician'
        ? d.bookingType === 'service'
        : d.bookingType !== 'service';
    });

    const filtered = isDualRoleTestSession
      ? baseList
      : (() => {
          const matchedOrMissing = baseList.filter(
            (d) =>
              !captainVehicleCategory ||
              !d.vehicleCategory ||
              d.vehicleCategory === captainVehicleCategory
          );
          return matchedOrMissing.length > 0 ? matchedOrMissing : baseList;
        })();

    return filtered.sort((a, b) => {
        const distA = getCargoPickupDistanceKm(a, partnerSession, riderCoords, haversineKm);
        const distB = getCargoPickupDistanceKm(b, partnerSession, riderCoords, haversineKm);
        if (distA !== null && distB !== null && distA !== distB) return distA - distB;
        return (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0);
      });
  }, [
    isDeliveryPortal,
    partnerSession,
    riderCoords,
    isDualRoleTestSession,
    testPortalRole,
    dispatches,
    livePendingBookingsDispatches,
    syncedBookings,
    statusRank,
    clearedTestKeysSet,
  ]);

  const myPartnerDispatches = useMemo(() => {
    if (!isDeliveryPortal || !partnerSession || partnerSession.status !== 'approved') return [];
    const matchesOwner = (uid?: string, pId?: string) =>
      uid === partnerSession.uid ||
      pId === partnerSession.partnerId ||
      (isDualRoleTestSession &&
        (pId === PARTNER_TEST_ID || pId === PARTNER_TEST_TECH_ID));
    const byKey = new Map<string, CourierDispatch>();
    for (const d of dispatches) {
      if (!d || typeof d !== 'object') continue;
      if (matchesOwner(d.acceptedByUid, d.acceptedByPartnerId)) {
        const key = d?.bookingId || d?.docId || String(d?.orderNumber ?? '');
        if (key) byKey.set(key, d);
      }
    }
    for (const d of liveMyLegacyDispatches) {
      if (!d || typeof d !== 'object') continue;
      const key = d?.bookingId || d?.docId || String(d?.orderNumber ?? '');
      if (!key) continue;
      const existing = byKey.get(key);
      if (!existing || statusRank[d.status] > statusRank[existing.status]) {
        byKey.set(key, d);
      }
    }
    for (const b of syncedBookings) {
      if (!b || typeof b !== 'object') continue;
      if (matchesOwner(b.acceptedByUid, b.acceptedByPartnerId)) {
        const key = b?.bookingId || b?.docId || String(b?.orderNumber ?? b?.id ?? '');
        if (!key) continue;
        const existing = byKey.get(key);
        if (!existing || statusRank[b.status] > statusRank[existing.status]) {
          byKey.set(key, {
            docId: existing?.docId || b.docId || key,
            orderNumber: b.orderNumber,
            bookingId: b.bookingId || b.docId || key,
            trackingId: b.trackingId || `SSP-${b.orderNumber}`,
            ownerUid: b.ownerUid || '',
            bookingType: b.type,
            serviceId: b.serviceId,
            serviceEn: b.serviceEn,
            serviceTe: b.serviceTe,
            timeSlot: b.timeSlot,
            address: b.address,
            customerName: b.customer,
            customerPhone: b.phone,
            pickup: b.pickupLocality || b.address,
            drop: b.dropLocality || b.address,
            pickupLocality: b.pickupLocality || b.address || 'Hyderabad',
            dropLocality: b.dropLocality || b.address || 'Hyderabad',
            pickupLat: b.pickupLat,
            pickupLng: b.pickupLng,
            dropLat: b.dropLat,
            dropLng: b.dropLng,
            pickupOtp: b.pickupOtp,
            courierMode: b.courierMode || 'SpotDelivery',
            distanceKm: b.distanceKm || 3,
            estimatedAmount: b.estimatedAmount,
            fare: b.estimatedAmount,
            itemSummary: b.notes || b.serviceEn,
            status: b.status,
            createdAtLabel: b.createdAtLabel,
            acceptedByUid: b.acceptedByUid,
            acceptedByPartnerId: b.acceptedByPartnerId,
            acceptedByName: b.acceptedByName,
            acceptedByPhone: b.acceptedByPhone,
            acceptedByBikeNumber: b.acceptedByBikeNumber,
            createdAtMs: b.createdAtMs,
            bookingEpoch: b.bookingEpoch,
          });
        }
      }
    }
    return Array.from(byKey.values())
      .filter((d) => {
        if (!d || typeof d !== 'object') return false;
        if (isTestBookingRecord(d) && isBookingCleared(d, clearedTestKeysSet)) return false;
        if (!isDualRoleTestSession || testPortalRole === 'all') return true;
        return testPortalRole === 'technician'
          ? d.bookingType === 'service'
          : d.bookingType !== 'service';
      })
      .sort((a, b) => (b?.createdAtMs ?? 0) - (a?.createdAtMs ?? 0));
  }, [
    isDeliveryPortal,
    dispatches,
    liveMyLegacyDispatches,
    syncedBookings,
    partnerSession,
    isDualRoleTestSession,
    testPortalRole,
    statusRank,
    clearedTestKeysSet,
  ]);

  const myPartnerBookings = useMemo(() => {
    if (!isDeliveryPortal || !partnerSession || partnerSession.status !== 'approved') return [];
    return syncedBookings.filter(
      (b) =>
        Boolean(b && typeof b === 'object') &&
        !(isTestBookingRecord(b) && isBookingCleared(b, clearedTestKeysSet)) &&
        (b.acceptedByUid === partnerSession.uid ||
          b.acceptedByPartnerId === partnerSession.partnerId ||
          (isDualRoleTestSession &&
            (b.acceptedByPartnerId === PARTNER_TEST_ID ||
              b.acceptedByPartnerId === PARTNER_TEST_TECH_ID)))
    );
  }, [isDeliveryPortal, syncedBookings, partnerSession, isDualRoleTestSession, clearedTestKeysSet]);

  const requestOpenBooking = useCallback(
    (prefill: BookingModalPrefill) => {
      setShowCourierModeChooser(false);
      setShowInstantCourierModal(false);
      setShowSpotCourierModal(false);
      setShowMenuModal(false);
      if (!loggedInPhone) {
        setPendingLoginBooking(prefill);
        setShowBookingSignInPrompt(true);
        return;
      }
      setBookingPrefill(prefill);
    },
    [loggedInPhone]
  );

  const handleSelectService = useCallback(
    (
      service: ServiceItem,
      distanceKm?: number,
      routeInfo?: {courierMode?: CourierMode; notes?: string}
    ) => {
      requestOpenBooking({
        service,
        distanceKm,
        courierMode: routeInfo?.courierMode,
        notes: routeInfo?.notes,
      });
    },
    [requestOpenBooking]
  );

  const handleBookCourierRoute = useCallback(
    (route: {
      pickupLabel: string;
      dropLabel: string;
      pickupCoord: Coord;
      dropCoord: Coord;
      distanceKm: number;
      durationMins: number | null;
      fareInr: number;
      courierMode: CourierMode;
    }) => {
      const courierService = SERVICES.find((s) => s.id === 'courier') ?? SERVICES[0];
      requestOpenBooking({
        service: courierService,
        distanceKm: route.distanceKm,
        pickupLabel: route.pickupLabel,
        dropLabel: route.dropLabel,
        pickupCoord: route.pickupCoord,
        dropCoord: route.dropCoord,
        courierMode: route.courierMode,
      });
    },
    [requestOpenBooking]
  );

  const handleSelectMenuDeliveryItem = useCallback(
    (item: MenuDeliveryItem) => {
      const courierService = SERVICES.find((s) => s.id === 'courier') ?? SERVICES[0];
      const itemLabel = lang === 'te' ? `${item.te} (${item.en})` : item.en;
      requestOpenBooking({
        service: courierService,
        courierMode: 'SpotDelivery',
        notes: `${lang === 'te' ? 'ఐటమ్' : 'Item'}: ${itemLabel}`,
      });
    },
    [lang, requestOpenBooking]
  );

  const handleLoginSuccess = async ({
    phone,
    name,
  }: {
    phone: string;
    name: string;
    isDeveloperBypass: boolean;
    isNewAccount?: boolean;
  }) => {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    setLoggedInPhone(cleanPhone);
    try {
      localStorage.setItem(STORAGE_KEYS.authPhone, cleanPhone);
      localStorage.setItem(STORAGE_KEYS.customerLogin, JSON.stringify({phone: cleanPhone, name}));
    } catch {
      // Ignore storage errors
    }
    markUserRegistered('customer');

    const updatedProfile: UserProfile = {
      ...userProfile,
      name: name.trim() || userProfile.name,
      phone: cleanPhone,
    };
    setUserProfile(updatedProfile);
    saveCachedCustomerProfile({
      id: cleanPhone,
      name: updatedProfile.name,
      phone: cleanPhone,
      role: 'customer',
      customerId: `CUS-${cleanPhone.slice(-6)}`,
    });
    try {
      localStorage.setItem(STORAGE_KEYS.profile, JSON.stringify(updatedProfile));
    } catch {
      // Ignore storage errors
    }

    // registerOrSignInCustomer already reads/writes doc(db, 'customers', cleanPhone) directly;
    // skip duplicate syncCustomerDirectory write to avoid quota usage and duplicate cust_* docs.
    const alreadyCheckedWelcome = (() => {
      try {
        return localStorage.getItem(STORAGE_KEYS.welcomePromoChecked) === '1';
      } catch {
        return false;
      }
    })();

    if (!alreadyCheckedWelcome) {
      void grantWelcomeBonusOnce(clientId, deviceId)
        .then((res) => {
          try {
            localStorage.setItem(STORAGE_KEYS.welcomePromoChecked, '1');
          } catch {
            // Ignore storage errors
          }
          setPromoAlreadyClaimed(true);
          if (res.granted) {
            setPromoBalance((prev) => prev + (res.credited ?? 100));
            showToast(
              lang === 'te'
                ? '₹100 వెల్‌కమ్ ప్రోమో బోనస్ మీ వాలెట్‌లో క్రెడిట్ అయింది (సర్వీస్ బుకింగ్స్ మాత్రమే).'
                : '₹100 Welcome Promo Bonus credited to your wallet (service bookings only).'
            );
          }
        })
        .catch(() => {
          // Non-blocking: login succeeds even if promo grant hits offline/quota
        });
    }

    playSoundEffect('login');
    showToast(t.welcomeAppToast);

    if (showBookingSignInPrompt && pendingLoginBooking) {
      const nextPrefill = pendingLoginBooking;
      setShowBookingSignInPrompt(false);
      setPendingLoginBooking(null);
      setBookingPrefill(nextPrefill);
      return;
    }

    if (view === 'login') {
      setView('customer');
    }
  };

  const handleCustomerLogout = () => {
    const wasAdmin = isAdminUser;
    setLoggedInPhone(null);
    if (wasAdmin) {
      setIsCareAuthenticated(false);
      if (view === 'admin') setView('customer');
    }
    clearCachedCustomerProfile();
    try {
      localStorage.removeItem(STORAGE_KEYS.authPhone);
      localStorage.removeItem(STORAGE_KEYS.customerLogin);
      if (wasAdmin) {
        localStorage.removeItem(STORAGE_KEYS.careAuth);
      }
    } catch {
      // Ignore storage errors
    }
    playSoundEffect('logout');
    showToast(t.loggedOutToast);
  };

  const handleConfirmBooking = async (
    payload: BookingFormConfirmPayload,
    meta?: {email?: string}
  ) => {
    setIsSubmittingBooking(true);
    const bookingRef = doc(collection(db, SSPART_BOOKINGS_COLLECTION));
    const nextOrderNumber = Math.floor(1000 + Math.random() * 9000);
    const trackingId = `SSP-${nextOrderNumber}`;
    const verifiedAmount = payload.estimatedAmount;

    try {
      const timeLabel = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
      const createdAtLabel = `Today, ${timeLabel}`;
      const pickupOtp = payload.type === 'courier' ? generateOtp() : undefined;

      const legacyBookingRef = doc(db, BOOKINGS_COLLECTION, bookingRef.id);
      const resolvedVehicleCategory = resolveBookingVehicleCategory(payload);
      const promoRequested =
        typeof payload.promoDiscountInr === 'number' && payload.promoDiscountInr > 0
          ? Math.round(payload.promoDiscountInr)
          : 0;
      const originalTotal =
        typeof payload.originalAmount === 'number' && payload.originalAmount > 0
          ? Math.round(payload.originalAmount)
          : verifiedAmount;
      const bookingInput = {
        ...payload,
        vehicleCategory: resolvedVehicleCategory,
        estimatedAmount: verifiedAmount,
        ...(promoRequested > 0
          ? {
              notes: [
                payload.notes?.trim() || '',
                `[Promo Applied: -₹${promoRequested} · Orig: ₹${originalTotal}]`,
              ]
                .filter(Boolean)
                .join(' · ')
                .slice(0, 400),
            }
          : {}),
        assignedCaptainId: null,
        orderNumber: nextOrderNumber,
        bookingId: bookingRef.id,
        trackingId,
        pickupOtp,
        createdAtLabel,
      };
      const firestorePayload = buildBookingPayload(bookingInput, clientId);
      const legacyBookingPayload = buildLegacyBookingPayload(bookingRef.id, bookingInput, clientId);

      const batch = writeBatch(db);
      batch.set(legacyBookingRef, legacyBookingPayload);
      batch.set(bookingRef, firestorePayload);

      if (payload.type === 'courier') {
        const dispatchRef = doc(collection(db, SSPART_COURIER_DISPATCH_COLLECTION));
        const dispatchPayload = buildDispatchPayload(
          bookingRef.id,
          bookingInput,
          clientId,
          dispatchRef.id
        );
        batch.set(dispatchRef, dispatchPayload);
      }

      await batch.commit();

      if (promoRequested > 0) {
        try {
          const promoResult = await applyPromoToBooking(
            clientId,
            bookingRef.id,
            originalTotal,
            maxPromoPerOrder
          );
          if (promoResult.promoUsed > 0) {
            setPromoBalance((prev) => Math.max(0, prev - promoResult.promoUsed));
          }
        } catch (promoErr) {
          console.error('Promo wallet deduction skipped:', promoErr);
        }
      }

      const resolvedSenderName = (payload.senderName || payload.customer).trim();
      const resolvedSenderPhone = (payload.senderPhone || payload.phone).trim();
      const resolvedSenderEmail = (payload.senderEmail || meta?.email || '').trim() || undefined;

      const nextProfile: UserProfile = {
        ...userProfile,
        name: resolvedSenderName || userProfile.name,
        phone: resolvedSenderPhone || userProfile.phone,
        email: resolvedSenderEmail || userProfile.email,
      };
      setUserProfile(nextProfile);

      void syncCustomerDirectory({
        docId: clientId,
        name: nextProfile.name,
        phone: nextProfile.phone,
        email: nextProfile.email,
        location: payload.pickupLocality || nextProfile.defaultLocality || 'Hyderabad',
        pickupAddress: payload.pickupAddress || payload.address,
        lat: payload.pickupLat,
        lng: payload.pickupLng,
        source: 'booking',
        createdAtLabel,
      });

      const localConfirmed: Booking = {
        id: nextOrderNumber,
        docId: bookingRef.id,
        bookingId: bookingRef.id,
        trackingId,
        orderNumber: nextOrderNumber,
        ownerUid: clientId,
        serviceId: payload.serviceId,
        serviceTe: payload.serviceTe,
        serviceEn: payload.serviceEn,
        customer: resolvedSenderName,
        customerName: resolvedSenderName,
        phone: resolvedSenderPhone,
        customerPhone: resolvedSenderPhone,
        senderName: resolvedSenderName,
        senderPhone: resolvedSenderPhone,
        senderEmail: resolvedSenderEmail,
        pickupAddress: payload.pickupAddress || payload.pickupLocality || payload.address,
        receiverName: payload.receiverName,
        receiverPhone: payload.receiverPhone,
        dropAddress: payload.dropAddress || payload.dropLocality || payload.address,
        isSelfBooking: payload.isSelfBooking,
        address: payload.address,
        pickup: payload.pickupLocality || payload.address,
        drop: payload.dropLocality || payload.address,
        pickupLocality: payload.pickupLocality,
        dropLocality: payload.dropLocality,
        pickupLat: payload.pickupLat,
        pickupLng: payload.pickupLng,
        dropLat: payload.dropLat,
        dropLng: payload.dropLng,
        pickupOtp,
        courierMode: payload.courierMode,
        distanceKm: payload.distanceKm,
        estimatedAmount: verifiedAmount,
        fare: verifiedAmount,
        timeSlot: payload.timeSlot,
        notes: payload.notes,
        type: payload.type,
        status: 'pending',
        vehicleCategory: resolvedVehicleCategory,
        assignedCaptainId: null,
        createdAtLabel,
        createdAtMs: Date.now(),
        bookingEpoch: BOOKING_EPOCH,
      };

      setLastConfirmedBooking(localConfirmed);
      setBookingPrefill(null);
      setView('my-bookings');
      playSoundEffect('success');
      showToast(t.bookingSuccessToast);
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setIsQuotaExceeded(true);
        enqueuePendingSubmission({
          kind: 'customer_booking',
          phone: payload.phone,
          summary: `Booking: ${payload.serviceEn} | ${payload.pickupLocality || payload.address || ''}`,
          payload: {
            serviceId: payload.serviceId,
            serviceEn: payload.serviceEn,
            customer: payload.customer,
            phone: payload.phone,
            address: payload.address,
            timeSlot: payload.timeSlot,
            notes: payload.notes || '',
          },
        });
        showToast(
          lang === 'te'
            ? 'మీ బుకింగ్ వివరాలు సేఫ్‌గా సేవ్ చేయబడ్డాయి. డేటాబేస్ రీసెట్ అయిన తర్వాత ఆటోమేటిక్‌గా సింక్ అవుతాయి లేదా 9491954341 కి WhatsApp చేయండి.'
            : 'Booking saved locally in pending queue and will sync automatically when database resets (or WhatsApp 9491954341).'
        );
        return;
      }
      console.error('Customer booking submit Firestore error:', err);
      handleFirestoreError(err, OperationType.CREATE, BOOKINGS_COLLECTION);
    } finally {
      setIsSubmittingBooking(false);
    }
  };

  const handleDirectBikeRideBooking = useCallback(
    async (input: {
      pickup: string;
      drop: string;
      phone: string;
      pickupLat?: number;
      pickupLng?: number;
      dropLat?: number;
      dropLng?: number;
      distanceKm?: number;
      estimatedAmount?: number;
    }): Promise<{ok: boolean; booking?: Booking; error?: string}> => {
      const cleanPhone = input.phone.replace(/\D/g, '').slice(-10);
      const cleanPickup = input.pickup.trim();
      const cleanDrop = input.drop.trim();
      if (!cleanPickup || !cleanDrop || cleanPhone.length !== 10) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'దయచేసి పికప్, డ్రాప్ లొకేషన్ మరియు 10 అంకెల ఫోన్ నంబర్ నింపండి.'
              : 'Please enter pickup, drop location, and a valid 10-digit phone number.',
        };
      }

      const parsedPickup =
        typeof input.pickupLat === 'number' && typeof input.pickupLng === 'number'
          ? {lat: input.pickupLat, lng: input.pickupLng}
          : tryResolveLocalityCoord(cleanPickup);
      const parsedDrop =
        typeof input.dropLat === 'number' && typeof input.dropLng === 'number'
          ? {lat: input.dropLat, lng: input.dropLng}
          : tryResolveLocalityCoord(cleanDrop);

      if (!parsedPickup || !parsedDrop) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'దయచేసి సరైన పికప్ మరియు డ్రాప్ లొకేషన్లు ఎంచుకోండి.'
              : 'Please select valid pickup and drop locations.',
        };
      }

      let distanceKm =
        typeof input.distanceKm === 'number' &&
        Number.isFinite(input.distanceKm) &&
        input.distanceKm > 0
          ? Math.round(input.distanceKm * 10) / 10
          : null;

      if (distanceKm === null) {
        const roadRoute = await fetchActualRoadDistance(parsedPickup, parsedDrop);
        if (roadRoute && roadRoute.distanceKm > 0) {
          distanceKm = roadRoute.distanceKm;
        }
      }

      if (distanceKm === null || distanceKm <= 0) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'వాస్తవ రోడ్డు దూరం లెక్కించడం సాధ్యం కాలేదు. దయచేసి మళ్లీ ప్రయత్నించండి.'
              : 'Unable to verify actual road distance. Please try again.',
        };
      }

      setIsSubmittingBooking(true);
      const bookingRef = doc(collection(db, SSPART_BOOKINGS_COLLECTION));
      const legacyBookingRef = doc(db, BOOKINGS_COLLECTION, bookingRef.id);
      const dispatchRef = doc(collection(db, SSPART_COURIER_DISPATCH_COLLECTION));
      const nextOrderNumber = Math.floor(1000 + Math.random() * 9000);
      const trackingId = `SSP-${nextOrderNumber}`;
      const pickupOtp = generateOtp();
      const timeLabel = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
      const createdAtLabel = `Today, ${timeLabel}`;

      const fareInr = calculateBikeRideFare(distanceKm);

      const customerName =
        (userProfile.name || '').trim() || (lang === 'te' ? 'బైక్ రైడ్ కస్టమర్' : 'Bike Ride Customer');
      const combinedAddress = `${cleanPickup} -> ${cleanDrop}`;
      const bikeService = SERVICES.find((s) => s.id === 'spot_bike_ride');

      try {
        const bookingInput = {
          orderNumber: nextOrderNumber,
          bookingId: bookingRef.id,
          trackingId,
          serviceId: 'spot_bike_ride',
          serviceTe: bikeService?.te || 'స్పాట్ బైక్ రైడ్',
          serviceEn: bikeService?.en || 'Spot Bike Ride',
          customer: customerName,
          phone: cleanPhone,
          address: combinedAddress,
          pickupLocality: cleanPickup,
          dropLocality: cleanDrop,
          pickupLat: parsedPickup.lat,
          pickupLng: parsedPickup.lng,
          dropLat: parsedDrop.lat,
          dropLng: parsedDrop.lng,
          pickupOtp,
          courierMode: 'SpotDelivery' as const,
          distanceKm,
          estimatedAmount: fareInr,
          timeSlot: 'now',
          notes: lang === 'te' ? 'డైరెక్ట్ స్పాట్ బైక్ రైడ్ బుకింగ్' : 'Direct Spot Bike Ride',
          type: 'courier' as const,
          vehicleCategory: 'delivery_courier' as const,
          assignedCaptainId: null,
          createdAtLabel,
        };

        const batch = writeBatch(db);
        batch.set(legacyBookingRef, buildLegacyBookingPayload(bookingRef.id, bookingInput, clientId));
        batch.set(bookingRef, buildBookingPayload(bookingInput, clientId));
        batch.set(
          dispatchRef,
          buildDispatchPayload(bookingRef.id, bookingInput, clientId, dispatchRef.id)
        );
        await batch.commit();

        const nextProfile: UserProfile = {
          ...userProfile,
          name: userProfile.name.trim() || customerName,
          phone: userProfile.phone.trim() || cleanPhone,
        };
        setUserProfile(nextProfile);

        void syncCustomerDirectory({
          docId: clientId,
          name: nextProfile.name,
          phone: cleanPhone,
          email: nextProfile.email,
          location: cleanPickup,
          pickupAddress: cleanPickup,
          lat: parsedPickup.lat,
          lng: parsedPickup.lng,
          source: 'booking',
          createdAtLabel,
        });

        const localConfirmed: Booking = {
          id: nextOrderNumber,
          docId: bookingRef.id,
          bookingId: bookingRef.id,
          trackingId,
          orderNumber: nextOrderNumber,
          ownerUid: clientId,
          serviceId: 'spot_bike_ride',
          serviceTe: bookingInput.serviceTe,
          serviceEn: bookingInput.serviceEn,
          customer: customerName,
          customerName,
          phone: cleanPhone,
          customerPhone: cleanPhone,
          address: combinedAddress,
          pickup: cleanPickup,
          drop: cleanDrop,
          pickupLocality: cleanPickup,
          dropLocality: cleanDrop,
          pickupLat: parsedPickup.lat,
          pickupLng: parsedPickup.lng,
          dropLat: parsedDrop.lat,
          dropLng: parsedDrop.lng,
          pickupOtp,
          courierMode: 'SpotDelivery',
          distanceKm,
          estimatedAmount: fareInr,
          fare: fareInr,
          timeSlot: 'now',
          notes: bookingInput.notes,
          type: 'courier',
          status: 'pending',
          vehicleCategory: 'delivery_courier',
          assignedCaptainId: null,
          createdAtLabel,
          createdAtMs: Date.now(),
          bookingEpoch: BOOKING_EPOCH,
        };

        setLastConfirmedBooking(localConfirmed);
        playSoundEffect('success');
        showToast(
          lang === 'te'
            ? `బైక్ రైడ్ #SSP-${nextOrderNumber} ఆన్‌లైన్ డ్రైవర్లకు డైరెక్ట్‌గా పంపబడింది!`
            : `Bike ride #SSP-${nextOrderNumber} sent directly to online drivers!`
        );
        return {ok: true, booking: localConfirmed};
      } catch (err) {
        console.error('Direct bike ride dispatch error:', err);
        const msg =
          err instanceof Error
            ? err.message
            : lang === 'te'
              ? 'బుకింగ్ పంపడంలో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.'
              : 'Failed to submit bike ride booking. Please try again.';
        return {ok: false, error: msg};
      } finally {
        setIsSubmittingBooking(false);
      }
    },
    [clientId, lang, showToast, userProfile]
  );

  const handleAutoDeliveryBooking = useCallback(
    async (input: {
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
    }): Promise<{ok: boolean; booking?: Booking; error?: string}> => {
      const cleanPickup = input.pickup.trim();
      const cleanDrop = input.drop.trim();
      const cleanSenderPhone = input.senderPhone.replace(/\D/g, '').slice(-10);
      const cleanReceiverPhone = input.receiverPhone.replace(/\D/g, '').slice(-10);
      const cleanCustomerName =
        input.customerName.trim() ||
        userProfile.name.trim() ||
        (lang === 'te' ? 'గూడ్స్ ఆటో కస్టమర్' : 'Goods Auto Customer');

      if (!cleanPickup || !cleanDrop) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'దయచేసి పికప్ మరియు డ్రాప్ లొకేషన్లు నమోదు చేయండి.'
              : 'Please enter both pickup and drop locations.',
        };
      }
      if (cleanSenderPhone.length !== 10 || cleanReceiverPhone.length !== 10) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'దయచేసి సరైన 10 అంకెల సెండర్ మరియు రిసీవర్ ఫోన్ నంబర్లు ఇవ్వండి.'
              : 'Please enter valid 10-digit sender and receiver phone numbers.',
        };
      }
      if (input.scheduleMode === 'scheduled' && !input.scheduledAt?.trim()) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'దయచేసి షెడ్యూల్ తేదీ మరియు సమయం ఎంచుకోండి.'
              : 'Please choose a pickup date and time.',
        };
      }

      const fallbackPickupCoord = tryResolveLocalityCoord(cleanPickup);
      const fallbackDropCoord = tryResolveLocalityCoord(cleanDrop);
      const pickupLat =
        typeof input.pickupLat === 'number' && Number.isFinite(input.pickupLat)
          ? input.pickupLat
          : fallbackPickupCoord?.lat;
      const pickupLng =
        typeof input.pickupLng === 'number' && Number.isFinite(input.pickupLng)
          ? input.pickupLng
          : fallbackPickupCoord?.lng;
      const dropLat =
        typeof input.dropLat === 'number' && Number.isFinite(input.dropLat)
          ? input.dropLat
          : fallbackDropCoord?.lat;
      const dropLng =
        typeof input.dropLng === 'number' && Number.isFinite(input.dropLng)
          ? input.dropLng
          : fallbackDropCoord?.lng;
      const distanceKm =
        Number.isFinite(input.distanceKm) && input.distanceKm > 0
          ? Math.max(1, Math.min(1500, Math.round(input.distanceKm * 10) / 10))
          : AUTO_DELIVERY_DEFAULT_DISTANCE_KM;
      const extraHours =
        typeof input.extraHours === 'number' && Number.isFinite(input.extraHours)
          ? Math.max(0, Math.min(48, Math.round(input.extraHours * 2) / 2))
          : 0;
      const fareBreakdown = calculateAutoDeliveryFare({
        distanceKm,
        loadSize: input.loadSize,
        helperNeeded: input.helperNeeded,
        extraHours,
        isEstimatedDistance: input.isEstimatedDistance,
        routeSource: input.routeSource,
        rateCard,
      });

      const bookingRef = doc(collection(db, SSPART_BOOKINGS_COLLECTION));
      const legacyBookingRef = doc(db, BOOKINGS_COLLECTION, bookingRef.id);
      const dispatchRef = doc(collection(db, SSPART_COURIER_DISPATCH_COLLECTION));
      const nextOrderNumber = Math.floor(1000 + Math.random() * 9000);
      const trackingId = `SSP-${nextOrderNumber}`;
      const pickupOtp = generateOtp();
      const timeLabel = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
      const createdAtLabel = `Today, ${timeLabel}`;
      const combinedAddress = `${cleanPickup} -> ${cleanDrop}`;
      const timeSlotLabel =
        input.scheduleMode === 'scheduled' && input.scheduledAt?.trim()
          ? `scheduled: ${input.scheduledAt.trim()}`
          : 'now';
      const summaryNote = [
        input.goodsCategory,
        `Load: ${input.loadSize}`,
        input.truckSize ? `Truck Size: ${input.truckSize}` : '',
        input.helperNeeded ? 'Helper: Yes' : 'Helper: No',
        extraHours > 0 ? `Wait: ${extraHours}h` : '',
        `Rcv: ${cleanReceiverPhone}`,
        input.notes?.trim() ? input.notes.trim() : '',
      ]
        .filter(Boolean)
        .join(' | ');

      const vehicleCategory: 'auto_trolley' | 'big_truck' =
        input.loadSize === 'full' ? 'big_truck' : 'auto_trolley';
      const pickupCoords =
        typeof pickupLat === 'number' && typeof pickupLng === 'number'
          ? {lat: pickupLat, lng: pickupLng}
          : undefined;
      const dropCoords =
        typeof dropLat === 'number' && typeof dropLng === 'number'
          ? {lat: dropLat, lng: dropLng}
          : undefined;

      setIsSubmittingBooking(true);
      try {
        const bookingInput = {
          orderNumber: nextOrderNumber,
          bookingId: bookingRef.id,
          trackingId,
          serviceId: 'auto_delivery',
          serviceType: 'auto_delivery',
          vehicleCategory,
          pickupCoords,
          dropCoords,
          assignedCaptainId: null,
          serviceTe: input.loadSize === 'full' ? 'బిగ్ ట్రక్ బుకింగ్' : 'గూడ్స్ ఆటో ట్రాలీ',
          serviceEn: input.loadSize === 'full' ? 'Big Truck Booking' : 'Goods Auto Trolley',
          customer: cleanCustomerName,
          phone: cleanSenderPhone,
          senderPhone: cleanSenderPhone,
          receiverPhone: cleanReceiverPhone,
          address: combinedAddress,
          pickupLocality: cleanPickup,
          dropLocality: cleanDrop,
          pickupLat,
          pickupLng,
          dropLat,
          dropLng,
          pickupOtp,
          courierMode: 'SpotDelivery' as const,
          distanceKm: fareBreakdown.distanceKm,
          estimatedAmount: fareBreakdown.totalFare,
          fareBreakdown,
          goodsCategory: input.goodsCategory,
          loadSize: input.loadSize,
          truckSize: input.truckSize,
          helperNeeded: input.helperNeeded,
          scheduleMode: input.scheduleMode,
          scheduledAt: input.scheduleMode === 'scheduled' ? input.scheduledAt?.trim() : undefined,
          timeSlot: timeSlotLabel,
          notes: summaryNote,
          type: 'courier' as const,
          createdAtLabel,
        };

        const batch = writeBatch(db);
        batch.set(legacyBookingRef, buildLegacyBookingPayload(bookingRef.id, bookingInput, clientId));
        batch.set(bookingRef, buildBookingPayload(bookingInput, clientId));
        batch.set(
          dispatchRef,
          buildDispatchPayload(bookingRef.id, bookingInput, clientId, dispatchRef.id)
        );
        await batch.commit();

        const nextProfile: UserProfile = {
          ...userProfile,
          name: userProfile.name.trim() || cleanCustomerName,
          phone: userProfile.phone.trim() || cleanSenderPhone,
        };
        setUserProfile(nextProfile);

        void syncCustomerDirectory({
          docId: clientId,
          name: nextProfile.name,
          phone: cleanSenderPhone,
          email: nextProfile.email,
          location: cleanPickup,
          pickupAddress: cleanPickup,
          lat: pickupLat,
          lng: pickupLng,
          source: 'booking',
          createdAtLabel,
        });

        const localConfirmed: Booking = {
          id: nextOrderNumber,
          docId: bookingRef.id,
          bookingId: bookingRef.id,
          trackingId,
          orderNumber: nextOrderNumber,
          ownerUid: clientId,
          serviceId: 'auto_delivery',
          serviceType: 'auto_delivery',
          serviceTe: input.loadSize === 'full' ? 'బిగ్ ట్రక్ బుకింగ్' : 'గూడ్స్ ఆటో ట్రాలీ',
          serviceEn: input.loadSize === 'full' ? 'Big Truck Booking' : 'Goods Auto Trolley',
          customer: cleanCustomerName,
          customerName: cleanCustomerName,
          phone: cleanSenderPhone,
          customerPhone: cleanSenderPhone,
          senderPhone: cleanSenderPhone,
          receiverPhone: cleanReceiverPhone,
          address: combinedAddress,
          pickup: cleanPickup,
          drop: cleanDrop,
          pickupLocality: cleanPickup,
          dropLocality: cleanDrop,
          pickupLat,
          pickupLng,
          dropLat,
          dropLng,
          pickupOtp,
          courierMode: 'SpotDelivery',
          distanceKm: fareBreakdown.distanceKm,
          estimatedAmount: fareBreakdown.totalFare,
          fare: fareBreakdown.totalFare,
          fareBreakdown,
          goodsCategory: input.goodsCategory,
          loadSize: input.loadSize,
          truckSize: input.truckSize,
          helperNeeded: input.helperNeeded,
          scheduleMode: input.scheduleMode,
          scheduledAt: input.scheduleMode === 'scheduled' ? input.scheduledAt?.trim() : undefined,
          timeSlot: timeSlotLabel,
          notes: summaryNote,
          type: 'courier',
          status: 'pending',
          createdAtLabel,
          createdAtMs: Date.now(),
          bookingEpoch: BOOKING_EPOCH,
          vehicleCategory,
          pickupCoords,
          dropCoords,
          assignedCaptainId: null,
        };

        setLastConfirmedBooking(localConfirmed);
        playSoundEffect('success');
        showToast(
          lang === 'te'
            ? `బుకింగ్ #${trackingId} సమీప ${vehicleCategory === 'big_truck' ? 'బిగ్ ట్రక్' : 'ఆటో ట్రాలీ'} కెప్టెన్ల లైవ్ క్యూకు పంపబడింది!`
            : `Booking #${trackingId} dispatched to nearby ${vehicleCategory === 'big_truck' ? 'Big Truck' : 'Auto Trolley'} captains!`
        );
        return {ok: true, booking: localConfirmed};
      } catch (err) {
        console.error('Auto delivery booking error:', err);
        const msg =
          err instanceof Error
            ? err.message
            : lang === 'te'
              ? 'బుకింగ్ సేవ్ చేయడంలో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.'
              : 'Could not save your booking. Please try again.';
        return {ok: false, error: msg};
      } finally {
        setIsSubmittingBooking(false);
      }
    },
    [clientId, lang, rateCard, showToast, userProfile]
  );

  const commitLifecycleUpdate = async (
    targetBookingId: string,
    targetDispatchDocId: string | undefined,
    orderNumber: number | undefined,
    fields: Record<string, unknown>
  ) => {
    const isValidDocId = (val: string) => /^[a-zA-Z0-9_\-]{1,128}$/.test(val);

    const matchedDispatch =
      dispatches.find(
        (d) =>
          Boolean(d && typeof d === 'object') &&
          ((targetDispatchDocId && d?.docId === targetDispatchDocId) ||
            (targetBookingId && d?.bookingId === targetBookingId))
      ) ??
      dispatches.find(
        (d) => Boolean(d && typeof d === 'object') && typeof orderNumber === 'number' && d?.orderNumber === orderNumber
      );

    const matchedBookingDoc =
      bookings.find(
        (b) =>
          Boolean(b && typeof b === 'object') &&
          targetBookingId &&
          (b?.docId === targetBookingId || b?.bookingId === targetBookingId)
      ) ??
      bookings.find(
        (b) => Boolean(b && typeof b === 'object') && typeof orderNumber === 'number' && b?.orderNumber === orderNumber
      );

    const matchedLegacyDoc =
      legacyBookings.find(
        (b) =>
          Boolean(b && typeof b === 'object') &&
          ((targetDispatchDocId && b?.docId === targetDispatchDocId) ||
            (targetBookingId && (b?.docId === targetBookingId || b?.bookingId === targetBookingId)))
      ) ??
      legacyBookings.find(
        (b) => Boolean(b && typeof b === 'object') && typeof orderNumber === 'number' && b?.orderNumber === orderNumber
      );

    const bookingDocIds = new Set<string>();
    const addBookingId = (id?: string) => {
      const clean = id?.trim();
      if (clean && isValidDocId(clean)) bookingDocIds.add(clean);
    };
    addBookingId(targetBookingId);
    addBookingId(targetDispatchDocId);
    addBookingId(matchedDispatch?.bookingId);
    addBookingId(matchedBookingDoc?.docId);
    addBookingId(matchedBookingDoc?.bookingId);
    addBookingId(matchedLegacyDoc?.docId);
    addBookingId(matchedLegacyDoc?.bookingId);

    const dispatchDocIds = new Set<string>();
    const addDispatchId = (id?: string) => {
      const clean = id?.trim();
      if (clean && isValidDocId(clean)) dispatchDocIds.add(clean);
    };
    addDispatchId(targetDispatchDocId);
    addDispatchId(matchedDispatch?.docId);

    const refsToCheck: ReturnType<typeof doc>[] = [];
    const queuedPaths = new Set<string>();
    const queueRef = (col: string, id: string) => {
      const ref = doc(db, col, id);
      if (!queuedPaths.has(ref.path)) {
        queuedPaths.add(ref.path);
        refsToCheck.push(ref);
      }
    };

    for (const id of bookingDocIds) {
      queueRef(BOOKINGS_COLLECTION, id);
      queueRef(SSPART_BOOKINGS_COLLECTION, id);
    }
    for (const dId of dispatchDocIds) {
      queueRef(SSPART_COURIER_DISPATCH_COLLECTION, dId);
    }

    const targetStatus = typeof fields.status === 'string' ? fields.status : '';
    let foundClaimedOrTerminal = false;
    const eligibleRefs: ReturnType<typeof doc>[] = [];

    await Promise.all(
      refsToCheck.map(async (ref) => {
        try {
          let snap;
          try {
            snap = await getDocFromServer(ref);
          } catch (serverErr) {
            const msg = serverErr instanceof Error ? serverErr.message.toLowerCase() : '';
            if (msg.includes('offline') || msg.includes('unavailable')) {
              snap = await getDoc(ref);
            } else {
              throw serverErr;
            }
          }
          if (!snap.exists()) return;
          const rawStatus = snap.data()?.status;
          const curStatus =
            typeof rawStatus === 'string' && rawStatus.trim()
              ? rawStatus.trim().toLowerCase()
              : 'pending';
          if (curStatus === 'delivered' || curStatus === 'completed' || curStatus === 'cancelled') {
            foundClaimedOrTerminal = true;
            return;
          }
          if (
            targetStatus === 'accepted' &&
            curStatus !== 'pending' &&
            curStatus !== 'available' &&
            curStatus !== 'searching_rider' &&
            curStatus !== 'new'
          ) {
            foundClaimedOrTerminal = true;
            return;
          }
          if (targetStatus === 'picked_up' && curStatus !== 'accepted') {
            return;
          }
          if (
            targetStatus === 'out_for_delivery' &&
            curStatus !== 'accepted' &&
            curStatus !== 'picked_up'
          ) {
            return;
          }
          if (
            (targetStatus === 'delivered' || targetStatus === 'completed') &&
            curStatus !== 'pending' &&
            curStatus !== 'available' &&
            curStatus !== 'searching_rider' &&
            curStatus !== 'accepted' &&
            curStatus !== 'picked_up' &&
            curStatus !== 'out_for_delivery'
          ) {
            return;
          }
          if (
            targetStatus === 'cancelled' &&
            curStatus !== 'pending' &&
            curStatus !== 'available' &&
            curStatus !== 'searching_rider' &&
            curStatus !== 'new' &&
            curStatus !== 'accepted' &&
            curStatus !== 'picked_up' &&
            curStatus !== 'out_for_delivery'
          ) {
            return;
          }
          eligibleRefs.push(ref);
        } catch (err) {
          console.error('Firestore lifecycle lookup error:', ref.path, err);
        }
      })
    );

    if (eligibleRefs.length === 0) {
      if (targetStatus === 'accepted' && foundClaimedOrTerminal) {
        throw new Error('ORDER_ALREADY_CLAIMED');
      }
      return;
    }

    if (targetStatus === 'accepted') {
      // Atomic Firestore transaction prevents two online captains from double-accepting the same booking.
      const primaryClaimRef =
        refsToCheck.find((r) => r.path.startsWith(`${BOOKINGS_COLLECTION}/`)) ??
        refsToCheck.find((r) => r.path.startsWith(`${SSPART_BOOKINGS_COLLECTION}/`)) ??
        refsToCheck[0];

      if (!primaryClaimRef) {
        return;
      }

      const incomingCaptainUid =
        typeof fields.acceptedByUid === 'string' ? fields.acceptedByUid : '';

      const secondaryRefs = await (async () => {
        const out: ReturnType<typeof doc>[] = [];
        await Promise.all(
          refsToCheck
            .filter((r) => r.path !== primaryClaimRef.path)
            .map(async (ref) => {
              try {
                const snap = await getDoc(ref);
                if (snap.exists()) out.push(ref);
              } catch {
                // Ignore missing secondary mirror during lookup
              }
            })
        );
        return out;
      })();

      await runTransaction(db, async (tx) => {
        const primarySnap = await tx.get(primaryClaimRef);
        const mirrorSnaps = await Promise.all(
          secondaryRefs.map(async (ref) => ({ref, snap: await tx.get(ref)}))
        );

        const isClaimable = (data: Record<string, unknown> | undefined) => {
          if (!data) return false;
          const rawStatus = data.status;
          const curStatus =
            typeof rawStatus === 'string' && rawStatus.trim()
              ? rawStatus.trim().toLowerCase()
              : 'pending';
          if (
            curStatus !== 'pending' &&
            curStatus !== 'available' &&
            curStatus !== 'searching_rider' &&
            curStatus !== 'new'
          ) {
            return false;
          }
          const existingUid =
            typeof data.acceptedByUid === 'string' ? data.acceptedByUid.trim() : '';
          if (existingUid && existingUid !== incomingCaptainUid) return false;
          const existingAssigned =
            typeof data.assignedCaptainId === 'string' ? data.assignedCaptainId.trim() : '';
          if (existingAssigned && existingAssigned !== incomingCaptainUid) return false;
          return true;
        };

        if (!primarySnap.exists()) {
          const claimableMirrors = mirrorSnaps.filter(
            (m) => m.snap.exists() && isClaimable(m.snap.data() as Record<string, unknown>)
          );
          if (claimableMirrors.length === 0) {
            if (mirrorSnaps.some((m) => m.snap.exists())) {
              throw new Error('ORDER_ALREADY_CLAIMED');
            }
            return;
          }
          for (const m of claimableMirrors) {
            tx.update(m.ref, fields);
          }
          return;
        }

        if (!isClaimable(primarySnap.data() as Record<string, unknown>)) {
          throw new Error('ORDER_ALREADY_CLAIMED');
        }

        tx.update(primaryClaimRef, fields);
        for (const m of mirrorSnaps) {
          if (m.snap.exists() && isClaimable(m.snap.data() as Record<string, unknown>)) {
            tx.update(m.ref, fields);
          }
        }
      });
      return;
    }

    const results = await Promise.allSettled(eligibleRefs.map((ref) => updateDoc(ref, fields)));
    const succeeded = results.filter((r) => r.status === 'fulfilled').length;
    if (succeeded > 0) {
      results.forEach((r, idx) => {
        if (r.status === 'rejected') {
          console.warn('Secondary mirror update failed:', eligibleRefs[idx]?.path, r.reason);
        }
      });
      return;
    }

    const firstRejected = results.find(
      (r): r is PromiseRejectedResult => r.status === 'rejected'
    );
    const firstIdx = results.findIndex((r) => r.status === 'rejected');
    const failedPath = firstIdx >= 0 ? eligibleRefs[firstIdx]?.path : BOOKINGS_COLLECTION;
    console.error(
      'Firestore lifecycle update rejected:',
      JSON.stringify({
        operationType: OperationType.UPDATE,
        path: failedPath,
        error:
          firstRejected?.reason instanceof Error
            ? firstRejected.reason.message
            : String(firstRejected?.reason ?? 'Unknown error'),
      })
    );
    throw firstRejected?.reason ?? new Error('Permission issue updating booking status');
  };

  const handleUpdateStatus = async (
    bookingId: number,
    status: BookingStatus,
    docId?: string,
    cancelMeta?: {
      cancelledBy?: 'customer' | 'rider' | 'admin';
      cancellationReason?: string;
    }
  ) => {
    const matchedBooking =
      bookings.find(
        (b) => Boolean(b && typeof b === 'object') && ((docId && b?.docId === docId) || b?.id === bookingId)
      ) ??
      legacyBookings.find(
        (b) => Boolean(b && typeof b === 'object') && ((docId && b?.docId === docId) || b?.id === bookingId)
      );
    const targetDocId = docId || matchedBooking?.docId;
    const cleanCancelReason = cancelMeta?.cancellationReason?.trim().slice(0, 400);
    const patchBookingStatus = (prev: Booking[]) =>
      prev
        .filter((b): b is Booking => Boolean(b && typeof b === 'object'))
        .map((b) =>
          b?.id === bookingId || (targetDocId && b?.docId === targetDocId)
            ? {
                ...b,
                status,
                ...(status === 'cancelled' && cancelMeta
                  ? {
                      ...(cancelMeta.cancelledBy ? {cancelledBy: cancelMeta.cancelledBy} : {}),
                      ...(cleanCancelReason ? {cancellationReason: cleanCancelReason} : {}),
                    }
                  : {}),
              }
            : b
        );
    setBookings(patchBookingStatus);
    setLegacyBookings(patchBookingStatus);
    updateCachePrefix<Booking[]>(CACHE_PREFIX.bookings, patchBookingStatus);
    updateCachePrefix<Booking[]>(CACHE_PREFIX.legacyBookings, patchBookingStatus);
    if (targetDocId) {
      try {
        await commitLifecycleUpdate(targetDocId, undefined, bookingId, {
          status,
          ...(status === 'cancelled'
            ? {
                ...(cancelMeta?.cancelledBy ? {cancelledBy: cancelMeta.cancelledBy} : {}),
                ...(cleanCancelReason ? {cancellationReason: cleanCancelReason} : {}),
                cancelledAt: serverTimestamp(),
              }
            : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Firestore booking status update error:', err);
      }
    }
    showToast(
      status === 'cancelled'
        ? lang === 'te'
          ? 'రైడ్ / బుకింగ్ క్యాన్సల్ చేయబడింది.'
          : 'Ride / booking cancelled.'
        : t.statusUpdatedToast
    );
  };

  const handleSubmitRating = async (
    booking: Booking,
    payload: {rating: number; ratingTags: string[]; ratingComment: string}
  ) => {
    setIsSubmittingRating(true);
    try {
      if (booking?.docId) {
        await updateDoc(doc(db, SSPART_BOOKINGS_COLLECTION, booking.docId), {
          rating: payload.rating,
          ratingTags: payload.ratingTags,
          ratingComment: payload.ratingComment,
          ratedAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      const patchRating = (prev: Booking[]) =>
        prev
          .filter((b): b is Booking => Boolean(b && typeof b === 'object'))
          .map((b) =>
            b?.id === booking?.id || (booking?.docId && b?.docId === booking.docId)
              ? {
                  ...b,
                  rating: payload.rating,
                  ratingTags: payload.ratingTags,
                  ratingComment: payload.ratingComment,
                  ratedAtMs: Date.now(),
                }
              : b
          );
      setBookings(patchRating);
      updateCachePrefix<Booking[]>(CACHE_PREFIX.bookings, patchRating);
      updateCachePrefix<Booking[]>(CACHE_PREFIX.legacyBookings, patchRating);
      setRatingBooking(null);
      playSoundEffect('success');
      showToast(t.ratingSuccessToast);
    } catch (err) {
      console.error('Firestore rating update error:', err);
      setRatingBooking(null);
      showToast(t.ratingSuccessToast);
    } finally {
      setIsSubmittingRating(false);
    }
  };

  const [isClearingTestBookings, setIsClearingTestBookings] = useState(false);

  const handleClearTestBookings = useCallback(
    async (scope: 'partner' | 'orders' | 'all' = 'all') => {
      const candidates: Array<Booking | CourierDispatch> =
        scope === 'orders'
          ? [
              ...myBookings,
              ...(lastConfirmedBooking && isTestBookingRecord(lastConfirmedBooking)
                ? [lastConfirmedBooking]
                : []),
            ]
          : scope === 'partner'
            ? [...availableDispatches, ...myPartnerDispatches, ...myPartnerBookings]
            : [
                ...myBookings,
                ...(lastConfirmedBooking && isTestBookingRecord(lastConfirmedBooking)
                  ? [lastConfirmedBooking]
                  : []),
                ...bookings,
                ...legacyBookings,
                ...dispatches,
                ...livePendingBookingsDispatches,
                ...liveMyLegacyDispatches,
                ...availableDispatches,
                ...myPartnerDispatches,
                ...myPartnerBookings,
              ];

      const testItems = candidates.filter(
        (item) => isTestBookingRecord(item) && !isBookingCleared(item, clearedTestKeysSet)
      );

      if (testItems.length === 0) {
        showToast(
          lang === 'te'
            ? 'క్లియర్ చేయడానికి టెస్ట్ బుకింగ్‌లు ఏవీ లేవు. అసలు ఆర్డర్లు సురక్షితంగా ఉన్నాయి.'
            : 'No test bookings found to clear. Production orders are untouched.'
        );
        return;
      }

      setIsClearingTestBookings(true);
      try {
        const addedKeys = new Set<string>();
        const uniqueTargets = new Map<
          string,
          {bookingId?: string; docId?: string; orderNumber?: number; status?: BookingStatus}
        >();

        for (const item of testItems) {
          for (const k of getBookingMatchKeys(item)) {
            addedKeys.add(k);
          }
          const primaryKey =
            item.bookingId || item.docId || String(item.orderNumber ?? (item as Booking).id ?? '');
          if (primaryKey && !uniqueTargets.has(primaryKey)) {
            uniqueTargets.set(primaryKey, {
              bookingId: item.bookingId || item.docId,
              docId: item.docId,
              orderNumber:
                typeof item.orderNumber === 'number'
                  ? item.orderNumber
                  : typeof (item as Booking).id === 'number'
                    ? (item as Booking).id
                    : undefined,
              status: item.status,
            });
          }
        }

        const nextKeys = Array.from(new Set([...clearedTestKeys, ...addedKeys]));
        setClearedTestKeys(nextKeys);
        try {
          localStorage.setItem(STORAGE_KEYS.clearedTestBookings, JSON.stringify(nextKeys));
        } catch {
          // Ignore storage errors
        }

        const clearFilterSet = new Set(nextKeys);
        setBookings((prev) =>
          prev.filter((b) => !(isTestBookingRecord(b) && isBookingCleared(b, clearFilterSet)))
        );
        setLegacyBookings((prev) =>
          prev.filter((b) => !(isTestBookingRecord(b) && isBookingCleared(b, clearFilterSet)))
        );
        setDispatches((prev) =>
          prev.filter((d) => !(isTestBookingRecord(d) && isBookingCleared(d, clearFilterSet)))
        );
        setLivePendingBookingsDispatches((prev) =>
          prev.filter((d) => !(isTestBookingRecord(d) && isBookingCleared(d, clearFilterSet)))
        );
        setLiveMyLegacyDispatches((prev) =>
          prev.filter((d) => !(isTestBookingRecord(d) && isBookingCleared(d, clearFilterSet)))
        );

        if (
          lastConfirmedBooking &&
          isTestBookingRecord(lastConfirmedBooking) &&
          isBookingCleared(lastConfirmedBooking, clearFilterSet)
        ) {
          setLastConfirmedBooking(null);
        }

        const isAdminSignedIn = Boolean(
          auth.currentUser?.emailVerified &&
            auth.currentUser?.email?.toLowerCase() === 'guddetisridhar817@gmail.com'
        );

        await Promise.allSettled(
          Array.from(uniqueTargets.values()).map(async (target) => {
            const validId = (val?: string) => Boolean(val && /^[a-zA-Z0-9_\-]{1,128}$/.test(val));
            if (isAdminSignedIn) {
              const idsToDelete = new Set<string>();
              if (validId(target.docId)) idsToDelete.add(target.docId!);
              if (validId(target.bookingId)) idsToDelete.add(target.bookingId!);
              await Promise.allSettled(
                Array.from(idsToDelete).flatMap((id) => [
                  deleteDoc(doc(db, SSPART_BOOKINGS_COLLECTION, id)),
                  deleteDoc(doc(db, BOOKINGS_COLLECTION, id)),
                  deleteDoc(doc(db, SSPART_COURIER_DISPATCH_COLLECTION, id)),
                ])
              );
              return;
            }
            if (
              target.status === 'pending' ||
              target.status === 'available' ||
              target.status === 'searching_rider' ||
              target.status === 'accepted' ||
              target.status === 'picked_up' ||
              target.status === 'out_for_delivery'
            ) {
              await commitLifecycleUpdate(
                target.bookingId || target.docId || '',
                target.docId,
                target.orderNumber,
                {
                  status: 'cancelled',
                  cancelledBy: scope === 'orders' ? 'customer' : 'rider',
                  cancellationReason: 'Cleared test booking (9491954341)',
                  cancelledAt: serverTimestamp(),
                  updatedAt: serverTimestamp(),
                  updatedAtMs: Date.now(),
                }
              );
            }
          })
        );

        playSoundEffect('success');
        const clearedCount = uniqueTargets.size || testItems.length;
        showToast(
          lang === 'te'
            ? `${clearedCount} టెస్ట్ బుకింగ్‌లు (కస్టమర్ & డ్రైవర్) క్లియర్ చేయబడ్డాయి. అసలు ఆర్డర్లు సురక్షితంగా ఉన్నాయి.`
            : `Cleared ${clearedCount} test booking(s) across Customer & Driver sides. Real orders are untouched.`
        );
      } catch (err) {
        console.warn('Clear test bookings warning:', err);
      } finally {
        setIsClearingTestBookings(false);
      }
    },
    [
      myBookings,
      lastConfirmedBooking,
      bookings,
      legacyBookings,
      dispatches,
      livePendingBookingsDispatches,
      liveMyLegacyDispatches,
      availableDispatches,
      myPartnerDispatches,
      myPartnerBookings,
      clearedTestKeys,
      clearedTestKeysSet,
      lang,
      showToast,
    ]
  );

  const handleSaveProfile = (nextProfile: UserProfile) => {
    setUserProfile(nextProfile);
    const activePhone = (loggedInPhone || nextProfile.phone || '').replace(/\D/g, '').slice(-10);
    if (activePhone.length === 10) {
      saveCachedCustomerProfile({
        id: activePhone,
        name: nextProfile.name,
        phone: activePhone,
        role: 'customer',
        customerId: `CUS-${activePhone.slice(-6)}`,
      });
    } else {
      void syncCustomerDirectory({
        docId: clientId,
        name: nextProfile.name,
        phone: loggedInPhone || nextProfile.phone,
        email: nextProfile.email,
        location: nextProfile.defaultLocality || 'Hyderabad',
        pickupAddress: savedAddresses[0]?.fullAddress || nextProfile.defaultLocality || 'Hyderabad',
        source: 'profile',
      });
    }
    showToast(t.profileSavedToast);
  };

  const handleAddAddress = (addr: {label: string; locality: string; fullAddress: string}) => {
    const newItem: SavedAddress = {
      id: `addr_${Date.now()}`,
      label: addr.label,
      locality: addr.locality,
      fullAddress: addr.fullAddress,
    };
    setSavedAddresses((prev) => [newItem, ...prev]);
    showToast(t.addressSavedToast);
  };

  const handleRemoveAddress = (id: string) => {
    setSavedAddresses((prev) => prev.filter((a) => a.id !== id));
  };

  const handleRegisterPartner = async (payload: {
    name: string;
    email?: string;
    phone: string;
    area?: string;
    bikeNumber?: string;
    houseAddress?: string;
    serviceScope?: string;
    specialty?: string;
    specialtyTe?: string;
    vehicleCategory?: string;
    vehicleType?: string;
    selectedVehicles?: string[];
    selfieUrl?: string;
    vehicleModelId?: string;
    vehicleModelLabel?: string;
    vehicleModelLabelTe?: string;
    truckSize?: '10-16 ft' | '16-20 ft';
    kycStatus?: 'pending_offline';
    aadhaarFile?: PreparedKycDocument;
    aadhaarBackFile?: PreparedKycDocument;
    licenseFile?: PreparedKycDocument;
    licenseBackFile?: PreparedKycDocument;
    rcFile?: PreparedKycDocument;
    insuranceFile?: PreparedKycDocument;
    fitnessFile?: PreparedKycDocument;
    vehiclePhotoFile?: PreparedKycDocument;
    selfiePhotoFile?: PreparedKycDocument;
    password?: string;
  }): Promise<{ok: boolean; partner?: PartnerProfile; error?: string}> => {
    setIsSubmittingPartner(true);
    try {
      const cleanPhone = normalizePhone10(payload.phone);
      const hasLocalActivePartner = partners.some(
        (p) =>
          normalizePhone10(p.phone) === cleanPhone &&
          p.status !== 'rejected' &&
          (p as PartnerProfile & {deleted?: boolean}).deleted !== true
      );
      if (hasLocalActivePartner || (await isPhoneAlreadyActiveDriver(db, cleanPhone))) {
        return {ok: false, error: t.partnerDuplicatePhoneError};
      }

      if (payload.kycStatus === 'pending_offline') {
        const rawPwd = (payload.password || '').trim();
        if (rawPwd.length < 6) {
          return {
            ok: false,
            error:
              lang === 'te'
                ? 'దయచేసి కనీసం 6 అంకెలు లేదా అక్షరాల పాస్‌వర్డ్ / PIN సెట్ చేయండి.'
                : 'Please create a password / PIN of at least 6 characters.',
          };
        }
        const passwordHash = await hashPartnerPassword(rawPwd);
        const cleanSelfieUrl =
          typeof payload.selfieUrl === 'string' &&
          payload.selfieUrl.trim().length > 0 &&
          payload.selfieUrl.trim().length <= 20000
            ? payload.selfieUrl.trim()
            : '';
        const partnerId = `SSP-${Math.floor(1000 + Math.random() * 9000)}`;
        const offlineData = buildOfflinePartnerPayload({
          partnerId,
          name: payload.name,
          phone: cleanPhone,
          serviceScope: payload.serviceScope,
          specialty: payload.specialty,
          specialtyTe: payload.specialtyTe,
          vehicleCategory: payload.vehicleCategory,
          vehicleType: payload.vehicleType,
          selectedVehicles: payload.selectedVehicles,
          selfieUrl: cleanSelfieUrl || undefined,
          vehicleModelId: payload.vehicleModelId,
          vehicleModelLabel: payload.vehicleModelLabel,
          vehicleModelLabelTe: payload.vehicleModelLabelTe,
          truckSize: payload.truckSize,
          passwordHash,
        });
        const ref = await addDoc(collection(db, SSPART_PARTNERS_COLLECTION), offlineData);
        const driverId = await generateNextDriverId();
        const registerDate = formatTodayRegisterDate();
        const driverDocPayload = buildDriverRecordPayload({
          driverId,
          registerDate,
          name: payload.name,
          email: '',
          phone: cleanPhone,
          address: '',
          zone: 'Hyderabad',
          vehicleCategory: payload.vehicleCategory,
          vehicleType: payload.vehicleType || payload.specialty || payload.serviceScope || 'Captain',
          selectedVehicles: payload.selectedVehicles,
          vehicleModel: payload.vehicleModelLabel || '',
          vehicleModelTe: payload.vehicleModelLabelTe,
          truckSize: payload.truckSize,
          bikeNumber: '',
          selfieUrl: cleanSelfieUrl,
          aadhaarUrl: '',
          dlUrl: '',
          partnerUid: offlineData.uid,
          partnerDocId: ref.id,
          passwordHash,
          status: 'pending',
          isApproved: false,
          isOnline: false,
          kycMode: 'offline',
          kycStatus: 'pending_offline',
        });
        await setDoc(doc(db, DRIVERS_COLLECTION, driverId), driverDocPayload);

        const created: PartnerProfile = {
          docId: ref.id,
          driverDocId: driverId,
          driverId,
          registerDate,
          uid: offlineData.uid,
          partnerId: driverId,
          role: 'partner',
          name: offlineData.name,
          phone: offlineData.phone,
          area: offlineData.area,
          bikeNumber: '',
          serviceScope: payload.serviceScope,
          vehicleCategory: payload.vehicleCategory,
          vehicleType: payload.vehicleType,
          selectedVehicles: payload.selectedVehicles,
          selfieUrl: cleanSelfieUrl || undefined,
          selfiePhotoDoc: cleanSelfieUrl || undefined,
          specialty: payload.specialty,
          specialtyTe: payload.specialtyTe,
          captainType:
            resolveCaptainVehicleCategory({
              role: 'partner',
              specialty: payload.specialty,
              serviceScope: payload.serviceScope,
            }) ?? undefined,
          vehicleModelId: payload.vehicleModelId,
          vehicleModelLabel: payload.vehicleModelLabel,
          vehicleModelLabelTe: payload.vehicleModelLabelTe,
          truckSize: payload.truckSize,
          houseAddress: '',
          rejectionReason: '',
          passwordHash,
          status: 'pending',
          kycStatus: 'pending_offline',
          kycMode: 'offline',
          isApproved: false,
          isOnline: false,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };

        setPartners((prev) => [created, ...prev.filter((p) => p.uid !== created.uid)]);
        clearCachePrefix(CACHE_PREFIX.partners);
        clearCachePrefix(CACHE_PREFIX.drivers);
        setDrivers((prev) => [created, ...prev.filter((p) => p.driverDocId !== driverId)]);
        setPartnerSession(created);
        try {
          localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(created));
          localStorage.setItem(STORAGE_KEYS.partnerDocId, ref.id);
        } catch {
          // Ignore storage errors
        }
        markUserRegistered('partner');
        showToast(
          'మీ రిజిస్ట్రేషన్ పూర్తయింది. అడ్మిన్ అప్రూవల్ కోసం వేచి ఉండండి (WhatsApp: 9491954341)'
        );
        return {ok: true, partner: created};
      }

      if (
        !payload.aadhaarFile ||
        !payload.licenseFile ||
        !payload.rcFile ||
        !payload.insuranceFile ||
        !payload.fitnessFile ||
        !payload.vehiclePhotoFile ||
        !payload.selfiePhotoFile ||
        !payload.password ||
        !payload.area ||
        !payload.bikeNumber ||
        !payload.houseAddress
      ) {
        return {ok: false, error: t.validationError};
      }

      const riderUid = `rider_${cleanPhone}`;
      const [
        aadhaarUpload,
        aadhaarBackUpload,
        licenseUpload,
        licenseBackUpload,
        rcUpload,
        insuranceUpload,
        fitnessUpload,
        vehiclePhotoUpload,
        selfiePhotoUpload,
        passwordHash,
      ] = await Promise.all([
        uploadKycDocument('partners', riderUid, 'aadhaar', payload.aadhaarFile),
        payload.aadhaarBackFile
          ? uploadKycDocument('partners', riderUid, 'aadhaarBack', payload.aadhaarBackFile)
          : Promise.resolve(null),
        uploadKycDocument('partners', riderUid, 'license', payload.licenseFile),
        payload.licenseBackFile
          ? uploadKycDocument('partners', riderUid, 'licenseBack', payload.licenseBackFile)
          : Promise.resolve(null),
        uploadKycDocument('partners', riderUid, 'rc', payload.rcFile),
        uploadKycDocument('partners', riderUid, 'insurance', payload.insuranceFile),
        uploadKycDocument('partners', riderUid, 'fitness', payload.fitnessFile),
        uploadKycDocument('partners', riderUid, 'vehiclePhoto', payload.vehiclePhotoFile),
        uploadKycDocument('partners', riderUid, 'selfiePhoto', payload.selfiePhotoFile),
        hashPartnerPassword(payload.password),
      ]);

      const partnerId = `SSP-${Math.floor(1000 + Math.random() * 9000)}`;
      const firestoreData = buildPartnerPayload({
        partnerId,
        name: payload.name,
        phone: cleanPhone,
        area: payload.area,
        bikeNumber: payload.bikeNumber,
        houseAddress: payload.houseAddress,
        aadhaarDoc: aadhaarUpload.url,
        aadhaarBackDoc: aadhaarBackUpload?.url,
        licenseDoc: licenseUpload.url,
        licenseBackDoc: licenseBackUpload?.url,
        rcDoc: rcUpload.url,
        insuranceDoc: insuranceUpload.url,
        fitnessDoc: fitnessUpload.url,
        vehiclePhotoDoc: vehiclePhotoUpload.url,
        selfiePhotoDoc: selfiePhotoUpload.url,
        aadhaarDocType: aadhaarUpload.docType,
        aadhaarBackDocType: aadhaarBackUpload?.docType,
        licenseDocType: licenseUpload.docType,
        licenseBackDocType: licenseBackUpload?.docType,
        rcDocType: rcUpload.docType,
        insuranceDocType: insuranceUpload.docType,
        fitnessDocType: fitnessUpload.docType,
        passwordHash,
        serviceScope: payload.serviceScope,
        specialty: payload.specialty,
        specialtyTe: payload.specialtyTe,
        vehicleModelId: payload.vehicleModelId,
        vehicleModelLabel: payload.vehicleModelLabel,
        vehicleModelLabelTe: payload.vehicleModelLabelTe,
        truckSize: payload.truckSize,
        email: payload.email,
      });

      const ref = await addDoc(collection(db, SSPART_PARTNERS_COLLECTION), firestoreData);

      const driverId = await generateNextDriverId();
      const registerDate = formatTodayRegisterDate();
      const driverDocPayload = buildDriverRecordPayload({
        driverId,
        registerDate,
        name: payload.name,
        email: payload.email || '',
        phone: cleanPhone,
        address: payload.houseAddress,
        zone: payload.area,
        vehicleType: payload.specialty || payload.serviceScope || 'Captain',
        vehicleModel: payload.vehicleModelLabel || payload.bikeNumber,
        vehicleModelTe: payload.vehicleModelLabelTe,
        truckSize: payload.truckSize,
        bikeNumber: payload.bikeNumber,
        selfieUrl: selfiePhotoUpload.url,
        aadhaarUrl: aadhaarUpload.url,
        aadhaarBackUrl: aadhaarBackUpload?.url,
        dlUrl: licenseUpload.url,
        dlBackUrl: licenseBackUpload?.url,
        rcUrl: rcUpload.url,
        insuranceUrl: insuranceUpload.url,
        fitnessUrl: fitnessUpload.url,
        vehiclePhotoUrl: vehiclePhotoUpload.url,
        partnerUid: firestoreData.uid,
        partnerDocId: ref.id,
      });
      await setDoc(doc(db, DRIVERS_COLLECTION, driverId), driverDocPayload);

      const created: PartnerProfile = {
        docId: ref.id,
        driverDocId: driverId,
        driverId,
        registerDate,
        uid: firestoreData.uid,
        partnerId: driverId,
        role: 'partner',
        name: firestoreData.name,
        email: payload.email?.trim() || '',
        phone: firestoreData.phone,
        area: firestoreData.area,
        bikeNumber: firestoreData.bikeNumber,
        serviceScope: payload.serviceScope,
        specialty: payload.specialty,
        specialtyTe: payload.specialtyTe,
        captainType:
          resolveCaptainVehicleCategory({
            role: 'partner',
            specialty: payload.specialty,
            serviceScope: payload.serviceScope,
          }) ?? undefined,
        vehicleModelId: payload.vehicleModelId,
        vehicleModelLabel: payload.vehicleModelLabel,
        vehicleModelLabelTe: payload.vehicleModelLabelTe,
        truckSize: payload.truckSize,
        houseAddress: firestoreData.houseAddress,
        aadhaarDoc: firestoreData.aadhaarDoc,
        aadhaarBackDoc: firestoreData.aadhaarBackDoc,
        licenseDoc: firestoreData.licenseDoc,
        licenseBackDoc: firestoreData.licenseBackDoc,
        rcDoc: firestoreData.rcDoc,
        insuranceDoc: firestoreData.insuranceDoc,
        fitnessDoc: firestoreData.fitnessDoc,
        vehiclePhotoDoc: firestoreData.vehiclePhotoDoc,
        selfiePhotoDoc: firestoreData.selfiePhotoDoc,
        aadhaarDocType: firestoreData.aadhaarDocType,
        aadhaarBackDocType: firestoreData.aadhaarBackDocType,
        licenseDocType: firestoreData.licenseDocType,
        licenseBackDocType: firestoreData.licenseBackDocType,
        rcDocType: firestoreData.rcDocType,
        insuranceDocType: firestoreData.insuranceDocType,
        fitnessDocType: firestoreData.fitnessDocType,
        vehiclePhotoDocType: 'image',
        selfiePhotoDocType: 'image',
        vehicleDocsStatus: {
          rc: 'Pending',
          permit: 'Pending',
          insurance: 'Pending',
          fitness: 'Pending',
        },
        rejectionReason: '',
        passwordHash,
        status: 'pending',
        isOnline: false,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };

      setPartners((prev) => [created, ...prev.filter((p) => p.uid !== created.uid)]);
      clearCachePrefix(CACHE_PREFIX.partners);
      clearCachePrefix(CACHE_PREFIX.drivers);
      setDrivers((prev) => [created, ...prev.filter((p) => p.driverDocId !== driverId)]);
      setPartnerSession(created);
      try {
        localStorage.setItem(
          STORAGE_KEYS.partnerSession,
          JSON.stringify(stripDataUrlDocs(created))
        );
        localStorage.setItem(STORAGE_KEYS.partnerDocId, ref.id);
      } catch {
        // Ignore storage errors
      }
      markUserRegistered('partner');
      showToast(
        lang === 'te'
          ? 'రిజిస్ట్రేషన్ పూర్తయింది! Customer Care వెరిఫికేషన్ తర్వాత మీకు Approval వస్తుంది.'
          : t.partnerRegistrationPendingToast
      );
      return {ok: true, partner: created};
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setIsQuotaExceeded(true);
        enqueuePendingSubmission({
          kind: 'driver_registration',
          phone: payload.phone,
          summary: `Driver Reg: ${payload.name} (${payload.vehicleType || payload.specialty || payload.serviceScope || 'Captain'})`,
          payload: {
            name: payload.name,
            phone: payload.phone,
            area: payload.area || 'Hyderabad',
            bikeNumber: payload.bikeNumber || '',
            houseAddress: payload.houseAddress || '',
            vehicleCategory: payload.vehicleCategory || '',
            vehicleType: payload.vehicleType || '',
            selectedVehicles: payload.selectedVehicles || [],
            specialty: payload.specialty || '',
            email: payload.email || '',
            truckSize: payload.truckSize || '',
          },
        });
        const savedMsg =
          lang === 'te'
            ? 'మీ డ్రైవర్ రిజిస్ట్రేషన్ వివరాలు సేఫ్‌గా సేవ్ చేయబడ్డాయి! కోటా రీసెట్ అయ్యాక ఆటోమేటిక్‌గా సింక్ అవుతాయి. తక్షణ సాయం కోసం 9491954341 కి WhatsApp చేయండి.'
            : 'Your registration details are saved locally and will sync automatically once the database quota resets. For urgent approval, WhatsApp 9491954341.';
        showToast(savedMsg);
        return {ok: false, error: savedMsg};
      }
      console.error('Partner registration Firestore error:', err);
      const msg = err instanceof Error ? err.message : t.partnerAcceptGenericErrorToast;
      return {ok: false, error: msg};
    } finally {
      setIsSubmittingPartner(false);
    }
  };

  const handleRegisterTechnician = async (payload: {
    name: string;
    phone: string;
    specialty: string;
    specialtyTe: string;
    serviceId: string;
    area: string;
    houseAddress: string;
    bikeNumber?: string;
    aadhaarFile: PreparedKycDocument;
    licenseFile: PreparedKycDocument;
    vehiclePhotoFile?: PreparedKycDocument;
    password: string;
  }): Promise<{ok: boolean; technician?: PartnerProfile; error?: string}> => {
    setIsSubmittingPartner(true);
    try {
      const cleanPhone = normalizePhone10(payload.phone);
      const hasLocalActiveTech = technicians.some(
        (tech) =>
          normalizePhone10(tech.phone) === cleanPhone &&
          tech.status !== 'rejected' &&
          (tech as PartnerProfile & {deleted?: boolean}).deleted !== true
      );
      if (hasLocalActiveTech) {
        return {ok: false, error: t.partnerDuplicatePhoneError};
      }
      const qExisting = query(
        collection(db, SSPART_TECHNICIANS_COLLECTION),
        where('status', 'in', VALID_PARTNER_STATUSES),
        limit(FIRESTORE_PAGE_LIMIT)
      );
      const snapExisting = await getDocs(qExisting);
      if (
        snapExisting.docs.some((d) => {
          const data = d.data() ?? {};
          const s = String(data.status ?? data.approvalStatus ?? '').trim().toLowerCase();
          return (
            normalizePhone10(data.phone) === cleanPhone &&
            data.deleted !== true &&
            s !== 'deleted' &&
            s !== 'rejected'
          );
        })
      ) {
        return {ok: false, error: t.partnerDuplicatePhoneError};
      }

      const techUid = `tech_${cleanPhone}`;
      const [aadhaarUpload, licenseUpload, vehiclePhotoUpload, passwordHash] = await Promise.all([
        uploadKycDocument('technicians', techUid, 'aadhaar', payload.aadhaarFile),
        uploadKycDocument('technicians', techUid, 'license', payload.licenseFile),
        payload.vehiclePhotoFile
          ? uploadKycDocument('technicians', techUid, 'vehiclePhoto', payload.vehiclePhotoFile)
          : Promise.resolve(null),
        hashPartnerPassword(payload.password),
      ]);

      const techId = `TECH-${Math.floor(1000 + Math.random() * 9000)}`;
      const firestoreData = buildTechnicianPayload({
        partnerId: techId,
        name: payload.name,
        phone: cleanPhone,
        specialty: payload.specialty,
        specialtyTe: payload.specialtyTe,
        serviceId: payload.serviceId,
        area: payload.area,
        houseAddress: payload.houseAddress,
        bikeNumber: payload.bikeNumber,
        aadhaarDoc: aadhaarUpload.url,
        licenseDoc: licenseUpload.url,
        vehiclePhotoDoc: vehiclePhotoUpload?.url,
        aadhaarDocType: aadhaarUpload.docType,
        licenseDocType: licenseUpload.docType,
        passwordHash,
      });

      const ref = await addDoc(collection(db, SSPART_TECHNICIANS_COLLECTION), firestoreData);
      const created: PartnerProfile = {
        docId: ref.id,
        uid: firestoreData.uid,
        partnerId: firestoreData.partnerId,
        role: 'technician',
        captainType: 'technician',
        name: firestoreData.name,
        phone: firestoreData.phone,
        area: firestoreData.area,
        bikeNumber: firestoreData.bikeNumber,
        specialty: firestoreData.specialty,
        specialtyTe: firestoreData.specialtyTe,
        serviceId: firestoreData.serviceId,
        houseAddress: firestoreData.houseAddress,
        aadhaarDoc: firestoreData.aadhaarDoc,
        licenseDoc: firestoreData.licenseDoc,
        ...(vehiclePhotoUpload
          ? {
              vehiclePhotoDoc: vehiclePhotoUpload.url,
              vehiclePhotoDocType: 'image' as const,
            }
          : {}),
        aadhaarDocType: firestoreData.aadhaarDocType,
        licenseDocType: firestoreData.licenseDocType,
        passwordHash,
        status: 'pending',
        isOnline: false,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setTechnicians((prev) => [created, ...prev.filter((item) => item.uid !== created.uid)]);
      clearCachePrefix(CACHE_PREFIX.technicians);
      markUserRegistered('technician');
      playSoundEffect('success');
      showToast(t.techRegistrationPendingToast);
      return {ok: true, technician: created};
    } catch (err) {
      console.error('Technician registration Firestore error:', err);
      const msg = err instanceof Error ? err.message : t.partnerAcceptGenericErrorToast;
      return {ok: false, error: msg};
    } finally {
      setIsSubmittingPartner(false);
    }
  };

  const handleRegisterServiceCaptain = async (payload: {
    name: string;
    phone: string;
    serviceType: ServiceCaptainType;
    vehicleNo: string;
  }): Promise<{ok: boolean; captain?: ServiceCaptain; error?: string}> => {
    setIsSubmittingPartner(true);
    try {
      const cleanPhone = normalizePhone10(payload.phone);
      if (cleanPhone.length !== 10) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.'
              : 'Please enter a valid 10-digit mobile number.',
        };
      }

      const existing = serviceCaptains.find(
        (c) => normalizePhone10(c.phone) === cleanPhone && c.status !== 'rejected'
      );
      if (existing) {
        return {
          ok: false,
          error:
            existing.status === 'approved'
              ? lang === 'te'
                ? 'ఈ మొబైల్ నంబర్ ఇప్పటికే అప్రూవ్ అయింది. దయచేసి సర్వీస్ కెప్టెన్ లాగిన్ చేయండి.'
                : 'This mobile number is already approved. Please sign in.'
              : lang === 'te'
                ? `మీ రిజిస్ట్రేషన్ (${existing.captainId}) ఇప్పటికే పెండింగ్‌లో ఉంది (9491954341).`
                : `Registration (${existing.captainId}) is already pending approval (9491954341).`,
        };
      }

      const captainId = `CAP-${Math.floor(1000 + Math.random() * 9000)}`;
      const firestoreData = buildServiceCaptainPayload({
        captainId,
        name: payload.name,
        phone: cleanPhone,
        serviceType: payload.serviceType,
        vehicleNo: payload.vehicleNo,
      });

      const ref = await addDoc(collection(db, SERVICE_CAPTAINS_COLLECTION), firestoreData);
      const created: ServiceCaptain = {
        docId: ref.id,
        uid: firestoreData.uid,
        captainId: firestoreData.captainId,
        name: firestoreData.name,
        phone: firestoreData.phone,
        serviceType: firestoreData.serviceType,
        vehicleNo: firestoreData.vehicleNo,
        status: 'pending',
        isOnline: false,
        createdAtMs: Date.now(),
        updatedAtMs: Date.now(),
      };
      setServiceCaptains((prev) => [created, ...prev.filter((item) => item.uid !== created.uid)]);
      clearCachePrefix(CACHE_PREFIX.captains);
      markUserRegistered('captain');
      playSoundEffect('success');
      showToast(
        lang === 'te'
          ? `సర్వీస్ కెప్టెన్ (${created.name}) రిజిస్ట్రేషన్ నమోదైంది!`
          : `Service Captain (${created.name}) registration submitted!`
      );
      return {ok: true, captain: created};
    } catch (err) {
      console.error('Service Captain registration Firestore error:', err);
      const msg = err instanceof Error ? err.message : t.partnerAcceptGenericErrorToast;
      return {ok: false, error: msg};
    } finally {
      setIsSubmittingPartner(false);
    }
  };

  const handleLoginServiceCaptain = async (payload: {
    phone: string;
    vehicleNo: string;
  }): Promise<{ok: boolean; partner?: PartnerProfile; error?: string}> => {
    setIsSubmittingPartner(true);
    try {
      const cleanPhone = payload.phone.replace(/\D/g, '').slice(-10);
      const cleanVehicle = payload.vehicleNo.trim().toUpperCase().replace(/[\s-]+/g, '');
      if (cleanPhone.length !== 10 || !cleanVehicle) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'సరైన 10 అంకెల మొబైల్ నంబర్ మరియు వాహన / ఐడి నంబర్ నమోదు చేయండి.'
              : 'Please enter valid mobile number and Vehicle / ID number.',
        };
      }

      const normPhone10 = (val?: unknown) =>
        String(val ?? '')
          .replace(/\D/g, '')
          .slice(-10);

      const matchesCaptain = (c: ServiceCaptain) =>
        [c.phone, c.mobile, c.whatsappNumber].some((v) => normPhone10(v) === cleanPhone) &&
        c.vehicleNo.trim().toUpperCase().replace(/[\s-]+/g, '') === cleanVehicle;

      let matched = serviceCaptains.find(matchesCaptain);
      if (!matched) {
        const snap = await getDocs(
          query(
            collection(db, SERVICE_CAPTAINS_COLLECTION),
            where('status', 'in', VALID_PARTNER_STATUSES),
            limit(FIRESTORE_PAGE_LIMIT)
          )
        );
        const list = snap.docs
          .map((d) => mapServiceCaptainDoc(d))
          .filter((c): c is ServiceCaptain => Boolean(c));
        matched = list.find(matchesCaptain);
      }

      if (!matched) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'రికార్డు దొరకలేదు. ముందుగా సర్వీస్ కెప్టెన్ రిజిస్ట్రేషన్ చేయండి.'
              : 'Record not found. Please complete Service Captain registration first.',
        };
      }

      const capStatusLower = String(matched.status ?? '').trim().toLowerCase();
      const capApprovalLower = String(matched.approvalStatus ?? '').trim().toLowerCase();
      const capIsApproved =
        capStatusLower === 'approved' ||
        capStatusLower === 'active' ||
        capApprovalLower === 'approved' ||
        matched.isApproved === true ||
        matched.approved === true ||
        matched.verified === true;

      if (!capIsApproved) {
        return {
          ok: false,
          error:
            capStatusLower === 'rejected' || capApprovalLower === 'rejected'
              ? lang === 'te'
                ? `మీ సర్వీస్ కెప్టెన్ రిజిస్ట్రేషన్ తిరస్కరించబడింది. సహాయం కోసం ${CARE_PHONE} కి కాల్ చేయండి.`
                : `Your Service Captain registration was rejected. Call ${CARE_PHONE} for support.`
              : lang === 'te'
                ? `మీ సర్వీస్ కెప్టెన్ అకౌంట్ ఇంకా అప్రూవల్ పెండింగ్‌లో ఉంది (${CARE_PHONE}).`
                : `Your Service Captain account is still pending Care approval (${CARE_PHONE}).`,
        };
      }

      const sessionObj = serviceCaptainToPartnerProfile(matched, true);
      if (matched.docId) {
        void updateDoc(doc(db, SERVICE_CAPTAINS_COLLECTION, matched.docId), {
          isOnline: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      setPartnerSession(sessionObj);
      if (view === 'tech-register') setView('partner');
      try {
        localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(sessionObj));
        if (sessionObj.docId) localStorage.setItem(STORAGE_KEYS.partnerDocId, sessionObj.docId);
      } catch {
        // Ignore storage errors
      }
      markUserRegistered('captain');
      void requestAlertPermissions();
      void enableDriverScreenKeepAwake();
      playSoundEffect('login');
      const resolvedCaptain = getCaptainDisplayLabels(matched.serviceType);
      showToast(
        lang === 'te'
          ? `స్వాగతం ${sessionObj.name}! (${resolvedCaptain.labelTe})`
          : `Welcome ${sessionObj.name}! (${resolvedCaptain.labelEn})`
      );
      return {ok: true, partner: sessionObj};
    } catch (err) {
      console.error('Service Captain login Firestore error:', err);
      const msg = err instanceof Error ? err.message : t.partnerAcceptGenericErrorToast;
      return {ok: false, error: msg};
    } finally {
      setIsSubmittingPartner(false);
    }
  };

  const handleLoginPartner = async (
    identifier: string,
    password: string,
    loginRole?: 'delivery' | 'technician'
  ): Promise<{ok: boolean; partner?: PartnerProfile; error?: string}> => {
    setIsSubmittingPartner(true);
    try {
      const raw = identifier.trim();
      const digits = raw.replace(/\D/g, '').slice(-10);
      const upperId = raw.toUpperCase();

      if (digits === DEV_BYPASS_PHONE) {
        const isTechLogin = loginRole === 'technician';
        const devSession: PartnerProfile = isTechLogin
          ? {
              uid: DEV_TECH_UID,
              partnerId: 'TECH-DEV',
              role: 'technician',
              name: 'Developer Technician Admin',
              phone: DEV_BYPASS_PHONE,
              area: 'Hyderabad',
              bikeNumber: 'N/A',
              specialty: 'All Home Services (Developer)',
              specialtyTe: 'అన్ని హోమ్ సర్వీసులు (డెవలపర్)',
              houseAddress: 'Hyderabad Admin Hub',
              passwordHash: '',
              status: 'approved',
              isOnline: true,
              createdAtMs: Date.now(),
              updatedAtMs: Date.now(),
            }
          : {
              uid: DEV_DELIVERY_UID,
              partnerId: 'SSP-DEV',
              role: 'partner',
              name: 'Developer Delivery Admin',
              phone: DEV_BYPASS_PHONE,
              area: 'Hyderabad',
              bikeNumber: 'DEV-0001',
              houseAddress: 'Hyderabad Admin Hub',
              passwordHash: '',
              status: 'approved',
              isOnline: true,
              createdAtMs: Date.now(),
              updatedAtMs: Date.now(),
            };
        setPartnerSession(devSession);
        if (view === 'tech-register') setView('partner');
        try {
          localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(devSession));
          localStorage.removeItem(STORAGE_KEYS.partnerDocId);
        } catch {
          // Ignore storage errors
        }
        void requestAlertPermissions();
        void enableDriverScreenKeepAwake();
        playSoundEffect('login');
        showToast(
          isTechLogin
            ? lang === 'te'
              ? 'డెవలపర్ టెక్నీషియన్ పోర్టల్ యాక్సెస్ ఓపెన్ అయింది!'
              : 'Developer Technician Portal access enabled!'
            : lang === 'te'
              ? 'డెవలపర్ డెలివరీ పోర్టల్ యాక్సెస్ ఓపెన్ అయింది!'
              : 'Developer Delivery Portal access enabled!'
        );
        return {ok: true, partner: devSession};
      }

      if (digits === PARTNER_TEST_PHONE) {
        if (password.trim() !== PARTNER_TEST_PASSWORD) {
          return {ok: false, error: t.partnerInvalidCredentialsError};
        }
        const testSession: PartnerProfile = {
          uid: PARTNER_TEST_UID,
          partnerId: PARTNER_TEST_ID,
          role: 'partner',
          isDualRoleTest: true,
          name: 'MitroSpot Test Partner',
          phone: PARTNER_TEST_PHONE,
          area: 'Vanasthalipuram',
          bikeNumber: 'TS09TEST9059',
          specialty: 'All Services & Delivery (Dual Role Test)',
          specialtyTe: 'అన్ని సర్వీసులు & డెలివరీ (డ్యూయల్ రోల్ టెస్ట్)',
          houseAddress: 'Hyderabad Testing Hub',
          passwordHash: '',
          status: 'approved',
          isApproved: true,
          isOnline: true,
          createdAtMs: Date.now(),
          updatedAtMs: Date.now(),
        };
        setTestPortalRole(loginRole === 'technician' ? 'technician' : 'all');
        setPartnerSession(testSession);
        if (view === 'tech-register') setView('partner');
        try {
          localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(testSession));
          localStorage.removeItem(STORAGE_KEYS.partnerDocId);
        } catch {
          // Ignore storage errors
        }
        void requestAlertPermissions();
        void enableDriverScreenKeepAwake();
        playSoundEffect('login');
        return {ok: true, partner: testSession};
      }

      if (digits.length !== 10) {
        return {
          ok: false,
          error:
            lang === 'te'
              ? 'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.'
              : 'Please enter a valid 10-digit mobile number.',
        };
      }

      const normPhone10 = (val?: unknown) =>
        String(val ?? '')
          .replace(/\D/g, '')
          .slice(-10);

      // Partner ID lookup తొలగించి కేవలం phone / mobile / whatsappNumber చివరి 10 అంకెలతో match
      const matchEntry = (p: PartnerProfile) =>
        [p.phone, p.mobile, p.whatsappNumber].some((v) => normPhone10(v) === digits);

      let matched: PartnerProfile | undefined =
        loginRole === 'technician'
          ? technicians.find(matchEntry) ?? partners.find(matchEntry)
          : partners.find(matchEntry) ?? technicians.find(matchEntry);

      if (!matched) {
        const [snapPartners, snapTechs] = await Promise.all([
          getDocs(
            query(
              collection(db, SSPART_PARTNERS_COLLECTION),
              where('status', 'in', VALID_PARTNER_STATUSES),
              limit(FIRESTORE_PAGE_LIMIT)
            )
          ),
          getDocs(
            query(
              collection(db, SSPART_TECHNICIANS_COLLECTION),
              where('status', 'in', VALID_PARTNER_STATUSES),
              limit(FIRESTORE_PAGE_LIMIT)
            )
          ),
        ]);
        const partnerAccounts = snapPartners.docs
          .map((d) => mapPartnerDoc(d, 'partner'))
          .filter((p): p is PartnerProfile => Boolean(p));
        const techAccounts = snapTechs.docs
          .map((d) => mapPartnerDoc(d, 'technician'))
          .filter((p): p is PartnerProfile => Boolean(p));
        const allAccounts =
          loginRole === 'technician'
            ? [...techAccounts, ...partnerAccounts]
            : [...partnerAccounts, ...techAccounts];
        matched = allAccounts.find(matchEntry);
      }

      if (!matched) {
        return {ok: false, error: t.partnerNotFoundError};
      }

      const cleanPwd = password.trim();
      const hasStoredPassword = Boolean(
        matched.passwordHash && matched.passwordHash.trim().length > 0
      );
      if (hasStoredPassword) {
        if (!cleanPwd) {
          return {ok: false, error: t.partnerInvalidCredentialsError};
        }
        const okPwd = await verifyPartnerPassword(cleanPwd, matched.passwordHash);
        if (!okPwd) {
          return {ok: false, error: t.partnerInvalidCredentialsError};
        }
      }

      // Unified Approval Check (ఏ ఒక్క ఫ్లాగ్ ఉన్నా Approved గానే పరిగణించు)
      const matchedStatusLower = String(matched.status ?? '').trim().toLowerCase();
      const matchedApprovalLower = String(matched.approvalStatus ?? '').trim().toLowerCase();
      const isApprovedUnified =
        matchedStatusLower === 'approved' ||
        matchedStatusLower === 'active' ||
        matchedApprovalLower === 'approved' ||
        matched.isApproved === true ||
        matched.approved === true ||
        matched.verified === true;

      if (!isApprovedUnified) {
        if (matchedStatusLower === 'rejected' || matchedApprovalLower === 'rejected') {
          const reason =
            matched.rejectionReason?.trim() ||
            (lang === 'te' ? 'డాక్యుమెంట్లు స్పష్టంగా లేవు.' : 'Documents unclear.');
          return {
            ok: false,
            error:
              lang === 'te'
                ? `మీ అప్లికేషన్ రిజెక్ట్ చేయబడింది. కారణం: ${reason}`
                : `Your application was rejected. Reason: ${reason}`,
          };
        }
        return {
          ok: false,
          error: 'మీ అకౌంట్ అడ్మిన్ అప్రూవల్ కోసం వేచి ఉంది (WhatsApp: 9491954341)',
        };
      }

      const targetCollection =
        matched.role === 'technician' || matched.partnerId.toUpperCase().startsWith('TECH-')
          ? SSPART_TECHNICIANS_COLLECTION
          : SSPART_PARTNERS_COLLECTION;

      const isTechAccount =
        matched.role === 'technician' || matched.partnerId.toUpperCase().startsWith('TECH-');
      const dutyAccess = getCaptainDutyAccess({
        phone: matched.phone,
        approvalStatus: matched.status,
        isApproved: true,
        subscriptionActive: matched.subscriptionActive,
        subscriptionExpiresAt: matched.subscriptionExpiresAt,
        rechargeExpiry: matched.rechargeExpiry,
        rechargeStatus: matched.rechargeStatus,
      });
      const canEnterOnline = isTechAccount || dutyAccess.canGoOnline;
      const sessionObj: PartnerProfile = {
        ...matched,
        isApproved: true,
        isOnline: canEnterOnline,
      };

      if (matched.docId && canEnterOnline) {
        void updateDoc(doc(db, targetCollection, matched.docId), {
          isOnline: true,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      } else if (matched.docId && !canEnterOnline && matched.role !== 'technician') {
        void updateDoc(doc(db, targetCollection, matched.docId), {
          isOnline: false,
          subscriptionActive: false,
          rechargeStatus: dutyAccess.isExpired ? 'expired' : 'pending_recharge',
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }

      setPartnerSession(sessionObj);
      if (view === 'tech-register') setView('partner');
      try {
        localStorage.setItem(
          STORAGE_KEYS.partnerSession,
          JSON.stringify(stripDataUrlDocs(sessionObj))
        );
        if (sessionObj.docId) localStorage.setItem(STORAGE_KEYS.partnerDocId, sessionObj.docId);
      } catch {
        // Ignore storage errors
      }
      markUserRegistered(
        matched.role === 'technician' || matched.partnerId.toUpperCase().startsWith('TECH-')
          ? 'technician'
          : 'partner'
      );
      if (canEnterOnline) {
        void requestAlertPermissions();
        void enableDriverScreenKeepAwake();
        approvedOnlineToastKeyRef.current = `${sessionObj.uid}:approved_online`;
        showToast('మీరు ఇప్పుడు ఆన్‌లైన్‌లో ఉన్నారు — బుకింగ్స్ తీసుకోవడానికి సిద్ధం');
      } else {
        showToast(dutyAccess.messageTe || '₹399 మంత్లీ రీఛార్జ్ అవసరం — రీఛార్జ్ చేసిన తర్వాతే ఆన్‌లైన్‌లోకి రాగలరు');
      }
      playSoundEffect('login');
      return {ok: true, partner: sessionObj};
    } catch (err) {
      console.error('Partner login Firestore error:', err);
      const msg = err instanceof Error ? err.message : t.partnerAcceptGenericErrorToast;
      return {ok: false, error: msg};
    } finally {
      setIsSubmittingPartner(false);
    }
  };

  const handleResetPartnerPassword = async (payload: {
    phone: string;
    verificationCode: string;
    newPassword: string;
  }): Promise<{ok: boolean; error?: string}> => {
    setIsSubmittingPartner(true);
    try {
      const cleanPhone = payload.phone.replace(/\D/g, '').slice(-10);
      const cleanCode = payload.verificationCode.trim().toUpperCase().replace(/[\s-]+/g, '');
      const rawCodeUpper = payload.verificationCode.trim().toUpperCase();

      if (cleanPhone.length !== 10 || !cleanCode) {
        return {ok: false, error: t.partnerResetVerifyError};
      }

      const [snapPartners, snapTechs] = await Promise.all([
        getDocs(
          query(
            collection(db, SSPART_PARTNERS_COLLECTION),
            where('status', 'in', VALID_PARTNER_STATUSES),
            limit(FIRESTORE_PAGE_LIMIT)
          )
        ),
        getDocs(
          query(
            collection(db, SSPART_TECHNICIANS_COLLECTION),
            where('status', 'in', VALID_PARTNER_STATUSES),
            limit(FIRESTORE_PAGE_LIMIT)
          )
        ),
      ]);

      const candidates: Array<{col: string; item: PartnerProfile}> = [
        ...snapPartners.docs
          .map((d) => mapPartnerDoc(d, 'partner'))
          .filter((p): p is PartnerProfile => Boolean(p))
          .map((item) => ({col: SSPART_PARTNERS_COLLECTION, item})),
        ...snapTechs.docs
          .map((d) => mapPartnerDoc(d, 'technician'))
          .filter((p): p is PartnerProfile => Boolean(p))
          .map((item) => ({col: SSPART_TECHNICIANS_COLLECTION, item})),
      ];

      const matched = candidates.find(({item}) => {
        if (item.phone !== cleanPhone) return false;
        const normalizedId = item.partnerId.trim().toUpperCase().replace(/[\s-]+/g, '');
        const normalizedBike = (item.bikeNumber || '').trim().toUpperCase().replace(/[\s-]+/g, '');
        return (
          item.partnerId.trim().toUpperCase() === rawCodeUpper ||
          normalizedId === cleanCode ||
          (normalizedBike !== '' && normalizedBike !== 'N/A' && normalizedBike !== 'NA' && normalizedBike === cleanCode)
        );
      });

      if (!matched || !matched.item.docId) {
        return {ok: false, error: t.partnerResetVerifyError};
      }

      const newHash = await hashPartnerPassword(payload.newPassword);
      await updateDoc(doc(db, matched.col, matched.item.docId), {
        passwordHash: newHash,
        updatedAt: serverTimestamp(),
      });

      if (matched.col === SSPART_PARTNERS_COLLECTION) {
        setPartners((prev) =>
          prev.map((p) => (p.docId === matched.item.docId ? {...p, passwordHash: newHash} : p))
        );
      } else {
        setTechnicians((prev) =>
          prev.map((tech) => (tech.docId === matched.item.docId ? {...tech, passwordHash: newHash} : tech))
        );
      }

      showToast(t.partnerResetSuccessToast);
      return {ok: true};
    } catch (err) {
      console.error('Partner password reset Firestore error:', err);
      const msg = err instanceof Error ? err.message : t.partnerAcceptGenericErrorToast;
      return {ok: false, error: msg};
    } finally {
      setIsSubmittingPartner(false);
    }
  };

  const handleToggleDutyStatus = async (isOnline: boolean) => {
    if (!partnerSession || partnerSession.status !== 'approved') return;
    const isTechSession =
      partnerSession.role === 'technician' ||
      partnerSession.partnerId.toUpperCase().startsWith('TECH-');
    if (isOnline && !isTechSession) {
      const access = getCaptainDutyAccess({
        phone: partnerSession.phone,
        approvalStatus: partnerSession.status,
        isApproved: partnerSession.isApproved,
        subscriptionActive: partnerSession.subscriptionActive,
        subscriptionExpiresAt: partnerSession.subscriptionExpiresAt,
        rechargeExpiry: partnerSession.rechargeExpiry,
        rechargeStatus: partnerSession.rechargeStatus,
      });
      if (!access.canGoOnline) {
        showToast(access.messageTe || '₹399 మంత్లీ రీఛార్జ్ అవసరం — రీఛార్జ్ చేసిన తర్వాతే ఆన్‌లైన్‌లోకి రాగలరు');
        return;
      }
    }
    unlockAudioContext();
    playDutySound(isOnline ? 'ON' : 'OFF');
    if (!isOnline) {
      stopPartnerRingtone();
    }
    const updated: PartnerProfile = {...partnerSession, isOnline, updatedAtMs: Date.now()};
    setPartnerSession(updated);
    try {
      localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(stripDataUrlDocs(updated)));
    } catch {
      // Ignore storage errors
    }

    const isCaptain =
      partnerSession.uid.startsWith('cap_') ||
      partnerSession.partnerId.toUpperCase().startsWith('CAP-');
    const isTech =
      partnerSession.role === 'technician' ||
      partnerSession.partnerId.toUpperCase().startsWith('TECH-');
    const targetCollection = isCaptain
      ? SERVICE_CAPTAINS_COLLECTION
      : isTech
        ? SSPART_TECHNICIANS_COLLECTION
        : SSPART_PARTNERS_COLLECTION;

    if (partnerSession.docId) {
      try {
        await updateDoc(doc(db, targetCollection, partnerSession.docId), {
          isOnline,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Duty status Firestore update error:', err);
      }
    }
    if (isOnline) {
      void requestAlertPermissions();
      void enableDriverScreenKeepAwake();
    } else {
      void disableDriverScreenLockOnLogout();
    }
    showToast(isOnline ? t.partnerDutyOnToast : t.partnerDutyOffToast);
  };

  const handlePartnerLogout = () => {
    void disableDriverScreenLockOnLogout();
    if (partnerSession?.docId && partnerSession.status === 'approved') {
      const isCaptain =
        partnerSession.uid.startsWith('cap_') ||
        partnerSession.partnerId.toUpperCase().startsWith('CAP-');
      const targetCollection = isCaptain
        ? SERVICE_CAPTAINS_COLLECTION
        : partnerSession.role === 'technician' ||
            partnerSession.partnerId.toUpperCase().startsWith('TECH-')
          ? SSPART_TECHNICIANS_COLLECTION
          : SSPART_PARTNERS_COLLECTION;
      void updateDoc(doc(db, targetCollection, partnerSession.docId), {
        isOnline: false,
        updatedAt: serverTimestamp(),
      }).catch(() => {});
    }
    setPartnerSession(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.partnerSession);
      localStorage.removeItem(STORAGE_KEYS.partnerDocId);
    } catch {
      // Ignore storage errors
    }
    playSoundEffect('logout');
  };

  const handleAcceptDispatch = async (dispatch: CourierDispatch): Promise<boolean> => {
    if (
      !isDeliveryPortal ||
      !partnerSession ||
      partnerSession.status !== 'approved' ||
      !dispatch ||
      typeof dispatch !== 'object'
    ) {
      return false;
    }
    const dispatchKey = dispatch?.docId || dispatch?.bookingId || '';
    setClaimingDispatchId(dispatchKey);
    try {
      const isDualTest = Boolean(
        partnerSession.isDualRoleTest || partnerSession.uid === PARTNER_TEST_UID
      );
      const effectivePartnerId = isDualTest
        ? dispatch.bookingType === 'service'
          ? PARTNER_TEST_TECH_ID
          : PARTNER_TEST_ID
        : partnerSession.partnerId;
      const effectiveBikeNumber =
        isDualTest && dispatch.bookingType === 'service' ? 'N/A' : partnerSession.bikeNumber;

      const riderName = partnerSession.name || 'MitroSpot Rider';
      const riderPhone = partnerSession.phone || '';
      const riderBike = effectiveBikeNumber || 'N/A';

      const riderSelfieRaw = (
        partnerSession.selfieUrl ||
        partnerSession.selfiePhotoDoc ||
        ''
      ).trim();
      const riderSelfie =
        riderSelfieRaw.length > 0 && riderSelfieRaw.length <= 20000 ? riderSelfieRaw : '';

      const riderFields = {
        status: 'accepted',
        acceptedByUid: partnerSession.uid,
        acceptedByPartnerId: effectivePartnerId,
        acceptedByName: riderName,
        acceptedByPhone: riderPhone,
        acceptedByBikeNumber: riderBike,
        ...(riderSelfie ? {acceptedBySelfieUrl: riderSelfie} : {}),
        partnerId: effectivePartnerId,
        partnerName: riderName,
        partnerPhone: riderPhone,
        bikeNumber: riderBike,
        acceptedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await commitLifecycleUpdate(
        dispatch?.bookingId || dispatch?.docId || '',
        dispatch?.docId,
        dispatch?.orderNumber,
        riderFields
      );
      playSoundEffect('success');
      showToast(t.partnerAcceptedToast);
      return true;
    } catch (err) {
      console.error('Partner accept order Firestore error:', err);
      const rawMsg = err instanceof Error ? err.message : '';
      const msg = rawMsg.toLowerCase();
      if (rawMsg === 'ORDER_ALREADY_CLAIMED') {
        showToast(t.partnerOrderAlreadyClaimedToast);
      } else if (msg.includes('permission')) {
        showToast(t.partnerAcceptPermissionErrorToast);
      } else if (msg.includes('network') || msg.includes('offline')) {
        showToast(t.partnerAcceptNetworkErrorToast);
      } else {
        showToast(t.partnerAcceptGenericErrorToast);
      }
      return false;
    } finally {
      setClaimingDispatchId(null);
    }
  };

  const handlePickupDispatch = async (dispatch: CourierDispatch) => {
    if (
      !isDeliveryPortal ||
      !partnerSession ||
      partnerSession.status !== 'approved' ||
      !dispatch ||
      typeof dispatch !== 'object'
    ) {
      return;
    }
    setClaimingDispatchId(dispatch?.bookingId || dispatch?.docId || null);
    try {
      const pickupFields = {
        status: 'picked_up',
        pickedUpAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await commitLifecycleUpdate(
        dispatch?.bookingId || dispatch?.docId || '',
        dispatch?.docId,
        dispatch?.orderNumber,
        pickupFields
      );
      playSoundEffect('notify');
      showToast(t.partnerPickedUpToast);
    } catch (err) {
      console.error('Partner pickup dispatch Firestore error:', err);
      showToast(t.partnerAcceptGenericErrorToast);
    } finally {
      setClaimingDispatchId(null);
    }
  };

  const handleOutForDeliveryDispatch = async (dispatch: CourierDispatch) => {
    if (
      !isDeliveryPortal ||
      !partnerSession ||
      partnerSession.status !== 'approved' ||
      !dispatch ||
      typeof dispatch !== 'object'
    ) {
      return;
    }
    setClaimingDispatchId(dispatch?.bookingId || dispatch?.docId || null);
    try {
      const outFields = {
        status: 'out_for_delivery',
        outForDeliveryAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await commitLifecycleUpdate(
        dispatch?.bookingId || dispatch?.docId || '',
        dispatch?.docId,
        dispatch?.orderNumber,
        outFields
      );
      playSoundEffect('notify');
      showToast(t.partnerOutForDeliveryToast);
    } catch (err) {
      console.error('Partner out for delivery dispatch Firestore error:', err);
      showToast(t.partnerAcceptGenericErrorToast);
    } finally {
      setClaimingDispatchId(null);
    }
  };

  const handleCompleteDispatch = async (dispatch: CourierDispatch) => {
    if (
      !isDeliveryPortal ||
      !partnerSession ||
      partnerSession.status !== 'approved' ||
      !dispatch ||
      typeof dispatch !== 'object'
    ) {
      return;
    }
    const dispatchBookingKey = dispatch?.bookingId || dispatch?.docId || '';
    setClaimingDispatchId(dispatchBookingKey || null);
    try {
      const doneStatus = dispatch.bookingType === 'service' ? 'completed' : 'delivered';
      const doneFields = {
        status: doneStatus,
        deliveredAt: serverTimestamp(),
        completedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await commitLifecycleUpdate(
        dispatchBookingKey,
        dispatch?.docId,
        dispatch?.orderNumber,
        doneFields
      );
      if (dispatchBookingKey && !completedTripSoundRef.current.has(dispatchBookingKey)) {
        completedTripSoundRef.current.add(dispatchBookingKey);
        playTripSound('COMPLETE');
      } else if (!dispatchBookingKey) {
        playTripSound('COMPLETE');
      }
      showToast(
        dispatch.bookingType === 'service'
          ? lang === 'te'
            ? 'సర్వీస్ పూర్తయినట్లు అప్‌డేట్ చేయబడింది!'
            : 'Service marked as completed!'
          : t.partnerCompletedToast
      );
    } catch (err) {
      console.error('Partner complete dispatch Firestore error:', err);
      showToast(t.partnerAcceptGenericErrorToast);
    } finally {
      setClaimingDispatchId(null);
    }
  };

  const handleCancelDispatch = async (
    dispatch: CourierDispatch,
    cancelMeta: {cancelledBy: 'customer' | 'rider'; reason: string}
  ) => {
    if (
      !isDeliveryPortal ||
      !partnerSession ||
      partnerSession.status !== 'approved' ||
      !dispatch ||
      typeof dispatch !== 'object'
    ) {
      return;
    }
    const dispatchBookingKey = dispatch?.bookingId || dispatch?.docId || '';
    setClaimingDispatchId(dispatchBookingKey || null);
    try {
      const cleanReason = cancelMeta.reason.trim().slice(0, 400);
      const cancelFields = {
        status: 'cancelled',
        cancelledBy: cancelMeta.cancelledBy,
        cancellationReason: cleanReason,
        cancelledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await commitLifecycleUpdate(
        dispatchBookingKey,
        dispatch?.docId,
        dispatch?.orderNumber,
        cancelFields
      );
      playSoundEffect('notify');
      showToast(
        lang === 'te'
          ? 'రైడ్ క్యాన్సల్ చేయబడింది. కారణం నమోదు చేయబడింది.'
          : 'Ride cancelled. Cancellation reason recorded.'
      );
    } catch (err) {
      console.error('Partner cancel dispatch Firestore error:', err);
      showToast(t.partnerAcceptGenericErrorToast);
    } finally {
      setClaimingDispatchId(null);
    }
  };

  const handleCareLogin = (email: string): boolean => {
    const currentUser = auth.currentUser;
    if (!isVerifiedAdminFirebaseUser(currentUser)) {
      return false;
    }
    setIsAdminFirebaseVerified(true);
    setAdminGoogleEmail(currentUser?.email ?? email.trim());
    setIsCareAuthenticated(true);
    playSoundEffect('login');
    showToast(t.careLoginSuccessToast);
    return true;
  };

  const handleCareLogout = () => {
    setIsCareAuthenticated(false);
    setIsAdminFirebaseVerified(false);
    setAdminGoogleEmail(null);
    setCustomers([]);
    setCustomersTotalCount(null);
    setCustomersError(null);
    setDrivers([]);
    setDriversError(null);
    stopIncomingRingtone();
    setIsRinging(false);
    void signOutAdminGoogle().catch(() => {});
    try {
      localStorage.removeItem(STORAGE_KEYS.careAuth);
    } catch {
      // Ignore storage errors
    }
    playSoundEffect('logout');
  };

  const findDriverOrPartner = (uid: string) => {
    const match = (p: PartnerProfile) =>
      Boolean(p && typeof p === 'object') &&
      (p.uid === uid || p.docId === uid || p.driverDocId === uid || p.driverId === uid);
    return {
      driverTarget: drivers.find(match),
      partnerTarget: partners.find(match),
    };
  };

  const handleUpdatePartnerStatus = async (
    uid: string,
    status: 'pending' | 'approved' | 'rejected',
    rejectionReason?: string
  ) => {
    const cleanReason =
      status === 'rejected'
        ? (rejectionReason?.trim() || 'Documents unclear').slice(0, 400)
        : '';
    const titleStatus: 'Pending' | 'Approved' | 'Rejected' =
      status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'Pending';
    const {driverTarget, partnerTarget} = findDriverOrPartner(uid);
    const partnerDocId = partnerTarget?.docId || driverTarget?.docId;
    const driverDocId = driverTarget?.driverDocId || partnerTarget?.driverDocId;

    const prevStatusNormalized = normalizeDriverStatusKey(
      driverTarget?.status ?? partnerTarget?.status ?? 'pending'
    );
    const wasOnline = Boolean(partnerTarget?.isOnline ?? driverTarget?.isOnline);
    const existingAccess = getCaptainDutyAccess({
      phone: partnerTarget?.phone ?? driverTarget?.phone,
      approvalStatus: 'approved',
      isApproved: true,
      subscriptionActive: partnerTarget?.subscriptionActive ?? driverTarget?.subscriptionActive,
      subscriptionExpiresAt:
        partnerTarget?.subscriptionExpiresAt ?? driverTarget?.subscriptionExpiresAt,
      rechargeExpiry: partnerTarget?.rechargeExpiry ?? driverTarget?.rechargeExpiry,
      rechargeStatus: partnerTarget?.rechargeStatus ?? driverTarget?.rechargeStatus,
    });
    const hasExistingActiveRecharge =
      existingAccess.reason === 'ACTIVE' || existingAccess.reason === 'DEV_TEST_BYPASS';
    // Unified approval activates driver flags and booking eligibility immediately
    const willBeOnline = status === 'approved' ? true : false;
    const isApprovedNext = status === 'approved';
    const nextRechargeStatus =
      status === 'approved'
        ? hasExistingActiveRecharge
          ? 'active'
          : 'pending_recharge'
        : undefined;
    const nextSubActive =
      status === 'approved'
        ? hasExistingActiveRecharge
          ? true
          : false
        : undefined;
    const summaryRef = doc(db, ADMIN_STATS_COLLECTION, DRIVERS_SUMMARY_DOC_ID);
    let updatedSummary: DriversSummaryCounts | null = null;

    try {
      await runTransaction(db, async (tx) => {
        const summarySnap = await tx.get(summaryRef);
        const driverRef = driverDocId ? doc(db, DRIVERS_COLLECTION, driverDocId) : null;
        const partnerRef = partnerDocId ? doc(db, SSPART_PARTNERS_COLLECTION, partnerDocId) : null;

        let txPrevStatus = prevStatusNormalized;
        let txWasOnline = wasOnline;
        if (driverRef) {
          const dSnap = await tx.get(driverRef);
          if (dSnap.exists()) {
            txPrevStatus = normalizeDriverStatusKey(String(dSnap.data().status ?? 'pending'));
          }
        }
        if (partnerRef) {
          const pSnap = await tx.get(partnerRef);
          if (pSnap.exists()) {
            txWasOnline = Boolean(pSnap.data().isOnline);
            if (!driverRef) {
              txPrevStatus = normalizeDriverStatusKey(String(pSnap.data().status ?? 'pending'));
            }
          }
        }

        const approvalPhone10 = normalizePhone10(partnerTarget?.phone ?? driverTarget?.phone ?? '');
        if (driverRef) {
          tx.update(driverRef, {
            status: status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : titleStatus,
            approvalStatus: status,
            isApproved: isApprovedNext,
            approved: isApprovedNext,
            verified: isApprovedNext,
            deleted: false,
            isOnline: willBeOnline,
            dutyStatus: willBeOnline ? 'ONLINE' : 'OFFLINE',
            canReceiveBookings: isApprovedNext,
            bookingEligible: isApprovedNext,
            ...(approvalPhone10.length === 10 ? {phone10: approvalPhone10} : {}),
            ...(status === 'approved'
              ? {
                  approvedAt: serverTimestamp(),
                  subscriptionActive: Boolean(nextSubActive),
                  rechargeStatus: nextRechargeStatus ?? 'pending_recharge',
                }
              : {}),
            updatedAt: serverTimestamp(),
          });
        }
        if (partnerRef) {
          tx.update(partnerRef, {
            status,
            approvalStatus: status,
            isApproved: isApprovedNext,
            approved: isApprovedNext,
            verified: isApprovedNext,
            deleted: false,
            isOnline: willBeOnline,
            dutyStatus: willBeOnline ? 'ONLINE' : 'OFFLINE',
            canReceiveBookings: isApprovedNext,
            bookingEligible: isApprovedNext,
            ...(approvalPhone10.length === 10 ? {phone10: approvalPhone10} : {}),
            ...(status === 'approved'
              ? {
                  approvedAt: serverTimestamp(),
                  subscriptionActive: Boolean(nextSubActive),
                  rechargeStatus: nextRechargeStatus ?? 'pending_recharge',
                }
              : {}),
            rejectionReason: cleanReason,
            updatedAt: serverTimestamp(),
          });
        }

        const baseSummary: DriversSummaryCounts = summarySnap.exists()
          ? {
              totalRegistered: Math.max(0, Number(summarySnap.data().totalRegistered) || 0),
              pendingApproval: Math.max(0, Number(summarySnap.data().pendingApproval) || 0),
              approved: Math.max(0, Number(summarySnap.data().approved) || 0),
              rejected: Math.max(0, Number(summarySnap.data().rejected) || 0),
              onlineDuty: Math.max(0, Number(summarySnap.data().onlineDuty) || 0),
            }
          : driversSummary ?? {
              totalRegistered: Math.max(drivers.length, partners.length),
              pendingApproval: partners.filter((p) => p.status === 'pending').length,
              approved: partners.filter((p) => p.status === 'approved').length,
              rejected: partners.filter((p) => p.status === 'rejected').length,
              onlineDuty: partners.filter(
                (p) => p.status === 'approved' && p.isOnline && getCaptainDutyAccess(p).canGoOnline
              ).length,
            };

        updatedSummary = computeNextDriversSummary(
          baseSummary,
          txPrevStatus,
          status,
          txWasOnline,
          willBeOnline
        );

        tx.set(summaryRef, {
          totalRegistered: updatedSummary.totalRegistered,
          pendingApproval: updatedSummary.pendingApproval,
          approved: updatedSummary.approved,
          rejected: updatedSummary.rejected,
          onlineDuty: updatedSummary.onlineDuty,
          updatedAt: serverTimestamp(),
        });
      });

      if (status === 'approved') {
        const targetIdForMirror = driverDocId || partnerDocId || uid;
        void approveDriverAndActivateBooking(db, targetIdForMirror, {
          name: partnerTarget?.name ?? driverTarget?.name ?? '',
          phone: partnerTarget?.phone ?? driverTarget?.phone ?? '',
          selfieUrl: partnerTarget?.selfieUrl ?? driverTarget?.selfieUrl ?? '',
          vehiclePhotoUrl:
            partnerTarget?.vehiclePhotoDoc ?? driverTarget?.vehiclePhotoDoc ?? '',
          partnerDocId: partnerDocId || null,
        });
      }

      setIsQuotaExceeded(false);
    } catch (err) {
      if (isQuotaExceededError(err)) {
        setIsQuotaExceeded(true);
        showToast(
          lang === 'te'
            ? 'Firestore కోటా పూర్తయింది. Approve/Reject తాత్కాలికంగా నిలిపివేయబడింది.'
            : 'Firestore quota reached. Approve/Reject is temporarily paused.'
        );
        return;
      }
      console.error('Atomic driver status transaction error:', err);
      throw err;
    }

    // Clear cached lists + summary so subsequent tab reads stay consistent
    clearCachePrefix(CACHE_PREFIX.drivers);
    clearCachePrefix(CACHE_PREFIX.partners);
    clearCache(CACHE_KEYS.driversSummary());
    if (updatedSummary) {
      setDriversSummary(updatedSummary);
      writeCache(CACHE_KEYS.driversSummary(), updatedSummary);
    }

    const nowMs = Date.now();
    const patchDrivers = (prev: PartnerProfile[]) =>
      prev.map((d) =>
        d.driverDocId === driverDocId || d.uid === uid
          ? {
              ...d,
              status,
              isApproved: isApprovedNext,
              isOnline: willBeOnline,
              ...(status === 'approved'
                ? {
                    approvedAtMs: nowMs,
                    subscriptionActive: Boolean(nextSubActive),
                    rechargeStatus: nextRechargeStatus ?? 'pending_recharge',
                  }
                : {}),
              updatedAtMs: nowMs,
            }
          : d
      );
    const patchPartners = (prev: PartnerProfile[]) =>
      prev.map((p) =>
        p && typeof p === 'object' && (p?.uid === uid || p?.docId === partnerDocId)
          ? {
              ...p,
              status,
              isApproved: isApprovedNext,
              isOnline: willBeOnline,
              ...(status === 'approved'
                ? {
                    approvedAtMs: nowMs,
                    subscriptionActive: Boolean(nextSubActive),
                    rechargeStatus: nextRechargeStatus ?? 'pending_recharge',
                  }
                : {}),
              rejectionReason: cleanReason,
              updatedAtMs: nowMs,
            }
          : p
      );
    setDrivers(patchDrivers);
    setPartners(patchPartners);
    setPartnerSession((prev) => {
      if (!prev) return prev;
      if (prev.uid !== uid && prev.docId !== partnerDocId && prev.driverDocId !== driverDocId) {
        return prev;
      }
      const next: PartnerProfile = {
        ...prev,
        status,
        isApproved: isApprovedNext,
        isOnline: willBeOnline,
        ...(status === 'approved'
          ? {
              approvedAtMs: nowMs,
              subscriptionActive: Boolean(nextSubActive),
              rechargeStatus: nextRechargeStatus ?? 'pending_recharge',
            }
          : {}),
        rejectionReason: cleanReason,
        updatedAtMs: nowMs,
      };
      try {
        localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(stripDataUrlDocs(next)));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
    showToast(
      status === 'approved'
        ? hasExistingActiveRecharge
          ? 'డ్రైవర్ అప్రూవ్ అయ్యారు!'
          : 'డ్రైవర్ అప్రూవ్ అయ్యారు! ఆన్‌లైన్‌లోకి రావడానికి ₹399 రీఛార్జ్ పెండింగ్.'
        : t.partnerStatusUpdatedToast
    );
  };

  const handleRechargeActivated = useCallback(
    (expiresAt: number, utr: string) => {
      const nowMs = Date.now();
      setPartnerSession((prev) => {
        if (!prev) return prev;
        const next: PartnerProfile = {
          ...prev,
          subscriptionActive: true,
          rechargeStatus: 'active',
          rechargePlan: '399_monthly',
          planId: CAPTAIN_MONTHLY_PLAN.planId,
          upiTxnRef: utr,
          rechargePaidAtMs: nowMs,
          rechargeExpiry: expiresAt,
          subscriptionExpiresAt: expiresAt,
          isOnline: true,
          updatedAtMs: nowMs,
        };
        try {
          localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(stripDataUrlDocs(next)));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      void requestAlertPermissions();
      void enableDriverScreenKeepAwake();
      showToast('మీరు ఇప్పుడు ఆన్‌లైన్‌లో ఉన్నారు — బుకింగ్స్ తీసుకోవడానికి సిద్ధం');
    },
    [showToast]
  );

  const handleVerifyDriverRecharge = async (uid: string) => {
    const {driverTarget, partnerTarget} = findDriverOrPartner(uid);
    const partnerDocId = partnerTarget?.docId || driverTarget?.docId;
    const driverDocId = driverTarget?.driverDocId || partnerTarget?.driverDocId;
    const expiresAt = Date.now() + CAPTAIN_MONTHLY_PLAN.validityDays * 24 * 60 * 60 * 1000;
    const nowMs = Date.now();
    const rechargeFields = {
      subscriptionActive: true,
      rechargeStatus: 'active' as const,
      rechargePlan: '399_monthly' as const,
      planId: CAPTAIN_MONTHLY_PLAN.planId,
      subscriptionAmount: CAPTAIN_MONTHLY_PLAN.amountInr,
      upiId: CAPTAIN_MONTHLY_PLAN.upiId,
      upiTxnRef: 'ADMIN_VERIFIED',
      rechargePaidAt: serverTimestamp(),
      rechargeExpiry: expiresAt,
      subscriptionExpiresAt: expiresAt,
      isOnline: true,
      updatedAt: serverTimestamp(),
    };
    try {
      const writes: Promise<unknown>[] = [];
      if (partnerDocId) {
        writes.push(updateDoc(doc(db, SSPART_PARTNERS_COLLECTION, partnerDocId), rechargeFields));
      }
      if (driverDocId) {
        writes.push(updateDoc(doc(db, DRIVERS_COLLECTION, driverDocId), rechargeFields));
      }
      if (writes.length === 0) {
        showToast(
          lang === 'te'
            ? 'డ్రైవర్ Firestore డాక్యుమెంట్ దొరకలేదు.'
            : 'Driver Firestore record not found.'
        );
        return;
      }
      await Promise.all(writes);
      const localPatch = {
        subscriptionActive: true,
        rechargeStatus: 'active',
        rechargePlan: '399_monthly',
        planId: CAPTAIN_MONTHLY_PLAN.planId,
        upiTxnRef: 'ADMIN_VERIFIED',
        rechargePaidAtMs: nowMs,
        rechargeExpiry: expiresAt,
        subscriptionExpiresAt: expiresAt,
        isOnline: true,
        updatedAtMs: nowMs,
      };
      setDrivers((prev) =>
        prev.map((d) =>
          d.driverDocId === driverDocId || d.uid === uid ? {...d, ...localPatch} : d
        )
      );
      setPartners((prev) =>
        prev.map((p) =>
          p && typeof p === 'object' && (p.uid === uid || p.docId === partnerDocId)
            ? {...p, ...localPatch}
            : p
        )
      );
      setPartnerSession((prev) => {
        if (!prev) return prev;
        if (prev.uid !== uid && prev.docId !== partnerDocId && prev.driverDocId !== driverDocId) {
          return prev;
        }
        const next = {...prev, ...localPatch};
        try {
          localStorage.setItem(STORAGE_KEYS.partnerSession, JSON.stringify(stripDataUrlDocs(next)));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
      clearCachePrefix(CACHE_PREFIX.drivers);
      clearCachePrefix(CACHE_PREFIX.partners);
      clearCache(CACHE_KEYS.driversSummary());
      showToast('₹399 రీఛార్జ్ వెరిఫై చేయబడింది — డ్రైవర్ ఇప్పుడు ఆన్‌లైన్!');
    } catch (err) {
      console.error('Admin verify ₹399 recharge error:', err);
      showToast(
        lang === 'te'
          ? '₹399 రీఛార్జ్ అప్‌డేట్ చేయడంలో సమస్య వచ్చింది.'
          : 'Could not verify ₹399 recharge right now.'
      );
    }
  };

  const handleEnforceRechargeGateForAllDrivers = async () => {
    try {
      const [driversSnap, partnersSnap] = await Promise.all([
        getDocs(query(collection(db, DRIVERS_COLLECTION), limit(500))),
        getDocs(query(collection(db, SSPART_PARTNERS_COLLECTION), limit(500))),
      ]);

      const pendingUpdates: Array<{
        collectionName: string;
        docId: string;
        isExpired: boolean;
      }> = [];

      const inspectSnap = (
        snapDocs: typeof driversSnap.docs,
        collectionName: string
      ) => {
        for (const docSnap of snapDocs) {
          const data = docSnap.data() as Record<string, unknown>;
          const phone = typeof data.phone === 'string' ? data.phone : '';
          const digits = phone.replace(/\D/g, '').slice(-10);
          if (digits === '9491954341') continue;
          if (data.role === 'technician') continue;
          const rawExpiry =
            (data.rechargeExpiry as number | string | null | undefined) ??
            (data.subscriptionExpiresAt as number | string | null | undefined) ??
            null;
          const expiryMs =
            typeof rawExpiry === 'number' && Number.isFinite(rawExpiry)
              ? rawExpiry
              : typeof rawExpiry === 'string' && rawExpiry.trim()
                ? Date.parse(rawExpiry)
                : 0;
          const isActive = hasActiveDriverRecharge({
            phone,
            subscriptionActive:
              typeof data.subscriptionActive === 'boolean' ? data.subscriptionActive : undefined,
            rechargeStatus:
              typeof data.rechargeStatus === 'string' ? data.rechargeStatus : undefined,
            rechargeExpiry: rawExpiry,
          });
          if (isActive) continue;
          const isExpired =
            data.rechargeStatus === 'expired' ||
            (Number.isFinite(expiryMs) && expiryMs > 0 && expiryMs <= Date.now());
          const targetRechargeStatus = isExpired ? 'expired' : 'pending_recharge';
          const needsUpdate =
            data.isOnline === true ||
            data.subscriptionActive === true ||
            (data.rechargeStatus !== targetRechargeStatus &&
              (String(data.status || '').toLowerCase() === 'approved' ||
                data.rechargeStatus !== undefined));
          if (!needsUpdate) continue;
          pendingUpdates.push({
            collectionName,
            docId: docSnap.id,
            isExpired,
          });
        }
      };

      inspectSnap(driversSnap.docs, DRIVERS_COLLECTION);
      inspectSnap(partnersSnap.docs, SSPART_PARTNERS_COLLECTION);

      if (pendingUpdates.length === 0) {
        showToast(
          lang === 'te'
            ? 'అందరు అన్‌పెయిడ్ డ్రైవర్లు ఇప్పటికే Offline లో ఉన్నారు.'
            : 'All unpaid drivers are already Offline.'
        );
        return;
      }

      const CHUNK_SIZE = 400;
      for (let i = 0; i < pendingUpdates.length; i += CHUNK_SIZE) {
        const batch = writeBatch(db);
        const chunk = pendingUpdates.slice(i, i + CHUNK_SIZE);
        for (const item of chunk) {
          batch.update(doc(db, item.collectionName, item.docId), {
            isOnline: false,
            subscriptionActive: false,
            rechargeStatus: item.isExpired ? 'expired' : 'pending_recharge',
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }

      setDrivers((prev) => prev.map((d) => applyRetroactiveRechargeGate(d)));
      setPartners((prev) =>
        prev.map((p) => (p && typeof p === 'object' ? applyRetroactiveRechargeGate(p) : p))
      );
      setPartnerSession((prev) => {
        if (!prev) return prev;
        const sanitized = applyRetroactiveRechargeGate(prev);
        if (sanitized !== prev) {
          try {
            localStorage.setItem(
              STORAGE_KEYS.partnerSession,
              JSON.stringify(stripDataUrlDocs(sanitized))
            );
          } catch {
            // Ignore storage errors
          }
        }
        return sanitized;
      });
      clearCachePrefix(CACHE_PREFIX.drivers);
      clearCachePrefix(CACHE_PREFIX.partners);
      clearCache(CACHE_KEYS.driversSummary());
      showToast(
        lang === 'te'
          ? `₹399 గేట్ అమలు చేయబడింది — ${pendingUpdates.length} అన్‌పెయిడ్ రికార్డ్‌లను Offline లోకి మార్చాము.`
          : `₹399 gate enforced — updated ${pendingUpdates.length} unpaid record(s) to Offline.`
      );
    } catch (err) {
      console.error('Enforce ₹399 gate batch error:', err);
      showToast(
        lang === 'te'
          ? '₹399 గేట్ అప్‌డేట్ చేయడంలో సమస్య వచ్చింది. Admin Google Verify ఉందో చెక్ చేయండి.'
          : 'Could not enforce ₹399 gate right now. Verify Admin Google sign-in.'
      );
    }
  };

  const handleUpdatePartnerVehicleDocStatus = async (
    uid: string,
    docKey: 'rc' | 'permit' | 'insurance' | 'fitness',
    status: 'Pending' | 'Approved' | 'Rejected'
  ) => {
    const {driverTarget, partnerTarget} = findDriverOrPartner(uid);
    if (!driverTarget && !partnerTarget) return;
    const partnerDocId = partnerTarget?.docId || driverTarget?.docId;
    const driverDocId = driverTarget?.driverDocId || partnerTarget?.driverDocId;

    if (driverDocId) {
      await updateDoc(doc(db, DRIVERS_COLLECTION, driverDocId), {
        [`vehicleDocsStatus.${docKey}`]: status,
        updatedAt: serverTimestamp(),
      });
    }
    if (partnerDocId) {
      await updateDoc(doc(db, SSPART_PARTNERS_COLLECTION, partnerDocId), {
        [`vehicleDocsStatus.${docKey}`]: status,
        updatedAt: serverTimestamp(),
      });
    }
    const patchList = (list: PartnerProfile[]) =>
      list.map((p) =>
        p && typeof p === 'object' && (p.uid === uid || p.driverDocId === driverDocId || p.docId === partnerDocId)
          ? {
              ...p,
              vehicleDocsStatus: {
                ...p.vehicleDocsStatus,
                [docKey]: status,
              },
              updatedAtMs: Date.now(),
            }
          : p
      );
    setDrivers(patchList);
    setPartners(patchList);
    updateCachePrefix<PartnerProfile[]>(CACHE_PREFIX.drivers, patchList);
    updateCachePrefix<PartnerProfile[]>(CACHE_PREFIX.partners, patchList);
    showToast(
      lang === 'te'
        ? `${docKey.toUpperCase()} డాక్యుమెంట్ ${status}గా అప్‌డేట్ అయ్యింది.`
        : `${docKey.toUpperCase()} document marked as ${status}.`
    );
  };

  const handleEditPartner = async (
    uid: string,
    updates: {
      name: string;
      phone: string;
      email: string;
      vehicleModelLabel: string;
      area: string;
      bikeNumber: string;
      houseAddress: string;
    }
  ) => {
    const {driverTarget, partnerTarget} = findDriverOrPartner(uid);
    if (!driverTarget && !partnerTarget) return;
    const partnerDocId = partnerTarget?.docId || driverTarget?.docId;
    const driverDocId = driverTarget?.driverDocId || partnerTarget?.driverDocId;

    const cleanName = updates.name.trim().slice(0, 100);
    const cleanPhone = updates.phone.replace(/\D/g, '').slice(0, 15);
    const cleanEmail = updates.email.trim().slice(0, 160);
    const cleanModel = updates.vehicleModelLabel.trim().slice(0, 100);
    const cleanArea = updates.area.trim().slice(0, 120);
    const cleanBike = updates.bikeNumber.trim().slice(0, 30);
    const cleanAddress = updates.houseAddress.trim().slice(0, 400);

    if (driverDocId) {
      await updateDoc(doc(db, DRIVERS_COLLECTION, driverDocId), {
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        vehicleModel: cleanModel,
        zone: cleanArea,
        bikeNumber: cleanBike,
        address: cleanAddress,
        updatedAt: serverTimestamp(),
      });
    }
    if (partnerDocId) {
      await updateDoc(doc(db, SSPART_PARTNERS_COLLECTION, partnerDocId), {
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        vehicleModelLabel: cleanModel,
        area: cleanArea,
        bikeNumber: cleanBike,
        houseAddress: cleanAddress,
        updatedAt: serverTimestamp(),
      });
    }
    const patchList = (list: PartnerProfile[]) =>
      list.map((p) =>
        p && typeof p === 'object' && (p.uid === uid || p.driverDocId === driverDocId || p.docId === partnerDocId)
          ? {
              ...p,
              name: cleanName,
              phone: cleanPhone,
              email: cleanEmail,
              vehicleModelLabel: cleanModel,
              area: cleanArea,
              bikeNumber: cleanBike,
              houseAddress: cleanAddress,
              updatedAtMs: Date.now(),
            }
          : p
      );
    setDrivers(patchList);
    setPartners(patchList);
    updateCachePrefix<PartnerProfile[]>(CACHE_PREFIX.drivers, patchList);
    updateCachePrefix<PartnerProfile[]>(CACHE_PREFIX.partners, patchList);
    showToast(
      lang === 'te' ? 'డ్రైవర్ వివరాలు అప్‌డేట్ అయ్యాయి!' : 'Driver details updated!'
    );
  };

  const handleDeletePartner = async (uid: string) => {
    const {driverTarget, partnerTarget} = findDriverOrPartner(uid);
    const techTarget = technicians.find((tech) => tech?.uid === uid || tech?.docId === uid);
    const capTarget = serviceCaptains.find((c) => c?.uid === uid || c?.docId === uid);
    if (!driverTarget && !partnerTarget && !techTarget && !capTarget) return;

    const partnerDocId = partnerTarget?.docId || driverTarget?.docId || null;
    const driverDocId = driverTarget?.driverDocId || partnerTarget?.driverDocId || null;
    const rawPhone =
      partnerTarget?.phone ||
      driverTarget?.phone ||
      techTarget?.phone ||
      capTarget?.phone ||
      '';
    const phone10 = normalizePhone10(rawPhone);

    await hardDeleteDriverByPhone(db, rawPhone, driverDocId || partnerDocId, [
      partnerDocId,
      driverDocId,
      techTarget?.docId,
      capTarget?.docId,
      uid,
    ]);

    const matchesDeleted = (item: {uid?: string; docId?: string; driverDocId?: string; phone?: string}) => {
      if (item.uid === uid) return true;
      if (driverDocId && item.driverDocId === driverDocId) return true;
      if (partnerDocId && item.docId === partnerDocId) return true;
      if (phone10.length === 10 && normalizePhone10(item.phone) === phone10) return true;
      return false;
    };

    const filterDrivers = (prev: PartnerProfile[]) => prev.filter((d) => !matchesDeleted(d));
    const filterPartners = (prev: PartnerProfile[]) => prev.filter((p) => !matchesDeleted(p));
    const filterTechs = (prev: PartnerProfile[]) => prev.filter((tItem) => !matchesDeleted(tItem));
    const filterCaptains = (prev: ServiceCaptain[]) => prev.filter((c) => !matchesDeleted(c));

    setDrivers(filterDrivers);
    setPartners(filterPartners);
    setTechnicians(filterTechs);
    setServiceCaptains(filterCaptains);
    updateCachePrefix<PartnerProfile[]>(CACHE_PREFIX.drivers, filterDrivers);
    updateCachePrefix<PartnerProfile[]>(CACHE_PREFIX.partners, filterPartners);
    updateCachePrefix<PartnerProfile[]>(CACHE_PREFIX.technicians, filterTechs);
    updateCachePrefix<ServiceCaptain[]>(CACHE_PREFIX.captains, filterCaptains);
    showToast(lang === 'te' ? 'డ్రైవర్ రికార్డు డిలీట్ అయ్యింది.' : 'Driver deleted.');
  };

  const handleUpdateTechnicianStatus = async (
    uid: string,
    status: 'pending' | 'approved' | 'rejected'
  ) => {
    const target = technicians.find(
      (tech) => Boolean(tech && typeof tech === 'object') && (tech?.uid === uid || tech?.docId === uid)
    );
    const isApprovedNext = status === 'approved';
    const patchTechs = (prev: PartnerProfile[]) =>
      prev.map((tech) =>
        tech && typeof tech === 'object' && (tech?.uid === uid || tech?.docId === uid)
          ? {...tech, status, approvalStatus: status, isApproved: isApprovedNext, isOnline: isApprovedNext}
          : tech
      );
    setTechnicians(patchTechs);
    updateCachePrefix<PartnerProfile[]>(CACHE_PREFIX.technicians, patchTechs);
    if (target?.docId) {
      try {
        await updateDoc(doc(db, SSPART_TECHNICIANS_COLLECTION, target.docId), {
          status,
          approvalStatus: status,
          isApproved: isApprovedNext,
          approved: isApprovedNext,
          verified: isApprovedNext,
          deleted: false,
          isOnline: isApprovedNext,
          dutyStatus: isApprovedNext ? 'ONLINE' : 'OFFLINE',
          canReceiveBookings: isApprovedNext,
          bookingEligible: isApprovedNext,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Technician approval status Firestore error:', err);
      }
    }
    showToast(t.partnerStatusUpdatedToast);
  };

  const handleAdminUploadCaptainDoc = async (
    captainId: string,
    docKey: DocKey,
    file: File
  ) => {
    const keyMap: Record<
      DocKey,
      {
        kycKind: PartnerKycDocKind;
        docField:
          | 'aadhaarDoc'
          | 'licenseDoc'
          | 'rcDoc'
          | 'insuranceDoc'
          | 'fitnessDoc'
          | 'vehiclePhotoDoc'
          | 'selfiePhotoDoc';
        typeField:
          | 'aadhaarDocType'
          | 'licenseDocType'
          | 'rcDocType'
          | 'insuranceDocType'
          | 'fitnessDocType'
          | 'vehiclePhotoDocType'
          | 'selfiePhotoDocType';
        imagesOnly?: boolean;
      }
    > = {
      aadhaar: {kycKind: 'aadhaar', docField: 'aadhaarDoc', typeField: 'aadhaarDocType'},
      drivingLicense: {kycKind: 'license', docField: 'licenseDoc', typeField: 'licenseDocType'},
      rc: {kycKind: 'rc', docField: 'rcDoc', typeField: 'rcDocType'},
      insurance: {kycKind: 'insurance', docField: 'insuranceDoc', typeField: 'insuranceDocType'},
      fitness: {kycKind: 'fitness', docField: 'fitnessDoc', typeField: 'fitnessDocType'},
      vehiclePhoto: {
        kycKind: 'vehiclePhoto',
        docField: 'vehiclePhotoDoc',
        typeField: 'vehiclePhotoDocType',
        imagesOnly: true,
      },
      selfie: {
        kycKind: 'selfiePhoto',
        docField: 'selfiePhotoDoc',
        typeField: 'selfiePhotoDocType',
        imagesOnly: true,
      },
    };
    const mapping = keyMap[docKey];
    const partnerTarget = partners.find((p) => p.uid === captainId || p.docId === captainId);
    const techTarget = !partnerTarget
      ? technicians.find((tech) => tech.uid === captainId || tech.docId === captainId)
      : undefined;
    const target = partnerTarget ?? techTarget;
    if (!target || !target.docId) {
      showToast(
        lang === 'te' ? 'కెప్టెన్ రికార్డు దొరకలేదు.' : 'Captain record not found.'
      );
      return;
    }
    const isTech = Boolean(techTarget);
    if (isTech && docKey !== 'aadhaar' && docKey !== 'drivingLicense') {
      showToast(
        lang === 'te'
          ? 'టెక్నీషియన్లకు ఆధార్ మరియు లైసెన్స్ మాత్రమే అప్‌లోడ్ చేయవచ్చు.'
          : 'Only Aadhaar and Driving License are supported for technicians.'
      );
      return;
    }
    try {
      const prepared = await prepareKycDocument(file, {imagesOnly: mapping.imagesOnly});
      const uploaded = await uploadKycDocument(
        isTech ? 'technicians' : 'partners',
        target.uid,
        mapping.kycKind,
        prepared
      );
      const collectionName = isTech ? SSPART_TECHNICIANS_COLLECTION : SSPART_PARTNERS_COLLECTION;
      await updateDoc(doc(db, collectionName, target.docId), {
        [mapping.docField]: uploaded.url,
        [mapping.typeField]: uploaded.docType,
        updatedAt: serverTimestamp(),
      });
      if (isTech) {
        setTechnicians((prev) =>
          prev.map((tech) =>
            tech.uid === target.uid || tech.docId === target.docId
              ? {
                  ...tech,
                  [mapping.docField]: uploaded.url,
                  [mapping.typeField]: uploaded.docType,
                }
              : tech
          )
        );
      } else {
        setPartners((prev) =>
          prev.map((p) =>
            p.uid === target.uid || p.docId === target.docId
              ? {
                  ...p,
                  [mapping.docField]: uploaded.url,
                  [mapping.typeField]: uploaded.docType,
                }
              : p
          )
        );
      }
      playSoundEffect('success');
      showToast(
        lang === 'te'
          ? 'డాక్యుమెంట్ విజయవంతంగా అప్‌డేట్ అయింది!'
          : 'Document updated successfully!'
      );
    } catch (err) {
      console.error('Admin document upload error:', err);
      const message =
        err instanceof Error
          ? err.message
          : lang === 'te'
            ? 'డాక్యుమెంట్ అప్‌లోడ్ విఫలమైంది.'
            : 'Document upload failed.';
      showToast(message);
    }
  };

  const handleUpdateServiceCaptainStatus = async (
    uidOrDocId: string,
    status: 'pending' | 'approved' | 'rejected'
  ) => {
    const target = serviceCaptains.find(
      (c) =>
        Boolean(c && typeof c === 'object') &&
        (c.docId === uidOrDocId || c.uid === uidOrDocId)
    );
    const isApprovedNext = status === 'approved';
    const patchCaptains = (prev: ServiceCaptain[]) =>
      prev.map((c) =>
        c && typeof c === 'object' && (c.docId === uidOrDocId || c.uid === uidOrDocId)
          ? {...c, status, approvalStatus: status, isApproved: isApprovedNext, isOnline: isApprovedNext}
          : c
      );
    setServiceCaptains(patchCaptains);
    updateCachePrefix<ServiceCaptain[]>(CACHE_PREFIX.captains, patchCaptains);
    const docId = target?.docId || uidOrDocId;
    if (docId) {
      try {
        await updateDoc(doc(db, SERVICE_CAPTAINS_COLLECTION, docId), {
          status,
          approvalStatus: status,
          isApproved: isApprovedNext,
          approved: isApprovedNext,
          verified: isApprovedNext,
          deleted: false,
          isOnline: isApprovedNext,
          dutyStatus: isApprovedNext ? 'ONLINE' : 'OFFLINE',
          canReceiveBookings: isApprovedNext,
          bookingEligible: isApprovedNext,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.error('Service Captain approval status Firestore error:', err);
      }
    }
    showToast(t.partnerStatusUpdatedToast);
  };

  const handleEnableAlerts = async () => {
    await requestAlertPermissions();
    setAlertsReady(true);
    playSoundEffect('notify');
  };

  const handleTestAlert = () => {
    const sampleBooking =
      bookings.find((b) => Boolean(b && typeof b === 'object') && b.status === 'pending') ??
      bookings.find((b) => Boolean(b && typeof b === 'object')) ??
      null;
    setActiveAlertBooking(sampleBooking);
    setIsRinging(true);
    playIncomingRingtone();
    triggerAlertVibration([250, 100, 250]);
  };

  const handleStopRingtone = () => {
    stopIncomingRingtone();
    setIsRinging(false);
  };

  const handleCopyPhone = (phone: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(phone);
    }
    showToast(t.phoneCopiedToast);
  };

  return (
    <div
      className={`min-h-[100dvh] w-full max-w-full min-w-0 overflow-x-clip box-border flex flex-col ${
        !isDeliveryPortal && view === 'customer'
          ? 'sspot-home-white-lock bg-white text-[#0f172a]'
          : 'bg-[#e8f4ea] bg-gradient-to-b from-[#eff8f0] via-[#e4f2e6] to-[#d4ead7] text-[#0f2447]'
      }`}
    >
      <RoleEntryGate
        onSelectCustomer={() => setView('customer')}
        onSelectDriver={() => {
          setPartnerAuthTabRequest({tab: 'register', nonce: Date.now()});
          setView('partner');
        }}
        onSelectTechnician={() => {
          setPartnerAuthTabRequest({tab: 'tech_register', nonce: Date.now()});
          setView('partner');
        }}
      />

      {showSplash && !isCaptainSarathiMode && (
        <SplashScreen onFinish={handleWelcomeVideoEnd} durationMs={2500} />
      )}

      {showCelebration && !showSplash && !showRegistrationChoice && !isCaptainSarathiMode && (
        <div
          onClick={() => {
            setShowCelebration(false);
            try {
              localStorage.setItem(STORAGE_KEYS.celebrationDismissed, JSON.stringify(true));
            } catch {
              // Ignore storage errors
            }
          }}
          className="fixed inset-0 z-[9999] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4 cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-md w-full bg-white rounded-3xl overflow-hidden shadow-2xl border border-slate-200"
          >
            <button
              type="button"
              onClick={() => {
                setShowCelebration(false);
                try {
                  localStorage.setItem(STORAGE_KEYS.celebrationDismissed, JSON.stringify(true));
                } catch {
                  // Ignore storage errors
                }
              }}
              aria-label="Close welcome banner"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-slate-950/70 text-white flex items-center justify-center hover:bg-slate-950 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={CELEBRATION_BANNER_URL}
              alt="MitroSpot Celebration Offer"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-cover"
            />
          </div>
        </div>
      )}

      {toastMsg && (
        <div
          role="status"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-[9000] max-w-md w-[92%] sm:w-auto px-4 py-3 rounded-2xl bg-slate-900 text-white text-xs sm:text-sm font-semibold shadow-2xl border border-white/15 flex items-center gap-2.5"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span className="flex-1">{toastMsg}</span>
          <button
            type="button"
            onClick={() => setToastMsg('')}
            aria-label="Dismiss notification"
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <header className="sticky top-0 z-50 bg-[#0d5c2d] glass-header isolate w-full max-w-full overflow-x-clip">
        <div className="max-w-6xl w-full min-w-0 mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2">
          {isDeliveryPortal ? (
            <div className="flex items-center gap-2 min-w-0 text-left">
              <BrandLogo className="w-8 h-8 sm:w-10 sm:h-10 ring-1 ring-[#f6c41c]/65 shadow-sm shrink-0" />
              <div className="min-w-0">
                <p className="text-xs sm:text-base font-extrabold tracking-tight text-white truncate">
                  {t.brand}
                </p>
                <p className="text-[10px] sm:text-[11px] font-bold text-[#f6c41c] truncate">
                  {t.partnerPortalTitle}
                </p>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setView('customer')}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer tap-spring"
            >
              <BrandLogo className="w-9 h-9 sm:w-10 sm:h-10 ring-1 ring-[#f6c41c]/65 shadow-sm shrink-0" />
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-extrabold tracking-tight text-white truncate">
                  {t.brand}
                </p>
                <p className="text-[11px] font-medium text-emerald-100 truncate">{t.subtitle}</p>
              </div>
            </button>
          )}

          {!isDeliveryPortal && (
            <nav className="hidden lg:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setView('customer')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer tap-spring whitespace-nowrap ${
                  view === 'customer'
                    ? 'bg-white text-[#0d5c2d] shadow-sm'
                    : 'text-emerald-50 hover:bg-white/10 hover:text-white'
                }`}
              >
                {t.navHome}
              </button>
              <button
                type="button"
                onClick={() => setView('my-bookings')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer tap-spring whitespace-nowrap ${
                  view === 'my-bookings'
                    ? 'bg-white text-[#0d5c2d] shadow-sm'
                    : 'text-emerald-50 hover:bg-white/10 hover:text-white'
                }`}
              >
                {t.navBookings}
              </button>
              <button
                type="button"
                onClick={() => setView('technicians')}
                className={`px-3.5 py-2 rounded-xl text-xs font-extrabold transition-colors cursor-pointer tap-spring whitespace-nowrap ${
                  view === 'technicians'
                    ? 'bg-white text-[#0d5c2d] shadow-sm'
                    : 'text-emerald-50 hover:bg-white/10 hover:text-white'
                }`}
              >
                {lang === 'te' ? 'టెక్నీషియన్లు' : 'Technicians'}
              </button>
              <a
                href="https://play.google.com/store/apps/details?id=com.ridego.passenger"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-[#f6c41c]/60 text-[#fde047] text-xs font-extrabold inline-flex items-center gap-1.5 tap-spring whitespace-nowrap"
              >
                <img
                  src={RIDEGO_LOGO_URL}
                  alt="RideGo Mobility"
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover"
                />
                <span>RideGo</span>
              </a>
            </nav>
          )}

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {isDeliveryPortal && partnerSession && partnerSession.status === 'approved' && (
              (() => {
                const isHeaderTech =
                  partnerSession.role === 'technician' ||
                  partnerSession.partnerId.toUpperCase().startsWith('TECH-');
                const headerGate = getCaptainDutyAccess({
                  phone: partnerSession.phone,
                  approvalStatus: partnerSession.status,
                  isApproved: partnerSession.isApproved,
                  subscriptionActive: partnerSession.subscriptionActive,
                  subscriptionExpiresAt: partnerSession.subscriptionExpiresAt,
                  rechargeExpiry: partnerSession.rechargeExpiry,
                  rechargeStatus: partnerSession.rechargeStatus,
                });
                const isHeaderDutyOnline =
                  (isHeaderTech || headerGate.canGoOnline) &&
                  (headerGate.reason === 'DEV_TEST_BYPASS' || isHeaderTech
                    ? partnerSession.isOnline !== false
                    : partnerSession.isOnline === true);
                return (
                  <button
                    id="dutyToggleBtn"
                    type="button"
                    role="switch"
                    aria-checked={isHeaderDutyOnline}
                    onClick={() => void handleToggleDutyStatus(!isHeaderDutyOnline)}
                    aria-label={
                      isHeaderDutyOnline
                        ? lang === 'te'
                          ? 'డ్యూటీ ఆఫ్ చేయండి'
                          : 'Turn duty offline'
                        : lang === 'te'
                          ? 'డ్యూటీ ఆన్ చేయండి'
                          : 'Turn duty online'
                    }
                    className={`min-h-[36px] sm:min-h-[40px] px-3.5 py-1.5 rounded-[20px] text-xs sm:text-sm font-bold inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer tap-spring transition-all border-0 shadow-sm ${
                      isHeaderDutyOnline
                        ? 'bg-[#22c55e] hover:bg-[#16a34a] text-white'
                        : 'bg-[#ef4444] hover:bg-[#dc2626] text-white'
                    }`}
                  >
                    <span>{isHeaderDutyOnline ? '● Online' : '○ Offline'}</span>
                  </button>
                );
              })()
            )}

            <button
              type="button"
              onClick={handleToggleLanguage}
              aria-label={lang === 'te' ? 'Switch language to English' : 'భాషను తెలుగులోకి మార్చండి'}
              title={lang === 'te' ? 'Switch to English' : 'తెలుగులోకి మార్చండి'}
              className={`min-h-[36px] sm:min-h-[40px] px-3 py-1.5 rounded-full text-xs sm:text-sm font-extrabold inline-flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring transition-all hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                lang === 'te'
                  ? 'bg-white text-[#0d5c2d] shadow-sm ring-2 ring-[#f6c41c]/70 focus-visible:ring-[#f6c41c]'
                  : 'bg-[#f6c41c] text-[#0d2244] shadow-sm ring-2 ring-amber-200/70 focus-visible:ring-amber-300'
              }`}
            >
              <Languages className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" strokeWidth={2.3} aria-hidden="true" />
              <span className="flex items-center gap-1 tracking-tight">
                <span className={lang === 'te' ? 'underline decoration-2 underline-offset-2' : 'opacity-85'}>
                  తెలుగు
                </span>
                <span className="opacity-75" aria-hidden="true">
                  /
                </span>
                <span className={lang === 'en' ? 'underline decoration-2 underline-offset-2' : 'opacity-85'}>
                  EN
                </span>
              </span>
            </button>

            {isDeliveryPortal ? null : (
              <button
                type="button"
                onClick={() => setView(loggedInPhone ? 'profile' : 'login')}
                className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 ring-1 ring-[#f6c41c]/60 text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm cursor-pointer tap-spring"
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{loggedInPhone ? t.navProfile : t.navLogin}</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main
        className={`flex-1 max-w-6xl w-full min-w-0 overflow-x-clip box-border mx-auto ${
          isDeliveryPortal && !partnerSession ? 'px-0 sm:px-6' : 'px-3.5 sm:px-6'
        } py-4 sm:py-7 ${
          isDeliveryPortal ? 'pb-28' : 'pb-28 lg:pb-12'
        }`}
      >
        <div key={isDeliveryPortal ? 'partner' : view} className="view-stage-enter w-full max-w-full min-w-0 overflow-x-clip box-border">
        {isDeliveryPortal ? (
          <PartnerPortalView
            lang={lang}
            partnerProfile={partnerSession}
            isPartnerLoggedIn={Boolean(partnerSession)}
            riderCoords={riderCoords}
            riderGpsStatus={riderGpsStatus}
            availableDispatches={availableDispatches}
            myDispatches={myPartnerDispatches}
            acceptedBookings={myPartnerBookings}
            bookingsListenerError={bookingsListenerError}
            isSubmittingPartner={isSubmittingPartner}
            claimingDispatchId={claimingDispatchId}
            onSelectManualAreaCoords={(area) => {
              setRiderCoords(resolveLocalityCoord(area));
              setRiderGpsStatus('active');
            }}
            onRegisterPartner={handleRegisterPartner}
            onRegisterTechnician={handleRegisterTechnician}
            onLoginPartner={handleLoginPartner}
            onResetPartnerPassword={handleResetPartnerPassword}
            onToggleDutyStatus={handleToggleDutyStatus}
            onPartnerLogout={handlePartnerLogout}
            onAcceptDispatch={handleAcceptDispatch}
            onRefreshJobs={handleRefreshCaptainData}
            isRefreshingJobs={isRefreshingCaptain}
            lastJobsUpdatedMs={lastCaptainUpdatedMs}
            onPickupDispatch={handlePickupDispatch}
            onOutForDeliveryDispatch={handleOutForDeliveryDispatch}
            onCompleteDispatch={handleCompleteDispatch}
            onCancelDispatch={handleCancelDispatch}
            onBackToCustomer={isCaptainSarathiMode ? undefined : () => setView('customer')}
            onNotify={showToast}
            authTabRequest={partnerAuthTabRequest}
            testPortalRole={testPortalRole}
            onChangeTestPortalRole={setTestPortalRole}
            onClearTestBookings={() => handleClearTestBookings('all')}
            isClearingTestBookings={isClearingTestBookings}
            onRegisterServiceCaptain={handleRegisterServiceCaptain}
            onLoginServiceCaptain={handleLoginServiceCaptain}
            onRechargeActivated={handleRechargeActivated}
          />
        ) : (
          <>
            {view === 'customer' && (
              <HomeView
                lang={lang}
                loggedInPhone={loggedInPhone}
                spotBikeRideEnabled={spotBikeRideEnabled}
                rateCard={rateCard}
                onSelectService={handleSelectService}
                onOpenCourierFlow={() => setShowCourierModeChooser(true)}
                openTruckNonce={truckOpenNonce}
                onOpenTechnicians={() => setView('technicians')}
                onOpenAppInfoRates={() => setShowAppInfoRates(true)}
                onOpenMenuModal={() => setShowMenuModal(true)}
                onNotify={showToast}
                onOpenMyBookings={() => setView('my-bookings')}
                onOpenLogin={() => setView('login')}
                defaultName={userProfile.name}
                onSubmitAutoDelivery={handleAutoDeliveryBooking}
                onSubmitDirectBikeRide={handleDirectBikeRideBooking}
                onCancelBikeRide={(id, docId, meta) =>
                  handleUpdateStatus(id, 'cancelled', docId, meta)
                }
                liveBikeRides={myBookings.filter((b) => b?.serviceId === 'spot_bike_ride')}
                lastConfirmedBooking={effectiveLastConfirmedBooking}
                onTrackBooking={(b) => setTrackingBooking(b)}
              />
            )}

            {view === 'technicians' && (
              <TechniciansPage
                lang={lang}
                onSelectService={(svc) => handleSelectService(svc)}
                onBackToHome={() => setView('customer')}
              />
            )}

            {view === 'my-bookings' && (
              <MyBookingsView
                lang={lang}
                bookings={myBookings}
                lastConfirmedBooking={effectiveLastConfirmedBooking}
                onDismissConfirmedBanner={() => setLastConfirmedBooking(null)}
                onCancelBooking={(id, docId, meta) =>
                  void handleUpdateStatus(id, 'cancelled', docId, meta)
                }
                onRateBooking={(b) => setRatingBooking(b)}
                onTrackBooking={(b) => setTrackingBooking(b)}
                onRebook={(svc) => handleSelectService(svc)}
                onExploreServices={() => setView('customer')}
                onClearTestBookings={() => handleClearTestBookings('all')}
                isClearingTestBookings={isClearingTestBookings}
                onRefresh={handleRefreshCustomerBookings}
                isRefreshing={isRefreshingBookings}
                lastUpdatedMs={lastBookingsUpdatedMs}
              />
            )}

            {view === 'profile' && (
              <ProfileView
                lang={lang}
                profile={userProfile}
                savedAddresses={savedAddresses}
                loggedInPhone={loggedInPhone}
                bookings={myBookings}
                onTrackBooking={(b) => setTrackingBooking(b)}
                onRateBooking={(b) => setRatingBooking(b)}
                onOpenMyBookings={() => setView('my-bookings')}
                onSaveProfile={handleSaveProfile}
                onAddAddress={handleAddAddress}
                onRemoveAddress={handleRemoveAddress}
                onSwitchToAdmin={() => setView('admin')}
                onSwitchToPartner={() => setView('partner')}
                onNotify={showToast}
                onOpenLogin={() => setView('login')}
                onLogout={handleCustomerLogout}
                promoBalance={promoBalance}
                withdrawableBalance={withdrawableBalance}
                maxPromoPerOrder={maxPromoPerOrder}
                promoLoading={promoLoading}
                promoClaiming={promoClaiming}
                promoAlreadyClaimed={promoAlreadyClaimed}
                onClaimWelcomeBonus={() => void handleClaimWelcomeBonus()}
              />
            )}

            {view === 'login' && (
              <CustomerLoginModal
                lang={lang}
                profile={userProfile}
                loggedInPhone={loggedInPhone}
                onLoginSuccess={handleLoginSuccess}
                onLogout={handleCustomerLogout}
                onOpenAdminLogin={() => setView('admin')}
                onBackToHome={() => setView('customer')}
              />
            )}

            {view === 'admin' && (
              <AdminSplashGate splashSrc="/admin-splash.jpg" durationMs={1500}>
                <AdminRouteGate
                lang={lang}
                isAuthenticated={isCareAuthenticated}
                isFirebaseVerified={isAdminFirebaseVerified}
                onNotify={showToast}
                loginView={
                  <CareAdminView
                    lang={lang}
                    bookings={[]}
                    partners={[]}
                    technicians={[]}
                    serviceCaptains={[]}
                    customers={[]}
                    isCareAuthenticated={false}
                    isRinging={false}
                    activeAlertBooking={null}
                    alertsReady={false}
                    onCareLogin={handleCareLogin}
                    onCareLogout={handleCareLogout}
                    onEnableAlerts={handleEnableAlerts}
                    onTestAlert={handleTestAlert}
                    onStopRingtone={handleStopRingtone}
                    onUpdateStatus={() => {}}
                    onUpdatePartnerStatus={() => {}}
                    onUpdateTechnicianStatus={() => {}}
                    onUpdateServiceCaptainStatus={() => {}}
                    onOpenTechRegister={() => {}}
                    onCopyPhone={handleCopyPhone}
                    onNotify={showToast}
                    onBackToCustomer={() => setView('customer')}
                  />
                }
              >
                <AdminOnlyPanelGate
                  loggedInPhone={loggedInPhone}
                  allowVerifiedAdmin={isAdminFirebaseVerified}
                >
                  <CareAdminView
                    lang={lang}
                    bookings={syncedBookings}
                    partners={partners}
                    drivers={drivers}
                    driversError={driversError}
                    driversSummary={driversSummary}
                    isQuotaExceeded={isQuotaExceeded}
                    technicians={technicians}
                    serviceCaptains={serviceCaptains}
                    customers={customers}
                    customersTotalCount={customersTotalCount}
                    customersError={customersError}
                    isAdminFirebaseVerified={isAdminFirebaseVerified}
                    adminGoogleEmail={adminGoogleEmail}
                    isCareAuthenticated={true}
                    isRinging={isRinging}
                    activeAlertBooking={activeAlertBooking}
                    alertsReady={alertsReady}
                    onCareLogin={handleCareLogin}
                    onCareLogout={handleCareLogout}
                    onEnableAlerts={handleEnableAlerts}
                    onTestAlert={handleTestAlert}
                    onStopRingtone={handleStopRingtone}
                    onUpdateStatus={(id, status, docId) => void handleUpdateStatus(id, status, docId)}
                    onUpdatePartnerStatus={(uid, status, reason) =>
                      handleUpdatePartnerStatus(uid, status, reason)
                    }
                    onVerifyDriverRecharge={(uid) => handleVerifyDriverRecharge(uid)}
                    onEnforceRechargeGate={handleEnforceRechargeGateForAllDrivers}
                    onUpdatePartnerVehicleDocStatus={handleUpdatePartnerVehicleDocStatus}
                    onEditPartner={handleEditPartner}
                    onDeletePartner={handleDeletePartner}
                    onUpdateTechnicianStatus={(uid, status) => void handleUpdateTechnicianStatus(uid, status)}
                    onUpdateServiceCaptainStatus={(uid, status) =>
                      void handleUpdateServiceCaptainStatus(uid, status)
                    }
                    onAdminUploadCaptainDoc={handleAdminUploadCaptainDoc}
                    onOpenTechRegister={() => {
                      setPartnerAuthTabRequest({tab: 'tech_register', nonce: Date.now()});
                      setView('partner');
                    }}
                    onCopyPhone={handleCopyPhone}
                    onNotify={showToast}
                    onBackToCustomer={() => setView('customer')}
                    isRefreshing={isRefreshingAdmin}
                    lastUpdatedMs={lastAdminUpdatedMs}
                    onRefreshData={handleRefreshAdminData}
                    onDriverStatusFilterChange={handleAdminDriverStatusChange}
                    onBookingStatusFilterChange={handleAdminBookingStatusChange}
                    onCargoRatesSaved={() => refreshConfig(false)}
                  />
                </AdminOnlyPanelGate>
              </AdminRouteGate>
              </AdminSplashGate>
            )}
          </>
        )}
        </div>
      </main>

      {!isCaptainSarathiMode && (
      <footer className="hidden lg:block border-t border-emerald-900/20 bg-[#0d5c2d] py-6 px-6">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4 text-xs text-emerald-50">
          <div className="flex items-center gap-3">
            <BrandLogo className="w-8 h-8 ring-1 ring-[#f6c41c]/65" />
            <div>
              <p className="font-bold text-white">MitroSpot · mitrospot.online</p>
              <p className="text-emerald-100/85">{t.cityTag}</p>
            </div>
          </div>
          <div className="flex items-center gap-4">
            {!isAdminUser && (
              <a
                href={`tel:${CARE_PHONE}`}
                className="inline-flex items-center gap-1.5 font-bold text-[#f6c41c] hover:underline"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>{CARE_PHONE}</span>
              </a>
            )}
            {!isDeliveryPortal && (
              <button
                type="button"
                onClick={() => setShowAppInfoRates(true)}
                className="font-semibold text-emerald-50 hover:text-[#f6c41c] hover:underline cursor-pointer"
              >
                App Info &amp; Rates
              </button>
            )}
          </div>
        </div>
      </footer>
      )}

      {!isDeliveryPortal && (
        <nav
          aria-label="Customer Navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-bottom-nav bg-white/95 border-t border-slate-200 px-1 pb-[max(0.45rem,env(safe-area-inset-bottom))] pt-1.5 grid grid-cols-5 items-end gap-0.5 w-full max-w-[100vw] box-border overflow-x-clip"
        >
          <button
            key="home"
            type="button"
            onClick={() => setView('customer')}
            className={`w-full min-w-0 min-h-[48px] px-0.5 flex flex-col items-center justify-center py-1 rounded-2xl text-[11px] leading-tight font-semibold cursor-pointer tap-spring ${
              view === 'customer'
                ? 'bg-[#e6f5ea] text-[#0d5c2d]'
                : 'text-[#0f2447]/75 hover:bg-emerald-50 hover:text-[#0d5c2d]'
            }`}
          >
            <Home className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={view === 'customer' ? 2.5 : 2} />
            <span className="w-full truncate text-center">{t.navHome}</span>
          </button>

          <button
            key="courier"
            type="button"
            onClick={() => setShowCourierModeChooser(true)}
            aria-label={lang === 'te' ? 'పార్సెల్ డెలివరీ బుకింగ్' : 'Parcel Delivery Booking'}
            className={`w-full min-w-0 min-h-[48px] px-0.5 flex flex-col items-center justify-center py-1 rounded-2xl text-[11px] leading-tight font-semibold cursor-pointer tap-spring ${
              showCourierModeChooser || showInstantCourierModal || showSpotCourierModal
                ? 'bg-[#e6f5ea] text-[#0d5c2d]'
                : 'text-[#0f2447]/80 hover:bg-emerald-50 hover:text-[#0d5c2d]'
            }`}
          >
            <Package className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={2.3} />
            <span className="w-full truncate text-center">
              {lang === 'te' ? 'పార్సెల్' : 'Parcel'}
            </span>
          </button>

          <button
            key="truck"
            type="button"
            onClick={() => {
              setView('customer');
              setTruckOpenNonce((n) => n + 1);
            }}
            aria-label={lang === 'te' ? 'ట్రాలీ & ట్రక్ బుకింగ్' : 'Trolley & Truck Booking'}
            className="w-full min-w-0 min-h-[48px] px-0.5 flex flex-col items-center justify-center py-1 rounded-2xl text-[10px] leading-tight font-semibold text-emerald-900 hover:bg-emerald-50 cursor-pointer tap-spring"
          >
            <img
              src="/images/default-trolley.svg"
              alt="Trolley & Truck"
              className="w-7 h-4 mb-0.5 object-contain shrink-0"
            />
            <span className="w-full truncate text-center">
              {lang === 'te' ? 'ట్రాలీ & ట్రక్' : 'Trolley & Truck'}
            </span>
          </button>

          <button
            key="tech"
            type="button"
            onClick={() => setView('technicians')}
            className={`w-full min-w-0 min-h-[48px] px-0.5 flex flex-col items-center justify-center py-1 rounded-2xl text-[11px] leading-tight font-semibold cursor-pointer tap-spring ${
              view === 'technicians'
                ? 'bg-[#e6f5ea] text-[#0d5c2d]'
                : 'text-[#0f2447]/75 hover:bg-emerald-50 hover:text-[#0d5c2d]'
            }`}
          >
            <Wrench className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={view === 'technicians' ? 2.4 : 2} />
            <span className="w-full truncate text-center">{lang === 'te' ? 'టెక్' : 'Tech'}</span>
          </button>

          <button
            key="orders"
            type="button"
            onClick={() => setView(loggedInPhone ? 'my-bookings' : 'login')}
            className={`w-full min-w-0 min-h-[48px] px-0.5 flex flex-col items-center justify-center py-1 rounded-2xl text-[11px] leading-tight font-semibold cursor-pointer tap-spring ${
              view === 'login' || view === 'my-bookings' || view === 'profile'
                ? 'bg-[#e6f5ea] text-[#0d5c2d]'
                : 'text-[#0f2447]/75 hover:bg-emerald-50 hover:text-[#0d5c2d]'
            }`}
          >
            <ClipboardList
              className="w-4 h-4 mb-0.5 shrink-0"
              strokeWidth={view === 'my-bookings' ? 2.4 : 2}
            />
            <span className="w-full truncate text-center">
              {loggedInPhone ? (lang === 'te' ? 'ఆర్డర్లు' : 'Orders') : t.navLogin}
            </span>
          </button>
        </nav>
      )}

      {!isDeliveryPortal && (
        <>
          <PartnerPortalChooserModal
            isOpen={showPartnerPortalChooser}
            lang={lang}
            onClose={() => setShowPartnerPortalChooser(false)}
            onSelectDeliveryRegistration={(captainTypeId, serviceScope) => {
              setShowPartnerPortalChooser(false);
              setPartnerAuthTabRequest({
                tab: 'register',
                nonce: Date.now(),
                captainTypeId,
                serviceScope,
                partnerRole:
                  serviceScope === 'delivery_and_courier'
                    ? 'delivery_and_courier'
                    : captainTypeId === 'auto_trolley'
                      ? 'auto_trolley'
                      : captainTypeId === 'big_truck'
                        ? 'truck'
                        : 'delivery_and_courier',
              });
              setView('partner');
            }}
            onSelectCourierRegistration={() => {
              setShowPartnerPortalChooser(false);
              setPartnerAuthTabRequest({
                tab: 'register',
                nonce: Date.now(),
                serviceScope: 'delivery_and_courier',
                partnerRole: 'delivery_and_courier',
              });
              setView('partner');
            }}
            onSelectTechnicianRegistration={() => {
              setShowPartnerPortalChooser(false);
              setPartnerAuthTabRequest({
                tab: 'tech_register',
                nonce: Date.now(),
                partnerRole: 'technician',
              });
              setView('partner');
            }}
            onSelectPartnerLogin={(captainTypeId, serviceScope) => {
              setShowPartnerPortalChooser(false);
              setPartnerAuthTabRequest({
                tab: 'login',
                nonce: Date.now(),
                captainTypeId,
                serviceScope,
                partnerRole:
                  serviceScope === 'delivery_and_courier'
                    ? 'delivery_and_courier'
                    : captainTypeId === 'auto_trolley'
                      ? 'auto_trolley'
                      : captainTypeId === 'big_truck'
                        ? 'truck'
                        : 'delivery_and_courier',
              });
              setView('partner');
            }}
            onSelectTechnicianLogin={() => {
              setShowPartnerPortalChooser(false);
              setPartnerAuthTabRequest({
                tab: 'tech_login',
                nonce: Date.now(),
                partnerRole: 'technician',
              });
              setView('partner');
            }}
            onSelectServiceCaptain={(captainTypeId) => {
              setShowPartnerPortalChooser(false);
              setPartnerAuthTabRequest({tab: 'captain', nonce: Date.now(), captainTypeId});
              setView('partner');
            }}
          />

          <ChooseCourierTypeSheet
            isOpen={showCourierModeChooser}
            lang={lang}
            onClose={() => setShowCourierModeChooser(false)}
            onSelect={(mode) => {
              setShowCourierModeChooser(false);
              if (mode === 'instant') {
                setShowInstantCourierModal(true);
              } else {
                setSpotCourierInitialRoute(null);
                setSpotCourierInitialMode('SameDayDelivery');
                setShowSpotCourierModal(true);
              }
            }}
          />

          <InstantCourierCardModal
            isOpen={showInstantCourierModal}
            lang={lang}
            onClose={() => setShowInstantCourierModal(false)}
            onNotify={showToast}
            onOpenMapView={(route) => {
              setShowInstantCourierModal(false);
              setSpotCourierInitialRoute(route);
              setSpotCourierInitialMode('SpotDelivery');
              setShowSpotCourierModal(true);
            }}
            onConfirmInstantRoute={handleBookCourierRoute}
          />

          <SpotCourierModal
            isOpen={showSpotCourierModal}
            lang={lang}
            initialCourierMode={spotCourierInitialMode}
            initialPickupLabel={spotCourierInitialRoute?.pickupLabel}
            initialDropLabel={spotCourierInitialRoute?.dropLabel}
            initialPickupCoord={spotCourierInitialRoute?.pickupCoord}
            initialDropCoord={spotCourierInitialRoute?.dropCoord}
            onClose={() => setShowSpotCourierModal(false)}
            onNotify={showToast}
            onBookCourierRoute={handleBookCourierRoute}
          />

          <MenuModal
            isOpen={showMenuModal}
            lang={lang}
            onClose={() => setShowMenuModal(false)}
            onSelectDeliveryItem={handleSelectMenuDeliveryItem}
            onSelectTechnicianService={(svc) => handleSelectService(svc)}
            onOpenAppInfoRates={() => {
              setShowMenuModal(false);
              setShowAppInfoRates(true);
            }}
          />

          <AppInfoRatesModal
            isOpen={showAppInfoRates}
            lang={lang}
            onClose={() => setShowAppInfoRates(false)}
          />

          <BookingModal
            service={bookingPrefill?.service ?? null}
            initialDistanceKm={bookingPrefill?.distanceKm}
            initialPickupLabel={bookingPrefill?.pickupLabel}
            initialDropLabel={bookingPrefill?.dropLabel}
            initialPickupCoord={bookingPrefill?.pickupCoord}
            initialDropCoord={bookingPrefill?.dropCoord}
            initialCourierMode={bookingPrefill?.courierMode}
            initialNotes={bookingPrefill?.notes}
            lang={lang}
            userProfile={userProfile}
            savedAddresses={savedAddresses}
            loggedInPhone={loggedInPhone}
            isSubmitting={isSubmittingBooking}
            promoBalance={promoBalance}
            maxPromoPerOrder={maxPromoPerOrder}
            onClose={() => setBookingPrefill(null)}
            onConfirm={handleConfirmBooking}
          />

          <LiveTrackingModal
            booking={liveTrackingBooking}
            lang={lang}
            onClose={() => setTrackingBooking(null)}
          />

          <RatingModal
            booking={ratingBooking}
            lang={lang}
            isSubmitting={isSubmittingRating}
            onClose={() => setRatingBooking(null)}
            onSubmitRating={handleSubmitRating}
          />

          {showBookingSignInPrompt && (
            <div
              role="dialog"
              aria-modal="true"
              onClick={() => {
                setShowBookingSignInPrompt(false);
                setPendingLoginBooking(null);
              }}
              className="fixed inset-0 z-[80] bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4"
            >
              <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md">
                <CustomerLoginModal
                  lang={lang}
                  profile={userProfile}
                  loggedInPhone={loggedInPhone}
                  isBookingPrompt
                  onLoginSuccess={handleLoginSuccess}
                  onLogout={handleCustomerLogout}
                  onOpenAdminLogin={() => {
                    setShowBookingSignInPrompt(false);
                    setPendingLoginBooking(null);
                    setView('admin');
                  }}
                  onClose={() => {
                    setShowBookingSignInPrompt(false);
                    setPendingLoginBooking(null);
                  }}
                />
              </div>
            </div>
          )}
        </>
      )}

      <DraggableOnlineLogo
        isOnline={Boolean(
          partnerSession &&
            partnerSession.status === 'approved' &&
            partnerSession.isApproved !== false &&
            getCaptainDutyAccess(partnerSession).canGoOnline &&
            partnerSession.isOnline === true
        )}
        onLogoTap={() => {
          if (!isDeliveryPortal) {
            setView('partner');
          }
        }}
      />
    </div>
  );
}

export default App;
