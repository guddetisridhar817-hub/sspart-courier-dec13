import {useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {createPortal} from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  BellRing,
  Bike,
  CalendarDays,
  Camera,
  CheckCircle2,
  CircleDot,
  ClipboardList,
  Clock,
  Eye,
  EyeOff,
  FileBadge,
  FileCheck2,
  FileText,
  Home,
  IdCard,
  IndianRupee,
  KeyRound,
  Loader2,
  LocateFixed,
  LogOut,
  MapPin,
  MessageCircle,
  Navigation,
  Package,
  Phone,
  Power,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Truck,
  Upload,
  User,
  Wrench,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import SarathiSinglePageTripFlow from './SarathiSinglePageTripFlow';
import {
  buildDirectionsUrl,
  CARE_PHONE,
  DEV_BYPASS_PHONE,
  haversineKm,
  HYDERABAD_LOCALITIES,
  PARTNER_TEST_ID,
  PARTNER_TEST_TECH_ID,
  PARTNER_TEST_UID,
  resolveLocalityCoord,
  tryResolveLocalityCoord,
} from '../constants';
import {translations} from '../i18n';
import {getCaptainDutyAccess} from '../utils/captainRecharge';
import {db, updateOwnCaptainProfile} from '../firebase';
import {cancelSarathiBooking, pickNextActiveBooking} from '../utils/cancelSarathiBooking';
import {CaptainRechargeModal} from './CaptainRechargeModal';
import {CaptainProfileCard, type CaptainProfileData} from './CaptainProfileCard';
import type {
  BigTruckSize,
  Booking,
  Coord,
  CourierDispatch,
  DualTestRoleFilter,
  Lang,
  PartnerProfile,
  ServiceCaptain,
  ServiceCaptainType,
} from '../types';
import {
  playDutySound,
  playSoundEffect,
  playTripSound,
  requestAlertPermissions,
  showBrowserNotification,
  startPartnerRingtone,
  stopPartnerRingtone,
  triggerAlertVibration,
  unlockAudioContext,
} from '../utils/audio';
import {
  AUTO_TROLLEY_MODELS,
  BIG_TRUCK_MODELS,
  BIG_TRUCK_SIZE_OPTIONS,
  findCargoModelById,
  formatTruckSizeLabel,
  formatVehicleModelBadge,
  getCargoModelsForRole,
  resolveCaptainVehicleCategory,
  type CaptainTypeId,
} from '../utils/captainTypes';
import {isVehicleMatch} from '../utils/dispatchAndSession';
import {prepareKycDocument, type PreparedKycDocument} from '../utils/imageCompress';
import {DRIVER_REGISTRATION_DOC_FIELDS} from '../utils/driverDocFields';
import {getCaptainLiveLinkUrl, getIncomingBookingIdFromSearch} from '../utils/routing';
import {
  disableDriverScreenLockOnLogout,
  enableDriverScreenKeepAwake,
} from '../utils/screenWakeLock';
import {loadFromStorage, STORAGE_KEYS} from '../utils/storage';
import {formatCacheTime} from '../utils/firestoreCache';
import {isTestBookingRecord} from '../utils/testBookings';
import {BrandLogo} from './BrandLogo';
import {
  CAPTAIN_LINK,
  CaptainDownloadButton,
  exitCaptainDirectApp,
  useCaptainDirectExit,
} from './CaptainDirectControls';
import {PartnerRouteMap} from './PartnerRouteMap';
import {RideCancelPanel} from './RideCancelPanel';
import {ServiceIcon} from './ServiceIcon';
import {TechnicianRegisterView} from './TechnicianRegisterView';
import {DocPreviewZoomModal} from './ZoomableDocViewer';

export type PartnerAuthPortalTab =
  | 'login'
  | 'register'
  | 'tech_register'
  | 'tech_login'
  | 'captain';
type PartnerNavTab = 'bookings' | 'map' | 'earnings' | 'leaves';

interface PartnerLeaveEntry {
  id: string;
  partnerUid: string;
  leaveDate: string;
  duration: 'full_day' | 'half_day' | 'multiple_days';
  reason: string;
  status: 'submitted';
  createdAtLabel: string;
  createdAtMs: number;
}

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
    truckSize?: BigTruckSize;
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
  }) => Promise<{ok: boolean; partner?: PartnerProfile; error?: string}>;
  onRegisterTechnician?: (payload: {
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
  }) => Promise<{ok: boolean; technician?: PartnerProfile; error?: string}>;
  onLoginPartner: (
    identifier: string,
    password: string,
    loginRole?: 'delivery' | 'technician'
  ) => Promise<{ok: boolean; partner?: PartnerProfile; error?: string}>;
  onResetPartnerPassword: (payload: {
    phone: string;
    verificationCode: string;
    newPassword: string;
  }) => Promise<{ok: boolean; error?: string}>;
  onToggleDutyStatus: (isOnline: boolean) => Promise<void>;
  onPartnerLogout: () => void;
  onAcceptDispatch: (dispatch: CourierDispatch) => Promise<boolean>;
  onPickupDispatch?: (dispatch: CourierDispatch) => Promise<void>;
  onOutForDeliveryDispatch?: (dispatch: CourierDispatch) => Promise<void>;
  onCompleteDispatch: (dispatch: CourierDispatch) => Promise<void>;
  onCancelDispatch?: (
    dispatch: CourierDispatch,
    cancelMeta: {cancelledBy: 'customer' | 'rider'; reason: string}
  ) => Promise<void>;
  onRefreshJobs?: () => Promise<void> | void;
  isRefreshingJobs?: boolean;
  lastJobsUpdatedMs?: number | null;
  onOpenTechRegister?: () => void;
  onBackToCustomer?: () => void;
  onNotify?: (msg: string) => void;
  authTabRequest?: {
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
  } | null;
  testPortalRole?: DualTestRoleFilter;
  onChangeTestPortalRole?: (role: DualTestRoleFilter) => void;
  onClearTestBookings?: () => Promise<void> | void;
  isClearingTestBookings?: boolean;
  onRegisterServiceCaptain?: (payload: {
    name: string;
    phone: string;
    serviceType: ServiceCaptainType;
    vehicleNo: string;
  }) => Promise<{ok: boolean; captain?: ServiceCaptain; error?: string}>;
  onLoginServiceCaptain?: (payload: {
    phone: string;
    vehicleNo: string;
  }) => Promise<{ok: boolean; partner?: PartnerProfile; error?: string}>;
  onRechargeActivated?: (expiresAt: number, utr: string) => void;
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
  onRegisterTechnician,
  onLoginPartner,
  onResetPartnerPassword,
  onToggleDutyStatus,
  onPartnerLogout,
  onAcceptDispatch,
  onPickupDispatch,
  onOutForDeliveryDispatch,
  onCompleteDispatch,
  onCancelDispatch,
  onBackToCustomer,
  onNotify,
  authTabRequest,
  testPortalRole = 'all',
  onChangeTestPortalRole,
  onClearTestBookings,
  isClearingTestBookings = false,
  onRefreshJobs,
  isRefreshingJobs = false,
  lastJobsUpdatedMs = null,
  onRechargeActivated,
}: PartnerPortalViewProps) {
  const t = translations[lang];
  const [authTab, setAuthTab] = useState<Exclude<PartnerAuthPortalTab, 'captain'> | null>(() => {
    if (authTabRequest) {
      return authTabRequest.tab === 'captain' ? null : authTabRequest.tab;
    }
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab')?.trim().toLowerCase();
      const roleParam = params.get('role')?.trim().toLowerCase();
      const portalParam = params.get('portal')?.trim().toLowerCase();
      const regParam = params.get('register')?.trim().toLowerCase();
      if (
        path === '/captain' ||
        path.startsWith('/captain/') ||
        tabParam === 'captain'
      ) {
        return 'register';
      }
      if (tabParam === 'service-captain' || portalParam === 'captain') {
        return null;
      }
      if (
        path.includes('tech-register') ||
        path.includes('technician-register') ||
        path.includes('technician/register') ||
        path.includes('technicians/register') ||
        tabParam === 'tech-register' ||
        tabParam === 'technician_register' ||
        portalParam === 'tech-register' ||
        portalParam === 'technician-register' ||
        regParam === 'technician'
      ) {
        return 'tech_register';
      }
      if (tabParam === 'tech-login' || tabParam === 'technician_login' || roleParam === 'technician') {
        return 'tech_login';
      }
      if (tabParam === 'register') return 'register';
      if (tabParam === 'login') return 'login';
    }
    return null;
  });
  const [partnerNavTab, setPartnerNavTab] = useState<PartnerNavTab>('map');
  const [workTab, setWorkTab] = useState<'mine' | 'available'>('available');
  const [bookingFilter, setBookingFilter] = useState<'all' | 'accepted' | 'completed'>('all');
  const [showPendingInfo, setShowPendingInfo] = useState(false);
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [localSubState, setLocalSubState] = useState<{active: boolean; expiresAt: number} | null>(null);
  const [localProfileOverride, setLocalProfileOverride] = useState<Partial<CaptainProfileData> | null>(null);

  const [leaveRequests, setLeaveRequests] = useState<PartnerLeaveEntry[]>(() =>
    loadFromStorage<PartnerLeaveEntry[]>(STORAGE_KEYS.partnerLeaves, []).filter(
      (entry): entry is PartnerLeaveEntry => Boolean(entry && typeof entry === 'object' && entry.id)
    )
  );
  const [leaveDate, setLeaveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [leaveDuration, setLeaveDuration] = useState<'full_day' | 'half_day' | 'multiple_days'>(
    'full_day'
  );
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveFeedback, setLeaveFeedback] = useState<{ok: boolean; msg: string} | null>(null);

  const [loginIdOrPhone, setLoginIdOrPhone] = useState(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    if (params.get('role')?.trim().toLowerCase() === 'technician') return '';
    return params.get('id')?.trim() || '';
  });
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPwd, setShowLoginPwd] = useState(false);

  const [techLoginIdOrPhone, setTechLoginIdOrPhone] = useState(() => {
    if (typeof window === 'undefined') return '';
    const params = new URLSearchParams(window.location.search);
    if (params.get('role')?.trim().toLowerCase() !== 'technician') return '';
    return params.get('id')?.trim() || '';
  });
  const [techLoginPassword, setTechLoginPassword] = useState('');
  const [showTechLoginPwd, setShowTechLoginPwd] = useState(false);
  const [techAuthError, setTechAuthError] = useState('');

  const [forgotMode, setForgotMode] = useState(false);
  const [resetPhone, setResetPhone] = useState('');
  const [resetVerify, setResetVerify] = useState('');
  const [resetNewPwd, setResetNewPwd] = useState('');
  const [resetConfirmPwd, setResetConfirmPwd] = useState('');
  const [showResetPwd, setShowResetPwd] = useState(false);
  const [resetSuccessNotice, setResetSuccessNotice] = useState('');

  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regArea, setRegArea] = useState('');
  const [regBike, setRegBike] = useState('');
  const [regVehicleModelId, setRegVehicleModelId] = useState('');
  const [regTruckSize, setRegTruckSize] = useState<BigTruckSize | ''>('');
  const [regVehicleCategory, setRegVehicleCategory] = useState<'auto_trolley' | 'big_truck'>('auto_trolley');
  const [regSelectedVehicles, setRegSelectedVehicles] = useState<string[]>([]);
  const [regSelfieBase64, setRegSelfieBase64] = useState('');
  const [regSelfieKb, setRegSelfieKb] = useState<number | null>(null);
  const [regSelfieCompressing, setRegSelfieCompressing] = useState(false);
  const [regSelfieError, setRegSelfieError] = useState('');
  const regSelfieCameraRef = useRef<HTMLInputElement | null>(null);
  const regSelfieGalleryRef = useRef<HTMLInputElement | null>(null);
  const [regHouseAddress, setRegHouseAddress] = useState('');
  const [regDocs, setRegDocs] = useState<{
    aadhaar: PreparedKycDocument | null;
    aadhaarBack: PreparedKycDocument | null;
    license: PreparedKycDocument | null;
    licenseBack: PreparedKycDocument | null;
    rc: PreparedKycDocument | null;
    insurance: PreparedKycDocument | null;
    fitness: PreparedKycDocument | null;
    vehiclePhoto: PreparedKycDocument | null;
    selfiePhoto: PreparedKycDocument | null;
  }>({
    aadhaar: null,
    aadhaarBack: null,
    license: null,
    licenseBack: null,
    rc: null,
    insurance: null,
    fitness: null,
    vehiclePhoto: null,
    selfiePhoto: null,
  });
  const [regDocPreviews, setRegDocPreviews] = useState<{
    aadhaar: string;
    aadhaarBack: string;
    license: string;
    licenseBack: string;
    rc: string;
    insurance: string;
    fitness: string;
    vehiclePhoto: string;
    selfiePhoto: string;
  }>({
    aadhaar: '',
    aadhaarBack: '',
    license: '',
    licenseBack: '',
    rc: '',
    insurance: '',
    fitness: '',
    vehiclePhoto: '',
    selfiePhoto: '',
  });
  const [compressingDoc, setCompressingDoc] = useState<
    | 'aadhaar'
    | 'aadhaarBack'
    | 'license'
    | 'licenseBack'
    | 'rc'
    | 'insurance'
    | 'fitness'
    | 'vehiclePhoto'
    | 'selfiePhoto'
    | null
  >(null);
  const [regPassword, setRegPassword] = useState('');
  const [showRegPwd, setShowRegPwd] = useState(false);

  const [authError, setAuthError] = useState('');
  const [newlyRegisteredPartner, setNewlyRegisteredPartner] = useState<PartnerProfile | null>(null);
  const [declinedBookingIds, setDeclinedBookingIds] = useState<string[]>([]);
  const [acceptedLocalIds, setAcceptedLocalIds] = useState<string[]>([]);
  const [itemReceivedIds, setItemReceivedIds] = useState<string[]>(() =>
    loadFromStorage<string[]>(STORAGE_KEYS.partnerItemReceived, [])
  );
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [otpErrors, setOtpErrors] = useState<Record<string, string>>({});
  const [bikeArrivalStages, setBikeArrivalStages] = useState<Record<string, 'ARRIVED' | 'WAITING'>>(
    () => loadFromStorage<Record<string, 'ARRIVED' | 'WAITING'>>('sspart_bike_arrival_stages_v1', {})
  );
  const [bikeFlowMessages, setBikeFlowMessages] = useState<
    Record<string, {tone: 'info' | 'error' | 'success'; text: string}>
  >({});
  const [gpsRetrying, setGpsRetrying] = useState(false);
  const [highlightedBookingId, setHighlightedBookingId] = useState<string | null>(null);
  const [cancellingDispatchId, setCancellingDispatchId] = useState<string | null>(null);

  const handleRetryGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      onNotify?.(
        lang === 'te'
          ? 'ఈ డివైజ్‌లో GPS అందుబాటులో లేదు.'
          : 'GPS is not supported on this device.'
      );
      return;
    }
    setGpsRetrying(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsRetrying(false);
        const next = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        window.dispatchEvent(new CustomEvent('sspart-captain-gps', {detail: next}));
        onNotify?.(lang === 'te' ? 'GPS లొకేషన్ అప్‌డేట్ అయింది.' : 'GPS location updated.');
      },
      () => {
        setGpsRetrying(false);
        onNotify?.(
          lang === 'te'
            ? 'GPS ఆన్ చేయండి / Chrome Settings లో Location Allow చేయండి.'
            : 'Please enable GPS and allow Location permission.'
        );
      },
      {enableHighAccuracy: true, maximumAge: 0, timeout: 10000}
    );
  };
  const tripSoundPlayedRef = useRef<Set<string>>(new Set());
  const triggerTripStartSoundOnce = (bookingKey: string) => {
    if (!bookingKey) return;
    const dedupeKey = `${bookingKey}:START`;
    if (tripSoundPlayedRef.current.has(dedupeKey)) return;
    tripSoundPlayedRef.current.add(dedupeKey);
    playTripSound('START');
  };
  type PartnerCardRole =
    | 'bike_delivery'
    | 'auto_trolley'
    | 'truck'
    | 'technician'
    | 'courier_boy'
    | 'delivery_and_courier';
  const [selectedPartnerRole, setSelectedPartnerRole] = useState<PartnerCardRole>(() =>
    authTab === 'tech_register' || authTab === 'tech_login' ? 'technician' : 'delivery_and_courier'
  );
  const authFormContainerRef = useRef<HTMLDivElement | null>(null);

  const scrollToAuthForm = () => {
    window.setTimeout(() => {
      authFormContainerRef.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'});
    }, 60);
  };

  const [zoomedDocPreview, setZoomedDocPreview] = useState<{
    src: string;
    title: string;
    isPdf?: boolean;
  } | null>(null);

  useEffect(() => {
    if (!authTabRequest) return;
    if (authTabRequest.tab === 'captain') {
      setAuthTab(null);
    } else {
      setAuthTab(authTabRequest.tab);
      if (authTabRequest.partnerRole) {
        setSelectedPartnerRole(authTabRequest.partnerRole);
      } else if (authTabRequest.serviceScope === 'delivery_and_courier') {
        setSelectedPartnerRole('delivery_and_courier');
      } else if (authTabRequest.tab === 'tech_register' || authTabRequest.tab === 'tech_login') {
        setSelectedPartnerRole('technician');
      } else if (authTabRequest.captainTypeId === 'auto_trolley') {
        setSelectedPartnerRole('auto_trolley');
      } else if (authTabRequest.captainTypeId === 'big_truck') {
        setSelectedPartnerRole('truck');
      } else {
        setSelectedPartnerRole('delivery_and_courier');
      }
      setRegVehicleModelId('');
      setRegTruckSize('');
    }
    setForgotMode(false);
    setAuthError('');
    setTechAuthError('');
  }, [authTabRequest]);

  const isAssignedActive = (status: CourierDispatch['status']) =>
    status === 'accepted' || status === 'picked_up' || status === 'out_for_delivery';
  const isDeliveredDone = (status: CourierDispatch['status']) =>
    status === 'delivered' || status === 'completed';

  const safeMyDispatches = useMemo(
    () =>
      (Array.isArray(myDispatches) ? myDispatches : []).filter((d): d is CourierDispatch =>
        Boolean(d && typeof d === 'object')
      ),
    [myDispatches]
  );
  const safeAvailableDispatches = useMemo(
    () =>
      (Array.isArray(availableDispatches) ? availableDispatches : []).filter(
        (d): d is CourierDispatch => Boolean(d && typeof d === 'object')
      ),
    [availableDispatches]
  );
  const [confirmClearTestOpen, setConfirmClearTestOpen] = useState(false);

  const safeAcceptedBookings = useMemo(
    () =>
      (Array.isArray(acceptedBookings) ? acceptedBookings : []).filter((b): b is Booking =>
        Boolean(b && typeof b === 'object')
      ),
    [acceptedBookings]
  );

  const partnerTestCount = useMemo(() => {
    const keys = new Set<string>();
    for (const item of [...safeAvailableDispatches, ...safeMyDispatches, ...safeAcceptedBookings]) {
      if (isTestBookingRecord(item)) {
        keys.add(
          item.bookingId ||
            item.docId ||
            String(item.orderNumber ?? (item as Booking).id ?? keys.size)
        );
      }
    }
    return keys.size;
  }, [safeAvailableDispatches, safeMyDispatches, safeAcceptedBookings]);

  const [cancelledIds, setCancelledIds] = useState<Set<string>>(() => new Set());
  const [activeBooking, setActiveBooking] = useState<CourierDispatch | null>(null);
  const [suppressAutoTripOpen, setSuppressAutoTripOpen] = useState(false);

  const onCancelSuccess = (bookingId: string) => {
    if (bookingId) {
      setCancelledIds((prev) => {
        const next = new Set(prev);
        next.add(bookingId);
        return next;
      });
    }
    setActiveBooking(null);
    // Cancel తర్వాత పాత లిస్ట్ నుంచి తదుపరి Pickup కార్డ్ ఆటోమేటిక్‌గా ఓపెన్ అవ్వకూడదు
    setSuppressAutoTripOpen(true);
  };

  const activeAcceptedDispatches = useMemo(
    () =>
      safeMyDispatches.filter((d) => {
        const key = d.bookingId || d.docId || '';
        return isAssignedActive(d.status) && !cancelledIds.has(key);
      }),
    [safeMyDispatches, cancelledIds]
  );

  useEffect(() => {
    if (suppressAutoTripOpen) {
      setActiveBooking(null);
      return;
    }
    setActiveBooking(pickNextActiveBooking(activeAcceptedDispatches, cancelledIds));
  }, [activeAcceptedDispatches, cancelledIds, suppressAutoTripOpen]);

  const activeCount = activeAcceptedDispatches.length;
  const completedCount = useMemo(
    () => safeMyDispatches.filter((d) => isDeliveredDone(d.status)).length,
    [safeMyDispatches]
  );
  const totalEarnings = useMemo(
    () =>
      safeMyDispatches.reduce(
        (sum, d) =>
          isAssignedActive(d.status) || isDeliveredDone(d.status)
            ? sum + (d.estimatedAmount || 0)
            : sum,
        0
      ),
    [safeMyDispatches]
  );
  const todayEarnings = useMemo(() => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const cutoff = startOfToday.getTime();
    return safeMyDispatches.reduce(
      (sum, d) =>
        (isAssignedActive(d.status) || isDeliveredDone(d.status)) &&
        (d.createdAtMs ?? 0) >= cutoff
          ? sum + (d.estimatedAmount || 0)
          : sum,
      0
    );
  }, [safeMyDispatches]);
  const weeklySummary = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const dayNamesEn = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const dayNamesTe = ['ఆది', 'సోమ', 'మంగళ', 'బుధ', 'గురు', 'శుక్ర', 'శని'];
    const buckets: Array<{label: string; amount: number; count: number; startMs: number; endMs: number}> = [];
    for (let i = 6; i >= 0; i--) {
      const start = new Date(today.getTime() - i * 24 * 60 * 60 * 1000);
      const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
      const dayIdx = start.getDay();
      buckets.push({
        label: lang === 'te' ? dayNamesTe[dayIdx] : dayNamesEn[dayIdx],
        amount: 0,
        count: 0,
        startMs: start.getTime(),
        endMs: end.getTime(),
      });
    }
    let total = 0;
    let completed = 0;
    for (const d of safeMyDispatches) {
      if (!isAssignedActive(d.status) && !isDeliveredDone(d.status)) continue;
      const ts = d.createdAtMs ?? 0;
      const amt = d.estimatedAmount || 0;
      for (const b of buckets) {
        if (ts >= b.startMs && ts < b.endMs) {
          b.amount += amt;
          if (isDeliveredDone(d.status)) {
            b.count += 1;
            completed += 1;
          }
          total += amt;
          break;
        }
      }
    }
    const maxAmount = Math.max(1, ...buckets.map((b) => b.amount));
    return {buckets, total, completed, maxAmount};
  }, [safeMyDispatches, lang]);
  const myLeaveRequests = useMemo(() => {
    if (!partnerProfile?.uid) return [];
    return leaveRequests.filter((entry) => entry.partnerUid === partnerProfile.uid);
  }, [leaveRequests, partnerProfile?.uid]);
  const filteredMyDispatches = useMemo(() => {
    if (bookingFilter === 'all') return safeMyDispatches;
    if (bookingFilter === 'accepted') return safeMyDispatches.filter((d) => isAssignedActive(d.status));
    return safeMyDispatches.filter((d) => isDeliveredDone(d.status));
  }, [safeMyDispatches, bookingFilter]);

  useEffect(() => {
    setLocalSubState(null);
  }, [partnerProfile?.uid]);

  const isDualRoleTest = Boolean(
    partnerProfile?.isDualRoleTest || partnerProfile?.uid === PARTNER_TEST_UID
  );
  const activePortalRole: DualTestRoleFilter = isDualRoleTest
    ? testPortalRole
    : partnerProfile?.role === 'technician' ||
        Boolean(partnerProfile?.partnerId?.toUpperCase().startsWith('TECH-'))
      ? 'technician'
      : 'partner';
  const isTechnicianSession = activePortalRole === 'technician';
  const isApprovedPartner = Boolean(
    isPartnerLoggedIn &&
      partnerProfile?.status === 'approved' &&
      partnerProfile?.isApproved !== false
  );
  const rechargeGate = getCaptainDutyAccess({
    phone: partnerProfile?.phone,
    approvalStatus: partnerProfile?.status,
    isApproved: partnerProfile?.isApproved,
    subscriptionActive: localSubState?.active ?? partnerProfile?.subscriptionActive,
    subscriptionExpiresAt: localSubState?.expiresAt ?? partnerProfile?.subscriptionExpiresAt,
    rechargeExpiry: localSubState?.expiresAt ?? partnerProfile?.rechargeExpiry,
    rechargeStatus: localSubState?.active ? 'active' : partnerProfile?.rechargeStatus,
  });
  const isRechargeLocked =
    !isTechnicianSession && isApprovedPartner && !rechargeGate.canGoOnline;
  const dutyStatus: 'ON' | 'OFF' =
    isApprovedPartner &&
    (isTechnicianSession || rechargeGate.canGoOnline) &&
    (rechargeGate.reason === 'DEV_TEST_BYPASS' || isTechnicianSession
      ? partnerProfile?.isOnline !== false
      : partnerProfile?.isOnline === true)
      ? 'ON'
      : 'OFF';
  const isDutyOnline = dutyStatus === 'ON';
  const displayedPartnerId = isDualRoleTest
    ? activePortalRole === 'technician'
      ? PARTNER_TEST_TECH_ID
      : activePortalRole === 'partner'
        ? PARTNER_TEST_ID
        : `${PARTNER_TEST_ID} / ${PARTNER_TEST_TECH_ID}`
    : partnerProfile?.partnerId || '';

  const captainTypeProp = partnerProfile?.captainType;
  const captainRoleProp = partnerProfile?.role;
  const captainPartnerIdProp = partnerProfile?.partnerId;
  const captainSpecialtyProp = partnerProfile?.specialty;
  const captainServiceScopeProp = partnerProfile?.serviceScope;
  const captainVehicleModelProp =
    partnerProfile?.vehicleModelId || partnerProfile?.vehicleModelLabel || '';
  const captainLatProp = partnerProfile?.lat;
  const captainLngProp = partnerProfile?.lng;
  const liveRiderLat = riderCoords?.lat;
  const liveRiderLng = riderCoords?.lng;

  const nearbyAvailable = useMemo(() => {
    const captainVehicleCategory = resolveCaptainVehicleCategory({
      captainType: captainTypeProp,
      role: captainRoleProp,
      partnerId: captainPartnerIdProp,
      specialty: captainSpecialtyProp,
      serviceScope: captainServiceScopeProp,
    });
    const strictFiltered = isDualRoleTest
      ? safeAvailableDispatches
      : (() => {
          const matched = safeAvailableDispatches.filter((order) => {
            const ordMeta = order as CourierDispatch & {
              serviceRoleKey?: string;
              serviceType?: string;
              vehicleModelKey?: string;
              vehicleModel?: string;
            };
            const exactModelOrRole = isVehicleMatch({
              driverRole: captainVehicleCategory || captainSpecialtyProp || captainServiceScopeProp,
              driverModel: captainVehicleModelProp,
              orderRole:
                ordMeta.serviceRoleKey ||
                order.vehicleCategory ||
                ordMeta.serviceType ||
                order.serviceId ||
                order.serviceEn,
              orderModel: ordMeta.vehicleModelKey || ordMeta.vehicleModel,
              isDualRoleTest,
            });
            return exactModelOrRole;
          });
          if (matched.length > 0) return matched;
          const matchedOrMissing = safeAvailableDispatches.filter(
            (order) =>
              !captainVehicleCategory ||
              !order.vehicleCategory ||
              order.vehicleCategory === captainVehicleCategory
          );
          return matchedOrMissing.length > 0 ? matchedOrMissing : safeAvailableDispatches;
        })();
    const mapped = strictFiltered.map((order) => {
      const pLat =
        typeof order.pickupCoords?.lat === 'number' ? order.pickupCoords.lat : order.pickupLat;
      const pLng =
        typeof order.pickupCoords?.lng === 'number' ? order.pickupCoords.lng : order.pickupLng;
      const cLat = liveRiderLat ?? captainLatProp;
      const cLng = liveRiderLng ?? captainLngProp;
      const rawKm =
        typeof cLat === 'number' &&
        typeof cLng === 'number' &&
        typeof pLat === 'number' &&
        typeof pLng === 'number'
          ? haversineKm(cLat, cLng, pLat, pLng)
          : null;
      return {
        order,
        awayKm: rawKm !== null && Number.isFinite(rawKm) ? Math.round(rawKm * 10) / 10 : null,
      };
    });
    mapped.sort((a, b) =>
      a.awayKm !== null && b.awayKm !== null && a.awayKm !== b.awayKm
        ? a.awayKm - b.awayKm
        : (b.order.createdAtMs ?? 0) - (a.order.createdAtMs ?? 0)
    );
    return mapped;
  }, [
    safeAvailableDispatches,
    isDualRoleTest,
    captainTypeProp,
    captainRoleProp,
    captainPartnerIdProp,
    captainSpecialtyProp,
    captainServiceScopeProp,
    captainVehicleModelProp,
    captainLatProp,
    captainLngProp,
    liveRiderLat,
    liveRiderLng,
  ]);

  const isCaptainDirectLocked = useCaptainDirectExit();
  const [deepLinkBookingId, setDeepLinkBookingId] = useState<string | null>(() =>
    getIncomingBookingIdFromSearch()
  );
  const [copiedLiveLink, setCopiedLiveLink] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncBookingId = () => setDeepLinkBookingId(getIncomingBookingIdFromSearch());
    window.addEventListener('popstate', syncBookingId);
    return () => window.removeEventListener('popstate', syncBookingId);
  }, []);

  useEffect(() => {
    if (!isApprovedPartner || typeof navigator === 'undefined' || !('serviceWorker' in navigator)) {
      return;
    }
    navigator.serviceWorker
      .register('/firebase-messaging-sw.js', {scope: '/firebase-messaging/'})
      .catch(() => {
        // Ignore SW registration errors in restricted preview iframes
      });
  }, [isApprovedPartner]);

  const incomingAlertItem = useMemo(() => {
    if (!isApprovedPartner || !rechargeGate.canGoOnline) return null;
    if (deepLinkBookingId) {
      const target = nearbyAvailable.find(
        (item) =>
          (item.order.bookingId === deepLinkBookingId ||
            item.order.docId === deepLinkBookingId ||
            String(item.order.orderNumber) === deepLinkBookingId) &&
          !declinedBookingIds.includes(item.order.bookingId) &&
          !acceptedLocalIds.includes(item.order.bookingId)
      );
      if (target) return target;
    }
    return isDutyOnline
      ? nearbyAvailable.find(
          (item) =>
            !declinedBookingIds.includes(item.order.bookingId) &&
            !acceptedLocalIds.includes(item.order.bookingId)
        ) ?? null
      : null;
  }, [
    isApprovedPartner,
    rechargeGate.canGoOnline,
    isDutyOnline,
    deepLinkBookingId,
    nearbyAvailable,
    declinedBookingIds,
    acceptedLocalIds,
  ]);

  const alertedOrderIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (incomingAlertItem) {
      const ord = incomingAlertItem.order;
      const alertKey = ord.bookingId || ord.docId || String(ord.orderNumber || '');
      if (!alertKey || alertedOrderIdsRef.current.has(alertKey)) {
        return;
      }
      alertedOrderIdsRef.current.add(alertKey);
      startPartnerRingtone();
      triggerAlertVibration([300, 120, 300, 120, 450]);
      const isSvc = ord.bookingType === 'service';
      const isBike = !isSvc && ord.serviceId === 'spot_bike_ride';
      const notifTitle = isSvc
        ? lang === 'te'
          ? 'కొత్త టెక్నీషియన్ సర్వీస్ బుకింగ్!'
          : 'New Technician Booking!'
        : isBike
          ? lang === 'te'
            ? 'కొత్త స్పాట్ బైక్ రైడ్ వచ్చింది!'
            : 'New Spot Bike Ride!'
          : t.partnerIncomingModalTitle;
      const notifBody = isSvc
        ? `#ORD-${ord.orderNumber} · ${ord.serviceEn || ord.serviceTe || 'Service'} · ₹${ord.estimatedAmount} · ${ord.address || ord.pickupLocality}`
        : isBike
          ? `#ORD-${ord.orderNumber} · ${ord.pickupLocality} → ${ord.dropLocality} · ₹${ord.estimatedAmount}`
          : `#ORD-${ord.orderNumber} · ${ord.pickupLocality} → ₹${ord.estimatedAmount}`;
      showBrowserNotification(notifTitle, notifBody, {
        bookingId: ord.bookingId,
        url: getCaptainLiveLinkUrl(ord.bookingId),
      });
    } else {
      stopPartnerRingtone();
    }
  }, [incomingAlertItem, lang, t.partnerIncomingModalTitle]);

  useEffect(() => () => stopPartnerRingtone(), []);

  useEffect(() => {
    if (
      partnerProfile?.status === 'approved' &&
      partnerProfile.isApproved !== false &&
      partnerProfile.isOnline === true &&
      !isRechargeLocked
    ) {
      setNewlyRegisteredPartner(null);
      setPartnerNavTab('map');
    }
  }, [partnerProfile?.status, partnerProfile?.isApproved, partnerProfile?.isOnline, isRechargeLocked]);

  useEffect(() => {
    if (selectedPartnerRole === 'truck') {
      setRegVehicleCategory('big_truck');
    } else if (selectedPartnerRole === 'auto_trolley') {
      setRegVehicleCategory('auto_trolley');
    }
  }, [selectedPartnerRole]);

  const handleDeclineIncoming = (bookingId: string) => {
    stopPartnerRingtone();
    setDeclinedBookingIds((prev) => (prev.includes(bookingId) ? prev : [...prev, bookingId]));
  };

  const handleAcceptOrder = async (order: CourierDispatch) => {
    stopPartnerRingtone();
    setAcceptedLocalIds((prev) => (prev.includes(order.bookingId) ? prev : [...prev, order.bookingId]));
    void requestAlertPermissions();
    const ok = await onAcceptDispatch(order);
    if (ok) {
      setSuppressAutoTripOpen(false);
      setActiveBooking(order);
      setPartnerNavTab('bookings');
      setHighlightedBookingId(order.bookingId);
      setWorkTab('mine');
      setBookingFilter('accepted');
      window.setTimeout(() => {
        document
          .getElementById('partner-active-delivery-panel')
          ?.scrollIntoView({behavior: 'smooth', block: 'start'});
      }, 80);
    } else {
      setAcceptedLocalIds((prev) => prev.filter((id) => id !== order.bookingId));
    }
  };

  const handleMarkItemReceived = (bookingId: string) => {
    setItemReceivedIds((prev) => {
      if (prev.includes(bookingId)) return prev;
      const next = [...prev, bookingId];
      try {
        localStorage.setItem(STORAGE_KEYS.partnerItemReceived, JSON.stringify(next));
      } catch {
        // ignore storage failure
      }
      return next;
    });
    setOtpErrors((prev) => ({...prev, [bookingId]: ''}));
    playSoundEffect('notify');
  };

  const handleVerifyPickupOtp = async (dispatch: CourierDispatch, expectedOtp?: string) => {
    const key = dispatch.bookingId;
    const entered = (otpInputs[key] || '').trim();
    const expected = (expectedOtp || dispatch.pickupOtp || '').trim();
    const isValid = expected ? entered === expected : /^[0-9]{4,6}$/.test(entered);
    if (!isValid) {
      setOtpErrors((prev) => ({
        ...prev,
        [key]:
          lang === 'te'
            ? 'తప్పు OTP. కస్టమర్ చెప్పిన సరైన OTP ఎంటర్ చేయండి.'
            : 'Invalid OTP. Please enter the correct customer OTP.',
      }));
      playSoundEffect('alert');
      return;
    }
    setOtpErrors((prev) => ({...prev, [key]: ''}));
    setOtpInputs((prev) => {
      const copy = {...prev};
      delete copy[key];
      return copy;
    });
    triggerTripStartSoundOnce(key);
    if (onPickupDispatch) {
      await onPickupDispatch(dispatch);
    }
  };

  const handleSetBikeRiderStage = (bookingId: string, stage: 'ARRIVED' | 'WAITING') => {
    setBikeArrivalStages((prev) => {
      const next = {...prev, [bookingId]: stage};
      try {
        localStorage.setItem('sspart_bike_arrival_stages_v1', JSON.stringify(next));
      } catch {
        // ignore storage failure
      }
      return next;
    });
    setOtpErrors((prev) => ({...prev, [bookingId]: ''}));
    setBikeFlowMessages((prev) => ({
      ...prev,
      [bookingId]: {
        tone: 'info',
        text:
          stage === 'ARRIVED'
            ? lang === 'te'
              ? 'మీరు పికప్ లొకేషన్‌కు చేరుకున్నారు (Arrived). కస్టమర్ వచ్చిన తర్వాత OTP అడిగి ఎంటర్ చేయండి.'
              : 'You have arrived at pickup (Arrived). Ask the customer for their 4-digit OTP and enter it below.'
            : lang === 'te'
              ? 'కస్టమర్ కోసం వేచి ఉన్నారని (I am Waiting) అప్‌డేట్ అయింది.'
              : 'Updated status to I am Waiting for customer.',
      },
    }));
    playSoundEffect('notify');
  };

  const handleStartBikeRideWithOtp = async (dispatch: CourierDispatch, expectedOtp?: string) => {
    const key = dispatch.bookingId;
    const entered = (otpInputs[key] || '').trim();
    const expected = (expectedOtp || dispatch.pickupOtp || '').trim();

    if (entered.length !== 4) {
      setBikeFlowMessages((prev) => ({
        ...prev,
        [key]: {
          tone: 'error',
          text:
            lang === 'te'
              ? 'దయచేసి 4-అంకెల OTP ఎంటర్ చేయండి.'
              : 'Please enter the 4-digit OTP.',
        },
      }));
      playSoundEffect('alert');
      return;
    }

    const isValid = expected ? entered === expected : /^[0-9]{4}$/.test(entered);
    if (!isValid) {
      setBikeFlowMessages((prev) => ({
        ...prev,
        [key]: {
          tone: 'error',
          text:
            lang === 'te'
              ? 'తప్పు OTP! కస్టమర్ చెప్పిన సరైన OTP ను మళ్లీ చెక్ చేయండి.'
              : 'Incorrect OTP! Please verify the customer OTP and try again.',
        },
      }));
      playSoundEffect('alert');
      return;
    }

    setOtpErrors((prev) => ({...prev, [key]: ''}));
    setOtpInputs((prev) => {
      const copy = {...prev};
      delete copy[key];
      return copy;
    });
    setBikeFlowMessages((prev) => ({
      ...prev,
      [key]: {
        tone: 'success',
        text:
          lang === 'te'
            ? 'OTP ధృవీకరించబడింది! రైడ్ ప్రారంభమైంది (Ride Started).'
            : 'OTP verified! Ride Started.',
      },
    }));
    triggerTripStartSoundOnce(key);
    if (onPickupDispatch) {
      await onPickupDispatch(dispatch);
    }
  };

  const saveLeaveRequests = (next: PartnerLeaveEntry[]) => {
    setLeaveRequests(next);
    try {
      localStorage.setItem(STORAGE_KEYS.partnerLeaves, JSON.stringify(next));
    } catch {
      // ignore storage quota failure
    }
  };

  const handleSubmitLeaveRequest = (e: FormEvent) => {
    e.preventDefault();
    if (!partnerProfile) return;
    const cleanReason = leaveReason.trim();
    if (!cleanReason) {
      setLeaveFeedback({
        ok: false,
        msg: lang === 'te' ? 'సెలవు కారణం నమోదు చేయండి.' : 'Please enter your leave reason.',
      });
      return;
    }
    const entry: PartnerLeaveEntry = {
      id: `LV-${Date.now().toString(36).toUpperCase()}`,
      partnerUid: partnerProfile.uid,
      leaveDate,
      duration: leaveDuration,
      reason: cleanReason,
      status: 'submitted',
      createdAtLabel: new Date().toLocaleString(lang === 'te' ? 'te-IN' : 'en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      }),
      createdAtMs: Date.now(),
    };
    saveLeaveRequests([entry, ...leaveRequests]);
    setLeaveReason('');
    setLeaveFeedback({
      ok: true,
      msg:
        lang === 'te'
          ? 'మీ లీవ్ రిక్వెస్ట్ పంపబడింది.'
          : 'Your leave request has been submitted.',
    });
    onNotify?.(
      lang === 'te' ? 'మీ లీవ్ రిక్వెస్ట్ పంపబడింది.' : 'Leave request submitted.'
    );
  };

  const handleDeleteLeaveRequest = (id: string) => {
    saveLeaveRequests(leaveRequests.filter((item) => item.id !== id));
  };

  const regDocPreviewsRef = useRef(regDocPreviews);
  regDocPreviewsRef.current = regDocPreviews;

  useEffect(() => {
    return () => {
      Object.values(regDocPreviewsRef.current).forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
    };
  }, []);

  const handleRegDocumentChange = async (
    e: ChangeEvent<HTMLInputElement>,
    kind:
      | 'aadhaar'
      | 'aadhaarBack'
      | 'license'
      | 'licenseBack'
      | 'rc'
      | 'insurance'
      | 'fitness'
      | 'vehiclePhoto'
      | 'selfiePhoto'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAuthError('');
    setCompressingDoc(kind);
    const imagesOnly = kind === 'vehiclePhoto' || kind === 'selfiePhoto';
    try {
      const prepared = await prepareKycDocument(file, {
        maxDimension: 640,
        quality: 0.5,
        maxDataUrlLength: 115000,
        imagesOnly,
      });
      const previewUrl = prepared.isPdf
        ? ''
        : prepared.fallbackDataUrl || URL.createObjectURL(prepared.blob);
      setRegDocPreviews((prev) => {
        if (prev[kind]?.startsWith('blob:')) URL.revokeObjectURL(prev[kind]);
        return {...prev, [kind]: previewUrl};
      });
      setRegDocs((prev) => ({...prev, [kind]: prepared}));
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : lang === 'te'
            ? imagesOnly
              ? 'దయచేసి స్పష్టమైన ఫోటో (JPG/PNG) అప్‌లోడ్ చేయండి.'
              : 'దయచేసి స్పష్టమైన ఫోటో లేదా PDF అప్‌లోడ్ చేయండి.'
            : imagesOnly
              ? 'Please upload a clear photo (JPG or PNG).'
              : 'Please upload a valid clear image or PDF file.'
      );
    } finally {
      setCompressingDoc(null);
      e.target.value = '';
    }
  };

  const compressSelfieToBase64150 = async (file: File): Promise<{dataUrl: string; kb: number}> => {
    const SIZE = 150;
    const MAX_CHARS = 19500;
    const canvas = document.createElement('canvas');
    canvas.width = SIZE;
    canvas.height = SIZE;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, SIZE, SIZE);

    let drew = false;
    if (typeof createImageBitmap === 'function') {
      try {
        const bitmap = await createImageBitmap(file, {imageOrientation: 'from-image'});
        try {
          const srcW = bitmap.width;
          const srcH = bitmap.height;
          const side = Math.min(srcW, srcH);
          const sx = Math.max(0, (srcW - side) / 2);
          const sy = Math.max(0, (srcH - side) / 2);
          ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, SIZE, SIZE);
          drew = true;
        } finally {
          bitmap.close?.();
        }
      } catch {
        // Fallback to HTMLImageElement below
      }
    }

    if (!drew) {
      const imgUrl = URL.createObjectURL(file);
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Image load failed'));
          el.src = imgUrl;
        });
        const srcW = img.naturalWidth || img.width;
        const srcH = img.naturalHeight || img.height;
        const side = Math.min(srcW, srcH);
        const sx = Math.max(0, (srcW - side) / 2);
        const sy = Math.max(0, (srcH - side) / 2);
        ctx.drawImage(img, sx, sy, side, side, 0, 0, SIZE, SIZE);
      } finally {
        URL.revokeObjectURL(imgUrl);
      }
    }

    let dataUrl = '';
    for (const q of [0.5, 0.45, 0.4, 0.35, 0.3, 0.25]) {
      dataUrl = canvas.toDataURL('image/jpeg', q);
      if (dataUrl.length <= MAX_CHARS) break;
    }
    if (!dataUrl || !dataUrl.startsWith('data:image/jpeg;base64,')) {
      throw new Error('Compression failed');
    }
    if (dataUrl.length > MAX_CHARS) {
      throw new Error(
        lang === 'te'
          ? 'సెల్ఫీ ఫోటో పరిమితి కంటే పెద్దగా ఉంది. మరొక స్పష్టమైన ఫోటో తీసుకోండి.'
          : 'Selfie exceeds size limit after compression. Please try another photo.'
      );
    }
    const approxBytes = Math.round(((dataUrl.length - dataUrl.indexOf(',') - 1) * 3) / 4);
    return {dataUrl, kb: Math.max(0.1, Number((approxBytes / 1024).toFixed(1)))};
  };

  const handleOfflineSelfieChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setRegSelfieError(
        lang === 'te' ? 'దయచేసి ఇమేజ్ ఫైల్ మాత్రమే ఎంచుకోండి.' : 'Please select an image file.'
      );
      return;
    }
    setRegSelfieError('');
    setRegSelfieCompressing(true);
    try {
      const {dataUrl, kb} = await compressSelfieToBase64150(file);
      setRegSelfieBase64(dataUrl);
      setRegSelfieKb(kb);
    } catch (err) {
      setRegSelfieError(
        err instanceof Error && err.message
          ? err.message
          : lang === 'te'
            ? 'సెల్ఫీ ప్రాసెస్ కాలేదు. మళ్లీ ప్రయత్నించండి.'
            : 'Could not process selfie. Please try again.'
      );
    } finally {
      setRegSelfieCompressing(false);
    }
  };

  const submitPartnerRegistration = async () => {
    setAuthError('');
    const name = regName.trim();
    const phone = regPhone.replace(/\D/g, '');

    if (!name || phone.length !== 10) {
      setAuthError(
        lang === 'te'
          ? 'దయచేసి డ్రైవర్ పూర్తి పేరు మరియు 10 అంకెల మొబైల్ నెంబర్ నమోదు చేయండి.'
          : 'Please enter Driver Full Name and a valid 10-digit Mobile Phone Number.'
      );
      return;
    }

    const cleanPassword = regPassword.trim();
    if (cleanPassword.length < 6) {
      setAuthError(
        lang === 'te'
          ? 'దయచేసి కనీసం 6 అంకెలు లేదా అక్షరాల పాస్‌వర్డ్ / PIN సెట్ చేయండి.'
          : 'Please create a password / PIN of at least 6 characters.'
      );
      return;
    }

    if (regSelectedVehicles.length === 0) {
      setAuthError(
        lang === 'te'
          ? 'దయచేసి కనీసం ఒక వాహన రకం (Auto Trolley లేదా Truck) ఎంచుకోండి.'
          : 'Please select at least one vehicle type (Auto Trolley or Truck).'
      );
      return;
    }

    const allCargoModels = [...AUTO_TROLLEY_MODELS, ...BIG_TRUCK_MODELS];
    const autoModelIds = new Set(AUTO_TROLLEY_MODELS.map((m) => m.id));
    const truckModelIds = new Set(BIG_TRUCK_MODELS.map((m) => m.id));
    const hasTruckModel = regSelectedVehicles.some((id) => truckModelIds.has(id));
    const hasAutoModel = regSelectedVehicles.some((id) => autoModelIds.has(id));
    const resolvedCategory: 'auto_trolley' | 'big_truck' =
      regVehicleCategory === 'big_truck' && hasTruckModel
        ? 'big_truck'
        : regVehicleCategory === 'auto_trolley' && hasAutoModel
          ? 'auto_trolley'
          : hasTruckModel
            ? 'big_truck'
            : 'auto_trolley';
    const primaryModel =
      regSelectedVehicles
        .map((id) => allCargoModels.find((m) => m.id === id))
        .find((m) =>
          resolvedCategory === 'big_truck'
            ? m && truckModelIds.has(m.id)
            : m && autoModelIds.has(m.id)
        ) ||
      allCargoModels.find((m) => m.id === regSelectedVehicles[0]);
    const roleSpecialty =
      resolvedCategory === 'big_truck'
        ? {en: 'Big Truck Captain', te: 'బిగ్ ట్రక్ కెప్టెన్'}
        : {en: 'Auto Trolley Captain', te: 'ఆటో ట్రాలీ కెప్టెన్'};
    const vehicleTypeValue = primaryModel?.labelEn || roleSpecialty.en;

    const res = await onRegisterPartner({
      name,
      phone,
      serviceScope: resolvedCategory,
      specialty: roleSpecialty.en,
      specialtyTe: roleSpecialty.te,
      vehicleCategory: resolvedCategory,
      vehicleType: vehicleTypeValue,
      selectedVehicles: regSelectedVehicles,
      selfieUrl: regSelfieBase64 || undefined,
      vehicleModelId: primaryModel?.id,
      vehicleModelLabel: primaryModel?.labelEn,
      vehicleModelLabelTe: primaryModel?.labelTe,
      truckSize: resolvedCategory === 'big_truck' && regTruckSize ? regTruckSize : undefined,
      password: cleanPassword,
      kycStatus: 'pending_offline',
    });
    if (res.ok && res.partner) {
      setNewlyRegisteredPartner(res.partner);
      setRegName('');
      setRegEmail('');
      setRegPhone('');
      setRegArea('');
      setRegBike('');
      setRegVehicleModelId('');
      setRegTruckSize('');
      setRegSelectedVehicles([]);
      setRegSelfieBase64('');
      setRegSelfieKb(null);
      setRegSelfieError('');
      setRegHouseAddress('');
      Object.values(regDocPreviews).forEach((url) => {
        if (url.startsWith('blob:')) URL.revokeObjectURL(url);
      });
      setRegDocs({
        aadhaar: null,
        aadhaarBack: null,
        license: null,
        licenseBack: null,
        rc: null,
        insurance: null,
        fitness: null,
        vehiclePhoto: null,
        selfiePhoto: null,
      });
      setRegDocPreviews({
        aadhaar: '',
        aadhaarBack: '',
        license: '',
        licenseBack: '',
        rc: '',
        insurance: '',
        fitness: '',
        vehiclePhoto: '',
        selfiePhoto: '',
      });
      setRegPassword('');
    } else if (res.error) {
      setAuthError(res.error);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await submitPartnerRegistration();
  };

  const isDeliveryDevBypass = loginIdOrPhone.replace(/\D/g, '').slice(-10) === DEV_BYPASS_PHONE;
  const isTechDevBypass = techLoginIdOrPhone.replace(/\D/g, '').slice(-10) === DEV_BYPASS_PHONE;

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    unlockAudioContext();
    setAuthError('');
    setResetSuccessNotice('');
    if (!loginIdOrPhone.trim()) {
      setAuthError(t.partnerInvalidCredentialsError);
      return;
    }
    const res = await onLoginPartner(loginIdOrPhone, loginPassword, 'delivery');
    if (res.ok) {
      setLoginIdOrPhone('');
      setLoginPassword('');
    } else {
      setAuthError(res.error || t.partnerInvalidCredentialsError);
    }
  };

  const handleTechLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    unlockAudioContext();
    setTechAuthError('');
    setResetSuccessNotice('');
    if (!techLoginIdOrPhone.trim() || (!isTechDevBypass && !techLoginPassword)) {
      setTechAuthError(t.partnerInvalidCredentialsError);
      return;
    }
    const res = await onLoginPartner(techLoginIdOrPhone, techLoginPassword, 'technician');
    if (res.ok) {
      setTechLoginIdOrPhone('');
      setTechLoginPassword('');
    } else {
      setTechAuthError(res.error || t.partnerInvalidCredentialsError);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setResetSuccessNotice('');
    const digits = resetPhone.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10 || !resetVerify.trim()) {
      setAuthError(t.partnerResetVerifyError);
      return;
    }
    if (resetNewPwd.length < 6) {
      setAuthError(t.partnerPasswordMinError);
      return;
    }
    if (resetNewPwd !== resetConfirmPwd) {
      setAuthError(t.partnerResetMismatchError);
      return;
    }
    const res = await onResetPartnerPassword({
      phone: digits,
      verificationCode: resetVerify.trim(),
      newPassword: resetNewPwd,
    });
    if (res.ok) {
      playSoundEffect('success');
      setLoginIdOrPhone(digits);
      setLoginPassword('');
      setResetPhone('');
      setResetVerify('');
      setResetNewPwd('');
      setResetConfirmPwd('');
      setForgotMode(false);
      setResetSuccessNotice(t.partnerResetSuccessToast);
    } else {
      setAuthError(res.error || t.partnerResetVerifyError);
    }
  };

  const buildNewIdWhatsappUrl = (partner: PartnerProfile) => {
    const scopeHay = `${partner.role || ''} ${partner.serviceScope || ''} ${partner.specialty || ''} ${partner.specialtyTe || ''}`.toLowerCase();
    const isTech = partner.role === 'technician' || scopeHay.includes('tech');
    const isTrolley = !isTech && scopeHay.includes('trolley');
    const isTruck = !isTech && !isTrolley && scopeHay.includes('truck');
    const vehicleModel =
      partner.vehicleModelLabelTe?.trim() || partner.vehicleModelLabel?.trim() || '';
    const truckSizeSuffix = partner.truckSize ? ` • ${partner.truckSize}` : '';
    const cleanVehicleNo = (partner.bikeNumber || '').trim();
    const baseLines = [
      `🆔 ID: ${partner.partnerId}`,
      `👤 పేరు: ${partner.name}`,
      `📞 ఫోన్: ${partner.phone}`,
      `📍 ప్రాంతం: ${partner.area}`,
    ];

    let header = '🛵 *MitroSpot - కొత్త డెలివరీ పార్టనర్ ID*';
    const extraLines: string[] = [];

    if (isTrolley) {
      header = '🛺 *MitroSpot - కొత్త ఆటో ట్రాలీ పార్టనర్ ID*';
      const modelPart = vehicleModel ? ` (${vehicleModel})` : '';
      if (cleanVehicleNo) {
        extraLines.push(`🛺 ఆటో ట్రాలీ${modelPart}: ${cleanVehicleNo}`);
      } else if (vehicleModel) {
        extraLines.push(`🛺 ఆటో ట్రాలీ: ${vehicleModel}`);
      }
    } else if (isTruck) {
      header = '🚚 *MitroSpot - కొత్త బిగ్ ట్రక్ పార్టనర్ ID*';
      const modelPart = vehicleModel ? ` (${vehicleModel}${truckSizeSuffix})` : truckSizeSuffix ? ` (${partner.truckSize})` : '';
      if (cleanVehicleNo) {
        extraLines.push(`🚚 బిగ్ ట్రక్${modelPart}: ${cleanVehicleNo}`);
      } else if (vehicleModel) {
        extraLines.push(`🚚 బిగ్ ట్రక్: ${vehicleModel}${truckSizeSuffix}`);
      }
    } else if (isTech) {
      header = '🛠️ *MitroSpot - కొత్త టెక్నీషియన్ ID*';
      extraLines.push('🔧 సర్వీస్: హోమ్ టెక్నీషియన్');
      if (cleanVehicleNo && cleanVehicleNo.toUpperCase() !== 'N/A') {
        extraLines.push(`🛵 వాహనం: ${cleanVehicleNo}`);
      }
    } else {
      if (cleanVehicleNo) {
        extraLines.push(`🏍️ బైక్: ${cleanVehicleNo}`);
      }
    }

    const msg = [header, ...baseLines, ...extraLines].join('\n');
    return `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(msg)}`;
  };

  const buildOrderAcceptWhatsappUrl = (order: CourierDispatch, partner: PartnerProfile) => {
    const isSvc = order.bookingType === 'service';
    const isBike = !isSvc && order.serviceId === 'spot_bike_ride';
    const effectiveId =
      partner.isDualRoleTest || partner.uid === PARTNER_TEST_UID
        ? isSvc
          ? PARTNER_TEST_TECH_ID
          : PARTNER_TEST_ID
        : partner.partnerId;
    const msg = isSvc
      ? `✅ *టెక్నీషియన్ బుకింగ్ యాక్సెప్ట్ చేయబడింది!*\n🛠️ సర్వీస్: ${order.serviceEn || order.serviceTe || 'Service'}\n📦 ఆర్డర్ ID: #ORD-${order.orderNumber}\n👷 టెక్నీషియన్: ${partner.name} (${effectiveId})\n📞 ఫోన్: ${partner.phone}\n📍 కస్టమర్ అడ్రస్: ${order.address || order.pickupLocality}\n💰 విజిటింగ్ ఛార్జ్: ₹${order.estimatedAmount}`
      : isBike
        ? `✅ *స్పాట్ బైక్ రైడ్ యాక్సెప్ట్ చేయబడింది!*\n🏍️ రైడ్ ID: #ORD-${order.orderNumber}\n🛵 డ్రైవర్: ${partner.name} (${effectiveId})\n📞 ఫోన్: ${partner.phone}\n📍 పికప్: ${order.pickupLocality}\n🏁 డ్రాప్: ${order.dropLocality}\n💰 అంచనా ఛార్జ్: ₹${order.estimatedAmount}`
        : `✅ *డెలివరీ ఆర్డర్ యాక్సెప్ట్ చేయబడింది!*\n📦 ఆర్డర్ ID: #ORD-${order.orderNumber}\n🛵 రైడర్: ${partner.name} (${effectiveId})\n📞 ఫోన్: ${partner.phone}\n📍 రూట్: ${order.pickupLocality} ➔ ${order.dropLocality}\n💰 ఛార్జ్: ₹${order.estimatedAmount}`;
    return `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(msg)}`;
  };

  const hasSession = Boolean(partnerProfile && isPartnerLoggedIn);

  const renderDispatchCard = (dispatch: CourierDispatch, prefix: string) => {
    if (!partnerProfile || !dispatch || typeof dispatch !== 'object') return null;
    const matchedBooking = safeAcceptedBookings.find(
      (b) =>
        Boolean(b && typeof b === 'object') &&
        ((b.docId && b.docId === dispatch.bookingId) ||
          (b.bookingId && b.bookingId === dispatch.bookingId) ||
          (typeof dispatch.orderNumber === 'number' && b.orderNumber === dispatch.orderNumber))
    );
    const pickupLabel = matchedBooking?.pickupLocality || dispatch.pickupLocality || dispatch.pickup || '';
    const dropLabel = matchedBooking?.dropLocality || dispatch.dropLocality || dispatch.drop || '';
    const itemNotes = matchedBooking?.notes || dispatch.itemSummary || dispatch.courierMode;
    const customerNameDisplay =
      matchedBooking?.senderName ||
      dispatch.senderName ||
      matchedBooking?.customer ||
      dispatch.customerName ||
      'Customer';
    const customerPhoneDisplay =
      matchedBooking?.senderPhone ||
      dispatch.senderPhone ||
      matchedBooking?.phone ||
      dispatch.customerPhone ||
      '';
    const senderPhoneDigits = customerPhoneDisplay.replace(/\D/g, '').slice(-10);
    const rawReceiverName = (matchedBooking?.receiverName || dispatch.receiverName || '').trim();
    const rawReceiverPhone = (matchedBooking?.receiverPhone || dispatch.receiverPhone || '')
      .replace(/\D/g, '')
      .slice(-10);
    const explicitSelfBooking =
      typeof matchedBooking?.isSelfBooking === 'boolean'
        ? matchedBooking.isSelfBooking
        : typeof dispatch.isSelfBooking === 'boolean'
          ? dispatch.isSelfBooking
          : undefined;
    const isSelfBookingDisplay =
      explicitSelfBooking !== undefined
        ? explicitSelfBooking
        : !rawReceiverPhone ||
          (rawReceiverPhone === senderPhoneDigits &&
            (!rawReceiverName ||
              rawReceiverName.toLowerCase() === customerNameDisplay.trim().toLowerCase()));
    const receiverNameDisplay = isSelfBookingDisplay
      ? ''
      : rawReceiverName && rawReceiverName.toLowerCase() !== customerNameDisplay.trim().toLowerCase()
        ? rawReceiverName
        : explicitSelfBooking === false && rawReceiverName
          ? rawReceiverName
          : '';
    const receiverPhoneDisplay = isSelfBookingDisplay
      ? ''
      : rawReceiverPhone && rawReceiverPhone !== senderPhoneDigits
        ? rawReceiverPhone
        : explicitSelfBooking === false
          ? rawReceiverPhone
          : '';
    const isHighlighted = highlightedBookingId === dispatch.bookingId;
    const isServiceOrder = dispatch.bookingType === 'service';
    const isBikeRide =
      !isServiceOrder &&
      (dispatch.serviceId === 'spot_bike_ride' || matchedBooking?.serviceId === 'spot_bike_ride');
    const customerAddressDisplay =
      matchedBooking?.address || dispatch.address || pickupLabel || 'Hyderabad';

    const exactPickupCoord: Coord | null =
      typeof matchedBooking?.pickupLat === 'number' && typeof matchedBooking?.pickupLng === 'number'
        ? {lat: matchedBooking.pickupLat, lng: matchedBooking.pickupLng}
        : typeof dispatch.pickupLat === 'number' && typeof dispatch.pickupLng === 'number'
          ? {lat: dispatch.pickupLat, lng: dispatch.pickupLng}
          : tryResolveLocalityCoord(isServiceOrder ? customerAddressDisplay : pickupLabel);
    const exactDropCoord: Coord | null =
      typeof matchedBooking?.dropLat === 'number' && typeof matchedBooking?.dropLng === 'number'
        ? {lat: matchedBooking.dropLat, lng: matchedBooking.dropLng}
        : typeof dispatch.dropLat === 'number' && typeof dispatch.dropLng === 'number'
          ? {lat: dispatch.dropLat, lng: dispatch.dropLng}
          : tryResolveLocalityCoord(dropLabel);

    const pickupCoord: Coord = exactPickupCoord ?? resolveLocalityCoord(pickupLabel);
    const dropCoord: Coord = exactDropCoord ?? resolveLocalityCoord(dropLabel);

    const pickupTarget: Coord | string = exactPickupCoord ?? (pickupLabel || 'Hyderabad');
    const dropTarget: Coord | string = exactDropCoord ?? (dropLabel || 'Hyderabad');
    const serviceTarget: Coord | string = exactPickupCoord ?? customerAddressDisplay;

    const fullRouteUrl = isServiceOrder
      ? buildDirectionsUrl(riderCoords ?? undefined, serviceTarget)
      : riderCoords
        ? buildDirectionsUrl(riderCoords, dropTarget, [pickupTarget])
        : buildDirectionsUrl(pickupTarget, dropTarget);
    const pickupNavUrl = buildDirectionsUrl(riderCoords ?? undefined, pickupTarget);
    const dropNavUrl = buildDirectionsUrl(riderCoords ?? undefined, dropTarget);
    const isClaimingThis =
      claimingDispatchId === dispatch.docId || claimingDispatchId === dispatch.bookingId;
    const isOtpVerified =
      isServiceOrder ||
      isBikeRide ||
      dispatch.status === 'picked_up' ||
      dispatch.status === 'out_for_delivery' ||
      isDeliveredDone(dispatch.status);
    const isItemReceived = isOtpVerified || itemReceivedIds.includes(dispatch.bookingId);
    const expectedPickupOtp = (matchedBooking?.pickupOtp || dispatch.pickupOtp || '').trim();
    const enteredOtpValue = otpInputs[dispatch.bookingId] || '';
    const otpErrorMsg = otpErrors[dispatch.bookingId] || '';
    const serviceLabel =
      (lang === 'te'
        ? matchedBooking?.serviceTe || dispatch.serviceTe || matchedBooking?.serviceEn || dispatch.serviceEn
        : matchedBooking?.serviceEn || dispatch.serviceEn || matchedBooking?.serviceTe || dispatch.serviceTe) ||
      (lang === 'te' ? 'టెక్నీషియన్ సర్వీస్' : 'Technician Service');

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
              {!isServiceOrder && (
                <>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-600">
                    {dispatch.distanceKm} km
                  </span>
                </>
              )}
              {isServiceOrder && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-orange-50 border border-orange-200 text-[#EA580C] text-[11px] font-bold">
                  <Wrench className="w-3 h-3" />
                  <span>{serviceLabel}</span>
                </span>
              )}
              {isBikeRide && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[#1D4ED8] text-[11px] font-bold">
                  <Bike className="w-3 h-3" />
                  <span>{lang === 'te' ? 'స్పాట్ బైక్ రైడ్' : 'Spot Bike Ride'}</span>
                </span>
              )}
              {dispatch.status === 'accepted' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.statusAccepted}</span>
                </span>
              )}
              {dispatch.status === 'picked_up' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-blue-700">
                  <Package className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.statusPickedUp}</span>
                </span>
              )}
              {dispatch.status === 'out_for_delivery' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-orange-700">
                  <Bike className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.statusOutForDelivery}</span>
                </span>
              )}
              {isDeliveredDone(dispatch.status) && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{isServiceOrder ? t.statusCompleted : t.statusDelivered}</span>
                </span>
              )}
              {dispatch.status === 'cancelled' && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700">
                  <XCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.statusCancelled}</span>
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

            {matchedBooking ||
            dispatch.senderName ||
            dispatch.senderPhone ||
            dispatch.customerName ||
            dispatch.customerPhone ||
            dispatch.receiverName ||
            dispatch.receiverPhone ? (
              <div className="space-y-2.5">
                {!isServiceOrder && !isBikeRide ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg p-2.5">
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-emerald-800 uppercase tracking-wide">
                          {lang === 'te' ? 'పికప్ (సెండర్)' : 'Pickup From (Sender)'}
                        </p>
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {customerNameDisplay}
                        </p>
                        {senderPhoneDigits && (
                          <p className="font-mono text-xs font-semibold text-slate-700 mt-0.5">
                            <a
                              href={`tel:${senderPhoneDigits}`}
                              className="hover:underline text-emerald-800"
                            >
                              {senderPhoneDigits}
                            </a>
                          </p>
                        )}
                      </div>
                      {senderPhoneDigits && (
                        <a
                          href={`tel:${senderPhoneDigits}`}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span>{lang === 'te' ? 'సెండర్‌కి కాల్' : 'Call Sender'}</span>
                        </a>
                      )}
                    </div>

                    {isSelfBookingDisplay ? (
                      <p className="px-2.5 py-2 rounded-lg bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900">
                        {lang === 'te'
                          ? 'హ్యాండోవర్: స్వయంగా (Self — సెండరే)'
                          : 'Handover: Self (same as sender)'}
                      </p>
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-2 bg-blue-50/80 border border-blue-200 rounded-lg p-2.5">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-blue-900 uppercase tracking-wide">
                            {lang === 'te' ? 'హ్యాండోవర్ (రిసీవర్)' : 'Handover To (Receiver)'}
                          </p>
                          <p className="text-sm font-bold text-slate-900 truncate">
                            {receiverNameDisplay || (lang === 'te' ? 'రిసీవర్ వివరాలు' : 'Receiver')}
                          </p>
                          {receiverPhoneDisplay && (
                            <p className="font-mono text-xs font-semibold text-blue-900 mt-0.5">
                              <a
                                href={`tel:${receiverPhoneDisplay}`}
                                className="hover:underline"
                              >
                                {receiverPhoneDisplay}
                              </a>
                            </p>
                          )}
                        </div>
                        {receiverPhoneDisplay && (
                          <a
                            href={`tel:${receiverPhoneDisplay}`}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span>{lang === 'te' ? 'రిసీవర్‌కి కాల్' : 'Call Receiver'}</span>
                          </a>
                        )}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-white border border-emerald-200 rounded-lg p-2.5">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-500">
                        {lang === 'te' ? 'కస్టమర్ పేరు' : 'Customer Name'}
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
                )}

                {isServiceOrder ? (
                  <div className="space-y-2 text-slate-800">
                    <p className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" strokeWidth={2.3} />
                      <span>
                        <strong>{t.addressLabel}:</strong> {customerAddressDisplay}
                      </span>
                    </p>
                    {(dispatch.timeSlot || matchedBooking?.timeSlot) && (
                      <p className="flex items-start gap-2 text-slate-700">
                        <Clock className="w-4 h-4 text-[#1D6FB8] shrink-0 mt-0.5" />
                        <span>
                          <strong>{t.partnerPreferredSlotLabel}:</strong>{' '}
                          {dispatch.timeSlot || matchedBooking?.timeSlot}
                        </span>
                      </p>
                    )}
                    {itemNotes && (
                      <p className="flex items-start gap-2 text-slate-700">
                        <Wrench className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                        <span>
                          <strong>{t.partnerItemLabel}:</strong> {itemNotes}
                        </span>
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="space-y-2 text-slate-800">
                      <p className="flex items-start gap-2">
                        <CircleDot className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                        <span className="min-w-0 break-all">
                          <strong>{t.partnerPickupLabel}:</strong>{' '}
                          {pickupLabel.startsWith('http') ? (
                            <a
                              href={pickupLabel}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#1D6FB8] underline font-semibold"
                            >
                              {pickupLabel}
                            </a>
                          ) : (
                            pickupLabel
                          )}
                        </span>
                      </p>

                      {!isBikeRide && (
                        <>
                          <p className="flex items-start gap-2">
                            <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                            <span className="min-w-0 break-all">
                              <strong>{lang === 'te' ? 'డ్రాపింగ్' : t.partnerDropLabel}:</strong>{' '}
                              {dropLabel.startsWith('http') ? (
                                <a
                                  href={dropLabel}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#1D6FB8] underline font-semibold"
                                >
                                  {dropLabel}
                                </a>
                              ) : (
                                dropLabel
                              )}
                            </span>
                          </p>
                          <div className="grid grid-cols-2 gap-2 pt-0.5">
                            <a
                              href={pickupNavUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                            >
                              <span aria-hidden="true">📍</span>
                              <span>{lang === 'te' ? 'పికప్' : 'Pickup'}</span>
                            </a>
                            <a
                              href={dropNavUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                            >
                              <span aria-hidden="true">🏁</span>
                              <span>{lang === 'te' ? 'డ్రాపింగ్' : 'Drop'}</span>
                            </a>
                          </div>
                        </>
                      )}

                      {isBikeRide ? (
                        <div className="rounded-2xl bg-white border border-slate-300 p-3.5 text-slate-900 shadow-xs space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-extrabold text-slate-900">
                              {lang === 'te'
                                ? 'యాక్టివ్ బైక్ రైడ్ (Rider Only)'
                                : 'Active Bike Ride (Rider Only)'}
                            </h4>
                            <span
                              className={`text-[11px] font-extrabold px-2 py-0.5 rounded-md ${
                                isDeliveredDone(dispatch.status)
                                  ? 'bg-indigo-100 text-indigo-800'
                                  : dispatch.status === 'picked_up' ||
                                      dispatch.status === 'out_for_delivery'
                                    ? 'bg-emerald-100 text-[#16a34a]'
                                    : bikeArrivalStages[dispatch.bookingId] === 'ARRIVED'
                                      ? 'bg-blue-100 text-[#2563eb]'
                                      : bikeArrivalStages[dispatch.bookingId] === 'WAITING'
                                        ? 'bg-amber-100 text-[#d97706]'
                                        : 'bg-sky-100 text-[#0369a1]'
                              }`}
                            >
                              {isDeliveredDone(dispatch.status)
                                ? 'COMPLETED'
                                : dispatch.status === 'picked_up' ||
                                    dispatch.status === 'out_for_delivery'
                                  ? 'RIDE_STARTED'
                                  : bikeArrivalStages[dispatch.bookingId] || 'ACCEPTED'}
                            </span>
                          </div>

                          <div className="text-xs leading-relaxed bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1">
                            <p className="truncate">
                              <strong>{lang === 'te' ? 'పికప్' : 'Pickup'}:</strong>{' '}
                              {pickupLabel}
                            </p>
                            <p className="truncate">
                              <strong>{lang === 'te' ? 'డ్రాప్' : 'Drop'}:</strong>{' '}
                              {dropLabel}
                            </p>
                            <p>
                              <strong>{lang === 'te' ? 'స్టేటస్' : 'Status'}:</strong>{' '}
                              <span
                                className={`font-extrabold ${
                                  isDeliveredDone(dispatch.status)
                                    ? 'text-indigo-700'
                                    : dispatch.status === 'picked_up' ||
                                        dispatch.status === 'out_for_delivery'
                                      ? 'text-[#16a34a]'
                                      : bikeArrivalStages[dispatch.bookingId] === 'ARRIVED'
                                        ? 'text-[#2563eb]'
                                        : bikeArrivalStages[dispatch.bookingId] === 'WAITING'
                                          ? 'text-[#d97706]'
                                          : 'text-[#0369a1]'
                                }`}
                              >
                                {isDeliveredDone(dispatch.status)
                                  ? 'COMPLETED'
                                  : dispatch.status === 'picked_up' ||
                                      dispatch.status === 'out_for_delivery'
                                    ? 'RIDE_STARTED'
                                    : bikeArrivalStages[dispatch.bookingId] || 'ACCEPTED'}
                              </span>
                            </p>
                          </div>

                          {dispatch.status === 'accepted' && (
                            <>
                              <div className="grid grid-cols-2 gap-2">
                                <button
                                  type="button"
                                  disabled={isClaimingThis}
                                  onClick={() =>
                                    handleSetBikeRiderStage(dispatch.bookingId, 'ARRIVED')
                                  }
                                  className={`min-h-[42px] px-3 py-2 rounded-xl text-white font-bold text-xs sm:text-sm cursor-pointer tap-spring transition-all ${
                                    bikeArrivalStages[dispatch.bookingId] === 'ARRIVED'
                                      ? 'bg-[#1D4ED8] ring-2 ring-blue-300'
                                      : 'bg-[#2563EB] hover:bg-[#1D4ED8]'
                                  }`}
                                >
                                  Arrived
                                </button>
                                <button
                                  type="button"
                                  disabled={isClaimingThis}
                                  onClick={() =>
                                    handleSetBikeRiderStage(dispatch.bookingId, 'WAITING')
                                  }
                                  className={`min-h-[42px] px-3 py-2 rounded-xl text-white font-bold text-xs sm:text-sm cursor-pointer tap-spring transition-all ${
                                    bikeArrivalStages[dispatch.bookingId] === 'WAITING'
                                      ? 'bg-[#D97706] ring-2 ring-amber-300'
                                      : 'bg-[#F59E0B] hover:bg-[#D97706]'
                                  }`}
                                >
                                  I am Waiting
                                </button>
                              </div>

                              {(bikeArrivalStages[dispatch.bookingId] === 'ARRIVED' ||
                                bikeArrivalStages[dispatch.bookingId] === 'WAITING') && (
                                <div className="border-t border-slate-200 pt-3 space-y-2">
                                  <label className="block text-xs font-bold text-slate-700">
                                    {lang === 'te'
                                      ? 'కస్టమర్ చెప్పిన 4-అంకెల OTP ఎంటర్ చేయండి:'
                                      : "Enter customer's 4-digit OTP:"}
                                  </label>
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="text"
                                      inputMode="numeric"
                                      maxLength={4}
                                      value={enteredOtpValue}
                                      onChange={(e) => {
                                        const val = e.target.value.replace(/\D/g, '').slice(0, 4);
                                        setOtpInputs((prev) => ({
                                          ...prev,
                                          [dispatch.bookingId]: val,
                                        }));
                                        if (bikeFlowMessages[dispatch.bookingId]?.tone === 'error') {
                                          setBikeFlowMessages((prev) => {
                                            const copy = {...prev};
                                            delete copy[dispatch.bookingId];
                                            return copy;
                                          });
                                        }
                                      }}
                                      placeholder={lang === 'te' ? 'ఉదా: 4582' : 'e.g. 4582'}
                                      className="flex-1 min-w-0 h-11 px-3 rounded-xl border border-slate-300 bg-white font-mono text-base font-extrabold tracking-[0.25em] text-center text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                    <button
                                      type="button"
                                      disabled={isClaimingThis}
                                      onClick={() =>
                                        void handleStartBikeRideWithOtp(
                                          dispatch,
                                          expectedPickupOtp
                                        )
                                      }
                                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] disabled:bg-slate-400 text-white font-extrabold text-xs sm:text-sm whitespace-nowrap shrink-0 cursor-pointer tap-spring"
                                    >
                                      {isClaimingThis
                                        ? lang === 'te'
                                          ? 'ప్రారంభమవుతోంది...'
                                          : 'Starting...'
                                        : 'Start Ride'}
                                    </button>
                                  </div>
                                </div>
                              )}
                            </>
                          )}

                          {bikeFlowMessages[dispatch.bookingId]?.text && (
                            <p
                              role="status"
                              className={`text-xs font-bold leading-snug ${
                                bikeFlowMessages[dispatch.bookingId].tone === 'error'
                                  ? 'text-[#dc2626]'
                                  : bikeFlowMessages[dispatch.bookingId].tone === 'success'
                                    ? 'text-[#16a34a]'
                                    : 'text-[#0f766e]'
                              }`}
                            >
                              {bikeFlowMessages[dispatch.bookingId].text}
                            </p>
                          )}

                          {isAssignedActive(dispatch.status) &&
                            onCancelDispatch &&
                            cancellingDispatchId === dispatch.bookingId && (
                              <RideCancelPanel
                                lang={lang}
                                defaultRole="rider"
                                bookingId={dispatch.bookingId}
                                trackingId={dispatch.trackingId}
                                bookingLabel={`#${dispatch.trackingId || `SSP-${dispatch.orderNumber}`}`}
                                isSubmitting={isClaimingThis}
                                onClose={() => setCancellingDispatchId(null)}
                                onConfirmCancel={async ({cancelledBy, reason}) => {
                                  await onCancelDispatch(dispatch, {cancelledBy, reason});
                                  setCancellingDispatchId(null);
                                }}
                              />
                            )}
                        </div>
                      ) : !isItemReceived ? (
                        <div className="p-3 rounded-xl bg-slate-900 text-slate-100 border border-dashed border-sky-400/50 space-y-2">
                          <p className="text-xs font-medium text-sky-200 leading-relaxed">
                            {lang === 'te'
                              ? 'పికప్ వద్ద ఐటెం రిసీవ్ చేసుకున్న తర్వాత మార్క్ చేసి కస్టమర్ OTP ఎంటర్ చేయండి.'
                              : 'After receiving the parcel at pickup, mark Item Received and enter Customer OTP.'}
                          </p>
                          <button
                            type="button"
                            disabled={isClaimingThis}
                            onClick={() => handleMarkItemReceived(dispatch.bookingId)}
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-600 text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer tap-spring shadow-sm"
                          >
                            {lang === 'te'
                              ? 'ఐటెం రిసీవ్ చేసుకున్నాను'
                              : 'Item Received'}
                          </button>
                        </div>
                      ) : !isOtpVerified ? (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
                          <p className="text-xs font-bold text-amber-950 leading-relaxed flex items-start gap-1.5">
                            <KeyRound className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                            <span>
                              {lang === 'te'
                                ? 'ఐటెం రిసీవ్ అయింది — కస్టమర్ చెప్పిన OTP ఎంటర్ చేయండి:'
                                : 'Item Received — Enter Customer OTP:'}
                            </span>
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={enteredOtpValue}
                              onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                                setOtpInputs((prev) => ({...prev, [dispatch.bookingId]: val}));
                                if (otpErrorMsg) {
                                  setOtpErrors((prev) => ({...prev, [dispatch.bookingId]: ''}));
                                }
                              }}
                              placeholder={lang === 'te' ? 'కస్టమర్ OTP' : 'Customer OTP'}
                              className="flex-1 min-w-[120px] h-10 px-3 rounded-xl bg-white border border-amber-300 font-mono text-sm font-extrabold tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                            <button
                              type="button"
                              disabled={isClaimingThis}
                              onClick={() =>
                                void handleVerifyPickupOtp(dispatch, expectedPickupOtp)
                              }
                              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] disabled:bg-slate-400 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer tap-spring"
                            >
                              {isClaimingThis
                                ? lang === 'te'
                                  ? 'వెరిఫై అవుతోంది...'
                                  : 'Verifying...'
                                : lang === 'te'
                                  ? 'OTP కన్ఫర్మ్'
                                  : 'Confirm OTP'}
                            </button>
                          </div>
                          {otpErrorMsg && (
                            <p role="alert" className="text-xs font-bold text-rose-700">
                              {otpErrorMsg}
                            </p>
                          )}
                        </div>
                      ) : (
                        <div className="p-2.5 rounded-xl bg-emerald-100/80 border border-emerald-300 space-y-1">
                          <p className="flex items-start gap-2 text-emerald-950 font-bold">
                            <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                            <span>
                              {lang === 'te'
                                ? 'OTP వెరిఫై అయింది — డ్రాపింగ్ లొకేషన్:'
                                : 'OTP Verified — Drop Location:'}{' '}
                              {dropLabel}
                            </span>
                          </p>
                        </div>
                      )}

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
                  </>
                )}
              </div>
            ) : (
              <div className="space-y-2 text-slate-800">
                <p className="flex items-start gap-2">
                  <CircleDot className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                  <span>
                    <strong>{isServiceOrder ? t.addressLabel : t.partnerPickupLabel}:</strong>{' '}
                    {isServiceOrder ? customerAddressDisplay : pickupLabel}
                  </span>
                </p>
                {!isServiceOrder && (
                  <>
                    <p className="flex items-start gap-2 text-slate-900 font-bold">
                      <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                      <span>
                        <strong>{lang === 'te' ? 'డ్రాపింగ్' : t.partnerDropLabel}:</strong> {dropLabel}
                      </span>
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-0.5">
                      <a
                        href={pickupNavUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                      >
                        <span aria-hidden="true">📍</span>
                        <span>{lang === 'te' ? 'పికప్' : 'Pickup'}</span>
                      </a>
                      <a
                        href={dropNavUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
                      >
                        <span aria-hidden="true">🏁</span>
                        <span>{lang === 'te' ? 'డ్రాపింగ్' : 'Drop'}</span>
                      </a>
                    </div>
                    {!isBikeRide && (
                      !isItemReceived ? (
                        <div className="p-3 rounded-xl bg-slate-900 text-slate-100 border border-dashed border-sky-400/50 space-y-2">
                          <p className="text-xs font-medium text-sky-200 leading-relaxed">
                            {lang === 'te'
                              ? 'పికప్ వద్ద ఐటెం రిసీవ్ చేసుకున్న తర్వాత మార్క్ చేసి కస్టమర్ OTP ఎంటర్ చేయండి.'
                              : 'After receiving the parcel at pickup, mark Item Received and enter Customer OTP.'}
                          </p>
                          <button
                            type="button"
                            disabled={isClaimingThis}
                            onClick={() => handleMarkItemReceived(dispatch.bookingId)}
                            className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-600 text-white text-xs sm:text-sm font-extrabold transition-colors cursor-pointer tap-spring"
                          >
                            {lang === 'te'
                              ? 'ఐటెం రిసీవ్ చేసుకున్నాను'
                              : 'Item Received'}
                          </button>
                        </div>
                      ) : !isOtpVerified ? (
                        <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
                          <p className="text-xs font-bold text-amber-950">
                            {lang === 'te'
                              ? 'ఐటెం రిసీవ్ అయింది — కస్టమర్ OTP ఎంటర్ చేయండి:'
                              : 'Item Received — Enter Customer OTP:'}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              inputMode="numeric"
                              maxLength={6}
                              value={enteredOtpValue}
                              onChange={(e) => {
                                const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                                setOtpInputs((prev) => ({...prev, [dispatch.bookingId]: val}));
                                if (otpErrorMsg) {
                                  setOtpErrors((prev) => ({...prev, [dispatch.bookingId]: ''}));
                                }
                              }}
                              placeholder={lang === 'te' ? 'కస్టమర్ OTP' : 'Customer OTP'}
                              className="flex-1 min-w-[120px] h-10 px-3 rounded-xl bg-white border border-amber-300 font-mono text-sm font-extrabold tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                            />
                            <button
                              type="button"
                              disabled={isClaimingThis}
                              onClick={() =>
                                void handleVerifyPickupOtp(dispatch, expectedPickupOtp)
                              }
                              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] disabled:bg-slate-400 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer tap-spring"
                            >
                              {lang === 'te' ? 'OTP కన్ఫర్మ్' : 'Confirm OTP'}
                            </button>
                          </div>
                          {otpErrorMsg && (
                            <p role="alert" className="text-xs font-bold text-rose-700">
                              {otpErrorMsg}
                            </p>
                          )}
                        </div>
                      ) : null
                    )}
                  </>
                )}
                <p className="text-[11px] font-medium text-emerald-800">
                  {t.partnerLoadingCustomerDetails}
                </p>
              </div>
            )}
          </div>

          {!isServiceOrder && isAssignedActive(dispatch.status) && (
            <PartnerRouteMap
              pickupCoord={pickupCoord}
              dropCoord={dropCoord}
              pickupLabel={pickupLabel}
              dropLabel={dropLabel}
              riderCoord={riderCoords}
              dropLocked={false}
              lang={lang}
              mapKey={`${dispatch.orderNumber}`}
            />
          )}
        </div>

        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <p
            className={`text-xs font-bold ${
              dispatch.status === 'cancelled' ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {dispatch.status === 'cancelled'
              ? lang === 'te'
                ? `✖ రైడ్ క్యాన్సల్ చేయబడింది${dispatch.cancellationReason ? `: ${dispatch.cancellationReason}` : ''}`
                : `✖ Ride Cancelled${dispatch.cancellationReason ? `: ${dispatch.cancellationReason}` : ''}`
              : isDeliveredDone(dispatch.status)
                ? isServiceOrder
                  ? lang === 'te'
                    ? '✔ సర్వీస్ పూర్తయింది'
                    : '✔ Service Completed'
                  : isBikeRide
                    ? lang === 'te'
                      ? '✔ బైక్ రైడ్ పూర్తయింది'
                      : '✔ Bike Ride Completed'
                    : t.partnerCompletedBadge
                : dispatch.status === 'out_for_delivery'
                  ? t.partnerOutForDeliveryBadge
                  : isBikeRide
                    ? dispatch.status === 'picked_up'
                      ? lang === 'te'
                        ? '🏍️ రైడ్ ప్రారంభమైంది · డ్రాప్ వద్దకు వెళ్ళండి'
                        : '🏍️ Ride In Progress · Head to drop location'
                      : lang === 'te'
                        ? '✔ బైక్ రైడ్ యాక్సెప్ట్ అయింది · పికప్ వద్దకు వెళ్ళి రైడ్ స్టార్ట్ చేయండి'
                        : '✔ Bike Ride Accepted · Proceed to pickup & Start Ride'
                    : isOtpVerified && !isServiceOrder
                      ? lang === 'te'
                        ? '📦 OTP వెరిఫై అయింది · డ్రాపింగ్‌కు వెళ్ళండి'
                        : '📦 OTP Verified · Proceed to Drop'
                      : isItemReceived && !isServiceOrder
                        ? lang === 'te'
                          ? '🔑 ఐటెం రిసీవ్ అయింది · కస్టమర్ OTP ఎంటర్ చేయండి'
                          : '🔑 Item Received · Enter Customer OTP'
                        : isServiceOrder
                          ? lang === 'te'
                            ? '✔ మీరు ఈ సర్వీస్ బుకింగ్‌ను యాక్సెప్ట్ చేశారు · కస్టమర్ ఇంటికి వెళ్ళండి'
                            : '✔ Service Booking Accepted · Proceed to customer address'
                          : lang === 'te'
                            ? '✔ Go to Pickup · పికప్ వద్దకు వెళ్లి ఐటెం రిసీవ్ చేసుకోండి'
                            : '✔ Go to Pickup · Proceed to pickup & mark item received'}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {!isServiceOrder && !isBikeRide && dispatch.status === 'picked_up' && onOutForDeliveryDispatch && (
              <button
                type="button"
                disabled={isClaimingThis}
                onClick={() => void onOutForDeliveryDispatch(dispatch)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-slate-400 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                {t.partnerMarkOutForDeliveryBtn}
              </button>
            )}
            {isAssignedActive(dispatch.status) &&
              (isServiceOrder ||
                (isBikeRide
                  ? dispatch.status === 'picked_up' || dispatch.status === 'out_for_delivery'
                  : isOtpVerified)) && (
              <button
                type="button"
                disabled={isClaimingThis}
                onClick={() => void onCompleteDispatch(dispatch)}
                className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-400 text-white text-xs font-bold transition-colors whitespace-nowrap cursor-pointer"
              >
                {isServiceOrder
                  ? lang === 'te'
                    ? '✔ సర్వీస్ పూర్తయింది (Mark Completed)'
                    : '✔ Mark Service Completed'
                  : isBikeRide
                    ? lang === 'te'
                      ? '✔ రైడ్ పూర్తయింది (Complete Ride)'
                      : '✔ Complete Ride'
                    : t.partnerMarkDeliveredBtn}
              </button>
            )}
            {(isServiceOrder || isBikeRide || isOtpVerified) && (
              <a
                href={fullRouteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>
                  {isServiceOrder
                    ? lang === 'te'
                      ? 'కస్టమర్ అడ్రస్‌కు నావిగేట్ చేయి'
                      : 'Navigate to Customer'
                    : t.partnerOpenMapsNavBtn}
                </span>
              </a>
            )}
            {!isServiceOrder && (
              <a
                href={pickupNavUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 border border-blue-200 text-[#1D6FB8] text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>{lang === 'te' ? 'పికప్ మ్యాప్' : 'Pickup Maps'}</span>
              </a>
            )}
            {(isServiceOrder || isOtpVerified) && (
              <a
                href={buildOrderAcceptWhatsappUrl(dispatch, partnerProfile)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>{t.partnerSendWhatsappConfirmBtn}</span>
              </a>
            )}
            {isAssignedActive(dispatch.status) && onCancelDispatch && (
              <button
                type="button"
                disabled={isClaimingThis}
                onClick={() =>
                  setCancellingDispatchId((prev) =>
                    prev === dispatch.bookingId ? null : dispatch.bookingId
                  )
                }
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 disabled:opacity-60 text-rose-700 text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'te' ? 'రైడ్ క్యాన్సల్' : 'Cancel Ride'}
                </span>
              </button>
            )}
          </div>
          {!isBikeRide &&
            isAssignedActive(dispatch.status) &&
            onCancelDispatch &&
            cancellingDispatchId === dispatch.bookingId && (
              <RideCancelPanel
                lang={lang}
                defaultRole="rider"
                bookingId={dispatch.bookingId}
                trackingId={dispatch.trackingId}
                bookingLabel={`#${dispatch.trackingId || `SSP-${dispatch.orderNumber}`}`}
                isSubmitting={isClaimingThis}
                onClose={() => setCancellingDispatchId(null)}
                onConfirmCancel={async ({cancelledBy, reason}) => {
                  await onCancelDispatch(dispatch, {cancelledBy, reason});
                  setCancellingDispatchId(null);
                }}
              />
            )}
        </div>
      </article>
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5">
      {(!hasSession || !partnerProfile) && (
        <div className="w-full max-w-md mx-auto px-4 overflow-x-clip box-border">
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#172554] to-[#1D4ED8] text-white p-5 sm:p-6 shadow-[0_20px_48px_-18px_rgba(15,23,42,0.55)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-white/90 shadow-lg" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-sky-300 truncate">
                MitroSpot · mitrospot.online
              </p>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                {t.partnerPortalTitle}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-0.5">{t.partnerPortalSub}</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0 w-full sm:w-auto">
            <div className="sm:w-56">
              <CaptainDownloadButton />
            </div>
          </div>
        </section>
        </div>
      )}

      {hasSession && partnerProfile ? (
        <div className={`space-y-4 ${partnerProfile.status === 'approved' ? 'pb-24' : ''}`}>
          {/* Profile, Duty, Actions & Total Earnings Summary Card — strictly inside Earnings tab for approved active drivers */}
          {(() => {
            const isApprovedActive =
              partnerProfile.status === 'approved' && !isRechargeLocked;
            const shouldShowSummaryCard =
              !isApprovedActive || partnerNavTab === 'earnings';
            if (!shouldShowSummaryCard) return null;
            return (
              <div className="max-w-6xl mx-auto">
          <section className="rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#1E293B] text-white p-4 sm:p-5 shadow-[0_18px_40px_-16px_rgba(15,23,42,0.55)] border border-slate-800/80 space-y-3.5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
              <div className="flex items-start gap-3 min-w-0">
                <div className="relative shrink-0">
                  <BrandLogo className="w-11 h-11 ring-2 ring-white/85 shadow-md" />
                  <span
                    className={`w-3.5 h-3.5 rounded-full ring-2 ring-[#0F172A] absolute -bottom-0.5 -right-0.5 ${
                      partnerProfile.status !== 'approved'
                        ? 'bg-amber-400'
                        : isDutyOnline
                          ? 'bg-emerald-400 animate-pulse'
                          : 'bg-slate-400'
                    }`}
                  />
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-bold">
                    <span
                      className={
                        partnerProfile.status !== 'approved'
                          ? 'text-amber-300'
                          : isDutyOnline
                            ? 'text-emerald-400'
                            : 'text-slate-300'
                      }
                    >
                      {isTechnicianSession
                        ? lang === 'te'
                          ? isDutyOnline
                            ? '● టెక్నీషియన్ ఆన్‌లైన్'
                            : '● టెక్నీషియన్ ఆఫ్‌లైన్'
                          : isDutyOnline
                            ? '● Technician Online'
                            : '● Technician Offline'
                        : lang === 'te'
                          ? isDutyOnline
                            ? '● కొరియర్ బాయ్ ఆన్‌లైన్'
                            : '● కొరియర్ బాయ్ ఆఫ్‌లైన్'
                          : isDutyOnline
                            ? '● Courier Boy Online'
                            : '● Courier Boy Offline'}
                    </span>
                    <span className="text-slate-500" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-white font-extrabold truncate">{partnerProfile.name}</span>
                    <span className="font-mono text-sky-300 tabular-nums">{displayedPartnerId}</span>
                    <span className="font-mono text-slate-300 tabular-nums">{partnerProfile.phone}</span>
                  </div>

                  <h1 className="text-base sm:text-xl font-extrabold tracking-tight text-white mt-1">
                    {partnerProfile.status === 'approved'
                      ? isTechnicianSession
                        ? lang === 'te'
                          ? `లైవ్ టెక్నీషియన్ బుకింగ్స్ (${nearbyAvailable.length}) — పైనుంచే పూర్తి వివరాలు`
                          : `Live Technician Bookings (${nearbyAvailable.length}) — Full Details`
                        : lang === 'te'
                          ? `లైవ్ బుకింగ్స్ (${nearbyAvailable.length}) — పైనుంచే పూర్తి వివరాలు`
                          : `Live Bookings (${nearbyAvailable.length}) — Full Details`
                      : `${t.partnerWelcomePrefix} ${partnerProfile.name}`}
                  </h1>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] sm:text-xs text-slate-300">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Bike className="w-3.5 h-3.5 text-sky-300" />
                      <span>{partnerProfile.bikeNumber}</span>
                    </span>
                    {formatVehicleModelBadge(partnerProfile, lang) && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-sky-500/20 border border-sky-400/40 px-2 py-0.5 text-[10px] font-bold text-sky-200">
                        <Truck className="w-3 h-3 shrink-0" />
                        <span>{formatVehicleModelBadge(partnerProfile, lang)}</span>
                      </span>
                    )}
                    {formatTruckSizeLabel(partnerProfile.truckSize, lang) && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/20 border border-[#FACC15]/50 px-2 py-0.5 text-[10px] font-bold text-[#FDE047]">
                        <span>{partnerProfile.truckSize}</span>
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-orange-400" />
                      <span>{partnerProfile.area}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        partnerProfile.status === 'approved'
                          ? 'text-emerald-300'
                          : partnerProfile.status === 'rejected'
                            ? 'text-rose-300'
                            : 'text-amber-300'
                      }`}
                    >
                      {partnerProfile.status === 'approved' ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.partnerApprovedBadge}</span>
                        </>
                      ) : partnerProfile.status === 'rejected' ? (
                        <>
                          <XCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.partnerStatusRejected}</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          <span>{t.partnerStatusPending}</span>
                        </>
                      )}
                    </span>
                    {partnerProfile.status === 'approved' && (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold font-mono tabular-nums ${
                          riderCoords ? 'text-sky-300' : 'text-slate-400'
                        }`}
                      >
                        <LocateFixed className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {riderCoords
                            ? `${t.partnerGpsLiveBadge} (${riderCoords.lat.toFixed(4)}, ${riderCoords.lng.toFixed(4)})`
                            : t.partnerGpsSearchingBadge}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 w-full sm:w-auto">
                {partnerProfile.status === 'approved' && !isRechargeLocked && (
                  <>
                    <button
                      type="button"
                      onClick={() => setShowRechargeModal(true)}
                      className={`min-h-[40px] px-3 py-2 rounded-xl border text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring ${
                        rechargeGate.canGoOnline
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                          : 'bg-[#f6c41c] hover:bg-[#eab308] border-amber-400 text-[#0d2244]'
                      }`}
                    >
                      <IndianRupee className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {rechargeGate.reason === 'DEV_TEST_BYPASS'
                          ? lang === 'te'
                            ? 'టెస్ట్ మోడ్ (ఉచితం)'
                            : 'Test Mode (Free)'
                          : rechargeGate.canGoOnline
                            ? lang === 'te'
                              ? `ప్లాన్ యాక్టివ్ (${rechargeGate.daysLeft} రోజులు)`
                              : `Plan Active (${rechargeGate.daysLeft}d)`
                            : lang === 'te'
                              ? '₹399 రీఛార్జ్'
                              : 'Recharge ₹399'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowProfileModal(true)}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-emerald-400/50 bg-emerald-700/90 hover:bg-emerald-600 text-white text-sm font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
                    >
                      <User className="w-4 h-4 shrink-0" />
                      <span>{lang === 'te' ? 'ప్రొఫైల్' : 'Profile'}</span>
                    </button>
                  </>
                )}

                {onRefreshJobs && (
                  <button
                    type="button"
                    disabled={isRefreshingJobs}
                    onClick={() => void onRefreshJobs()}
                    title={formatCacheTime(lastJobsUpdatedMs, lang) || undefined}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-amber-400/50 bg-[#231107] hover:bg-[#3A1D0D] disabled:opacity-60 text-[#FACC15] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 shrink-0 ${isRefreshingJobs ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {isRefreshingJobs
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
                  onClick={() => {
                    unlockAudioContext();
                    stopPartnerRingtone();
                    void disableDriverScreenLockOnLogout();
                    setNewlyRegisteredPartner(null);
                    setShowPendingInfo(false);
                    setPartnerNavTab('map');
                    setAcceptedLocalIds([]);
                    setDeclinedBookingIds([]);
                    setOtpInputs({});
                    setOtpErrors({});
                    onPartnerLogout();
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{t.partnerDutyOffLogoutBtn}</span>
                </button>

                {onBackToCustomer && !isCaptainDirectLocked && (
                  <button
                    type="button"
                    onClick={onBackToCustomer}
                    className="min-h-[40px] px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{t.backToCustomer}</span>
                  </button>
                )}
              </div>
            </div>

            {partnerProfile.status === 'approved' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => {
                    setPartnerNavTab('bookings');
                    setWorkTab('available');
                  }}
                  className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                    partnerNavTab === 'bookings' && workTab === 'available'
                      ? 'bg-blue-500/20 border-sky-400/50'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <p className="text-[11px] font-medium text-slate-300">
                    {lang === 'te' ? 'సమీప ఆర్డర్లు' : 'Nearby Orders'}
                  </p>
                  <p className="font-mono text-lg sm:text-xl font-extrabold tabular-nums text-sky-300">
                    {nearbyAvailable.length}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPartnerNavTab('bookings');
                    setWorkTab('mine');
                    setBookingFilter('accepted');
                  }}
                  className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                    partnerNavTab === 'bookings' && workTab === 'mine' && bookingFilter !== 'completed'
                      ? 'bg-amber-500/20 border-amber-400/50'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <p className="text-[11px] font-medium text-slate-300">
                    {lang === 'te' ? 'యాక్టివ్ అసైన్డ్' : 'Active Assigned'}
                  </p>
                  <p className="font-mono text-lg sm:text-xl font-extrabold tabular-nums text-amber-300">
                    {activeCount}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPartnerNavTab('bookings');
                    setWorkTab('mine');
                    setBookingFilter('completed');
                  }}
                  className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                    partnerNavTab === 'bookings' && workTab === 'mine' && bookingFilter === 'completed'
                      ? 'bg-emerald-500/20 border-emerald-400/50'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <p className="text-[11px] font-medium text-slate-300">
                    {lang === 'te' ? 'పూర్తయినవి' : 'Completed'}
                  </p>
                  <p className="font-mono text-lg sm:text-xl font-extrabold tabular-nums text-emerald-300">
                    {completedCount}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setPartnerNavTab('earnings')}
                  className={`text-left px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                    partnerNavTab === 'earnings'
                      ? 'bg-emerald-500/25 border-emerald-400/60'
                      : 'bg-white/5 border-white/10 hover:bg-white/10'
                  }`}
                >
                  <p className="text-[11px] font-medium text-slate-300 flex items-center gap-1">
                    <IndianRupee className="w-3 h-3 text-emerald-400" />
                    <span>{lang === 'te' ? 'మొత్తం ఆదాయం' : 'Total Earnings'}</span>
                  </p>
                  <p className="font-mono text-lg sm:text-xl font-extrabold tabular-nums text-white">
                    ₹{totalEarnings}
                  </p>
                </button>
              </div>
            )}

            {showPendingInfo && partnerProfile.status !== 'approved' && (
              <div className="p-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-xs font-medium text-amber-100">
                {lang === 'te'
                  ? 'మీ అకౌంట్ అప్రూవల్ పూర్తయిన తర్వాత మీకు అసైన్ అయిన మరియు పూర్తయిన డెలివరీలు ఇక్కడ కనిపిస్తాయి.'
                  : 'Your assigned and completed deliveries will appear here once your partner account is approved.'}
              </div>
            )}
          </section>
              </div>
            );
          })()}

          {partnerNavTab !== 'map' && isDualRoleTest && partnerProfile.status === 'approved' && onChangeTestPortalRole && (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-indigo-50 via-blue-50 to-orange-50 border-2 border-indigo-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs sm:text-sm font-extrabold text-indigo-950 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    {lang === 'te'
                      ? 'డ్యూయల్ రోల్ టెస్టింగ్ యాక్సెస్ (డెలివరీ + టెక్నీషియన్)'
                      : 'Dual Role Testing Access (Delivery + Technician)'}
                  </span>
                </p>
                <p className="text-[11px] sm:text-xs text-slate-700 mt-0.5">
                  {lang === 'te'
                    ? 'రెండు పోర్టల్ బుకింగ్స్ ఇక్కడే చూసి Accept కొట్టి టెస్ట్ చేయవచ్చు లేదా కింది బటన్లతో పోర్టల్ మార్చుకోవచ్చు.'
                    : 'View & accept both Delivery and Technician bookings here, or switch portal view below.'}
                </p>
              </div>
              <div className="inline-flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white border border-indigo-200 shadow-2xs shrink-0">
                <button
                  type="button"
                  onClick={() => onChangeTestPortalRole('all')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                    activePortalRole === 'all'
                      ? 'bg-[#0F172A] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {lang === 'te' ? 'రెండూ (All)' : 'All (Both)'}
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTestPortalRole('partner')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    activePortalRole === 'partner'
                      ? 'bg-[#1D6FB8] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-blue-50'
                  }`}
                >
                  <Bike className="w-3.5 h-3.5" />
                  <span>Delivery Boy Portal</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeTestPortalRole('technician')}
                  className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    activePortalRole === 'technician'
                      ? 'bg-[#EA580C] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-orange-50'
                  }`}
                >
                  <Wrench className="w-3.5 h-3.5" />
                  <span>Technician Portal</span>
                </button>
                {onClearTestBookings && (
                  <button
                    type="button"
                    disabled={isClearingTestBookings}
                    onClick={() => {
                      if (partnerTestCount === 0) {
                        void onClearTestBookings();
                        return;
                      }
                      setConfirmClearTestOpen(true);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'te'
                        ? 'టెస్ట్ బుకింగ్స్ అన్నీ క్లియర్'
                        : 'Clear All Test Bookings'}
                      {partnerTestCount > 0 ? ` (${partnerTestCount})` : ''}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          {partnerNavTab !== 'map' && isTechnicianSession && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/80 border border-indigo-200 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Wrench className="w-4 h-4" />
                </div>
                <div className="text-xs">
                  <p className="font-extrabold text-indigo-950">
                    {lang === 'te' ? 'టెక్నీషియన్ బుకింగ్ పోర్టల్' : 'Verified Technician Booking Portal'} ·{' '}
                    <span className="text-[#EA580C]">
                      {lang === 'te'
                        ? partnerProfile.specialtyTe || partnerProfile.specialty
                        : partnerProfile.specialty}
                    </span>
                  </p>
                  {partnerProfile.houseAddress && (
                    <p className="text-indigo-800/80 truncate max-w-md">{partnerProfile.houseAddress}</p>
                  )}
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-indigo-800">{displayedPartnerId}</span>
            </div>
          )}

          {partnerNavTab !== 'map' && partnerProfile.status === 'approved' && !isRechargeLocked && !isDutyOnline && (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <p className="text-sm font-extrabold text-amber-950">{t.partnerOfflineBannerTitle}</p>
                <p className="text-xs text-amber-900 mt-0.5">
                  {lang === 'te'
                    ? 'ఆన్‌లైన్‌లోకి రావడానికి పైన హెడర్‌లోని ○ Offline బటన్ నొక్కండి.'
                    : 'Tap the ○ Offline button in the top header to go online.'}
                </p>
              </div>
            </div>
          )}

          {partnerNavTab !== 'map' &&
            partnerProfile.status === 'approved' &&
            !isRechargeLocked &&
            (riderGpsStatus === 'denied' || riderGpsStatus === 'unsupported' || !riderCoords) && (
              <div
                role="alert"
                className="p-3.5 rounded-2xl bg-red-50 border-2 border-red-300 flex flex-wrap items-center justify-between gap-3"
              >
                <span className="text-xs sm:text-sm font-bold text-red-900 flex items-center gap-1.5">
                  <LocateFixed className="w-4 h-4 text-red-600 shrink-0" />
                  <span>
                    {lang === 'te'
                      ? 'GPS ఆన్ చేయండి / Allow Location'
                      : 'Enable GPS / Allow Location'}
                  </span>
                </span>
                <button
                  type="button"
                  disabled={gpsRetrying}
                  onClick={handleRetryGps}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer tap-spring"
                >
                  {gpsRetrying
                    ? lang === 'te'
                      ? 'చెక్ చేస్తోంది...'
                      : 'Checking...'
                    : lang === 'te'
                      ? 'మళ్లీ ప్రయత్నించు'
                      : 'Retry GPS'}
                </button>
              </div>
            )}

          {partnerNavTab !== 'map' &&
            partnerProfile.status === 'approved' &&
            partnerProfile.isApproved !== false &&
            !isRechargeLocked &&
            isDutyOnline && (
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 flex items-center gap-2.5 text-emerald-950 shadow-xs">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <p className="text-xs sm:text-sm font-extrabold leading-snug">
                  మీరు ఇప్పుడు ఆన్‌లైన్‌లో ఉన్నారు — బుకింగ్స్ తీసుకోవడానికి సిద్ధం
                </p>
              </div>
            )}

          {newlyRegisteredPartner && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-emerald-950 leading-relaxed">
                    {newlyRegisteredPartner.kycStatus === 'pending_offline' ||
                    newlyRegisteredPartner.kycMode === 'offline'
                      ? 'మీ రిజిస్ట్రేషన్ పూర్తయింది. అడ్మిన్ అప్రూవల్ కోసం వేచి ఉండండి (WhatsApp: 9491954341)'
                      : t.partnerRegisteredToast}{' '}
                    <span className="font-mono">{newlyRegisteredPartner.partnerId}</span>
                  </p>
                </div>
              </div>
              <a
                href={`https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(
                  `నమస్కారం MitroSpot! నా డ్రైవర్ రిజిస్ట్రేషన్ పూర్తయింది.\n• Name: ${newlyRegisteredPartner.name}\n• Phone: ${newlyRegisteredPartner.phone}\n• ID: ${newlyRegisteredPartner.partnerId}\nఅడ్మిన్ అప్రూవల్ కోసం సంప్రదిస్తున్నాను.`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp 9491954341</span>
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
                    {partnerProfile.kycStatus === 'pending_offline' ||
                    partnerProfile.kycMode === 'offline'
                      ? 'Offline KYC Pending'
                      : t.partnerPendingApprovalTitle}
                  </h3>
                  <p className="text-xs sm:text-sm text-amber-900 mt-1 leading-relaxed">
                    {partnerProfile.kycStatus === 'pending_offline' ||
                    partnerProfile.kycMode === 'offline'
                      ? 'మీ రిజిస్ట్రేషన్ పూర్తయింది. అడ్మిన్ అప్రూవల్ కోసం వేచి ఉండండి (WhatsApp: 9491954341)'
                      : t.partnerPendingApprovalDesc}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(
                    `నమస్కారం MitroSpot! నా డ్రైవర్ రిజిస్ట్రేషన్ పూర్తయింది.\n• Name: ${partnerProfile.name}\n• Phone: ${partnerProfile.phone}\n• ID: ${partnerProfile.partnerId}\nఫిజికల్ డాక్యుమెంట్ వెరిఫికేషన్ & అప్రూవల్ కోసం సంప్రదిస్తున్నాను.`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp 9491954341</span>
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
                  {partnerProfile.rejectionReason?.trim() && (
                    <p className="mt-2 rounded-lg bg-white/80 border border-rose-200 px-3 py-2 text-xs font-bold text-rose-900">
                      {lang === 'te' ? 'కారణం: ' : 'Reason: '}
                      {partnerProfile.rejectionReason.trim()}
                    </p>
                  )}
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
          ) : isRechargeLocked ? (
            <section
              aria-label="₹399 Monthly Recharge Required"
              className="w-full max-w-md mx-auto rounded-3xl bg-white border-2 border-amber-400 shadow-lg overflow-hidden"
            >
              <div className="bg-gradient-to-br from-[#0B1120] via-[#172554] to-[#0d5c2d] text-white p-5 sm:p-6 space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 border border-emerald-300/60 px-2.5 py-0.5 text-[11px] font-bold text-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'te' ? 'అకౌంట్ అప్రూవ్ అయింది' : 'Approved'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#f6c41c] text-[#0d2244] px-2.5 py-0.5 text-[11px] font-black">
                    <IndianRupee className="w-3 h-3 shrink-0" />
                    <span>
                      {rechargeGate.isExpired
                        ? 'Recharge: Expired'
                        : 'Recharge: Pending ₹399'}
                    </span>
                  </span>
                </div>
                <h2 className="text-xl font-black tracking-tight leading-snug">
                  ₹399 Monthly Recharge Required
                </h2>
                <p className="text-xs sm:text-sm text-emerald-100 leading-relaxed">
                  {rechargeGate.isExpired
                    ? lang === 'te'
                      ? 'మీ ₹399 నెలవారీ రీఛార్జ్ గడువు ముగిసింది. బుకింగ్స్ మళ్లీ తీసుకోవడానికి రీఛార్జ్ పూర్తి చేయండి.'
                      : 'Your ₹399 monthly recharge has expired. Renew now to go online and accept bookings.'
                    : lang === 'te'
                      ? 'మీ అకౌంట్ అడ్మిన్ ద్వారా అప్రూవ్ చేయబడింది! ఆన్‌లైన్‌లోకి వెళ్లి బుకింగ్స్ తీసుకోవడానికి ₹399 నెలవారీ రీఛార్జ్ (30 రోజులు) తప్పనిసరి.'
                      : 'Your account is approved! Complete the mandatory ₹399 monthly recharge (30 days validity) to unlock your bookings dashboard and go online.'}
                </p>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
                  <p className="font-extrabold text-slate-900 text-sm">{partnerProfile.name}</p>
                  <p className="font-mono text-slate-700">
                    {displayedPartnerId} · {partnerProfile.phone}
                  </p>
                  <p className="text-amber-800 font-bold pt-1">
                    {lang === 'te'
                      ? 'రీఛార్జ్ పూర్తయ్యే వరకు బుకింగ్స్ డాష్‌బోర్డ్ మరియు Online బటన్ లాక్ చేయబడి ఉంటాయి.'
                      : 'Bookings dashboard & Online toggle remain locked until ₹399 recharge is active.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setShowRechargeModal(true)}
                  className="w-full min-h-[50px] whitespace-nowrap py-3 px-4 rounded-2xl bg-[#f6c41c] hover:bg-[#eab308] text-[#0d2244] text-base font-black inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer tap-spring"
                >
                  <IndianRupee className="w-5 h-5 shrink-0" strokeWidth={2.5} />
                  <span>Pay ₹399 Recharge</span>
                </button>

                <a
                  href={`https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(
                    `నమస్కారం MitroSpot! నా అకౌంట్ అప్రూవ్ అయింది. ₹399 Monthly Recharge సహాయం కోసం సంప్రదిస్తున్నాను.\n• Name: ${partnerProfile.name}\n• Phone: ${partnerProfile.phone}\n• ID: ${displayedPartnerId}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full min-h-[46px] whitespace-nowrap py-3 px-4 rounded-2xl bg-[#25D366] hover:bg-[#1fb858] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm tap-spring"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" />
                  <span>WhatsApp 9491954341</span>
                </a>
              </div>
            </section>
          ) : partnerNavTab === 'map' ? (
            (() => {
              const mapOrder = activeBooking;
              const isSvc = mapOrder?.bookingType === 'service';
              const matchedMapBooking = mapOrder
                ? safeAcceptedBookings.find(
                    (b) =>
                      Boolean(b && typeof b === 'object') &&
                      ((b.docId && b.docId === mapOrder.bookingId) ||
                        (b.bookingId && b.bookingId === mapOrder.bookingId) ||
                        b.orderNumber === mapOrder.orderNumber)
                  )
                : undefined;
              const mapPickupLabel =
                matchedMapBooking?.pickupLocality ||
                mapOrder?.pickupLocality ||
                mapOrder?.pickup ||
                partnerProfile.area;
              const mapDropLabel =
                matchedMapBooking?.dropLocality || mapOrder?.dropLocality || mapOrder?.drop || '';
              const mapPickupCoord: Coord =
                typeof matchedMapBooking?.pickupLat === 'number' &&
                typeof matchedMapBooking?.pickupLng === 'number'
                  ? {lat: matchedMapBooking.pickupLat, lng: matchedMapBooking.pickupLng}
                  : typeof mapOrder?.pickupLat === 'number' && typeof mapOrder?.pickupLng === 'number'
                    ? {lat: mapOrder.pickupLat, lng: mapOrder.pickupLng}
                    : riderCoords ?? resolveLocalityCoord(mapPickupLabel);
              const mapDropCoord: Coord =
                typeof matchedMapBooking?.dropLat === 'number' &&
                typeof matchedMapBooking?.dropLng === 'number'
                  ? {lat: matchedMapBooking.dropLat, lng: matchedMapBooking.dropLng}
                  : typeof mapOrder?.dropLat === 'number' && typeof mapOrder?.dropLng === 'number'
                    ? {lat: mapOrder.dropLat, lng: mapOrder.dropLng}
                    : resolveLocalityCoord(mapDropLabel || mapPickupLabel);
              const mapOtpVerified = Boolean(
                isSvc ||
                  mapOrder?.status === 'picked_up' ||
                  mapOrder?.status === 'out_for_delivery' ||
                  (mapOrder && isDeliveredDone(mapOrder.status))
              );
              const needsManualArea =
                riderGpsStatus === 'denied' || riderGpsStatus === 'unsupported' || !riderCoords;
              const quickBookingCount =
                activeAcceptedDispatches.length > 0
                  ? activeAcceptedDispatches.length
                  : nearbyAvailable.length;

              const mapContent = (
                <section
                  aria-label={lang === 'te' ? 'లైవ్ Google మ్యాప్' : 'Live Google Map'}
                  className="fixed inset-x-0 top-14 sm:top-16 bottom-[calc(64px+env(safe-area-inset-bottom))] z-10 w-full bg-[#0f172a] overflow-hidden"
                >
                  <PartnerRouteMap
                    pickupCoord={mapOrder ? mapPickupCoord : riderCoords ?? resolveLocalityCoord(partnerProfile.area || 'Vanasthalipuram')}
                    dropCoord={mapOrder ? mapDropCoord : riderCoords ?? resolveLocalityCoord(partnerProfile.area || 'Vanasthalipuram')}
                    pickupLabel={mapOrder ? mapPickupLabel : partnerProfile.area || 'Vanasthalipuram, Hyderabad'}
                    dropLabel={mapOrder ? mapDropLabel || mapPickupLabel : partnerProfile.area || 'Vanasthalipuram, Hyderabad'}
                    riderCoord={riderCoords}
                    dropLocked={false}
                    idleMode={!mapOrder}
                    fullScreenOverlay
                    embedZoom={14}
                    defaultQuery={partnerProfile.area ? `${partnerProfile.area},Hyderabad` : 'Vanasthalipuram,Hyderabad'}
                    headerTitle="Live Google Map"
                    lang={lang}
                    mapKey={`fullscreen-map-${mapOrder ? mapOrder.orderNumber : 'idle'}`}
                  />

                  {/* Compact floating top overlay: White Online/Offline status bar + Set Current Area */}
                  <div className="pointer-events-none absolute top-[10px] left-[10px] right-[10px] z-20 flex flex-col gap-1.5">
                    {isDutyOnline ? (
                      <div className="pointer-events-auto w-full bg-white/95 px-3 py-2 rounded-[10px] text-[12px] font-bold text-[#14532d] shadow-[0_2px_6px_rgba(0,0,0,0.15)] flex items-center justify-between gap-2">
                        <span className="truncate">
                          {lang === 'te'
                            ? '✅ మీరు ఇప్పుడు ఆన్‌లైన్‌లో ఉన్నారు — బుకింగ్స్ తీసుకోవడానికి సిద్ధం'
                            : '✅ You are online — ready to accept bookings'}
                        </span>
                        {riderCoords && (
                          <span className="font-mono text-[10px] font-bold text-emerald-700 shrink-0 hidden sm:inline">
                            {riderCoords.lat.toFixed(4)}, {riderCoords.lng.toFixed(4)}
                          </span>
                        )}
                      </div>
                    ) : (
                      <div className="pointer-events-auto w-full bg-white/95 border border-amber-300 px-3 py-2 rounded-[10px] text-[12px] font-bold text-amber-950 shadow-[0_2px_6px_rgba(0,0,0,0.15)] flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                          <span className="truncate">
                            {lang === 'te'
                              ? 'మీరు ఆఫ్‌లైన్‌లో ఉన్నారు — పైన హెడర్ బటన్‌తో ON చేయండి'
                              : 'You are offline — use the top header toggle to go Online'}
                          </span>
                        </span>
                      </div>
                    )}

                    {needsManualArea && (
                      <div
                        role="alert"
                        className="pointer-events-auto flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-red-50/95 border-2 border-red-300 shadow-lg backdrop-blur-sm w-full"
                      >
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-900 min-w-0">
                          <LocateFixed className="w-3.5 h-3.5 text-red-600 shrink-0" />
                          <span className="truncate">
                            {lang === 'te'
                              ? 'GPS ఆన్ చేయండి / Allow Location'
                              : 'Enable GPS / Allow Location'}
                          </span>
                        </span>
                        <button
                          type="button"
                          disabled={gpsRetrying}
                          onClick={handleRetryGps}
                          className="min-h-[32px] px-3 py-1 rounded-lg bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white text-[11px] font-extrabold whitespace-nowrap cursor-pointer shrink-0"
                        >
                          {gpsRetrying
                            ? lang === 'te'
                              ? 'చెక్...'
                              : 'Retrying...'
                            : lang === 'te'
                              ? 'Retry GPS'
                              : 'Retry GPS'}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Compact bottom-left pill jumping straight to My Bookings */}
                  {quickBookingCount > 0 && (
                    <div className="pointer-events-none absolute bottom-4 left-3 z-20">
                      <button
                        type="button"
                        onClick={() => {
                          setPartnerNavTab('bookings');
                          if (activeAcceptedDispatches.length > 0) {
                            setWorkTab('mine');
                            setBookingFilter('accepted');
                          } else {
                            setWorkTab('available');
                          }
                          window.scrollTo({top: 0, behavior: 'smooth'});
                        }}
                        className="pointer-events-auto min-h-[42px] px-3.5 py-2 rounded-full bg-[#facc15] hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-black inline-flex items-center gap-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.4)] border border-amber-200 cursor-pointer tap-spring whitespace-nowrap"
                      >
                        <ClipboardList className="w-4 h-4 shrink-0" />
                        <span>
                          {activeAcceptedDispatches.length > 0
                            ? lang === 'te'
                              ? `${activeAcceptedDispatches.length} యాక్టివ్`
                              : `${activeAcceptedDispatches.length} Active`
                            : lang === 'te'
                              ? `${nearbyAvailable.length} కొత్తవి`
                              : `${nearbyAvailable.length} Nearby`}
                        </span>
                      </button>
                    </div>
                  )}

                  {activeBooking && !isSvc && (
                    <SarathiSinglePageTripFlow
                      dismissedIds={cancelledIds}
                      booking={{
                        id: activeBooking.bookingId || activeBooking.docId || '',
                        status: activeBooking.status,
                        pickupAddress: mapPickupLabel || 'Pickup Location',
                        dropAddress: mapDropLabel || mapPickupLabel || 'Drop Location',
                        customerPhone:
                          matchedMapBooking?.phone || activeBooking.customerPhone || '',
                        otp:
                          matchedMapBooking?.pickupOtp || activeBooking.pickupOtp || '',
                        initialStage: mapOtpVerified ? 'DROP' : 'PICKUP',
                      }}
                      onNotifyReached={() => {
                        onNotify?.(
                          lang === 'te'
                            ? 'కస్టమర్‌కు రీచ్ మెసేజ్ ఫార్వర్డ్ చేయబడింది.'
                            : 'Reached message forwarded to customer.'
                        );
                      }}
                      onVerifyOtp={(enteredOtp) => {
                        const target = activeBooking;
                        const expectedOtp = String(
                          matchedMapBooking?.pickupOtp || target.pickupOtp || ''
                        ).trim();
                        if (expectedOtp && enteredOtp === expectedOtp) {
                          if (onPickupDispatch) {
                            void onPickupDispatch(target);
                          }
                          return true;
                        }
                        if (!expectedOtp && enteredOtp.length === 4) {
                          if (onPickupDispatch) {
                            void onPickupDispatch(target);
                          }
                          return true;
                        }
                        return false;
                      }}
                      onCompleteDrop={() => {
                        const target = activeBooking;
                        const targetId = target.bookingId || target.docId || '';
                        void onCompleteDispatch(target).finally(() => {
                          if (targetId) onCancelSuccess(targetId);
                        });
                      }}
                      onCancelBooking={(_b, reason) => {
                        const target = activeBooking;
                        const targetId = target.bookingId || target.docId || '';
                        void cancelSarathiBooking({
                          db,
                          booking: {
                            id: targetId,
                            collectionName: 'sspart_courier_dispatch',
                          },
                          driverId: partnerProfile?.driverDocId || partnerProfile?.uid || null,
                          reason,
                          clearActiveBooking: () => onCancelSuccess(targetId),
                          onToast: onNotify,
                          cancelFn: onCancelDispatch
                            ? () =>
                                onCancelDispatch(target, {
                                  cancelledBy: 'rider',
                                  reason,
                                })
                            : undefined,
                        });
                      }}
                    />
                  )}
                </section>
              );
              return typeof document !== 'undefined'
                ? createPortal(mapContent, document.body)
                : mapContent;
            })()
          ) : partnerNavTab === 'earnings' ? (
            <section aria-label={lang === 'te' ? 'ఆదాయం' : 'Earnings'} className="space-y-4">
              <div className="rounded-2xl bg-[#0f172a] text-white p-4 sm:p-5 space-y-3 shadow-md">
                <h2 className="text-base sm:text-lg font-extrabold text-white mt-0">
                  {lang === 'te' ? '💰 ఆదాయం (Earnings)' : 'Earnings'}
                </h2>
                <div className="bg-[#1e293b] p-4 rounded-[12px]">
                  <div className="text-[13px] text-[#94a3b8]">
                    {lang === 'te' ? 'మొత్తం ఆదాయం (Total Earnings)' : 'Total Earnings'}
                  </div>
                  <div className="font-mono text-[28px] font-bold text-[#4ade80] tabular-nums leading-tight mt-0.5">
                    ₹{totalEarnings}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-sm">
                  <div className="bg-[#1e293b] p-3 rounded-[10px]">
                    <span className="text-[#94a3b8] text-xs block">
                      {lang === 'te' ? 'సమీప ఆర్డర్లు' : 'Nearby Orders'}
                    </span>
                    <strong className="font-mono text-lg text-sky-300 tabular-nums">
                      {nearbyAvailable.length}
                    </strong>
                  </div>
                  <div className="bg-[#1e293b] p-3 rounded-[10px]">
                    <span className="text-[#94a3b8] text-xs block">
                      {lang === 'te' ? 'యాక్టివ్ అసైన్డ్' : 'Active Assigned'}
                    </span>
                    <strong className="font-mono text-lg text-[#facc15] tabular-nums">
                      {activeCount}
                    </strong>
                  </div>
                  <div className="bg-[#1e293b] p-3 rounded-[10px]">
                    <span className="text-[#94a3b8] text-xs block">
                      {lang === 'te' ? 'పూర్తయినవి' : 'Completed'}
                    </span>
                    <strong className="font-mono text-lg text-emerald-400 tabular-nums">
                      {completedCount}
                    </strong>
                  </div>
                  <div className="bg-[#1e293b] p-3 rounded-[10px]">
                    <span className="text-[#94a3b8] text-xs block">
                      {lang === 'te' ? 'ఈ రోజు సంపాదన' : "Today's Earnings"}
                    </span>
                    <strong className="font-mono text-lg text-[#4ade80] tabular-nums">
                      ₹{todayEarnings}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="bento-card p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {lang === 'te' ? 'వారపు ఆదాయం (Last 7 Days)' : 'Weekly Summary (Last 7 Days)'}
                  </h3>
                  <div className="flex items-center gap-3 text-xs font-bold">
                    <span className="text-emerald-700 font-mono tabular-nums">
                      ₹{weeklySummary.total}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {weeklySummary.completed}{' '}
                      {lang === 'te' ? 'పూర్తయినవి' : 'completed'}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-2 items-end h-28 pt-2">
                  {weeklySummary.buckets.map((bucket) => {
                    const pct = bucket.amount > 0 ? Math.max(14, Math.round((bucket.amount / weeklySummary.maxAmount) * 100)) : 6;
                    return (
                      <div key={bucket.startMs} className="flex flex-col items-center gap-1 h-full justify-end">
                        <span className="text-[10px] font-mono font-bold text-slate-600 tabular-nums">
                          {bucket.amount > 0 ? `₹${bucket.amount}` : '–'}
                        </span>
                        <div className="w-full max-w-[32px] flex-1 flex items-end">
                          <div
                            className={`w-full rounded-t-lg transition-all ${
                              bucket.amount > 0 ? 'bg-emerald-500' : 'bg-slate-200'
                            }`}
                            style={{height: `${pct}%`}}
                          />
                        </div>
                        <span className="text-[11px] font-bold text-slate-700">{bucket.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bento-card p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {lang === 'te' ? 'ఇటీవలి పేఅవుట్ చరిత్ర' : 'Recent Payout History'}
                </h3>
                {safeMyDispatches.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">
                    {t.partnerNoAcceptedOrders}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {safeMyDispatches.map((order, idx) => (
                      <div
                        key={`earn-${order?.docId || order?.bookingId || idx}`}
                        className="py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-mono text-xs font-extrabold text-slate-900">
                            #{order.trackingId || `SSP-${order.orderNumber}`}
                          </p>
                          <p className="text-xs text-slate-600 truncate">
                            {order.bookingType === 'service'
                              ? lang === 'te'
                                ? order.serviceTe || order.serviceEn
                                : order.serviceEn || order.serviceTe
                              : `${order.pickupLocality} → ${order.dropLocality}`}
                          </p>
                          <p className="text-[11px] text-slate-400 mt-0.5">{order.createdAtLabel}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="font-mono text-sm font-black text-emerald-700 tabular-nums">
                            ₹{order.estimatedAmount}
                          </p>
                          <p className="text-[11px] font-semibold text-slate-500">
                            {isDeliveredDone(order.status)
                              ? lang === 'te'
                                ? 'పూర్తయింది'
                                : 'Completed'
                              : lang === 'te'
                                ? 'ప్రోగ్రెస్‌లో ఉంది'
                                : 'Active'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          ) : partnerNavTab === 'leaves' ? (
            <section aria-label={lang === 'te' ? 'లీవ్స్' : 'Leaves'} className="space-y-4">
              <form onSubmit={handleSubmitLeaveRequest} className="bento-card p-5 space-y-4">
                <div className="space-y-2">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <span>{lang === 'te' ? '📅 సెలవులు (Leaves)' : '📅 Leaves'}</span>
                  </h2>
                  <p className="text-[13px] text-slate-600">
                    {lang === 'te'
                      ? 'మీరు డ్యూటీలో లేని రోజులను ఇక్కడ అప్లై చేసుకోవచ్చు.'
                      : 'Apply here for the days you will be off duty.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      const el = document.getElementById('partner-leave-date');
                      el?.focus();
                      el?.scrollIntoView({behavior: 'smooth', block: 'center'});
                    }}
                    className="bg-[#facc15] hover:bg-amber-300 text-black px-4 py-2.5 rounded-lg text-sm font-bold cursor-pointer tap-spring"
                  >
                    {lang === 'te' ? '+ సెలవు కోసం అప్లై చేయండి' : '+ Apply for Leave'}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="partner-leave-date"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      {lang === 'te' ? 'సెలవు తేదీ' : 'Leave Date'}
                    </label>
                    <input
                      id="partner-leave-date"
                      type="date"
                      value={leaveDate}
                      onChange={(e) => setLeaveDate(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="partner-leave-duration"
                      className="block text-xs font-bold text-slate-700 mb-1"
                    >
                      {lang === 'te' ? 'సెలవు రకం' : 'Leave Duration'}
                    </label>
                    <select
                      id="partner-leave-duration"
                      value={leaveDuration}
                      onChange={(e) =>
                        setLeaveDuration(
                          e.target.value as 'full_day' | 'half_day' | 'multiple_days'
                        )
                      }
                      className="w-full h-11 px-3 rounded-xl bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                    >
                      <option value="full_day">
                        {lang === 'te' ? 'పూర్తి రోజు (Full Day)' : 'Full Day'}
                      </option>
                      <option value="half_day">
                        {lang === 'te' ? 'హాఫ్ డే (Half Day)' : 'Half Day'}
                      </option>
                      <option value="multiple_days">
                        {lang === 'te' ? 'ఎక్కువ రోజులు (Multiple Days)' : 'Multiple Days'}
                      </option>
                    </select>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="partner-leave-reason"
                    className="block text-xs font-bold text-slate-700 mb-1"
                  >
                    {lang === 'te' ? 'సెలవు కారణం' : 'Reason for Leave'}
                  </label>
                  <textarea
                    id="partner-leave-reason"
                    rows={3}
                    value={leaveReason}
                    onChange={(e) => {
                      setLeaveReason(e.target.value);
                      if (leaveFeedback) setLeaveFeedback(null);
                    }}
                    placeholder={
                      lang === 'te' ? 'సెలవు కారణం రాయండి...' : 'Enter your leave reason...'
                    }
                    className="w-full p-3 rounded-xl bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                  />
                </div>

                {leaveFeedback && (
                  <p
                    className={`text-xs font-bold px-3 py-2 rounded-xl border ${
                      leaveFeedback.ok
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {leaveFeedback.msg}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-sm font-extrabold transition-colors cursor-pointer tap-spring"
                >
                  {lang === 'te' ? 'లీవ్ సబ్మిట్ చేయండి' : 'Submit Leave Request'}
                </button>
              </form>

              <div className="bento-card p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {lang === 'te'
                    ? `నా లీవ్ రిక్వెస్ట్‌లు (${myLeaveRequests.length})`
                    : `My Leave Requests (${myLeaveRequests.length})`}
                </h3>
                {myLeaveRequests.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3 text-center">
                    {lang === 'te'
                      ? 'ఇంకా లీవ్ రిక్వెస్ట్‌లు ఏవీ పంపలేదు.'
                      : 'No leave requests submitted yet.'}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {myLeaveRequests.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-extrabold text-slate-900">
                              {entry.leaveDate}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[11px] font-bold">
                              {entry.duration === 'half_day'
                                ? lang === 'te'
                                  ? 'హాఫ్ డే'
                                  : 'Half Day'
                                : entry.duration === 'multiple_days'
                                  ? lang === 'te'
                                    ? 'ఎక్కువ రోజులు'
                                    : 'Multiple Days'
                                  : lang === 'te'
                                    ? 'పూర్తి రోజు'
                                    : 'Full Day'}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                              {lang === 'te' ? 'పంపబడింది' : 'Submitted'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700">{entry.reason}</p>
                          <p className="text-[11px] text-slate-400">{entry.createdAtLabel}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteLeaveRequest(entry.id)}
                          aria-label={lang === 'te' ? 'తొలగించు' : 'Delete leave request'}
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          ) : (
            <div className="space-y-4">
              <h2 className="text-base sm:text-lg font-extrabold text-[#14532d] flex items-center gap-2 px-0.5">
                <span>{lang === 'te' ? '📦 నా బుకింగ్స్ (My Bookings)' : '📦 My Bookings'}</span>
              </h2>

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
                        {isDualRoleTest && activePortalRole === 'all'
                          ? lang === 'te'
                            ? `యాక్టివ్ బుకింగ్స్ - డెలివరీ & టెక్నీషియన్ (${activeAcceptedDispatches.length})`
                            : `Active Delivery & Technician Bookings (${activeAcceptedDispatches.length})`
                          : isTechnicianSession
                            ? lang === 'te'
                              ? `యాక్టివ్ టెక్నీషియన్ బుకింగ్స్ (${activeAcceptedDispatches.length})`
                              : `Active Service Bookings (${activeAcceptedDispatches.length})`
                            : lang === 'te'
                              ? `యాక్టివ్ డెలివరీ పార్సల్ (${activeAcceptedDispatches.length})`
                              : `Active Accepted Delivery (${activeAcceptedDispatches.length})`}
                      </h3>
                    </div>
                    <span className="text-xs font-semibold text-emerald-800">
                      {isDualRoleTest && activePortalRole === 'all'
                        ? lang === 'te'
                          ? 'డెలివరీ/సర్వీస్ పూర్తయ్యే వరకు ఇక్కడ కనిపిస్తాయి'
                          : 'Visible until marked completed or delivered'
                        : isTechnicianSession
                          ? lang === 'te'
                            ? 'సర్వీస్ పూర్తయ్యే వరకు ఇక్కడ కనిపిస్తుంది'
                            : 'Visible until marked completed'
                          : lang === 'te'
                            ? 'డెలివరీ పూర్తయ్యే వరకు ఇక్కడ కనిపిస్తుంది'
                            : 'Visible until marked delivered'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4">
                    {activeAcceptedDispatches.map((order) => renderDispatchCard(order, 'pinned'))}
                  </div>
                </section>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="inline-flex items-center gap-1 p-1.5 bg-white/10 border border-white/15 rounded-2xl shadow-xs overflow-x-auto max-w-full">
                  <button
                    type="button"
                    onClick={() => setWorkTab('available')}
                    className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer tap-spring ${
                      workTab === 'available'
                        ? 'bg-[#FACC15] text-slate-950 shadow-xs'
                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    {isDualRoleTest && activePortalRole === 'all'
                      ? lang === 'te'
                        ? 'డెలివరీ & టెక్నీషియన్ బుకింగ్స్'
                        : 'Delivery & Technician Bookings'
                      : isTechnicianSession
                        ? t.partnerTechBookingsTitle
                        : t.partnerAvailableOrdersTitle}{' '}
                    ({nearbyAvailable.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWorkTab('mine')}
                    className={`min-h-[40px] px-4 py-1.5 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 transition-all whitespace-nowrap cursor-pointer tap-spring ${
                      workTab === 'mine'
                        ? 'bg-[#FACC15] text-slate-950 shadow-xs'
                        : 'text-slate-200 hover:text-white hover:bg-white/10'
                    }`}
                  >
                    <ClipboardList className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>My Bookings ({myDispatches.length})</span>
                  </button>
                </div>

                {onClearTestBookings && (
                  <button
                    type="button"
                    disabled={isClearingTestBookings}
                    onClick={() => {
                      if (partnerTestCount === 0) {
                        void onClearTestBookings();
                        return;
                      }
                      setConfirmClearTestOpen(true);
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-rose-400/40 bg-rose-500/20 hover:bg-rose-500/30 disabled:opacity-60 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
                  >
                    <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {lang === 'te'
                        ? 'టెస్ట్ బుకింగ్స్ అన్నీ క్లియర్'
                        : 'Clear All Test Bookings'}
                      {partnerTestCount > 0 ? ` (${partnerTestCount})` : ''}
                    </span>
                  </button>
                )}
              </div>

              {confirmClearTestOpen && onClearTestBookings && (
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="partner-clear-test-title"
                  onClick={(e) => {
                    if (e.target === e.currentTarget && !isClearingTestBookings) {
                      setConfirmClearTestOpen(false);
                    }
                  }}
                  className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
                >
                  <div className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl border border-slate-200 shadow-2xl p-5 sm:p-6 space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
                        <Trash2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 id="partner-clear-test-title" className="text-base font-extrabold text-slate-900">
                          {lang === 'te'
                            ? '94919 54341 టెస్ట్ బుకింగ్స్ అన్నీ క్లియర్ చేయాలా?'
                            : 'Clear All 94919 54341 Test Bookings?'}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                          {lang === 'te'
                            ? `${partnerTestCount} టెస్ట్ బుకింగ్‌లు కస్టమర్ & డ్రైవర్ రెండు సైడ్ల నుండి క్లియర్ చేయబడతాయి. అసలు ప్రొడక్షన్ ఆర్డర్లు సురక్షితంగా ఉంటాయి.`
                            : `${partnerTestCount} test booking(s) will be cleared from both Customer and Driver sides. Real production orders remain untouched.`}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={isClearingTestBookings}
                        onClick={() => setConfirmClearTestOpen(false)}
                        className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        {lang === 'te' ? 'రద్దు' : 'Cancel'}
                      </button>
                      <button
                        type="button"
                        disabled={isClearingTestBookings}
                        onClick={() => {
                          const testIdsToDismiss: string[] = [];
                          for (const item of [
                            ...safeAvailableDispatches,
                            ...safeMyDispatches,
                            ...safeAcceptedBookings,
                          ]) {
                            if (isTestBookingRecord(item)) {
                              if (item.docId) testIdsToDismiss.push(item.docId);
                              if (item.bookingId) testIdsToDismiss.push(item.bookingId);
                            }
                          }
                          void Promise.resolve(onClearTestBookings()).finally(() => {
                            if (testIdsToDismiss.length > 0) {
                              setCancelledIds((prev) => {
                                const next = new Set(prev);
                                testIdsToDismiss.forEach((id) => next.add(id));
                                return next;
                              });
                            }
                            setActiveBooking(null);
                            setSuppressAutoTripOpen(true);
                            setConfirmClearTestOpen(false);
                          });
                        }}
                        className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold cursor-pointer"
                      >
                        {isClearingTestBookings
                          ? lang === 'te'
                            ? 'క్లియర్ అవుతోంది...'
                            : 'Clearing...'
                          : lang === 'te'
                            ? 'అన్నీ క్లియర్ చేయండి'
                            : 'Clear All'}
                      </button>
                    </div>
                  </div>
                </div>
              )}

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
                    {nearbyAvailable.map(({order, awayKm}, idx) => {
                      if (!order || typeof order !== 'object') return null;
                      const isServiceOrder = order.bookingType === 'service';
                      const isBikeRide = !isServiceOrder && order.serviceId === 'spot_bike_ride';
                      const matchesTrade =
                        isTechnicianSession &&
                        partnerProfile.serviceId &&
                        order.serviceId === partnerProfile.serviceId;
                      return (
                        <article
                          key={order?.docId || order?.bookingId || order?.orderNumber || idx}
                          className={`bento-card bento-card-interactive p-5 sm:p-6 flex flex-col justify-between gap-4 ${
                            matchesTrade
                              ? 'border-indigo-400 ring-1 ring-indigo-200'
                              : isBikeRide
                                ? 'border-blue-300 ring-1 ring-blue-100'
                                : ''
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 mb-3.5">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900">
                                  #{order.trackingId || `SSP-${order.orderNumber}`}
                                </span>
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[11px] font-bold">
                                  <Clock className="w-3 h-3" />
                                  <span>{order.status === 'available' ? t.statusAvailable : t.statusPending}</span>
                                </span>
                                {isBikeRide && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-blue-100 text-[#1D4ED8] text-[11px] font-bold">
                                    <Bike className="w-3 h-3" />
                                    <span>{lang === 'te' ? 'స్పాట్ బైక్ రైడ్' : 'Spot Bike Ride'}</span>
                                  </span>
                                )}
                                {matchesTrade && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-800 text-[11px] font-bold">
                                    <Wrench className="w-3 h-3" />
                                    <span>{t.partnerMatchSpecialtyTag}</span>
                                  </span>
                                )}
                                {!isServiceOrder && (
                                  <span className="font-mono text-xs font-semibold tabular-nums text-slate-600">
                                    {order.distanceKm} km
                                  </span>
                                )}
                                {awayKm !== null && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200 text-[11px] font-extrabold text-[#1D6FB8] tabular-nums">
                                    {awayKm} {t.partnerKmAwayLabel}
                                  </span>
                                )}
                              </div>
                              <span className="font-mono text-base font-extrabold tabular-nums text-emerald-700">
                                ₹{order.estimatedAmount}
                              </span>
                            </div>

                            {isServiceOrder && (
                              <div className="mb-3 flex items-center gap-2.5 p-2.5 rounded-xl bg-orange-50/90 border border-orange-200">
                                <div className="w-9 h-9 rounded-lg bg-white text-[#EA580C] border border-orange-200 flex items-center justify-center shrink-0">
                                  <ServiceIcon serviceId={order.serviceId || 'elec'} className="w-4 h-4" />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                                    {lang === 'te' ? order.serviceTe || order.serviceEn : order.serviceEn || order.serviceTe}
                                  </p>
                                  <p className="text-[11px] font-semibold text-orange-800">
                                    {t.partnerVisitingChargeLabel}: ₹{order.estimatedAmount}
                                    {order.timeSlot ? ` · ${t.partnerPreferredSlotLabel}: ${order.timeSlot}` : ''}
                                  </p>
                                </div>
                              </div>
                            )}

                            <div className="space-y-2 text-xs sm:text-sm text-slate-700">
                              {!isServiceOrder && !isBikeRide ? (
                                (() => {
                                  const ordSenderName =
                                    order.senderName || order.customerName || 'Customer';
                                  const ordSenderPhone = (
                                    order.senderPhone ||
                                    order.customerPhone ||
                                    ''
                                  )
                                    .replace(/\D/g, '')
                                    .slice(-10);
                                  const ordReceiverName = (order.receiverName || '').trim();
                                  const ordReceiverPhone = (order.receiverPhone || '')
                                    .replace(/\D/g, '')
                                    .slice(-10);
                                  const ordIsSelf =
                                    typeof order.isSelfBooking === 'boolean'
                                      ? order.isSelfBooking
                                      : !ordReceiverPhone ||
                                        (ordReceiverPhone === ordSenderPhone &&
                                          (!ordReceiverName ||
                                            ordReceiverName.toLowerCase() ===
                                              ordSenderName.trim().toLowerCase()));
                                  return (
                                    <div className="space-y-1.5">
                                      <p className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-800 bg-emerald-50/70 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                                        <span className="truncate">
                                          <strong className="text-emerald-900">
                                            {lang === 'te' ? 'పికప్ (సెండర్):' : 'Pickup From (Sender):'}
                                          </strong>{' '}
                                          {ordSenderName}
                                        </span>
                                        {ordSenderPhone && (
                                          <a
                                            href={`tel:${ordSenderPhone}`}
                                            className="font-mono text-emerald-800 font-bold underline shrink-0"
                                          >
                                            {ordSenderPhone}
                                          </a>
                                        )}
                                      </p>
                                      {ordIsSelf ? (
                                        <p className="text-[11px] font-bold text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-2.5 py-1">
                                          {lang === 'te'
                                            ? 'హ్యాండోవర్: స్వయంగా (Self — సెండరే)'
                                            : 'Handover: Self (same as sender)'}
                                        </p>
                                      ) : (
                                        <p className="flex items-center justify-between gap-2 text-xs font-semibold text-blue-950 bg-blue-50/80 border border-blue-200 rounded-lg px-2.5 py-1.5">
                                          <span className="truncate">
                                            <strong>
                                              {lang === 'te'
                                                ? 'హ్యాండోవర్ (రిసీవర్):'
                                                : 'Handover To (Receiver):'}
                                            </strong>{' '}
                                            {ordReceiverName ||
                                              (lang === 'te' ? 'రిసీవర్' : 'Receiver')}
                                          </span>
                                          {ordReceiverPhone && (
                                            <a
                                              href={`tel:${ordReceiverPhone}`}
                                              className="font-mono text-[#1D4ED8] font-bold underline shrink-0"
                                            >
                                              {ordReceiverPhone}
                                            </a>
                                          )}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })()
                              ) : (
                                (order.customerName || order.customerPhone) && (
                                  <p className="flex items-center gap-2 text-slate-800 font-semibold">
                                    <User className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                                    <span className="truncate">
                                      {order.customerName || 'Customer'}
                                      {order.customerPhone ? ` · ${order.customerPhone}` : ''}
                                    </span>
                                  </p>
                                )
                              )}
                              {isServiceOrder ? (
                                <>
                                  <p className="flex items-start gap-2">
                                    <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" strokeWidth={2.3} />
                                    <span>
                                      <strong>{t.addressLabel}:</strong>{' '}
                                      {order.address || order.pickupLocality}
                                    </span>
                                  </p>
                                  {order.itemSummary && (
                                    <p className="flex items-start gap-2">
                                      <Wrench className="w-4 h-4 text-[#1D6FB8] shrink-0 mt-0.5" />
                                      <span>
                                        <strong>{t.partnerItemLabel}:</strong> {order.itemSummary}
                                      </span>
                                    </p>
                                  )}
                                </>
                              ) : (
                                <>
                                  <p className="flex items-start gap-2">
                                    <CircleDot
                                      className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                                      strokeWidth={2.3}
                                    />
                                    <span className="min-w-0 break-all">
                                      <strong>{t.partnerPickupLabel}:</strong>{' '}
                                      {order.pickupLocality.startsWith('http') ? (
                                        <a
                                          href={order.pickupLocality}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="text-[#1D6FB8] underline font-semibold"
                                        >
                                          {order.pickupLocality}
                                        </a>
                                      ) : (
                                        order.pickupLocality
                                      )}
                                    </span>
                                  </p>
                                  <p className="flex items-start gap-2">
                                    <MapPin
                                      className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                                      strokeWidth={2.3}
                                    />
                                    <span>
                                      <strong>{lang === 'te' ? 'డ్రాపింగ్' : t.partnerDropLabel}:</strong>{' '}
                                      {order.dropLocality}
                                    </span>
                                  </p>
                                  <p className="flex items-start gap-2">
                                    <Package className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                                    <span>
                                      <strong>{t.partnerItemLabel}:</strong>{' '}
                                      {order.itemSummary || order.courierMode}
                                    </span>
                                  </p>
                                </>
                              )}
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
                              : isBikeRide
                                ? lang === 'te'
                                  ? 'రైడ్ యాక్సెప్ట్ చేయండి'
                                  : 'Accept Ride'
                                : t.partnerAcceptBtn}
                          </button>
                        </article>
                      );
                    })}
                  </div>
                )
              ) : (
                <div id="partner-my-bookings-panel" className="space-y-4 scroll-mt-20">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-white">
                      {lang === 'te'
                        ? 'నా బుకింగ్స్ (అసైన్ అయినవి & పూర్తయినవి)'
                        : 'My Bookings (Assigned & Completed)'}
                    </h3>
                    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/10 border border-white/15">
                      <button
                        type="button"
                        onClick={() => setBookingFilter('all')}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          bookingFilter === 'all'
                            ? 'bg-[#FACC15] text-slate-950 shadow-2xs'
                            : 'text-slate-200 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {lang === 'te' ? 'అన్నీ' : 'All'} ({safeMyDispatches.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingFilter('accepted')}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          bookingFilter === 'accepted'
                            ? 'bg-[#FACC15] text-slate-950 shadow-2xs'
                            : 'text-slate-200 hover:text-white hover:bg-white/10'
                        }`}
                      >
                        {lang === 'te' ? 'అసైన్ అయినవి' : 'Assigned'} ({activeCount})
                      </button>
                      <button
                        type="button"
                        onClick={() => setBookingFilter('completed')}
                        className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                          bookingFilter === 'completed'
                            ? 'bg-[#FACC15] text-slate-950 shadow-2xs'
                            : 'text-slate-200 hover:text-white hover:bg-white/10'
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
            </div>
          )}
        </div>
      ) : (
        <div className="w-full max-w-md mx-auto px-4 overflow-x-clip box-border space-y-5">
          <div className="w-full space-y-3.5">
            {/* 1. Auto Trolley Card */}
            <section
              aria-label={lang === 'te' ? 'ఆటో ట్రాలీ' : 'Auto Trolley'}
              className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm space-y-3.5"
            >
              <div className="flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-[#0284C7] shrink-0" strokeWidth={2.2} />
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  {lang === 'te' ? 'ఆటో ట్రాలీ' : 'Auto Trolley'}
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPartnerRole('auto_trolley');
                    setRegVehicleModelId('');
                    setAuthTab('register');
                    setForgotMode(false);
                    setAuthError('');
                    setTechAuthError('');
                    scrollToAuthForm();
                  }}
                  className={`min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl border-[1.5px] border-[#0284C7] text-xs sm:text-sm font-bold leading-tight inline-flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    authTab === 'register' && selectedPartnerRole === 'auto_trolley'
                      ? 'bg-sky-50 text-[#0369A1] ring-2 ring-sky-300'
                      : 'bg-white text-slate-900 hover:bg-sky-50'
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-[#0284C7] shrink-0" strokeWidth={2.1} />
                  <span>{lang === 'te' ? 'కొత్త రిజిస్టర్' : 'New Register'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPartnerRole('auto_trolley');
                    setRegVehicleModelId('');
                    setAuthTab('login');
                    setForgotMode(false);
                    setAuthError('');
                    setTechAuthError('');
                    scrollToAuthForm();
                  }}
                  className={`min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl border-[1.5px] border-[#0284C7] bg-[#0284C7] hover:bg-[#0369A1] text-white text-xs sm:text-sm font-bold leading-tight inline-flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 ${
                    authTab === 'login' && selectedPartnerRole === 'auto_trolley'
                      ? 'ring-2 ring-sky-300 shadow-sm'
                      : ''
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-white shrink-0" strokeWidth={2.1} />
                  <span>{lang === 'te' ? 'లాగిన్' : 'Login'}</span>
                </button>
              </div>
            </section>

            {/* 2. Truck (Big Truck) Card */}
            <section
              aria-label={lang === 'te' ? 'ట్రక్ (బిగ్ ట్రక్)' : 'Truck (Big Truck)'}
              className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm space-y-3.5"
            >
              <div className="flex items-center gap-2.5">
                <Truck className="w-5 h-5 text-[#4338CA] shrink-0" strokeWidth={2.2} />
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  {lang === 'te' ? 'ట్రక్ (బిగ్ ట్రక్)' : 'Truck (Big Truck)'}
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPartnerRole('truck');
                    setRegVehicleModelId('');
                    setRegTruckSize('');
                    setAuthTab('register');
                    setForgotMode(false);
                    setAuthError('');
                    setTechAuthError('');
                    scrollToAuthForm();
                  }}
                  className={`min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl border-[1.5px] border-[#4338CA] text-xs sm:text-sm font-bold leading-tight inline-flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    authTab === 'register' && selectedPartnerRole === 'truck'
                      ? 'bg-indigo-50 text-[#3730A3] ring-2 ring-indigo-300'
                      : 'bg-white text-slate-900 hover:bg-indigo-50'
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-[#4338CA] shrink-0" strokeWidth={2.1} />
                  <span>{lang === 'te' ? 'కొత్త రిజిస్టర్' : 'New Register'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPartnerRole('truck');
                    setRegVehicleModelId('');
                    setRegTruckSize('');
                    setAuthTab('login');
                    setForgotMode(false);
                    setAuthError('');
                    setTechAuthError('');
                    scrollToAuthForm();
                  }}
                  className={`min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl border-[1.5px] border-[#4338CA] bg-[#4338CA] hover:bg-[#3730A3] text-white text-xs sm:text-sm font-bold leading-tight inline-flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 ${
                    authTab === 'login' && selectedPartnerRole === 'truck'
                      ? 'ring-2 ring-indigo-300 shadow-sm'
                      : ''
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-white shrink-0" strokeWidth={2.1} />
                  <span>{lang === 'te' ? 'లాగిన్' : 'Login'}</span>
                </button>
              </div>
            </section>

            {/* 3. Technician Captain Card */}
            <section
              aria-label={lang === 'te' ? 'టెక్నీషియన్ కెప్టెన్' : 'Technician Captain'}
              className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm space-y-3.5"
            >
              <div className="flex items-center gap-2.5">
                <Wrench className="w-5 h-5 text-[#EA580C] shrink-0" strokeWidth={2.2} />
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                  {lang === 'te' ? 'టెక్నీషియన్ కెప్టెన్' : 'Technician Captain'}
                </h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPartnerRole('technician');
                    setAuthTab('tech_register');
                    setForgotMode(false);
                    setTechAuthError('');
                    scrollToAuthForm();
                  }}
                  className={`min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl border-[1.5px] border-[#EA580C] text-xs sm:text-sm font-bold leading-tight inline-flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                    authTab === 'tech_register'
                      ? 'bg-orange-50 text-[#C2410C] ring-2 ring-orange-300'
                      : 'bg-white text-slate-900 hover:bg-orange-50'
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-[#EA580C] shrink-0" strokeWidth={2.1} />
                  <span>{lang === 'te' ? 'కొత్త రిజిస్టర్' : 'New Register'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPartnerRole('technician');
                    setAuthTab('tech_login');
                    setForgotMode(false);
                    setTechAuthError('');
                    scrollToAuthForm();
                  }}
                  className={`min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl border-[1.5px] border-[#EA580C] bg-[#EA580C] hover:bg-[#C2410C] text-white text-xs sm:text-sm font-bold leading-tight inline-flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                    authTab === 'tech_login' ? 'ring-2 ring-orange-300 shadow-sm' : ''
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-white shrink-0" strokeWidth={2.1} />
                  <span>{lang === 'te' ? 'లాగిన్' : 'Login'}</span>
                </button>
              </div>
            </section>

            {/* 4. Unified Delivery / Courier Card */}
            <section
              aria-label={lang === 'te' ? 'డెలివరీ / కొరియర్' : 'Delivery / Courier'}
              className="rounded-2xl bg-white border border-slate-200/90 p-4 sm:p-5 shadow-sm space-y-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <Package className="w-5 h-5 text-[#0E7490] shrink-0" strokeWidth={2.2} />
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                    {lang === 'te' ? 'డెలివరీ / కొరియర్' : 'Delivery / Courier'}
                  </h2>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-cyan-50 border border-cyan-200 text-[10px] font-bold text-[#0E7490]">
                  {lang === 'te' ? 'ఒకే ఫారమ్' : 'Unified Form'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPartnerRole('delivery_and_courier');
                    setRegVehicleModelId('');
                    setAuthTab('register');
                    setForgotMode(false);
                    setAuthError('');
                    setTechAuthError('');
                    scrollToAuthForm();
                  }}
                  className={`min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl border-[1.5px] border-[#0E7490] text-xs sm:text-sm font-bold leading-tight inline-flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    authTab === 'register' &&
                    (selectedPartnerRole === 'delivery_and_courier' ||
                      selectedPartnerRole === 'courier_boy' ||
                      selectedPartnerRole === 'bike_delivery')
                      ? 'bg-cyan-50 text-[#0E7490] ring-2 ring-cyan-300'
                      : 'bg-white text-slate-900 hover:bg-cyan-50'
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-[#0E7490] shrink-0" strokeWidth={2.1} />
                  <span>{lang === 'te' ? 'కొత్త రిజిస్టర్' : 'New Register'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedPartnerRole('delivery_and_courier');
                    setRegVehicleModelId('');
                    setAuthTab('login');
                    setForgotMode(false);
                    setAuthError('');
                    setTechAuthError('');
                    scrollToAuthForm();
                  }}
                  className={`min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl border-[1.5px] border-[#0E7490] bg-[#0E7490] hover:bg-[#155E75] text-white text-xs sm:text-sm font-bold leading-tight inline-flex items-center justify-center gap-1.5 text-center transition-all cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                    authTab === 'login' &&
                    (selectedPartnerRole === 'delivery_and_courier' ||
                      selectedPartnerRole === 'courier_boy' ||
                      selectedPartnerRole === 'bike_delivery')
                      ? 'ring-2 ring-cyan-300 shadow-sm'
                      : ''
                  }`}
                >
                  <KeyRound className="w-4 h-4 text-white shrink-0" strokeWidth={2.1} />
                  <span>{lang === 'te' ? 'లాగిన్' : 'Login'}</span>
                </button>
              </div>
            </section>
          </div>

          <div ref={authFormContainerRef}>
          {authTab === null ? null : authTab === 'tech_register' || authTab === 'tech_login' ? (
            <div className="grid grid-cols-1 gap-5 items-start">
              <section
                aria-label={lang === 'te' ? 'టెక్నీషియన్ రిజిస్ట్రేషన్' : 'Technician Registration'}
                className={`space-y-3 ${
                  authTab === 'tech_login' ? 'order-2' : 'order-1'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-1">
                  <h2 className="text-base sm:text-lg font-extrabold text-white flex items-center gap-2">
                    <span className="w-8 h-8 rounded-xl bg-amber-400/15 border border-[#FACC15]/45 text-[#FACC15] inline-flex items-center justify-center shrink-0">
                      <Wrench className="w-4 h-4" />
                    </span>
                    <span>
                      {lang === 'te'
                        ? 'టెక్నీషియన్ రిజిస్ట్రేషన్ (కొత్తవారు)'
                        : 'Technician Registration'}
                    </span>
                  </h2>
                </div>
                {onRegisterTechnician && (
                  <TechnicianRegisterView
                    lang={lang}
                    embedded
                    isSubmitting={isSubmittingPartner}
                    onRegisterTechnician={onRegisterTechnician}
                    onOpenPartnerPortal={(techId) => {
                      if (techId) setTechLoginIdOrPhone(techId);
                      setAuthTab('tech_login');
                    }}
                    onSwitchToTechLogin={(idOrPhone) => {
                      if (idOrPhone) setTechLoginIdOrPhone(idOrPhone);
                      setAuthTab('tech_login');
                      setTechAuthError('');
                    }}
                    onBackToHome={() =>
                      isCaptainDirectLocked
                        ? exitCaptainDirectApp()
                        : onBackToCustomer?.()
                    }
                    onNotify={(msg) => onNotify?.(msg)}
                  />
                )}
              </section>

              <section
                aria-label={lang === 'te' ? 'టెక్నీషియన్ లాగిన్' : 'Technician Login'}
                className={`bento-card p-4 sm:p-6 space-y-4 overflow-x-clip box-border ${
                  authTab === 'tech_login'
                    ? 'order-1 ring-2 ring-[#EA580C]/35 border-orange-300'
                    : 'order-2'
                }`}
              >
                <div className="flex items-center gap-3 pb-1">
                  <div className="w-11 h-11 rounded-2xl bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight">
                      {lang === 'te' ? 'టెక్నీషియన్ లాగిన్' : 'Technician Login'}
                    </h2>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {lang === 'te'
                        ? 'రిజిస్టర్ అయిన టెక్నీషియన్లు & డెవలపర్ డైరెక్ట్ యాక్సెస్'
                        : 'Sign in with registered Technician ID / Phone'}
                    </p>
                  </div>
                </div>

                {techAuthError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{techAuthError}</span>
                  </div>
                )}

                {resetSuccessNotice && (
                  <div
                    role="status"
                    className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-start gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{resetSuccessNotice}</span>
                  </div>
                )}

                {forgotMode ? (
                  <form onSubmit={(e) => void handleResetPasswordSubmit(e)} className="space-y-3.5">
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900">{t.partnerResetTitle}</h3>
                      <p className="text-xs text-slate-600 mt-0.5">{t.partnerResetSub}</p>
                    </div>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      required
                      value={resetPhone}
                      onChange={(e) => setResetPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder={t.partnerPhonePlaceholder}
                      className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                    <input
                      type="text"
                      required
                      value={resetVerify}
                      onChange={(e) => setResetVerify(e.target.value)}
                      placeholder={t.partnerResetVerifyPlaceholder}
                      className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                    <input
                      type={showResetPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={resetNewPwd}
                      onChange={(e) => setResetNewPwd(e.target.value)}
                      placeholder={t.partnerNewPasswordLabel}
                      className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                    <input
                      type={showResetPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={resetConfirmPwd}
                      onChange={(e) => setResetConfirmPwd(e.target.value)}
                      placeholder={t.partnerConfirmPasswordLabel}
                      className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                    <button
                      type="submit"
                      disabled={isSubmittingPartner}
                      className="w-full whitespace-nowrap py-3 px-4 rounded-xl min-h-[48px] bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-sm font-bold cursor-pointer"
                    >
                      {t.partnerResetSubmitBtn}
                    </button>
                    <button
                      type="button"
                      onClick={() => setForgotMode(false)}
                      className="w-full min-h-[38px] text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
                    >
                      {t.partnerBackToLoginBtn}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={(e) => void handleTechLoginSubmit(e)} className="space-y-4">
                    <div>
                      <label
                        htmlFor="tech-login-id"
                        className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
                      >
                        {lang === 'te'
                          ? 'ఫోన్ నంబర్ లేదా TECH ID'
                          : 'Phone Number or TECH ID'}
                      </label>
                      <input
                        id="tech-login-id"
                        type="text"
                        required
                        value={techLoginIdOrPhone}
                        onChange={(e) => {
                          setTechLoginIdOrPhone(e.target.value);
                          if (techAuthError) setTechAuthError('');
                        }}
                        placeholder={
                          lang === 'te'
                            ? 'ఉదా: 9491954341 లేదా TECH-1234'
                            : 'e.g. 9491954341 or TECH-1234'
                        }
                        className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                      />
                    </div>

                    {isTechDevBypass && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {lang === 'te'
                            ? 'డెవలపర్ బైపాస్ (9491954341) — పాస్‌వర్డ్ లేకుండానే డైరెక్ట్ లాగిన్ అవుతుంది'
                            : 'Developer Bypass (9491954341) active — instant direct login'}
                        </span>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="tech-login-password"
                          className="block break-words text-sm leading-snug font-bold text-slate-700 min-w-0"
                        >
                          {t.partnerPasswordLabel}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotMode(true);
                            setTechAuthError('');
                            setResetSuccessNotice('');
                          }}
                          className="shrink-0 whitespace-nowrap text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
                        >
                          {t.partnerForgotPasswordLink}
                        </button>
                      </div>
                      <div className="relative flex items-center w-full min-w-0">
                        <input
                          id="tech-login-password"
                          type={showTechLoginPwd ? 'text' : 'password'}
                          required={!isTechDevBypass}
                          value={techLoginPassword}
                          onChange={(e) => {
                            setTechLoginPassword(e.target.value);
                            if (techAuthError) setTechAuthError('');
                          }}
                          placeholder={
                            isTechDevBypass
                              ? lang === 'te'
                                ? 'డెవలపర్ బైపాస్‌కు అవసరం లేదు'
                                : 'Optional for Developer Bypass'
                              : t.partnerPasswordPlaceholder
                          }
                          className="w-full min-w-0 max-w-full h-12 px-3.5 pr-11 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                        />
                        <button
                          type="button"
                          aria-label={showTechLoginPwd ? 'Hide password' : 'Show password'}
                          onClick={() => setShowTechLoginPwd((v) => !v)}
                          className="absolute right-3 inline-flex items-center justify-center w-8 h-8 p-0 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          {showTechLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingPartner}
                      className="w-full whitespace-nowrap py-3 px-4 rounded-xl min-h-[48px] bg-[#EA580C] hover:bg-[#c2410c] disabled:bg-slate-400 text-white text-sm font-extrabold transition-colors cursor-pointer tap-spring"
                    >
                      {lang === 'te'
                        ? 'టెక్నీషియన్ లాగిన్'
                        : 'Sign In as Technician'}
                    </button>
                  </form>
                )}
              </section>
            </div>
          ) : (
            <div
              data-selected-role={selectedPartnerRole}
              className="w-full max-w-md mx-auto overflow-x-clip box-border bento-card p-4 sm:p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-1">
                <div className="flex items-center gap-3.5 min-w-0">
                  <BrandLogo className="w-14 h-14 ring-1 ring-slate-200 shadow-xs shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="text-base font-extrabold text-slate-900 leading-tight">
                      <span className="text-[#1D6FB8]">MitroSpot</span>{' '}
                      <span className="text-[#EA580C]">Services</span>
                    </p>
                    <p
                      className={`text-xs font-bold ${
                        selectedPartnerRole === 'auto_trolley'
                          ? 'text-[#0284C7]'
                          : selectedPartnerRole === 'truck'
                            ? 'text-[#4338CA]'
                            : 'text-[#0E7490]'
                      }`}
                    >
                      {selectedPartnerRole === 'auto_trolley'
                        ? lang === 'te'
                          ? authTab === 'register'
                            ? 'ఆటో ట్రాలీ రిజిస్ట్రేషన్'
                            : 'ఆటో ట్రాలీ లాగిన్'
                          : authTab === 'register'
                            ? 'Auto Trolley Registration'
                            : 'Auto Trolley Login'
                        : selectedPartnerRole === 'truck'
                          ? lang === 'te'
                            ? authTab === 'register'
                              ? 'ట్రక్ (బిగ్ ట్రక్) రిజిస్ట్రేషన్'
                              : 'ట్రక్ (బిగ్ ట్రక్) లాగిన్'
                            : authTab === 'register'
                              ? 'Truck (Big Truck) Registration'
                              : 'Truck (Big Truck) Login'
                          : lang === 'te'
                            ? authTab === 'register'
                              ? 'డెలివరీ / కొరియర్ రిజిస్ట్రేషన్'
                              : 'డెలివరీ / కొరియర్ లాగిన్'
                            : authTab === 'register'
                              ? 'Delivery / Courier Registration'
                              : 'Delivery / Courier Login'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab(null);
                    setForgotMode(false);
                    setAuthError('');
                  }}
                  aria-label={lang === 'te' ? 'ఫారమ్ మూసివేయండి' : 'Close form'}
                  className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 inline-flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {authError && (() => {
                const isStorageUploadErr =
                  authError.includes('storage/') ||
                  authError.includes('Cloud Storage upload failed') ||
                  authError.includes('bucket=');
                const isQuotaErr =
                  authError.includes('కోటా') ||
                  authError.toLowerCase().includes('quota') ||
                  authError.toLowerCase().includes('resource-exhausted') ||
                  authError.toLowerCase().includes('saved locally');
                const whatsappFallbackText = encodeURIComponent(
                  [
                    isQuotaErr
                      ? 'నమస్కారం MitroSpot! నా డ్రైవర్ రిజిస్ట్రేషన్ (కోటా కారణంగా లోకల్‌గా సేవ్ అయింది) అప్రూవల్ కోసం పంపిస్తున్నాను.'
                      : 'నమస్కారం MitroSpot! డ్రైవర్ డాక్యుమెంట్ అప్‌లోడ్‌లో సమస్య వచ్చింది.',
                    regName.trim() ? `• Name: ${regName.trim()}` : '',
                    regPhone.trim() ? `• Phone: ${regPhone.trim()}` : '',
                    regSelectedVehicles.length > 0
                      ? `• Vehicles: ${regSelectedVehicles.join(', ')}`
                      : selectedPartnerRole
                        ? `• Vehicle Role: ${selectedPartnerRole}`
                        : '',
                    regVehicleModelId ? `• Model: ${regVehicleModelId}` : '',
                    !isQuotaErr ? `• Error: ${authError.slice(0, 300)}` : '',
                  ]
                    .filter(Boolean)
                    .join('\n')
                );
                return (
                  <div
                    role="alert"
                    className={`p-3.5 rounded-xl border text-xs font-medium space-y-2.5 overflow-x-clip ${
                      isQuotaErr
                        ? 'bg-amber-50 border-amber-300 text-amber-950'
                        : 'bg-rose-50 border-rose-200 text-rose-800'
                    }`}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertTriangle
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                          isQuotaErr ? 'text-amber-600' : 'text-rose-600'
                        }`}
                      />
                      <span className="break-words min-w-0 flex-1">{authError}</span>
                    </div>
                    {(isStorageUploadErr || isQuotaErr) && (
                      <div
                        className={`flex flex-wrap items-center gap-2 pt-1 border-t ${
                          isQuotaErr ? 'border-amber-200' : 'border-rose-200/80'
                        }`}
                      >
                        {isStorageUploadErr && (
                          <button
                            type="button"
                            disabled={isSubmittingPartner}
                            onClick={() => void submitPartnerRegistration()}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 shrink-0 ${
                                isSubmittingPartner ? 'animate-spin' : ''
                              }`}
                            />
                            <span>Retry Upload</span>
                          </button>
                        )}
                        <a
                          href={`https://wa.me/91${CARE_PHONE}?text=${whatsappFallbackText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {isQuotaErr
                              ? lang === 'te'
                                ? 'WhatsApp 9491954341 లో రిజిస్ట్రేషన్ పంపండి'
                                : 'Send Registration on WhatsApp 9491954341'
                              : lang === 'te'
                                ? 'WhatsApp 9491954341 లో డాక్స్ పంపండి'
                                : 'Send Docs on WhatsApp 9491954341'}
                          </span>
                        </a>
                      </div>
                    )}
                  </div>
                );
              })()}

              {resetSuccessNotice && (
                <div
                  role="status"
                  className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-start gap-2"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  <span>{resetSuccessNotice}</span>
                </div>
              )}

              {authTab === 'login' ? (
                forgotMode ? (
                  <form onSubmit={(e) => void handleResetPasswordSubmit(e)} className="space-y-4">
                    <div>
                      <h2 className="text-base font-extrabold text-slate-900">{t.partnerResetTitle}</h2>
                      <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{t.partnerResetSub}</p>
                    </div>

                    <div>
                      <label
                        htmlFor="partner-reset-phone"
                        className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
                      >
                        {t.partnerPhoneLabel}
                      </label>
                      <input
                        id="partner-reset-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={resetPhone}
                        onChange={(e) => {
                          setResetPhone(e.target.value.replace(/\D/g, '').slice(0, 10));
                          if (authError) setAuthError('');
                        }}
                        placeholder={t.partnerPhonePlaceholder}
                        className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="partner-reset-verify"
                        className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
                      >
                        {t.partnerResetVerifyLabel}
                      </label>
                      <input
                        id="partner-reset-verify"
                        type="text"
                        required
                        value={resetVerify}
                        onChange={(e) => {
                          setResetVerify(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        placeholder={t.partnerResetVerifyPlaceholder}
                        className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="partner-reset-new-password"
                        className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
                      >
                        {t.partnerNewPasswordLabel}
                      </label>
                      <div className="relative flex items-center w-full min-w-0">
                        <input
                          id="partner-reset-new-password"
                          type={showResetPwd ? 'text' : 'password'}
                          required
                          minLength={6}
                          value={resetNewPwd}
                          onChange={(e) => {
                            setResetNewPwd(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder={t.partnerPasswordPlaceholder}
                          className="w-full min-w-0 max-w-full h-12 px-3.5 pr-11 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                        />
                        <button
                          type="button"
                          aria-label={showResetPwd ? 'Hide password' : 'Show password'}
                          onClick={() => setShowResetPwd((v) => !v)}
                          className="absolute right-3 inline-flex items-center justify-center w-8 h-8 p-0 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          {showResetPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="partner-reset-confirm-password"
                        className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
                      >
                        {t.partnerConfirmPasswordLabel}
                      </label>
                      <input
                        id="partner-reset-confirm-password"
                        type={showResetPwd ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={resetConfirmPwd}
                        onChange={(e) => {
                          setResetConfirmPwd(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        placeholder={t.partnerPasswordPlaceholder}
                        className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingPartner}
                      className="w-full whitespace-nowrap py-3 px-4 rounded-xl min-h-[48px] bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-sm font-bold transition-colors cursor-pointer"
                    >
                      {t.partnerResetSubmitBtn}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setForgotMode(false);
                        setAuthError('');
                      }}
                      className="w-full min-h-[40px] text-xs font-bold text-[#1D6FB8] hover:underline text-center cursor-pointer"
                    >
                      {t.partnerBackToLoginBtn}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-4">
                    <p className="text-xs text-slate-600 leading-relaxed flex items-center gap-2 min-w-0">
                      <KeyRound className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                      <span className="break-words min-w-0">{t.partnerLoginSubNote}</span>
                    </p>

                    <div>
                      <label
                        htmlFor="partner-login-id"
                        className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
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
                        className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                    </div>

                    {isDeliveryDevBypass && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>
                          {lang === 'te'
                            ? 'డెవలపర్ బైపాస్ (9491954341) — పాస్‌వర్డ్ లేకుండానే డైరెక్ట్ లాగిన్ అవుతుంది'
                            : 'Developer Bypass (9491954341) active — instant direct login'}
                        </span>
                      </div>
                    )}

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <label
                          htmlFor="partner-login-password"
                          className="block break-words text-sm leading-snug font-bold text-slate-700 min-w-0"
                        >
                          {t.partnerPasswordLabel}
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotMode(true);
                            setAuthError('');
                            setResetSuccessNotice('');
                          }}
                          className="shrink-0 whitespace-nowrap text-xs font-bold text-[#1D6FB8] hover:underline cursor-pointer"
                        >
                          {t.partnerForgotPasswordLink}
                        </button>
                      </div>
                      <div className="relative flex items-center w-full min-w-0">
                        <input
                          id="partner-login-password"
                          type={showLoginPwd ? 'text' : 'password'}
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            if (authError) setAuthError('');
                          }}
                          placeholder={
                            isDeliveryDevBypass
                              ? lang === 'te'
                                ? 'డెవలపర్ బైపాస్‌కు అవసరం లేదు'
                                : 'Optional for Developer Bypass'
                              : lang === 'te'
                                ? 'మీ 6 అక్షరాల పాస్‌వర్డ్ / PIN ఎంటర్ చేయండి'
                                : 'Enter your 6-char password / PIN'
                          }
                          className="w-full min-w-0 max-w-full h-12 px-3.5 pr-11 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                        />
                        <button
                          type="button"
                          aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                          onClick={() => setShowLoginPwd((v) => !v)}
                          className="absolute right-3 inline-flex items-center justify-center w-8 h-8 p-0 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1 break-words leading-snug">
                        {lang === 'te'
                          ? 'రిజిస్ట్రేషన్ సమయంలో పెట్టిన మొబైల్ నెంబర్ + 6 అక్షరాల పాస్‌వర్డ్‌తో లాగిన్ అవ్వండి.'
                          : 'Log in with your registered 10-digit mobile number and 6-char password / PIN.'}
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingPartner}
                      className={`w-full whitespace-nowrap py-3 px-4 rounded-xl min-h-[48px] disabled:bg-slate-400 text-white text-sm font-bold transition-colors cursor-pointer ${
                        selectedPartnerRole === 'auto_trolley'
                          ? 'bg-[#0284C7] hover:bg-[#0369A1]'
                          : selectedPartnerRole === 'truck'
                            ? 'bg-[#4338CA] hover:bg-[#3730A3]'
                            : 'bg-[#0E7490] hover:bg-[#155E75]'
                      }`}
                    >
                      {t.partnerLoginBtn}
                    </button>
                  </form>
                )
              ) : (
                <form onSubmit={(e) => void handleRegisterSubmit(e)} className="space-y-4">
                  <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-3 text-xs text-amber-900 leading-relaxed break-words">
                    {lang === 'te'
                      ? 'ఇప్పుడు డాక్యుమెంట్లు అప్‌లోడ్ చేయాల్సిన అవసరం లేదు. పేరు, ఫోన్ నెంబర్ మరియు మీ వాహనం రకం ఎంచుకుని రిజిస్ట్రేషన్ పూర్తి చేయండి.'
                      : 'No document upload is needed now. Enter your name, 10-digit mobile number, and select your vehicle type to register.'}
                  </div>

                  <div>
                    <label
                      htmlFor="partner-reg-name"
                      className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
                    >
                      {lang === 'te' ? 'Full Name (పేరు) *' : 'Full Name *'}
                    </label>
                    <input
                      id="partner-reg-name"
                      type="text"
                      required
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      placeholder={t.partnerNamePlaceholder}
                      className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="partner-reg-phone"
                      className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
                    >
                      {lang === 'te'
                        ? 'Mobile Phone Number (ఫోన్ నెంబర్ - 10 digits) *'
                        : 'Mobile Phone Number (10 digits) *'}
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
                      className="w-full min-w-0 max-w-full h-12 px-3.5 rounded-xl box-border bg-white border border-slate-300 text-[16px] font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="partner-reg-password"
                      className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
                    >
                      {lang === 'te'
                        ? 'Create Password / PIN (కనీసం 6 అంకెలు లేదా అక్షరాలు) *'
                        : 'Create Password / PIN (min 6 characters) *'}
                    </label>
                    <div className="relative flex items-center w-full min-w-0">
                      <input
                        id="partner-reg-password"
                        type={showRegPwd ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={regPassword}
                        onChange={(e) => {
                          setRegPassword(e.target.value);
                          if (authError) setAuthError('');
                        }}
                        placeholder={
                          lang === 'te'
                            ? 'ఉదా: 123456 లేదా abc123'
                            : 'Enter at least 6 characters / PIN'
                        }
                        className="w-full min-w-0 max-w-full h-12 px-3.5 pr-11 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                      <button
                        type="button"
                        aria-label={showRegPwd ? 'Hide password' : 'Show password'}
                        onClick={() => setShowRegPwd((v) => !v)}
                        className="absolute right-3 inline-flex items-center justify-center w-8 h-8 p-0 text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        {showRegPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  {/* Vehicle Category Selection (Exact Customer Booking Keys) */}
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                    <p className="text-xs font-extrabold text-slate-800">
                      {lang === 'te'
                        ? 'Vehicle Category Selection (వాహన కేటగిరీ ఎంచుకోండి) *'
                        : 'Vehicle Category Selection *'}
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        type="button"
                        aria-pressed={regVehicleCategory === 'auto_trolley'}
                        onClick={() => {
                          setRegVehicleCategory('auto_trolley');
                          if (authError) setAuthError('');
                        }}
                        className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          regVehicleCategory === 'auto_trolley'
                            ? 'bg-[#0284C7] border-[#0284C7] text-white ring-2 ring-sky-300 shadow-xs'
                            : 'bg-white border-slate-300 text-slate-800 hover:border-sky-400 hover:bg-sky-50/60'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-extrabold leading-tight">
                            Auto Trolley / Goods Auto
                          </span>
                          <span
                            className={`block text-[10px] font-medium mt-0.5 ${
                              regVehicleCategory === 'auto_trolley'
                                ? 'text-sky-100'
                                : 'text-slate-500'
                            }`}
                          >
                            {lang === 'te' ? 'ఆటో ట్రాలీ / గూడ్స్ ఆటో' : 'Bajaj, Tata Ace, Jeeto'}
                          </span>
                        </span>
                        <Truck className="w-4 h-4 shrink-0" />
                      </button>

                      <button
                        type="button"
                        aria-pressed={regVehicleCategory === 'big_truck'}
                        onClick={() => {
                          setRegVehicleCategory('big_truck');
                          if (authError) setAuthError('');
                        }}
                        className={`min-h-[48px] px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          regVehicleCategory === 'big_truck'
                            ? 'bg-[#4338CA] border-[#4338CA] text-white ring-2 ring-indigo-300 shadow-xs'
                            : 'bg-white border-slate-300 text-slate-800 hover:border-indigo-400 hover:bg-indigo-50/60'
                        }`}
                      >
                        <span className="min-w-0">
                          <span className="block text-xs font-extrabold leading-tight">
                            Truck
                          </span>
                          <span
                            className={`block text-[10px] font-medium mt-0.5 ${
                              regVehicleCategory === 'big_truck'
                                ? 'text-indigo-100'
                                : 'text-slate-500'
                            }`}
                          >
                            {lang === 'te'
                              ? 'ట్రక్ (10ft–20ft / Eicher / Tata)'
                              : '10ft–20ft / Eicher / Tata'}
                          </span>
                        </span>
                        <Truck className="w-4 h-4 shrink-0" />
                      </button>
                    </div>

                    {regVehicleCategory === 'auto_trolley' ? (
                      <div className="space-y-2">
                        <p className="text-[11px] font-bold text-slate-600">
                          {lang === 'te'
                            ? 'మీ దగ్గర ఉన్న ఆటో ట్రాలీ రకాలను ఎంచుకోండి (ఒకటి లేదా అంతకంటే ఎక్కువ):'
                            : 'Select your Auto Trolley vehicle type(s) (multi-select):'}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {AUTO_TROLLEY_MODELS.map((model) => {
                            const isSelected = regSelectedVehicles.includes(model.id);
                            return (
                              <button
                                key={model.id}
                                type="button"
                                aria-pressed={isSelected}
                                onClick={() => {
                                  setRegSelectedVehicles((prev) =>
                                    prev.includes(model.id)
                                      ? prev.filter((id) => id !== model.id)
                                      : [...prev, model.id]
                                  );
                                  if (authError) setAuthError('');
                                }}
                                className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-center transition-all cursor-pointer ${
                                  isSelected
                                    ? 'bg-sky-50 border-[#0284C7] text-[#0369A1] ring-2 ring-sky-300 shadow-xs'
                                    : 'bg-white border-slate-300 text-slate-800 hover:border-sky-400'
                                }`}
                              >
                                <span className="flex items-center justify-center gap-1 text-xs font-extrabold leading-tight">
                                  {isSelected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                                  <span>{model.labelEn}</span>
                                </span>
                                <span className="block text-[10px] font-medium text-slate-500 mt-0.5">
                                  {model.labelTe}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="space-y-2">
                          <p className="text-[11px] font-bold text-slate-600">
                            {lang === 'te'
                              ? 'మీ దగ్గర ఉన్న ట్రక్ రకాలను ఎంచుకోండి (ఒకటి లేదా అంతకంటే ఎక్కువ):'
                              : 'Select your Truck vehicle type(s) (multi-select):'}
                          </p>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                            {BIG_TRUCK_MODELS.map((model) => {
                              const isSelected = regSelectedVehicles.includes(model.id);
                              return (
                                <button
                                  key={model.id}
                                  type="button"
                                  aria-pressed={isSelected}
                                  onClick={() => {
                                    setRegSelectedVehicles((prev) =>
                                      prev.includes(model.id)
                                        ? prev.filter((id) => id !== model.id)
                                        : [...prev, model.id]
                                    );
                                    if (authError) setAuthError('');
                                  }}
                                  className={`min-h-[46px] px-2.5 py-2 rounded-xl border text-center transition-all cursor-pointer ${
                                    isSelected
                                      ? 'bg-indigo-50 border-[#4338CA] text-[#3730A3] ring-2 ring-indigo-300 shadow-xs'
                                      : 'bg-white border-slate-300 text-slate-800 hover:border-indigo-400'
                                  }`}
                                >
                                  <span className="flex items-center justify-center gap-1 text-xs font-extrabold leading-tight">
                                    {isSelected && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
                                    <span>{model.labelEn}</span>
                                  </span>
                                  <span className="block text-[10px] font-medium text-slate-500 mt-0.5">
                                    {model.labelTe}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          <p className="text-[11px] font-bold text-slate-600">
                            {lang === 'te' ? 'ట్రక్ సైజు (10ft–20ft):' : 'Truck Size (10ft–20ft):'}
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {BIG_TRUCK_SIZE_OPTIONS.map((opt) => {
                              const isActive = regTruckSize === opt.id;
                              return (
                                <button
                                  key={opt.id}
                                  type="button"
                                  aria-pressed={isActive}
                                  onClick={() => {
                                    setRegTruckSize((prev) => (prev === opt.id ? '' : opt.id));
                                    if (authError) setAuthError('');
                                  }}
                                  className={`min-h-[46px] px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                                    isActive
                                      ? 'bg-[#231107] border-[#FACC15] text-white ring-2 ring-[#FACC15]/60'
                                      : 'bg-white border-slate-300 text-slate-800 hover:border-amber-400'
                                  }`}
                                >
                                  <span className="flex items-center justify-between gap-2 text-xs font-extrabold">
                                    <span>{opt.titleEn}</span>
                                    {isActive && (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                    )}
                                  </span>
                                  <span
                                    className={`block text-[10px] mt-0.5 ${
                                      isActive ? 'text-amber-200' : 'text-slate-500'
                                    }`}
                                  >
                                    {lang === 'te' ? opt.titleTe : opt.subEn}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {regSelectedVehicles.length > 0 && (
                      <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-600">
                          {lang === 'te' ? 'ఎంచుకున్నవి:' : 'Selected:'}
                        </span>
                        {regSelectedVehicles.map((id) => {
                          const model =
                            AUTO_TROLLEY_MODELS.find((m) => m.id === id) ||
                            BIG_TRUCK_MODELS.find((m) => m.id === id);
                          return (
                            <span
                              key={id}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-900 text-[11px] font-bold"
                            >
                              <span>{model ? model.labelEn : id}</span>
                              <button
                                type="button"
                                aria-label={`Remove ${model ? model.labelEn : id}`}
                                onClick={() =>
                                  setRegSelectedVehicles((prev) => prev.filter((v) => v !== id))
                                }
                                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                        {regVehicleCategory === 'big_truck' && regTruckSize && (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold">
                            {regTruckSize}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Selfie Photo (Browser-side center-square crop 150x150 JPEG quality 0.5 — No Firebase Storage) */}
                  <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-800">
                          {lang === 'te'
                            ? 'Selfie Photo (సెల్ఫీ ఫోటో - కస్టమర్ గుర్తుపట్టడానికి)'
                            : 'Selfie Photo (for customer recognition)'}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                          {lang === 'te'
                            ? 'Aadhaar/DL/RC అవసరం లేదు. కేవలం మీ సెల్ఫీ ఫోటో తీసుకోండి (150×150 JPEG గా ఆటోమేటిక్‌గా సేవ్ అవుతుంది).'
                            : 'No Aadhaar/DL/RC needed. Take a selfie — auto-cropped & compressed to 150×150 JPEG.'}
                        </p>
                      </div>
                      {regSelfieKb !== null && regSelfieBase64 && (
                        <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-300 text-emerald-900 text-[10px] font-mono font-bold">
                          {regSelfieKb} KB ✓
                        </span>
                      )}
                    </div>

                    <input
                      ref={regSelfieCameraRef}
                      type="file"
                      accept="image/*"
                      capture="user"
                      className="sr-only"
                      onChange={(e) => void handleOfflineSelfieChange(e)}
                    />
                    <input
                      ref={regSelfieGalleryRef}
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      onChange={(e) => void handleOfflineSelfieChange(e)}
                    />

                    <div className="flex flex-col sm:flex-row items-center gap-3">
                      <div className="relative w-16 h-16 rounded-full border-2 border-dashed border-sky-400 bg-white overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                        {regSelfieCompressing ? (
                          <Loader2 className="w-6 h-6 text-sky-600 animate-spin" />
                        ) : regSelfieBase64 ? (
                          <img
                            src={regSelfieBase64}
                            alt="Driver selfie preview"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <User className="w-7 h-7 text-slate-400" />
                        )}
                      </div>

                      <div className="flex-1 w-full flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={regSelfieCompressing}
                          onClick={() => regSelfieCameraRef.current?.click()}
                          className="flex-1 min-w-[125px] min-h-[42px] px-3 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Camera className="w-4 h-4 shrink-0" />
                          <span>
                            {lang === 'te'
                              ? regSelfieBase64
                                ? 'మళ్ళీ సెల్ఫీ'
                                : 'కెమెరా సెల్ఫీ'
                              : regSelfieBase64
                                ? 'Retake Selfie'
                                : 'Take Selfie'}
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={regSelfieCompressing}
                          onClick={() => regSelfieGalleryRef.current?.click()}
                          className="flex-1 min-w-[120px] min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 border border-slate-300 text-slate-800 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Upload className="w-4 h-4 shrink-0" />
                          <span>{lang === 'te' ? 'గ్యాలరీ' : 'Gallery'}</span>
                        </button>
                        {regSelfieBase64 && (
                          <button
                            type="button"
                            aria-label="Remove selfie"
                            onClick={() => {
                              setRegSelfieBase64('');
                              setRegSelfieKb(null);
                              setRegSelfieError('');
                            }}
                            className="min-h-[42px] px-2.5 py-2 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {regSelfieError && (
                      <p className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2.5 py-1.5">
                        {regSelfieError}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmittingPartner || regSelfieCompressing}
                    className={`w-full whitespace-nowrap py-3 px-4 rounded-xl min-h-[48px] disabled:bg-slate-400 text-white text-sm font-bold transition-colors cursor-pointer ${
                      regVehicleCategory === 'big_truck'
                        ? 'bg-[#4338CA] hover:bg-[#3730A3]'
                        : 'bg-[#0284C7] hover:bg-[#0369A1]'
                    }`}
                  >
                    {isSubmittingPartner
                      ? lang === 'te'
                        ? 'రిజిస్ట్రేషన్ సేవ్ అవుతోంది...'
                        : 'Submitting...'
                      : t.partnerRegisterBtn}
                  </button>
                </form>
              )}
            </div>
          )}
          </div>
        </div>
      )}

      {incomingAlertItem &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="incoming-rider-order-title"
            className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 pointer-events-auto"
          >
            <div className="pointer-events-auto w-full max-w-md bg-white rounded-3xl shadow-[0_24px_56px_-12px_rgba(15,23,42,0.55)] border-2 border-emerald-500 overflow-hidden max-h-[calc(100dvh-2rem)] flex flex-col animate-[slideUpModal_0.22s_cubic-bezier(0.16,1,0.3,1)]">
              <div className="bg-gradient-to-br from-[#0B1120] via-[#172554] to-emerald-700 text-white px-4 py-3.5 sm:p-5 text-center space-y-1.5 shrink-0">
                <div className="flex items-center justify-center gap-2">
                  <BrandLogo className="w-9 h-9 sm:w-11 sm:h-11 ring-2 ring-white/85 shadow-md" />
                  <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
                    <BellRing className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
                  </div>
                </div>
                <h2 id="incoming-rider-order-title" className="text-lg sm:text-xl font-extrabold tracking-tight">
                  {incomingAlertItem.order.bookingType === 'service'
                    ? lang === 'te'
                      ? 'కొత్త టెక్నీషియన్ బుకింగ్ వచ్చింది!'
                      : 'New Technician Service Booking!'
                    : incomingAlertItem.order.serviceId === 'spot_bike_ride'
                      ? lang === 'te'
                        ? 'కొత్త స్పాట్ బైక్ రైడ్ వచ్చింది!'
                        : 'New Spot Bike Ride!'
                      : t.partnerIncomingModalTitle}
                </h2>
                <p className="text-[11px] sm:text-xs text-sky-100">
                  {incomingAlertItem.order.bookingType === 'service'
                    ? lang === 'te'
                      ? 'కస్టమర్ మీ సర్వీస్ కోసం బుక్ చేశారు · వెంటనే స్పందించండి'
                      : 'Doorstep technician service request · Respond immediately'
                    : incomingAlertItem.order.serviceId === 'spot_bike_ride'
                      ? lang === 'te'
                        ? 'కస్టమర్ లైవ్ లొకేషన్ నుండి రైడ్ బుక్ చేశారు · వెంటనే స్పందించండి'
                        : 'Direct GPS bike ride request · Respond immediately'
                      : t.partnerIncomingModalSub}
                </p>
              </div>

              <div className="p-4 sm:p-5 space-y-3 overflow-y-auto flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold text-slate-600 px-0.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="tabular-nums">#ORD-{incomingAlertItem.order.orderNumber}</span>
                    {incomingAlertItem.awayKm !== null && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#1D6FB8] text-white text-[11px] font-extrabold tabular-nums">
                        {incomingAlertItem.awayKm} {t.partnerKmAwayLabel}
                      </span>
                    )}
                  </div>
                  <span className="text-slate-800">
                    {incomingAlertItem.order.bookingType === 'service'
                      ? lang === 'te'
                        ? incomingAlertItem.order.serviceTe || incomingAlertItem.order.serviceEn
                        : incomingAlertItem.order.serviceEn || incomingAlertItem.order.serviceTe
                      : incomingAlertItem.order.serviceId === 'spot_bike_ride'
                        ? lang === 'te'
                          ? 'స్పాట్ బైక్ రైడ్'
                          : 'Spot Bike Ride'
                        : incomingAlertItem.order.courierMode}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-2.5 sm:p-3.5 rounded-2xl bg-blue-50/80 border border-blue-200/80 text-center">
                    <span className="block text-[11px] font-semibold text-blue-900">
                      {incomingAlertItem.order.bookingType === 'service'
                        ? t.partnerPreferredSlotLabel
                        : t.partnerDistanceLabel}
                    </span>
                    <span className="font-mono text-lg sm:text-2xl font-black tabular-nums text-[#1D6FB8]">
                      {incomingAlertItem.order.bookingType === 'service'
                        ? incomingAlertItem.order.timeSlot || 'ASAP'
                        : `${incomingAlertItem.order.distanceKm} km`}
                    </span>
                    {incomingAlertItem.awayKm !== null && (
                      <span className="block text-[11px] font-bold text-blue-800 mt-0.5 tabular-nums">
                        ({incomingAlertItem.awayKm} {t.partnerKmAwayLabel})
                      </span>
                    )}
                  </div>

                  <div className="p-2.5 sm:p-3.5 rounded-2xl bg-emerald-50/80 border border-emerald-200/80 text-center flex flex-col justify-center">
                    <span className="block text-[11px] font-semibold text-emerald-800">
                      {incomingAlertItem.order.bookingType === 'service'
                        ? t.partnerVisitingChargeLabel
                        : t.partnerEarningsLabel}
                    </span>
                    <span className="font-mono text-xl sm:text-2xl font-black tabular-nums text-emerald-800">
                      ₹{incomingAlertItem.order.estimatedAmount}
                    </span>
                  </div>
                </div>

                <div className="p-3 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs sm:text-sm">
                  {incomingAlertItem.order.bookingType !== 'service' &&
                  incomingAlertItem.order.serviceId !== 'spot_bike_ride' ? (
                    (() => {
                      const inc = incomingAlertItem.order;
                      const incSenderName = inc.senderName || inc.customerName || 'Customer';
                      const incSenderPhone = (inc.senderPhone || inc.customerPhone || '')
                        .replace(/\D/g, '')
                        .slice(-10);
                      const incRecName = (inc.receiverName || '').trim();
                      const incRecPhone = (inc.receiverPhone || '').replace(/\D/g, '').slice(-10);
                      const incIsSelf =
                        typeof inc.isSelfBooking === 'boolean'
                          ? inc.isSelfBooking
                          : !incRecPhone ||
                            (incRecPhone === incSenderPhone &&
                              (!incRecName ||
                                incRecName.toLowerCase() === incSenderName.trim().toLowerCase()));
                      return (
                        <div className="space-y-1.5 pb-1.5 border-b border-slate-200 text-xs">
                          <p className="flex items-center justify-between gap-2 font-bold text-slate-900">
                            <span className="truncate">
                              <strong className="text-emerald-800">
                                {lang === 'te' ? 'పికప్ (సెండర్):' : 'Pickup From (Sender):'}
                              </strong>{' '}
                              {incSenderName}
                            </span>
                            {incSenderPhone && (
                              <a
                                href={`tel:${incSenderPhone}`}
                                className="font-mono text-emerald-700 underline shrink-0"
                              >
                                {incSenderPhone}
                              </a>
                            )}
                          </p>
                          {incIsSelf ? (
                            <p className="font-bold text-sky-900">
                              {lang === 'te'
                                ? 'హ్యాండోవర్: స్వయంగా (Self — సెండరే)'
                                : 'Handover: Self (same as sender)'}
                            </p>
                          ) : (
                            <p className="flex items-center justify-between gap-2 font-bold text-blue-950">
                              <span className="truncate">
                                <strong>
                                  {lang === 'te'
                                    ? 'హ్యాండోవర్ (రిసీవర్):'
                                    : 'Handover To (Receiver):'}
                                </strong>{' '}
                                {incRecName || (lang === 'te' ? 'రిసీవర్' : 'Receiver')}
                              </span>
                              {incRecPhone && (
                                <a
                                  href={`tel:${incRecPhone}`}
                                  className="font-mono text-[#1D4ED8] underline shrink-0"
                                >
                                  {incRecPhone}
                                </a>
                              )}
                            </p>
                          )}
                        </div>
                      );
                    })()
                  ) : (
                    incomingAlertItem.order.customerName && (
                      <p className="flex items-center gap-2 text-xs font-bold text-slate-800 pb-1.5 border-b border-slate-200">
                        <User className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                        <span>
                          {incomingAlertItem.order.customerName}
                          {incomingAlertItem.order.customerPhone
                            ? ` · ${incomingAlertItem.order.customerPhone}`
                            : ''}
                        </span>
                      </p>
                    )
                  )}
                  {incomingAlertItem.order.bookingType === 'service' ? (
                    <p className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" strokeWidth={2.3} />
                      <span>
                        <strong className="block text-[11px] text-slate-500">{t.addressLabel}</strong>
                        <span className="font-semibold text-slate-900">
                          {incomingAlertItem.order.address || incomingAlertItem.order.pickupLocality}
                        </span>
                      </span>
                    </p>
                  ) : (
                    <>
                      <p className="flex items-start gap-2">
                        <CircleDot className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                        <span className="min-w-0 break-all">
                          <strong className="block text-[11px] text-slate-500">
                            {t.partnerPickupLabel}
                          </strong>
                          <span className="font-semibold text-slate-900">
                            {incomingAlertItem.order.pickupLocality}
                          </span>
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                        <span className="min-w-0 break-all">
                          <strong className="block text-[11px] text-slate-500">
                            {lang === 'te' ? 'డ్రాపింగ్' : t.partnerDropLabel}
                          </strong>
                          <span className="font-semibold text-slate-900">
                            {incomingAlertItem.order.dropLocality}
                          </span>
                        </span>
                      </p>
                    </>
                  )}
                  {incomingAlertItem.order.itemSummary && (
                    <p className="flex items-start gap-2 text-xs text-slate-700 pt-1.5 border-t border-slate-200">
                      <Package className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                      <span>{incomingAlertItem.order.itemSummary}</span>
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleDeclineIncoming(incomingAlertItem.order.bookingId)}
                    className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 border-2 border-rose-300 text-rose-800 text-sm font-extrabold transition-colors cursor-pointer tap-spring"
                  >
                    {t.partnerDeclineActionBtn}
                  </button>
                  <button
                    type="button"
                    disabled={
                      claimingDispatchId === incomingAlertItem?.order?.docId ||
                      claimingDispatchId === incomingAlertItem?.order?.bookingId
                    }
                    onClick={() => incomingAlertItem?.order && void handleAcceptOrder(incomingAlertItem.order)}
                    className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-sm font-extrabold shadow-lg shadow-emerald-600/30 transition-colors cursor-pointer tap-spring"
                  >
                    {claimingDispatchId === incomingAlertItem?.order?.docId ||
                    claimingDispatchId === incomingAlertItem?.order?.bookingId
                      ? t.partnerAcceptingLabel
                      : incomingAlertItem.order.serviceId === 'spot_bike_ride'
                        ? lang === 'te'
                          ? 'రైడ్ యాక్సెప్ట్'
                          : 'Accept Ride'
                        : t.partnerAcceptActionBtn}
                  </button>
                </div>

                <a
                  href={`tel:${CARE_PHONE}`}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'te'
                      ? `సపోర్ట్ కాల్: ${CARE_PHONE}`
                      : `Support Call: ${CARE_PHONE}`}
                  </span>
                </a>
              </div>
            </div>
          </div>,
          document.body
        )}

      {hasSession &&
        partnerProfile &&
        partnerProfile.status === 'approved' &&
        !isRechargeLocked &&
        typeof document !== 'undefined' &&
        createPortal(
          <nav
            aria-label={lang === 'te' ? 'పార్టనర్ బాటమ్ నావిగేషన్' : 'Partner Bottom Navigation'}
            className="fixed bottom-0 left-0 right-0 z-[999] w-full max-w-[100vw] box-border bg-white border-t border-[#e2e8f0] px-1.5 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-center justify-around gap-1 shadow-[0_-4px_16px_rgba(15,23,42,0.08)]"
          >
            {(
              [
                {id: 'map', labelTe: 'లైవ్ మ్యాప్', labelEn: 'Live Map', Icon: MapPin},
                {id: 'bookings', labelTe: 'నా బుకింగ్స్', labelEn: 'My Bookings', Icon: ClipboardList},
                {id: 'earnings', labelTe: 'ఆదాయం', labelEn: 'Earnings', Icon: IndianRupee},
                {id: 'leaves', labelTe: 'లీవ్స్', labelEn: 'Leaves', Icon: CalendarDays},
              ] as const
            ).map(({id, labelTe, labelEn, Icon}) => {
              const active = partnerNavTab === id;
              const bookingBadge =
                id === 'bookings'
                  ? activeAcceptedDispatches.length > 0
                    ? activeAcceptedDispatches.length
                    : nearbyAvailable.length
                  : 0;
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    setPartnerNavTab(id);
                    window.scrollTo({top: 0, behavior: 'smooth'});
                  }}
                  className={`relative flex-1 min-w-0 min-h-[48px] px-2 py-1.5 rounded-[10px] flex flex-col items-center justify-center gap-0.5 text-[12px] font-semibold transition-all cursor-pointer tap-spring opacity-100 ${
                    active
                      ? 'bg-[#facc15] text-black font-bold shadow-sm'
                      : 'bg-transparent text-[#475569] hover:bg-slate-100'
                  }`}
                >
                  <span className="relative inline-flex items-center justify-center">
                    <Icon className="w-4 h-4 shrink-0" />
                    {bookingBadge > 0 && (
                      <span className="absolute -top-1.5 -right-3 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-black flex items-center justify-center leading-none shadow-xs">
                        {bookingBadge > 99 ? '99+' : bookingBadge}
                      </span>
                    )}
                  </span>
                  <span className="w-full truncate text-center leading-tight">
                    {lang === 'te' ? labelTe : labelEn}
                  </span>
                </button>
              );
            })}
          </nav>,
          document.body
        )}

      {zoomedDocPreview && (
        <DocPreviewZoomModal
          src={zoomedDocPreview.src}
          title={zoomedDocPreview.title}
          isPdf={zoomedDocPreview.isPdf}
          lang={lang}
          onClose={() => setZoomedDocPreview(null)}
        />
      )}

      {partnerProfile && showProfileModal && typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={lang === 'te' ? 'కెప్టెన్ ప్రొఫైల్ & సెట్టింగ్స్' : 'Captain Profile & Settings'}
            onClick={() => setShowProfileModal(false)}
            className="fixed inset-0 z-[90] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-xl max-h-[88vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#121815] border border-amber-400/35 shadow-2xl p-4 sm:p-5 space-y-4 text-white"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                <h2 className="text-base font-black text-amber-300 flex items-center gap-2">
                  <User className="w-5 h-5" />
                  <span>
                    {lang === 'te' ? 'ప్రొఫైల్ & కెప్టెన్ సెట్టింగ్స్' : 'Profile & Captain Settings'}
                  </span>
                </h2>
                <button
                  type="button"
                  onClick={() => setShowProfileModal(false)}
                  aria-label="Close profile modal"
                  className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <CaptainProfileCard
                defaultOpen={true}
                profile={{
                  captainId: displayedPartnerId,
                  name: localProfileOverride?.name ?? partnerProfile.name,
                  address:
                    localProfileOverride?.address ??
                    partnerProfile.houseAddress ??
                    partnerProfile.area,
                  phone: localProfileOverride?.phone ?? partnerProfile.phone,
                  vehicleType:
                    localProfileOverride?.vehicleType ??
                    (isTechnicianSession
                      ? partnerProfile.specialty || partnerProfile.vehicleModelLabel || 'Technician'
                      : partnerProfile.vehicleModelLabel ||
                        partnerProfile.specialty ||
                        partnerProfile.captainType ||
                        ''),
                  vehicleNumber: localProfileOverride?.vehicleNumber ?? partnerProfile.bikeNumber,
                  photoUrl: partnerProfile.selfiePhotoDoc || partnerProfile.vehiclePhotoDoc,
                  approvalStatus: partnerProfile.status,
                }}
                onSaveProfile={async (updated) => {
                  const targetDocId = partnerProfile.docId || partnerProfile.uid;
                  const isServiceCaptainDoc = Boolean(
                    partnerProfile.uid?.startsWith('cap_') ||
                      partnerProfile.partnerId?.toUpperCase().startsWith('CAP-')
                  );
                  if (!isDualRoleTest && targetDocId) {
                    await updateOwnCaptainProfile({
                      docId: targetDocId,
                      isServiceCaptain: isServiceCaptainDoc,
                      isTechnician: !isServiceCaptainDoc && isTechnicianSession,
                      name: updated.name || partnerProfile.name,
                      phone: updated.phone || partnerProfile.phone,
                      address: updated.address,
                      vehicleType: updated.vehicleType,
                      vehicleNumber: updated.vehicleNumber,
                    });
                  }
                  setLocalProfileOverride({
                    name: updated.name,
                    address: updated.address,
                    phone: updated.phone,
                    vehicleType: updated.vehicleType,
                    vehicleNumber: updated.vehicleNumber,
                  });
                  onNotify?.(
                    lang === 'te'
                      ? 'డ్రైవర్ ప్రొఫైల్ సేవ్ చేయబడింది!'
                      : 'Driver profile saved successfully!'
                  );
                }}
              />

              <div className="rounded-2xl bg-[#1f120b]/95 border border-amber-500/35 p-3.5 space-y-3 text-amber-50">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-amber-300">
                      {lang === 'te'
                        ? 'కెప్టెన్ లైవ్ డ్యూటీ లింక్ (YouTube / Facebook కోసం)'
                        : 'Captain Live Duty Link (for YouTube / Facebook)'}
                    </p>
                    <p className="text-[11px] font-mono text-emerald-300 break-all mt-0.5">
                      {CAPTAIN_LINK}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (typeof navigator !== 'undefined' && navigator.clipboard) {
                        void navigator.clipboard.writeText(CAPTAIN_LINK);
                      }
                      setCopiedLiveLink(true);
                      window.setTimeout(() => setCopiedLiveLink(false), 1800);
                    }}
                    className="min-h-[34px] px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1f120b] text-xs font-extrabold cursor-pointer shrink-0"
                  >
                    {copiedLiveLink
                      ? lang === 'te'
                        ? 'కాపీ అయింది ✓'
                        : 'Copied ✓'
                      : lang === 'te'
                        ? 'లింక్ కాపీ చేయండి'
                        : 'Copy Link'}
                  </button>
                </div>

                <CaptainDownloadButton />

                <div className="grid grid-cols-1 gap-2 text-xs text-amber-100/95">
                  <div className="rounded-xl bg-[#2d1a10] border border-amber-500/20 px-3 py-2">
                    🔔{' '}
                    {lang === 'te'
                      ? 'నోటిఫికేషన్లు & సౌండ్ Allow చేయండి'
                      : 'Allow Notifications & Sound'}
                  </div>
                  <div className="rounded-xl bg-[#2d1a10] border border-amber-500/20 px-3 py-2">
                    🔋{' '}
                    {lang === 'te'
                      ? 'బ్యాటరీని Unrestricted లో ఉంచండి'
                      : 'Set Battery to Unrestricted'}
                  </div>
                  <div className="rounded-xl bg-[#2d1a10] border border-emerald-500/30 px-3 py-2 text-emerald-200">
                    ℹ️{' '}
                    {lang === 'te'
                      ? 'YouTube/FB పై ఆటో-పాపప్ రావడానికి Play Store / APK లో "Display over other apps" అవసరం'
                      : 'True auto-overlay popup over YouTube/Facebook requires the Play Store/APK build with "Display over other apps".'}
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {partnerProfile && (
        <CaptainRechargeModal
          isOpen={showRechargeModal}
          lang={lang}
          captainDocId={partnerProfile.docId || partnerProfile.uid}
          captainDisplayId={partnerProfile.partnerId || partnerProfile.uid}
          onClose={() => setShowRechargeModal(false)}
          onNotify={onNotify}
          onActivated={(expiresAt, utr) => {
            setLocalSubState({active: true, expiresAt});
            setShowRechargeModal(false);
            if (onRechargeActivated) {
              onRechargeActivated(expiresAt, utr);
            } else {
              onNotify?.('మీరు ఇప్పుడు ఆన్‌లైన్‌లో ఉన్నారు — బుకింగ్స్ తీసుకోవడానికి సిద్ధం');
            }
          }}
        />
      )}
    </div>
  );
}
