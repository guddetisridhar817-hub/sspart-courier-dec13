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
import {updateOwnCaptainProfile} from '../firebase';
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
    area: string;
    bikeNumber: string;
    houseAddress: string;
    serviceScope?: string;
    specialty?: string;
    specialtyTe?: string;
    vehicleModelId?: string;
    vehicleModelLabel?: string;
    vehicleModelLabelTe?: string;
    truckSize?: BigTruckSize;
    aadhaarFile: PreparedKycDocument;
    aadhaarBackFile?: PreparedKycDocument;
    licenseFile: PreparedKycDocument;
    licenseBackFile?: PreparedKycDocument;
    rcFile: PreparedKycDocument;
    insuranceFile: PreparedKycDocument;
    fitnessFile: PreparedKycDocument;
    vehiclePhotoFile: PreparedKycDocument;
    selfiePhotoFile: PreparedKycDocument;
    password: string;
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
  const [partnerNavTab, setPartnerNavTab] = useState<PartnerNavTab>('bookings');
  const [workTab, setWorkTab] = useState<'mine' | 'available'>('available');
  const [bookingFilter, setBookingFilter] = useState<'all' | 'accepted' | 'completed'>('all');
  const [showPendingInfo, setShowPendingInfo] = useState(false);
  const [showRechargeModal, setShowRechargeModal] = useState(false);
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
  const [manualArea, setManualArea] = useState('');
  const [highlightedBookingId, setHighlightedBookingId] = useState<string | null>(null);
  const [cancellingDispatchId, setCancellingDispatchId] = useState<string | null>(null);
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

  const activeAcceptedDispatches = useMemo(
    () => safeMyDispatches.filter((d) => isAssignedActive(d.status)),
    [safeMyDispatches]
  );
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
  const myLeaveRequests = useMemo(() => {
    if (!partnerProfile?.uid) return [];
    return leaveRequests.filter((entry) => entry.partnerUid === partnerProfile.uid);
  }, [leaveRequests, partnerProfile?.uid]);
  const filteredMyDispatches = useMemo(() => {
    if (bookingFilter === 'all') return safeMyDispatches;
    if (bookingFilter === 'accepted') return safeMyDispatches.filter((d) => isAssignedActive(d.status));
    return safeMyDispatches.filter((d) => isDeliveredDone(d.status));
  }, [safeMyDispatches, bookingFilter]);

  const isApprovedPartner = Boolean(isPartnerLoggedIn && partnerProfile?.status === 'approved');
  const dutyStatus: 'ON' | 'OFF' =
    isApprovedPartner && partnerProfile?.isOnline !== false ? 'ON' : 'OFF';
  const isDutyOnline = dutyStatus === 'ON';
  const rechargeGate = getCaptainDutyAccess({
    phone: partnerProfile?.phone,
    approvalStatus: partnerProfile?.status,
    subscriptionActive: localSubState?.active ?? partnerProfile?.subscriptionActive,
    subscriptionExpiresAt: localSubState?.expiresAt ?? partnerProfile?.subscriptionExpiresAt,
  });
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
    if (!isApprovedPartner) return null;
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

  const submitPartnerRegistration = async () => {
    setAuthError('');
    const name = regName.trim();
    const phone = regPhone.replace(/\D/g, '');
    const area = regArea.trim();
    const bikeNumber = regBike.trim().toUpperCase();
    const houseAddress = regHouseAddress.trim();
    const password = regPassword;

    if (!name || phone.length !== 10 || !area || bikeNumber.length < 2) {
      setAuthError(t.validationError);
      return;
    }
    if (houseAddress.length < 4) {
      setAuthError(t.partnerHouseAddressRequiredError);
      return;
    }
    const {
      aadhaar,
      aadhaarBack,
      license,
      licenseBack,
      rc,
      insurance,
      fitness,
      vehiclePhoto,
      selfiePhoto,
    } = regDocs;
    if (
      !aadhaar ||
      !aadhaarBack ||
      !license ||
      !licenseBack ||
      !rc ||
      !insurance ||
      !fitness ||
      !vehiclePhoto ||
      !selfiePhoto
    ) {
      setAuthError(
        lang === 'te'
          ? 'దయచేసి అన్ని 9 డాక్యుమెంట్లు & ఫోటోలు (ఆధార్ ఫ్రంట్/బ్యాక్, DL ఫ్రంట్/బ్యాక్, RC, ఇన్సూరెన్స్, ఫిట్‌నెస్, వెహికల్ ఫోటో, సెల్ఫీ ఫోటో) అప్‌లోడ్ చేయండి.'
          : 'Please upload all 9 mandatory documents & photos (Aadhaar Front/Back, DL Front/Back, RC, Insurance, Fitness, Vehicle Photo, Selfie Photo).'
      );
      return;
    }
    if (password.length < 6) {
      setAuthError(t.partnerPasswordMinError);
      return;
    }
    const cargoModels = getCargoModelsForRole(selectedPartnerRole);
    const selectedCargoModel = cargoModels.length > 0
      ? findCargoModelById(selectedPartnerRole, regVehicleModelId)
      : undefined;
    if (cargoModels.length > 0 && !selectedCargoModel) {
      setAuthError(
        lang === 'te'
          ? 'దయచేసి వాహన మోడల్‌ను ఎంచుకోండి.'
          : 'Please select your vehicle model.'
      );
      return;
    }
    if (selectedPartnerRole === 'truck' && !regTruckSize) {
      setAuthError(
        lang === 'te'
          ? 'దయచేసి బిగ్ ట్రక్ సైజు (10-16 ఫీట్ లేదా 16-20 ఫీట్) ఎంచుకోండి.'
          : 'Please select your Big Truck size (10-16 ft or 16-20 ft).'
      );
      return;
    }
    const isUnifiedDeliveryCourier =
      selectedPartnerRole === 'delivery_and_courier' ||
      selectedPartnerRole === 'courier_boy' ||
      selectedPartnerRole === 'bike_delivery';
    const roleSpecialty =
      selectedPartnerRole === 'auto_trolley'
        ? {en: 'Auto Trolley Captain', te: 'ఆటో ట్రాలీ కెప్టెన్'}
        : selectedPartnerRole === 'truck'
          ? {en: 'Big Truck Captain', te: 'బిగ్ ట్రక్ కెప్టెన్'}
          : {en: 'Courier & Delivery Captain', te: 'కొరియర్ & డెలివరీ కెప్టెన్'};
    const res = await onRegisterPartner({
      name,
      email: regEmail.trim(),
      phone,
      area,
      bikeNumber,
      houseAddress,
      serviceScope: isUnifiedDeliveryCourier ? 'delivery_and_courier' : selectedPartnerRole,
      specialty: roleSpecialty.en,
      specialtyTe: roleSpecialty.te,
      vehicleModelId: selectedCargoModel?.id,
      vehicleModelLabel: selectedCargoModel?.labelEn,
      vehicleModelLabelTe: selectedCargoModel?.labelTe,
      truckSize: selectedPartnerRole === 'truck' ? (regTruckSize as BigTruckSize) : undefined,
      aadhaarFile: aadhaar,
      aadhaarBackFile: aadhaarBack,
      licenseFile: license,
      licenseBackFile: licenseBack,
      rcFile: rc,
      insuranceFile: insurance,
      fitnessFile: fitness,
      vehiclePhotoFile: vehiclePhoto,
      selfiePhotoFile: selfiePhoto,
      password,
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
    if (!loginIdOrPhone.trim() || (!isDeliveryDevBypass && !loginPassword)) {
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

    let header = '🛵 *Sspart Courier - కొత్త డెలివరీ పార్టనర్ ID*';
    const extraLines: string[] = [];

    if (isTrolley) {
      header = '🛺 *Sspart Courier - కొత్త ఆటో ట్రాలీ పార్టనర్ ID*';
      const modelPart = vehicleModel ? ` (${vehicleModel})` : '';
      if (cleanVehicleNo) {
        extraLines.push(`🛺 ఆటో ట్రాలీ${modelPart}: ${cleanVehicleNo}`);
      } else if (vehicleModel) {
        extraLines.push(`🛺 ఆటో ట్రాలీ: ${vehicleModel}`);
      }
    } else if (isTruck) {
      header = '🚚 *Sspart Courier - కొత్త బిగ్ ట్రక్ పార్టనర్ ID*';
      const modelPart = vehicleModel ? ` (${vehicleModel}${truckSizeSuffix})` : truckSizeSuffix ? ` (${partner.truckSize})` : '';
      if (cleanVehicleNo) {
        extraLines.push(`🚚 బిగ్ ట్రక్${modelPart}: ${cleanVehicleNo}`);
      } else if (vehicleModel) {
        extraLines.push(`🚚 బిగ్ ట్రక్: ${vehicleModel}${truckSizeSuffix}`);
      }
    } else if (isTech) {
      header = '🛠️ *Sspart Courier - కొత్త టెక్నీషియన్ ID*';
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
                              ? 'ముందు పికప్ వద్ద ఐటెం రిసీవ్ చేసుకోండి. రిసీవ్ చేసుకున్న తర్వాత కస్టమర్ OTP ఎంటర్ చేయాలి.'
                              : 'First receive the parcel at pickup. Then enter Customer OTP to unlock the drop location.'}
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
                                ? 'ఐటెం రిసీవ్ అయింది — కస్టమర్ చెప్పిన OTP ఎంటర్ చేస్తేనే డ్రాపింగ్ లొకేషన్ ఓపెన్ అవుతుంది:'
                                : 'Item Received — Enter Customer OTP to unlock the drop location:'}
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
                  isBikeRide ? (
                    <p className="flex items-start gap-2 text-blue-950 font-bold">
                      <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                      <span>
                        <strong>{t.partnerDropLabel}:</strong> {dropLabel}
                      </span>
                    </p>
                  ) : !isItemReceived ? (
                    <div className="p-3 rounded-xl bg-slate-900 text-slate-100 border border-dashed border-sky-400/50 space-y-2">
                      <p className="text-xs font-medium text-sky-200 leading-relaxed">
                        {lang === 'te'
                          ? 'ముందు పికప్ వద్ద ఐటెం రిసీవ్ చేసుకోండి. రిసీవ్ చేసుకున్న తర్వాత కస్టమర్ OTP ఎంటర్ చేయాలి.'
                          : 'Receive the parcel at pickup first, then verify Customer OTP to unlock drop location.'}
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
                  ) : (
                    <p className="flex items-start gap-2 text-emerald-900 font-bold">
                      <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                      <span>
                        <strong>{t.partnerDropLabel}:</strong> {dropLabel}
                      </span>
                    </p>
                  )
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
              dropLocked={!isOtpVerified}
              lang={lang}
              mapKey={`${dispatch.orderNumber}-${isOtpVerified ? 'drop' : 'pickup'}`}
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
                        ? '📦 OTP వెరిఫై అయింది · డ్రాప్ లొకేషన్ ఓపెన్ అయింది'
                        : '📦 OTP Verified · Drop Location Unlocked'
                      : isItemReceived && !isServiceOrder
                        ? lang === 'te'
                          ? '🔑 ఐటెం రిసీవ్ అయింది · డ్రాప్ కోసం కస్టమర్ OTP ఎంటర్ చేయండి'
                          : '🔑 Item Received · Enter Customer OTP to unlock Drop'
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
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#172554] to-[#1D4ED8] text-white p-5 sm:p-7 shadow-[0_20px_48px_-18px_rgba(15,23,42,0.55)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-white/90 shadow-lg" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-sky-300 truncate">
                Sspart Courier · sspartcourier.online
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
      )}

      {hasSession && partnerProfile ? (
        <div className={`space-y-4 ${partnerProfile.status === 'approved' ? 'pb-24' : ''}`}>
          {/* Top-first Partner Status Bar: complete identity, duty controls, and live booking summary immediately from the top */}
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
                {partnerProfile.status === 'approved' && (
                  <>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isDutyOnline}
                      onClick={() => {
                        const nextOnline = !isDutyOnline;
                        if (nextOnline && rechargeGate.reason === 'RECHARGE_REQUIRED') {
                          onNotify?.(rechargeGate.messageTe);
                          setShowRechargeModal(true);
                          return;
                        }
                        unlockAudioContext();
                        playDutySound(nextOnline ? 'ON' : 'OFF');
                        if (nextOnline) {
                          void requestAlertPermissions();
                        } else {
                          stopPartnerRingtone();
                        }
                        void onToggleDutyStatus(nextOnline);
                      }}
                      className={`min-h-[44px] px-4 py-2 rounded-xl border-2 text-xs sm:text-sm font-black inline-flex items-center justify-center gap-2 transition-all cursor-pointer tap-spring whitespace-nowrap flex-1 sm:flex-none ${
                        isDutyOnline
                          ? 'bg-emerald-500 hover:bg-emerald-600 border-emerald-300 text-white shadow-md shadow-emerald-500/35'
                          : 'bg-slate-800 hover:bg-slate-700 border-slate-500 text-slate-100'
                      }`}
                    >
                      <Power className="w-4 h-4 shrink-0" />
                      <span>
                        {t.partnerDutyStatusLabel}:{' '}
                        {isDutyOnline ? t.partnerDutyOnLabel : t.partnerDutyOffLabel}
                      </span>
                    </button>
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
                      onClick={() => {
                        const el = document.getElementById('captain-profile-card-section');
                        el?.scrollIntoView({behavior: 'smooth', block: 'start'});
                      }}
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
                    setPartnerNavTab('bookings');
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
              <div className="rounded-2xl bg-[#1f120b]/90 border border-amber-500/35 p-3 sm:p-3.5 space-y-2.5 text-amber-50">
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
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px] text-amber-100/90">
                  <div className="rounded-xl bg-[#2d1a10] border border-amber-500/20 px-2.5 py-1.5">
                    🔔{' '}
                    {lang === 'te'
                      ? 'నోటిఫికేషన్లు & సౌండ్ Allow చేయండి'
                      : 'Allow Notifications & Sound'}
                  </div>
                  <div className="rounded-xl bg-[#2d1a10] border border-amber-500/20 px-2.5 py-1.5">
                    🔋{' '}
                    {lang === 'te'
                      ? 'బ్యాటరీని Unrestricted లో ఉంచండి'
                      : 'Set Battery to Unrestricted'}
                  </div>
                  <div className="rounded-xl bg-[#2d1a10] border border-emerald-500/30 px-2.5 py-1.5 text-emerald-200">
                    ℹ️{' '}
                    {lang === 'te'
                      ? 'YouTube/FB పై ఆటో-పాపప్ రావడానికి Play Store / APK లో "Display over other apps" అవసరం'
                      : 'True auto-overlay popup over YouTube/Facebook requires the Play Store/APK build with "Display over other apps".'}
                  </div>
                </div>
              </div>
            )}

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

          <div id="captain-profile-card-section" className="scroll-mt-20 min-w-0 max-w-full overflow-x-clip">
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
          </div>

          {isDualRoleTest && partnerProfile.status === 'approved' && onChangeTestPortalRole && (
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
              </div>
            </div>
          )}

          {isTechnicianSession && (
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

          {partnerProfile.status === 'approved' && !isDutyOnline && (
            <div className="p-3.5 sm:p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-extrabold text-amber-950">{t.partnerOfflineBannerTitle}</p>
                <p className="text-xs text-amber-900 mt-0.5">{t.partnerOfflineBannerDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (rechargeGate.reason === 'RECHARGE_REQUIRED') {
                    onNotify?.(rechargeGate.messageTe);
                    setShowRechargeModal(true);
                    return;
                  }
                  void onToggleDutyStatus(true);
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
              >
                <Power className="w-4 h-4" />
                <span>{t.partnerDutyOnLabel}</span>
              </button>
            </div>
          )}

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
          ) : partnerNavTab === 'map' ? (
            (() => {
              const mapOrder = activeAcceptedDispatches[0] ?? nearbyAvailable[0]?.order ?? null;
              const isAcceptedOrder = Boolean(activeAcceptedDispatches[0]);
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
              const mapItemReceived = Boolean(
                mapOtpVerified || (mapOrder && itemReceivedIds.includes(mapOrder.bookingId))
              );
              const mapExpectedOtp = (
                matchedMapBooking?.pickupOtp ||
                mapOrder?.pickupOtp ||
                ''
              ).trim();
              const mapEnteredOtp = mapOrder ? otpInputs[mapOrder.bookingId] || '' : '';
              const mapOtpErr = mapOrder ? otpErrors[mapOrder.bookingId] || '' : '';
              const isMapClaiming =
                Boolean(mapOrder) &&
                (claimingDispatchId === mapOrder?.docId ||
                  claimingDispatchId === mapOrder?.bookingId);

              return (
                <section aria-label={lang === 'te' ? 'లైవ్ మ్యాప్' : 'Live Map'} className="space-y-4">
                  <div className="bento-card p-4 sm:p-5 space-y-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                          <LocateFixed className="w-5 h-5 text-[#1D6FB8]" />
                          <span>
                            {lang === 'te' ? 'లైవ్ రూట్ మ్యాప్' : 'Live Navigation Map'}
                          </span>
                        </h2>
                        <p className="text-xs text-slate-600 mt-0.5 font-mono">
                          {riderCoords
                            ? `${lang === 'te' ? 'మీ లైవ్ GPS' : 'Your Live GPS'}: ${riderCoords.lat.toFixed(5)}, ${riderCoords.lng.toFixed(5)}`
                            : `${lang === 'te' ? 'ప్రాంతం' : 'Base Area'}: ${partnerProfile.area}`}
                        </p>
                      </div>
                      {mapOrder && (
                        <span className="font-mono text-xs font-extrabold px-2.5 py-1 rounded-lg bg-slate-900 text-white">
                          #{mapOrder.trackingId || `SSP-${mapOrder.orderNumber}`}
                        </span>
                      )}
                    </div>

                    {mapOrder ? (
                      <>
                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
                          <p className="flex items-start gap-2 text-slate-800">
                            <CircleDot className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>
                              <strong>{t.partnerPickupLabel}:</strong> {mapPickupLabel}
                            </span>
                          </p>
                          {!isSvc && !mapOtpVerified ? (
                            <p className="text-amber-800 font-semibold">
                              {lang === 'te'
                                ? '🔒 ఐటెం రిసీవ్ & కస్టమర్ OTP వెరిఫై అయిన తర్వాతే డ్రాప్ లొకేషన్ & రూట్ కనిపిస్తుంది'
                                : '🔒 Drop location & full route unlock only after item pickup & OTP verification'}
                            </p>
                          ) : !isSvc ? (
                            <p className="flex items-start gap-2 text-emerald-900 font-bold">
                              <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                              <span>
                                <strong>{t.partnerDropLabel}:</strong> {mapDropLabel}
                              </span>
                            </p>
                          ) : null}
                        </div>

                        <PartnerRouteMap
                          pickupCoord={mapPickupCoord}
                          dropCoord={mapDropCoord}
                          pickupLabel={mapPickupLabel}
                          dropLabel={mapDropLabel || mapPickupLabel}
                          riderCoord={riderCoords}
                          dropLocked={!isSvc && !mapOtpVerified}
                          lang={lang}
                          mapKey={`tab-map-${mapOrder.orderNumber}-${mapOtpVerified ? 'drop' : 'pickup'}`}
                        />

                        {isAcceptedOrder &&
                          !isSvc &&
                          mapOrder.status === 'accepted' &&
                          mapItemReceived &&
                          !mapOtpVerified && (
                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
                              <p className="text-xs font-bold text-amber-950">
                                {lang === 'te'
                                  ? 'ఐటెం రిసీవ్ అయింది — కస్టమర్ చెప్పిన OTP ఎంటర్ చేస్తేనే డ్రాపింగ్ లొకేషన్ ఓపెన్ అవుతుంది:'
                                  : 'Item Received — Enter Customer OTP to unlock Drop Location:'}
                              </p>
                              <div className="flex flex-wrap items-center gap-2">
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={6}
                                  value={mapEnteredOtp}
                                  onChange={(e) => {
                                    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                                    setOtpInputs((prev) => ({...prev, [mapOrder.bookingId]: val}));
                                    if (mapOtpErr) {
                                      setOtpErrors((prev) => ({
                                        ...prev,
                                        [mapOrder.bookingId]: '',
                                      }));
                                    }
                                  }}
                                  placeholder={lang === 'te' ? 'కస్టమర్ OTP' : 'Customer OTP'}
                                  className="flex-1 min-w-[120px] h-10 px-3 rounded-xl bg-white border border-amber-300 font-mono text-sm font-extrabold tracking-widest text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                                />
                                <button
                                  type="button"
                                  disabled={isMapClaiming}
                                  onClick={() =>
                                    void handleVerifyPickupOtp(mapOrder, mapExpectedOtp)
                                  }
                                  className="min-h-[40px] px-4 py-2 rounded-xl bg-[#0284c7] hover:bg-[#0369a1] disabled:bg-slate-400 text-white text-xs font-extrabold whitespace-nowrap cursor-pointer tap-spring"
                                >
                                  {lang === 'te' ? 'OTP కన్ఫర్మ్' : 'Confirm OTP'}
                                </button>
                              </div>
                              {mapOtpErr && (
                                <p role="alert" className="text-xs font-bold text-rose-700">
                                  {mapOtpErr}
                                </p>
                              )}
                            </div>
                          )}

                        <div className="flex flex-wrap items-center gap-2">
                          {!isAcceptedOrder && (
                            <button
                              type="button"
                              disabled={isMapClaiming}
                              onClick={() => void handleAcceptOrder(mapOrder)}
                              className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-xs sm:text-sm font-extrabold cursor-pointer tap-spring"
                            >
                              {isMapClaiming ? t.partnerAcceptingLabel : t.partnerAcceptBtn}
                            </button>
                          )}
                          {isAcceptedOrder &&
                            !isSvc &&
                            mapOrder.status === 'accepted' &&
                            !mapItemReceived && (
                              <button
                                type="button"
                                disabled={isMapClaiming}
                                onClick={() => handleMarkItemReceived(mapOrder.bookingId)}
                                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-xs sm:text-sm font-extrabold cursor-pointer tap-spring"
                              >
                                {lang === 'te' ? 'ఐటెం రిసీవ్ చేసుకున్నాను' : 'Item Received'}
                              </button>
                            )}
                          <a
                            href={buildDirectionsUrl(
                              riderCoords ?? undefined,
                              !isSvc && !mapOtpVerified ? mapPickupCoord : mapDropCoord
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
                          >
                            <Navigation className="w-4 h-4" />
                            <span>
                              {!isSvc && !mapOtpVerified
                                ? lang === 'te'
                                  ? 'పికప్ గూగుల్ మ్యాప్'
                                  : 'Pickup Google Maps'
                                : lang === 'te'
                                  ? 'డ్రాప్ గూగుల్ మ్యాప్'
                                  : 'Drop Google Maps'}
                            </span>
                          </a>
                        </div>
                      </>
                    ) : (
                      <>
                        <PartnerRouteMap
                          pickupCoord={riderCoords ?? resolveLocalityCoord(partnerProfile.area)}
                          dropCoord={riderCoords ?? resolveLocalityCoord(partnerProfile.area)}
                          pickupLabel={partnerProfile.area}
                          dropLabel={partnerProfile.area}
                          riderCoord={riderCoords}
                          dropLocked
                          lang={lang}
                          mapKey="tab-map-idle"
                        />
                        <p className="text-xs text-slate-500 text-center">
                          {lang === 'te'
                            ? 'ప్రస్తుతం యాక్టివ్ ఆర్డర్ ఏదీ లేదు — కొత్త బుకింగ్ రాగానే ఇక్కడ రూట్ చూపిస్తుంది.'
                            : 'No active booking right now — live route will appear here as soon as an order arrives.'}
                        </p>
                      </>
                    )}
                  </div>
                </section>
              );
            })()
          ) : partnerNavTab === 'earnings' ? (
            <section aria-label={lang === 'te' ? 'ఆదాయం' : 'Earnings'} className="space-y-4">
              <div className="bento-card p-5 space-y-4">
                <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                  <IndianRupee className="w-5 h-5 text-emerald-600" />
                  <span>{lang === 'te' ? 'ఆదాయం & పేమెంట్ వివరాలు' : 'Earnings & Payout Summary'}</span>
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                    <p className="text-[11px] font-semibold text-emerald-800">
                      {lang === 'te' ? 'ఈరోజు ఆదాయం' : "Today's Earnings"}
                    </p>
                    <p className="font-mono text-xl font-black text-emerald-900 mt-1 tabular-nums">
                      ₹{todayEarnings}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-900 text-white">
                    <p className="text-[11px] font-semibold text-slate-300">
                      {lang === 'te' ? 'మొత్తం ఆదాయం' : 'Total Earnings'}
                    </p>
                    <p className="font-mono text-xl font-black mt-1 tabular-nums">₹{totalEarnings}</p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200">
                    <p className="text-[11px] font-semibold text-blue-800">
                      {lang === 'te' ? 'మొత్తం బుకింగ్స్' : 'Total Bookings'}
                    </p>
                    <p className="font-mono text-xl font-black text-blue-950 mt-1 tabular-nums">
                      {myDispatches.length}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                    <p className="text-[11px] font-semibold text-amber-800">
                      {lang === 'te' ? 'పూర్తయినవి' : 'Completed'}
                    </p>
                    <p className="font-mono text-xl font-black text-amber-950 mt-1 tabular-nums">
                      {completedCount}
                    </p>
                  </div>
                </div>
              </div>

              <div className="bento-card p-5 space-y-3">
                <h3 className="text-sm font-extrabold text-slate-900">
                  {lang === 'te' ? 'ఆర్డర్ వారీ ఆదాయం' : 'Order Earnings History'}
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
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <CalendarDays className="w-5 h-5 text-[#1D6FB8]" />
                    <span>{lang === 'te' ? 'లీవ్ అప్లికేషన్ (Leaves)' : 'Leave Application'}</span>
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {lang === 'te'
                      ? 'సెలవు కావాల్సిన తేదీ మరియు కారణం నమోదు చేసి సబ్మిట్ చేయండి.'
                      : 'Select leave date, duration, and enter a reason to submit.'}
                  </p>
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
                      className="w-full h-11 px-3 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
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
                      className="w-full h-11 px-3 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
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
                    className="w-full p-3 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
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
                      {lang === 'te' ? 'టెస్ట్ బుకింగ్స్ క్లియర్' : 'Clear Test Bookings'}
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
                          {lang === 'te' ? 'టెస్ట్ బుకింగ్స్ క్లియర్ చేయాలా?' : 'Clear Test Bookings?'}
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                          {lang === 'te'
                            ? `${partnerTestCount} టెస్ట్ బుకింగ్‌లు పార్టనర్ జాబితా నుండి క్లియర్ చేయబడతాయి. అసలు ప్రొడక్షన్ ఆర్డర్లు సురక్షితంగా ఉంటాయి.`
                            : `${partnerTestCount} test booking(s) will be cleared from the partner portal. Real production orders remain untouched.`}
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
                          void Promise.resolve(onClearTestBookings()).finally(() => {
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
                            ? 'టెస్ట్ బుకింగ్స్ క్లియర్'
                            : 'Clear Test Bookings'}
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
                                  {isBikeRide ? (
                                    <p className="flex items-start gap-2">
                                      <MapPin
                                        className="w-4 h-4 text-rose-600 shrink-0 mt-0.5"
                                        strokeWidth={2.3}
                                      />
                                      <span>
                                        <strong>{t.partnerDropLabel}:</strong> {order.dropLocality}
                                      </span>
                                    </p>
                                  ) : (
                                    <p className="flex items-start gap-2 text-amber-800 bg-amber-50/90 border border-amber-200 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold">
                                      <MapPin
                                        className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5"
                                        strokeWidth={2.3}
                                      />
                                      <span>
                                        {lang === 'te'
                                          ? '🔒 ఐటెం రిసీవ్ చేసుకున్న తర్వాతే డ్రాప్ లొకేషన్ కనిపిస్తుంది'
                                          : '🔒 Drop location unlocks after receiving the item'}
                                      </span>
                                    </p>
                                  )}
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
            </>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="max-w-xl mx-auto space-y-3.5">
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
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-start">
              <section
                aria-label={lang === 'te' ? 'టెక్నీషియన్ రిజిస్ట్రేషన్' : 'Technician Registration'}
                className={`lg:col-span-7 space-y-3 ${
                  authTab === 'tech_login' ? 'order-2 lg:order-1' : 'order-1'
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
                className={`lg:col-span-5 bento-card p-5 sm:p-7 space-y-4 ${
                  authTab === 'tech_login'
                    ? 'order-1 lg:order-2 ring-2 ring-[#EA580C]/35 border-orange-300'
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
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                    <input
                      type="text"
                      required
                      value={resetVerify}
                      onChange={(e) => setResetVerify(e.target.value)}
                      placeholder={t.partnerResetVerifyPlaceholder}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                    <input
                      type={showResetPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={resetNewPwd}
                      onChange={(e) => setResetNewPwd(e.target.value)}
                      placeholder={t.partnerNewPasswordLabel}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                    <input
                      type={showResetPwd ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={resetConfirmPwd}
                      onChange={(e) => setResetConfirmPwd(e.target.value)}
                      placeholder={t.partnerConfirmPasswordLabel}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                    />
                    <button
                      type="submit"
                      disabled={isSubmittingPartner}
                      className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-sm font-bold cursor-pointer"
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
                        className="block text-xs font-bold text-slate-700 mb-1.5"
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
                        className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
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
                          className="block text-xs font-bold text-slate-700"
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
                          className="text-xs font-bold text-[#EA580C] hover:underline cursor-pointer"
                        >
                          {t.partnerForgotPasswordLink}
                        </button>
                      </div>
                      <div className="relative">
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
                          className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#EA580C]"
                        />
                        <button
                          type="button"
                          aria-label={showTechLoginPwd ? 'Hide password' : 'Show password'}
                          onClick={() => setShowTechLoginPwd((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          {showTechLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingPartner}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#EA580C] hover:bg-[#c2410c] disabled:bg-slate-400 text-white text-sm font-extrabold transition-colors cursor-pointer tap-spring"
                    >
                      {lang === 'te'
                        ? 'టెక్నీషియన్ డ్యాష్‌బోర్డ్ ఓపెన్ చేయండి'
                        : 'Sign In to Technician Dashboard'}
                    </button>
                  </form>
                )}
              </section>
            </div>
          ) : (
            <div
              data-selected-role={selectedPartnerRole}
              className="max-w-lg mx-auto bento-card p-6 sm:p-8 space-y-5"
            >
              <div className="flex items-start justify-between gap-3 pb-1">
                <div className="flex items-center gap-3.5 min-w-0">
                  <BrandLogo className="w-14 h-14 ring-1 ring-slate-200 shadow-xs shrink-0" />
                  <div className="text-left min-w-0">
                    <p className="text-base font-extrabold text-slate-900 leading-tight">
                      <span className="text-[#1D6FB8]">S Spot</span>{' '}
                      <span className="text-[#EA580C]">Courier</span>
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
                const whatsappFallbackText = encodeURIComponent(
                  [
                    'నమస్కారం S Spot Services! డ్రైవర్ డాక్యుమెంట్ అప్‌లోడ్‌లో సమస్య వచ్చింది.',
                    regName.trim() ? `• Name: ${regName.trim()}` : '',
                    regPhone.trim() ? `• Phone: ${regPhone.trim()}` : '',
                    selectedPartnerRole ? `• Vehicle Role: ${selectedPartnerRole}` : '',
                    regVehicleModelId ? `• Model: ${regVehicleModelId}` : '',
                    `• Error: ${authError.slice(0, 300)}`,
                  ]
                    .filter(Boolean)
                    .join('\n')
                );
                return (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800 space-y-2.5 overflow-x-clip"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      <span className="break-words min-w-0 flex-1">{authError}</span>
                    </div>
                    {isStorageUploadErr && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-rose-200/80">
                        <button
                          type="button"
                          disabled={isSubmittingPartner}
                          onClick={() => void submitPartnerRegistration()}
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-700 hover:bg-rose-800 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isSubmittingPartner ? 'animate-spin' : ''}`} />
                          <span>{lang === 'te' ? 'Retry Upload' : 'Retry Upload'}</span>
                        </button>
                        <a
                          href={`https://wa.me/91${CARE_PHONE}?text=${whatsappFallbackText}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5"
                        >
                          <span>
                            {lang === 'te'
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
                        className="block text-xs font-bold text-slate-700 mb-1.5"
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
                        className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="partner-reset-verify"
                        className="block text-xs font-bold text-slate-700 mb-1.5"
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
                        className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="partner-reset-new-password"
                        className="block text-xs font-bold text-slate-700 mb-1.5"
                      >
                        {t.partnerNewPasswordLabel}
                      </label>
                      <div className="relative">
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
                          className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                        />
                        <button
                          type="button"
                          aria-label={showResetPwd ? 'Hide password' : 'Show password'}
                          onClick={() => setShowResetPwd((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          {showResetPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="partner-reset-confirm-password"
                        className="block text-xs font-bold text-slate-700 mb-1.5"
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
                        className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingPartner}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-sm font-bold transition-colors cursor-pointer"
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
                          className="block text-xs font-bold text-slate-700"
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
                          className="text-xs font-bold text-[#1D6FB8] hover:underline cursor-pointer"
                        >
                          {t.partnerForgotPasswordLink}
                        </button>
                      </div>
                      <div className="relative">
                        <input
                          id="partner-login-password"
                          type={showLoginPwd ? 'text' : 'password'}
                          required={!isDeliveryDevBypass}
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
                              : t.partnerPasswordPlaceholder
                          }
                          className="w-full h-11 pl-3.5 pr-11 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                        />
                        <button
                          type="button"
                          aria-label={showLoginPwd ? 'Hide password' : 'Show password'}
                          onClick={() => setShowLoginPwd((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-slate-500 hover:text-slate-800 cursor-pointer"
                        >
                          {showLoginPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={isSubmittingPartner}
                      className={`w-full min-h-[46px] px-5 py-2.5 rounded-xl disabled:bg-slate-400 text-white text-sm font-bold transition-colors cursor-pointer ${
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
                  <div>
                    <label
                      htmlFor="partner-reg-role"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      {lang === 'te' ? 'ఎంచుకున్న సర్వీస్ రోల్' : 'Selected Service Role'}
                    </label>
                    <input
                      id="partner-reg-role"
                      type="text"
                      readOnly
                      value={
                        selectedPartnerRole === 'auto_trolley'
                          ? lang === 'te'
                            ? 'ఆటో ట్రాలీ (Auto Trolley)'
                            : 'Auto Trolley'
                          : selectedPartnerRole === 'truck'
                            ? lang === 'te'
                              ? 'ట్రక్ (Big Truck)'
                              : 'Truck (Big Truck)'
                            : lang === 'te'
                              ? 'డెలివరీ / కొరియర్ (Delivery & Courier)'
                              : 'Delivery / Courier (Unified)'
                      }
                      className={`w-full h-11 px-3.5 rounded-xl border text-sm font-bold cursor-default focus:outline-none ${
                        selectedPartnerRole === 'auto_trolley'
                          ? 'bg-sky-50/70 border-sky-200 text-[#0369A1]'
                          : selectedPartnerRole === 'truck'
                            ? 'bg-indigo-50/70 border-indigo-200 text-[#3730A3]'
                            : 'bg-cyan-50/70 border-cyan-200 text-[#0E7490]'
                      }`}
                    />
                  </div>

                  {getCargoModelsForRole(selectedPartnerRole).length > 0 && (
                    <div>
                      <p className="block text-xs font-bold text-slate-700 mb-1.5">
                        {selectedPartnerRole === 'auto_trolley'
                          ? lang === 'te'
                            ? 'ఆటో ట్రాలీ మోడల్ ఎంచుకోండి *'
                            : 'Select Auto Trolley Model *'
                          : lang === 'te'
                            ? 'బిగ్ ట్రక్ మోడల్ ఎంచుకోండి *'
                            : 'Select Big Truck Model *'}
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {getCargoModelsForRole(selectedPartnerRole).map((model) => {
                          const isActive = regVehicleModelId === model.id;
                          return (
                            <button
                              key={model.id}
                              type="button"
                              aria-pressed={isActive}
                              onClick={() => {
                                setRegVehicleModelId(model.id);
                                if (authError) setAuthError('');
                              }}
                              className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-bold text-center leading-tight transition-all cursor-pointer tap-spring ${
                                isActive
                                  ? selectedPartnerRole === 'auto_trolley'
                                    ? 'bg-[#0284C7] border-[#0284C7] text-white ring-2 ring-sky-300 shadow-xs'
                                    : 'border-amber-500 bg-amber-50 text-gray-900 ring-2 ring-amber-400/50 shadow-xs'
                                  : 'bg-white border-slate-300 text-slate-800 hover:border-gray-400 hover:bg-slate-50'
                              }`}
                            >
                              <span>{model.labelEn}</span>
                              <span
                                className={`block text-[10px] font-medium mt-0.5 ${
                                  isActive
                                    ? selectedPartnerRole === 'auto_trolley'
                                      ? 'text-white/90'
                                      : 'text-gray-600'
                                    : 'text-slate-500'
                                }`}
                              >
                                {model.labelTe}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {selectedPartnerRole === 'truck' && (
                    <div className="rounded-2xl bg-[#231107] border border-[#FACC15]/50 p-3.5 space-y-2.5 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-extrabold text-[#FACC15] flex items-center gap-1.5">
                          <Truck className="w-4 h-4 shrink-0" />
                          <span>
                            {lang === 'te'
                              ? 'బిగ్ ట్రక్ సైజు ఎంచుకోండి *'
                              : 'Select Big Truck Size *'}
                          </span>
                        </p>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/40 text-emerald-300">
                          {lang === 'te' ? 'తప్పనిసరి' : 'Required'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {BIG_TRUCK_SIZE_OPTIONS.map((opt) => {
                          const isActive = regTruckSize === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              aria-pressed={isActive}
                              onClick={() => {
                                setRegTruckSize(opt.id);
                                if (authError) setAuthError('');
                              }}
                              className={`min-h-[68px] p-3 rounded-xl border text-left transition-all cursor-pointer tap-spring flex flex-col justify-between gap-1 ${
                                isActive
                                  ? 'bg-[#3A1D0D] border-[#FACC15] ring-2 ring-[#FACC15]/60 text-white shadow-md'
                                  : 'bg-[#1A0D05] border-amber-500/25 text-orange-100 hover:border-[#FACC15]/60 hover:bg-[#3A1D0D]/80'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-extrabold text-[#FACC15]">
                                  {opt.titleEn}
                                </span>
                                {isActive && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                )}
                              </div>
                              <span className="text-xs font-bold text-white leading-snug">
                                {opt.titleTe}
                              </span>
                              <span className="text-[10px] font-medium text-emerald-300">
                                {lang === 'te' ? opt.subTe : opt.subEn}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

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
                      htmlFor="partner-reg-email"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      {lang === 'te' ? 'ఈమెయిల్ ఐడి (ఐచ్ఛికం)' : 'Email ID (Optional)'}
                    </label>
                    <input
                      id="partner-reg-email"
                      type="email"
                      value={regEmail}
                      onChange={(e) => setRegEmail(e.target.value)}
                      placeholder={lang === 'te' ? 'ఉదా: driver@gmail.com' : 'e.g. driver@gmail.com'}
                      maxLength={160}
                      className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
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
                      {selectedPartnerRole === 'auto_trolley'
                        ? lang === 'te'
                          ? 'ఆటో ట్రాలీ వాహన నంబర్'
                          : 'Auto Trolley Vehicle Number'
                        : selectedPartnerRole === 'truck'
                          ? lang === 'te'
                            ? 'ట్రక్ వాహన నంబర్'
                            : 'Truck Vehicle Number'
                          : t.partnerBikeLabel}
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
                      htmlFor="partner-reg-house-address"
                      className="block text-xs font-bold text-slate-700 mb-1.5"
                    >
                      {t.techHouseAddressLabel} *
                    </label>
                    <div className="relative">
                      <Home className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
                      <textarea
                        id="partner-reg-house-address"
                        rows={2}
                        required
                        value={regHouseAddress}
                        onChange={(e) => setRegHouseAddress(e.target.value)}
                        placeholder={t.techHouseAddressPlaceholder}
                        className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                      />
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        {lang === 'te'
                          ? 'తప్పనిసరి డాక్యుమెంట్లు & వెహికల్ ఇమేజ్ (9)'
                          : 'Mandatory Documents & Vehicle Image (9)'}
                      </span>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#1D6FB8] border border-blue-200 shrink-0">
                        {Object.values(regDocs).filter(Boolean).length} / 9
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(
                        [
                          {
                            key: 'aadhaar' as const,
                            labelTe: `${DRIVER_REGISTRATION_DOC_FIELDS[0]?.label ?? 'Aadhaar Card — Front Side'} *`,
                            labelEn: `${DRIVER_REGISTRATION_DOC_FIELDS[0]?.label ?? 'Aadhaar Card — Front Side'} *`,
                            helperTe: DRIVER_REGISTRATION_DOC_FIELDS[0]?.helper,
                            accept: 'image/*,application/pdf,.pdf',
                            imagesOnly: false,
                            accent: 'text-[#1D6FB8]',
                            border: 'border-blue-200 hover:bg-blue-50 text-[#1D6FB8]',
                            bgSoft: 'bg-blue-50/60',
                            Icon: IdCard,
                          },
                          {
                            key: 'aadhaarBack' as const,
                            labelTe: `${DRIVER_REGISTRATION_DOC_FIELDS[1]?.label ?? 'Aadhaar Card — Back Side'} *`,
                            labelEn: `${DRIVER_REGISTRATION_DOC_FIELDS[1]?.label ?? 'Aadhaar Card — Back Side'} *`,
                            helperTe: DRIVER_REGISTRATION_DOC_FIELDS[1]?.helper,
                            accept: 'image/*,application/pdf,.pdf',
                            imagesOnly: false,
                            accent: 'text-[#1D6FB8]',
                            border: 'border-blue-200 hover:bg-blue-50 text-[#1D6FB8]',
                            bgSoft: 'bg-blue-50/60',
                            Icon: IdCard,
                          },
                          {
                            key: 'license' as const,
                            labelTe: `${DRIVER_REGISTRATION_DOC_FIELDS[2]?.label ?? 'Driving Licence — Front Side'} *`,
                            labelEn: `${DRIVER_REGISTRATION_DOC_FIELDS[2]?.label ?? 'Driving Licence — Front Side'} *`,
                            helperTe: DRIVER_REGISTRATION_DOC_FIELDS[2]?.helper,
                            accept: 'image/*,application/pdf,.pdf',
                            imagesOnly: false,
                            accent: 'text-[#EA580C]',
                            border: 'border-orange-200 hover:bg-orange-50 text-[#EA580C]',
                            bgSoft: 'bg-orange-50/60',
                            Icon: FileBadge,
                          },
                          {
                            key: 'licenseBack' as const,
                            labelTe: `${DRIVER_REGISTRATION_DOC_FIELDS[3]?.label ?? 'Driving Licence — Back Side'} *`,
                            labelEn: `${DRIVER_REGISTRATION_DOC_FIELDS[3]?.label ?? 'Driving Licence — Back Side'} *`,
                            helperTe: DRIVER_REGISTRATION_DOC_FIELDS[3]?.helper,
                            accept: 'image/*,application/pdf,.pdf',
                            imagesOnly: false,
                            accent: 'text-[#EA580C]',
                            border: 'border-orange-200 hover:bg-orange-50 text-[#EA580C]',
                            bgSoft: 'bg-orange-50/60',
                            Icon: FileBadge,
                          },
                          {
                            key: 'selfiePhoto' as const,
                            labelTe: 'సెల్ఫీ ఫోటో (Selfie Photo) *',
                            labelEn: 'Selfie Photo *',
                            accept: 'image/*',
                            imagesOnly: true,
                            accent: 'text-rose-700',
                            border: 'border-rose-200 hover:bg-rose-50 text-rose-700',
                            bgSoft: 'bg-rose-50/60',
                            Icon: Camera,
                          },
                          {
                            key: 'vehiclePhoto' as const,
                            labelTe: 'వెహికల్ ఇమేజ్ / ఫోటో (Vehicle Image) *',
                            labelEn: 'Vehicle Image *',
                            accept: 'image/*',
                            imagesOnly: true,
                            accent: 'text-amber-700',
                            border: 'border-amber-200 hover:bg-amber-50 text-amber-700',
                            bgSoft: 'bg-amber-50/60',
                            Icon: Truck,
                          },
                          {
                            key: 'rc' as const,
                            labelTe: 'ఆర్.సి (RC Copy) *',
                            labelEn: 'RC Copy *',
                            accept: 'image/*,application/pdf,.pdf',
                            imagesOnly: false,
                            accent: 'text-indigo-600',
                            border: 'border-indigo-200 hover:bg-indigo-50 text-indigo-700',
                            bgSoft: 'bg-indigo-50/60',
                            Icon: FileText,
                          },
                          {
                            key: 'insurance' as const,
                            labelTe: 'ఇన్సూరెన్స్ (Insurance) *',
                            labelEn: 'Vehicle Insurance *',
                            accept: 'image/*,application/pdf,.pdf',
                            imagesOnly: false,
                            accent: 'text-emerald-700',
                            border: 'border-emerald-200 hover:bg-emerald-50 text-emerald-700',
                            bgSoft: 'bg-emerald-50/60',
                            Icon: ShieldCheck,
                          },
                          {
                            key: 'fitness' as const,
                            labelTe: 'ఫిట్‌నెస్ సర్టిఫికెట్ (Fitness Certificate) *',
                            labelEn: 'Fitness Certificate *',
                            accept: 'image/*,application/pdf,.pdf',
                            imagesOnly: false,
                            accent: 'text-teal-700',
                            border: 'border-teal-200 hover:bg-teal-50 text-teal-700',
                            bgSoft: 'bg-teal-50/60',
                            Icon: FileCheck2,
                          },
                        ] as const
                      ).map((field) => {
                        const docFile = regDocs[field.key];
                        const preview = regDocPreviews[field.key];
                        const DocIcon = field.Icon;
                        const label = lang === 'te' ? field.labelTe : field.labelEn;
                        const isVehiclePhoto = field.key === 'vehiclePhoto';
                        return (
                          <div
                            key={field.key}
                            className={`rounded-2xl border border-dashed p-3.5 space-y-2.5 ${
                              docFile
                                ? 'border-emerald-400 bg-emerald-50/30'
                                : isVehiclePhoto
                                  ? 'border-amber-400 bg-amber-50/60'
                                  : 'border-slate-300 bg-slate-50/70'
                            } ${field.key === 'fitness' ? 'sm:col-span-2' : ''}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-bold text-slate-800 flex items-start gap-1.5 min-w-0 leading-snug">
                                <DocIcon className={`w-4 h-4 shrink-0 mt-0.5 ${field.accent}`} />
                                <span className="min-w-0">
                                  <span className="block break-words">{label}</span>
                                  {'helperTe' in field && field.helperTe && (
                                    <span className="block text-[10px] font-medium text-slate-500 mt-0.5">
                                      {field.helperTe}
                                    </span>
                                  )}
                                </span>
                              </span>
                              {docFile && (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                              )}
                            </div>

                            {isVehiclePhoto && !docFile && (
                              <p className="text-[11px] text-amber-800 font-medium leading-snug">
                                {lang === 'te'
                                  ? 'మీ వాహనం & నంబర్ ప్లేట్ స్పష్టంగా కనిపించే ఫోటో అప్‌లోడ్ చేయండి.'
                                  : 'Upload a clear photo showing your vehicle & number plate.'}
                              </p>
                            )}

                            {docFile && (
                              <button
                                type="button"
                                onClick={() =>
                                  preview &&
                                  setZoomedDocPreview({
                                    src: preview,
                                    title: label,
                                    isPdf: docFile.isPdf,
                                  })
                                }
                                className="group relative w-full text-left rounded-xl overflow-hidden border border-slate-200 bg-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]"
                                aria-label={
                                  lang === 'te'
                                    ? `${label} జూమ్ చేసి చూడండి`
                                    : `Zoom ${label}`
                                }
                              >
                                {docFile.isPdf ? (
                                  <div className={`p-3 flex items-center justify-between gap-2 ${field.bgSoft}`}>
                                    <div className="flex items-center gap-2 min-w-0">
                                      <FileText className={`w-6 h-6 shrink-0 ${field.accent}`} />
                                      <span className="text-[11px] font-mono text-slate-700 truncate">
                                        {docFile.fileName}
                                      </span>
                                    </div>
                                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-900/80 text-white text-[10px] font-bold shrink-0">
                                      <ZoomIn className="w-3 h-3" />
                                      <span>{lang === 'te' ? 'చూడండి' : 'View'}</span>
                                    </span>
                                  </div>
                                ) : (
                                  <>
                                    <img
                                      src={preview}
                                      alt={label}
                                      className="w-full h-24 object-cover"
                                    />
                                    <span className="absolute bottom-1.5 right-1.5 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/80 group-hover:bg-[#0F172A] text-amber-300 text-[10px] font-bold shadow-sm">
                                      <ZoomIn className="w-3 h-3" />
                                      <span>{lang === 'te' ? 'జూమ్' : 'Zoom'}</span>
                                    </span>
                                  </>
                                )}
                              </button>
                            )}

                            {isVehiclePhoto ? (
                              <div className="grid grid-cols-2 gap-2">
                                <label
                                  className={`min-h-[42px] px-2.5 py-1.5 rounded-xl bg-white border text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${field.border}`}
                                >
                                  {compressingDoc === field.key ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span className="text-center leading-tight">
                                    {docFile
                                      ? lang === 'te'
                                        ? 'మార్చండి'
                                        : 'Change'
                                      : lang === 'te'
                                        ? 'ఫోటో అప్‌లోడ్'
                                        : 'Upload Image'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => void handleRegDocumentChange(e, field.key)}
                                    className="sr-only"
                                  />
                                </label>
                                <label className="min-h-[42px] px-2.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                                  <Camera className="w-3.5 h-3.5 shrink-0" />
                                  <span className="text-center leading-tight">
                                    {lang === 'te' ? 'కెమెరా' : 'Camera'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    capture="environment"
                                    onChange={(e) => void handleRegDocumentChange(e, field.key)}
                                    className="sr-only"
                                  />
                                </label>
                              </div>
                            ) : field.key === 'selfiePhoto' ? (
                              <div className="grid grid-cols-2 gap-2">
                                <label className="min-h-[42px] px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                                  <Camera className="w-3.5 h-3.5 shrink-0" />
                                  <span className="text-center leading-tight">
                                    {lang === 'te' ? 'కెమెరా సెల్ఫీ' : 'Camera Selfie'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    capture="user"
                                    onChange={(e) => void handleRegDocumentChange(e, field.key)}
                                    className="sr-only"
                                  />
                                </label>
                                <label
                                  className={`min-h-[42px] px-2.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer`}
                                >
                                  {compressingDoc === field.key ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                  ) : (
                                    <Upload className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span className="text-center leading-tight">
                                    {lang === 'te' ? 'ఫోన్ గ్యాలరీ' : 'Phone Storage'}
                                  </span>
                                  <input
                                    type="file"
                                    accept="image/*"
                                    onChange={(e) => void handleRegDocumentChange(e, field.key)}
                                    className="sr-only"
                                  />
                                </label>
                              </div>
                            ) : (
                              <label
                                className={`w-full min-h-[42px] px-3 py-1.5 rounded-xl bg-white border text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${field.border}`}
                              >
                                {compressingDoc === field.key ? (
                                  <Loader2 className="w-4 h-4 animate-spin" />
                                ) : (
                                  <Upload className="w-4 h-4" />
                                )}
                                <span>
                                  {docFile
                                    ? t.techChangePhotoBtn
                                    : field.imagesOnly
                                      ? lang === 'te'
                                        ? 'ఫోటో అప్‌లోడ్ చేయండి'
                                        : 'Upload Photo'
                                      : t.techUploadPhotoBtn}
                                </span>
                                <input
                                  type="file"
                                  accept={field.accept}
                                  onChange={(e) => void handleRegDocumentChange(e, field.key)}
                                  className="sr-only"
                                />
                              </label>
                            )}
                          </div>
                        );
                      })}
                    </div>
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
                    disabled={isSubmittingPartner || compressingDoc !== null}
                    className={`w-full min-h-[46px] px-5 py-2.5 rounded-xl disabled:bg-slate-400 text-white text-sm font-bold transition-colors cursor-pointer ${
                      selectedPartnerRole === 'auto_trolley'
                        ? 'bg-[#0284C7] hover:bg-[#0369A1]'
                        : selectedPartnerRole === 'truck'
                          ? 'bg-[#4338CA] hover:bg-[#3730A3]'
                          : 'bg-[#0E7490] hover:bg-[#155E75]'
                    }`}
                  >
                    {isSubmittingPartner
                      ? lang === 'te'
                        ? 'డాక్యుమెంట్లు సేవ్ అవుతున్నాయి...'
                        : 'Uploading & Registering...'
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
                      {incomingAlertItem.order.serviceId === 'spot_bike_ride' ? (
                        <p className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                          <span>
                            <strong className="block text-[11px] text-slate-500">
                              {t.partnerDropLabel}
                            </strong>
                            <span className="font-semibold text-slate-900">
                              {incomingAlertItem.order.dropLocality}
                            </span>
                          </span>
                        </p>
                      ) : (
                        <p className="flex items-start gap-2 text-amber-800 bg-amber-50/90 border border-amber-200 rounded-xl px-2.5 py-2 text-xs font-semibold">
                          <MapPin className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" strokeWidth={2.3} />
                          <span>
                            {lang === 'te'
                              ? '🔒 ఐటెం రిసీవ్ చేసుకున్న తర్వాతే డ్రాప్ లొకేషన్ కనిపిస్తుంది'
                              : '🔒 Drop location unlocks after item pickup'}
                          </span>
                        </p>
                      )}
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
        typeof document !== 'undefined' &&
        createPortal(
          <nav
            aria-label={lang === 'te' ? 'పార్టనర్ బాటమ్ నావిగేషన్' : 'Partner Bottom Navigation'}
            className="fixed bottom-0 left-0 right-0 z-50 w-full max-w-[100vw] box-border glass-bottom-nav px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] grid grid-cols-4 gap-1"
          >
            <button
              type="button"
              onClick={() => setPartnerNavTab('bookings')}
              className={`w-full min-w-0 min-h-[46px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors cursor-pointer tap-spring ${
                partnerNavTab === 'bookings'
                  ? 'bg-[#FACC15] text-slate-950 shadow-sm'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white border border-white/15'
              }`}
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span className="w-full truncate text-center">
                {lang === 'te' ? 'బుకింగ్స్' : 'Bookings'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPartnerNavTab('map')}
              className={`w-full min-w-0 min-h-[46px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors cursor-pointer tap-spring ${
                partnerNavTab === 'map'
                  ? 'bg-[#FACC15] text-slate-950 shadow-sm'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white border border-white/15'
              }`}
            >
              <MapPin className="w-4 h-4 shrink-0" />
              <span className="w-full truncate text-center">
                {lang === 'te' ? 'లైవ్ మ్యాప్' : 'Live Map'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPartnerNavTab('earnings')}
              className={`w-full min-w-0 min-h-[46px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors cursor-pointer tap-spring ${
                partnerNavTab === 'earnings'
                  ? 'bg-[#FACC15] text-slate-950 shadow-sm'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white border border-white/15'
              }`}
            >
              <IndianRupee className="w-4 h-4 shrink-0" />
              <span className="w-full truncate text-center">
                {lang === 'te' ? 'ఆదాయం' : 'Earnings'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setPartnerNavTab('leaves')}
              className={`w-full min-w-0 min-h-[46px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold transition-colors cursor-pointer tap-spring ${
                partnerNavTab === 'leaves'
                  ? 'bg-[#FACC15] text-slate-950 shadow-sm'
                  : 'bg-white/10 text-slate-200 hover:bg-white/20 hover:text-white border border-white/15'
              }`}
            >
              <CalendarDays className="w-4 h-4 shrink-0" />
              <span className="w-full truncate text-center">
                {lang === 'te' ? 'లీవ్స్' : 'Leaves'}
              </span>
            </button>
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

      {partnerProfile && (
        <CaptainRechargeModal
          isOpen={showRechargeModal}
          lang={lang}
          captainDocId={partnerProfile.docId || partnerProfile.uid}
          captainDisplayId={partnerProfile.partnerId || partnerProfile.uid}
          onClose={() => setShowRechargeModal(false)}
          onNotify={onNotify}
          onActivated={(expiresAt) => {
            setLocalSubState({active: true, expiresAt});
            setShowRechargeModal(false);
            onNotify?.(
              lang === 'te'
                ? '₹399 (1 నెల) ప్లాన్ యాక్టివేట్ అయ్యింది! ఇప్పుడు ఆన్‌లైన్ డ్యూటీ ON చేయవచ్చు.'
                : '₹399 monthly plan activated! You can now go Online.'
            );
          }}
        />
      )}
    </div>
  );
}
