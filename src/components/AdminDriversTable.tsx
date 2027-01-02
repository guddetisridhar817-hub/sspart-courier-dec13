import {useState, type FormEvent} from 'react';
import {
  Camera,
  Car,
  Check,
  Edit3,
  ExternalLink,
  FileCheck2,
  FileText,
  IdCard,
  IndianRupee,
  Loader2,
  Maximize2,
  Phone,
  Trash2,
  Truck,
  User,
  X,
} from 'lucide-react';
import type {
  Lang,
  PartnerProfile,
  VehicleDocApprovalStatus,
  VehicleDocKey,
} from '../types';
import {
  formatTruckSizeLabel,
  formatVehicleModelBadge,
  getCaptainDisplayLabels,
} from '../utils/captainTypes';
import {
  APPROVAL_FIVE_COLUMNS,
  getApprovalFiveDocs,
} from '../utils/dispatchAndSession';
import {getCaptainDutyAccess} from '../utils/captainRecharge';
import {isSafeDocumentUrl} from '../utils/imageCompress';
import {DriverSelfieAvatar} from './DriverSelfieAvatar';
import AdminImagePreviewModal from './AdminImagePreviewModal';

export interface DriverEditPayload {
  name: string;
  phone: string;
  email: string;
  vehicleModelLabel: string;
  area: string;
  bikeNumber: string;
  houseAddress: string;
}

interface AdminDriversTableProps {
  drivers: PartnerProfile[];
  lang: Lang;
  summaryCounts?: {
    total: number;
    pending: number;
    approved: number;
    online: number;
  };
  onUpdateDriverStatus: (
    uid: string,
    status: 'pending' | 'approved' | 'rejected'
  ) => Promise<void> | void;
  onVerifyDriverRecharge?: (uid: string) => Promise<void> | void;
  onUpdateVehicleDocStatus: (
    uid: string,
    docKey: VehicleDocKey,
    status: VehicleDocApprovalStatus
  ) => Promise<void> | void;
  onEditDriver: (uid: string, updates: DriverEditPayload) => Promise<void> | void;
  onDeleteDriver: (uid: string) => Promise<void> | void;
  onOpenFullVerifier?: (driver: PartnerProfile) => void;
  isQuotaExceeded?: boolean;
}

function formatRegisterDate(ms?: number): string {
  if (!ms || !Number.isFinite(ms)) return '-';
  try {
    return new Date(ms).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

function toDisplayStatus(status: PartnerProfile['status']): 'Pending' | 'Approved' | 'Rejected' {
  if (status === 'approved') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  return 'Pending';
}

const VEHICLE_DOC_ITEMS: Array<{
  key: VehicleDocKey;
  labelTe: string;
  labelEn: string;
}> = [
  {key: 'rc', labelTe: 'RC (ఆర్.సి)', labelEn: 'RC Copy'},
  {key: 'permit', labelTe: 'Permit (పర్మిట్)', labelEn: 'Permit'},
  {key: 'insurance', labelTe: 'Insurance (ఇన్సూరెన్స్)', labelEn: 'Insurance'},
  {key: 'fitness', labelTe: 'Fitness Certificate (ఫిట్‌నెస్)', labelEn: 'Fitness Certificate'},
];

export function AdminDriversTable({
  drivers,
  lang,
  summaryCounts,
  onUpdateDriverStatus,
  onVerifyDriverRecharge,
  onUpdateVehicleDocStatus,
  onEditDriver,
  onDeleteDriver,
  onOpenFullVerifier,
  isQuotaExceeded = false,
}: AdminDriversTableProps) {
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [modalType, setModalType] = useState<'personal' | 'vehicle' | 'edit' | 'delete' | null>(
    null
  );
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [previewImage, setPreviewImage] = useState<{url: string; title: string} | null>(null);
  const [editForm, setEditForm] = useState<DriverEditPayload>({
    name: '',
    phone: '',
    email: '',
    vehicleModelLabel: '',
    area: '',
    bikeNumber: '',
    houseAddress: '',
  });

  const sortedDrivers = [...drivers].sort(
    (a, b) => (b.createdAtMs || 0) - (a.createdAtMs || 0)
  );

  const selectedDriver =
    selectedUid ? drivers.find((d) => d.uid === selectedUid || d.docId === selectedUid) ?? null : null;

  const openModal = (
    driver: PartnerProfile,
    type: 'personal' | 'vehicle' | 'edit' | 'delete'
  ) => {
    setSelectedUid(driver.uid);
    setModalType(type);
    setFormError('');
    if (type === 'edit') {
      setEditForm({
        name: driver.name || '',
        phone: driver.phone || '',
        email: driver.email || '',
        vehicleModelLabel: driver.vehicleModelLabel || driver.serviceScope || '',
        area: driver.area || '',
        bikeNumber: driver.bikeNumber || '',
        houseAddress: driver.houseAddress || '',
      });
    }
  };

  const closeModal = () => {
    if (saving) return;
    setModalType(null);
    setSelectedUid(null);
    setFormError('');
  };

  const getVehicleDisplay = (driver: PartnerProfile): string => {
    const model = formatVehicleModelBadge(driver, lang);
    const size = formatTruckSizeLabel(driver.truckSize, lang);
    const typeLabels = getCaptainDisplayLabels(driver.serviceScope || driver.specialty);
    const fallbackType = lang === 'te' ? typeLabels.badgeTe : typeLabels.badgeEn;
    const parts = [model || fallbackType];
    if (size) parts.push(size);
    return parts.filter(Boolean).join(' • ') || driver.bikeNumber || '-';
  };

  const getVehicleDocUrl = (driver: PartnerProfile, key: VehicleDocKey): string | undefined => {
    if (key === 'rc') return driver.rcDoc;
    if (key === 'insurance') return driver.insuranceDoc;
    if (key === 'fitness') return driver.fitnessDoc;
    return undefined;
  };

  const getFiveDocState = (driver: PartnerProfile) =>
    getApprovalFiveDocs({
      id: driver.driverDocId || driver.uid,
      name: driver.name,
      phone: driver.phone,
      vehicleModel: driver.vehicleModelLabel,
      vehicleNumber: driver.bikeNumber,
      rcUrl: driver.rcDoc,
      insuranceUrl: driver.insuranceDoc,
      fitnessUrl: driver.fitnessDoc,
      selfieUrl: driver.selfiePhotoDoc,
      aadhaarFrontUrl: driver.aadhaarDoc,
      aadhaarBackUrl: driver.aadhaarBackDoc,
      dlFrontUrl: driver.licenseDoc,
      dlBackUrl: driver.licenseBackDoc,
    });

  const handleStatusChange = async (newStatus: 'pending' | 'approved' | 'rejected') => {
    if (!selectedDriver) return;
    setSaving(true);
    setFormError('');
    try {
      await onUpdateDriverStatus(selectedDriver.uid, newStatus);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'te'
            ? 'స్టేటస్ అప్‌డేట్ కాలేదు.'
            : 'Could not update status.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDocApproval = async (
    docKey: VehicleDocKey,
    status: VehicleDocApprovalStatus
  ) => {
    if (!selectedDriver) return;
    setSaving(true);
    setFormError('');
    try {
      await onUpdateVehicleDocStatus(selectedDriver.uid, docKey, status);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'te'
            ? 'డాక్యుమెంట్ స్టేటస్ అప్‌డేట్ కాలేదు.'
            : 'Could not update document status.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedDriver) return;
    const cleanName = editForm.name.trim();
    const cleanPhone = editForm.phone.replace(/\D/g, '').slice(0, 15);
    const cleanEmail = editForm.email.trim().slice(0, 160);
    const cleanVehicle = editForm.vehicleModelLabel.trim().slice(0, 100);
    const cleanArea = editForm.area.trim().slice(0, 120);
    const cleanBikeNumber = editForm.bikeNumber.trim().slice(0, 30);
    const cleanAddress = editForm.houseAddress.trim().slice(0, 400);

    if (!cleanName || cleanName.length > 100) {
      setFormError(
        lang === 'te' ? 'సరైన డ్రైవర్ పేరు నమోదు చేయండి.' : 'Enter a valid driver name (1-100 chars).'
      );
      return;
    }
    if (cleanPhone.length < 10 || cleanPhone.length > 15) {
      setFormError(
        lang === 'te' ? '10–15 అంకెల ఫోన్ నంబర్ నమోదు చేయండి.' : 'Enter a 10–15 digit phone number.'
      );
      return;
    }
    if (!cleanArea) {
      setFormError(lang === 'te' ? 'జోన్ / ఏరియా నమోదు చేయండి.' : 'Enter a valid zone / area.');
      return;
    }
    if (cleanBikeNumber.length < 2) {
      setFormError(
        lang === 'te' ? 'వాహన నంబర్ నమోదు చేయండి.' : 'Enter a valid vehicle number (min 2 chars).'
      );
      return;
    }

    setSaving(true);
    setFormError('');
    try {
      await onEditDriver(selectedDriver.uid, {
        name: cleanName,
        phone: cleanPhone,
        email: cleanEmail,
        vehicleModelLabel: cleanVehicle,
        area: cleanArea,
        bikeNumber: cleanBikeNumber,
        houseAddress: cleanAddress,
      });
      setModalType(null);
      setSelectedUid(null);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'te'
            ? 'ఎడిట్ సేవ్ కాలేదు.'
            : 'Could not save driver changes.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!selectedDriver) return;
    setSaving(true);
    setFormError('');
    try {
      await onDeleteDriver(selectedDriver.uid);
      setModalType(null);
      setSelectedUid(null);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : lang === 'te'
            ? 'డిలీట్ కాలేదు.'
            : 'Could not delete driver.'
      );
    } finally {
      setSaving(false);
    }
  };

  const normalizedStatus = (status?: string) => (status || '').toLowerCase().trim();
  const computedTotal = summaryCounts?.total ?? drivers.length;
  const computedPending =
    summaryCounts?.pending ??
    drivers.filter((d) => {
      const s = normalizedStatus(d.status);
      return !s || s === 'pending';
    }).length;
  const computedApproved =
    summaryCounts?.approved ??
    drivers.filter((d) => normalizedStatus(d.status) === 'approved').length;
  const computedOnline =
    summaryCounts?.online ??
    drivers.filter(
      (d) =>
        normalizedStatus(d.status) === 'approved' &&
        Boolean(d.isOnline) &&
        getCaptainDutyAccess({
          phone: d.phone,
          approvalStatus: d.status,
          isApproved: d.isApproved,
          subscriptionActive: d.subscriptionActive,
          subscriptionExpiresAt: d.subscriptionExpiresAt,
          rechargeExpiry: d.rechargeExpiry,
          rechargeStatus: d.rechargeStatus,
        }).canGoOnline
    ).length;

  return (
    <div className="w-full bg-[#1e120a] text-white p-3.5 sm:p-4 rounded-2xl border border-amber-900/60 shadow-lg">
      <div className="space-y-3 mb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-amber-400">
            {lang === 'te'
              ? `రిజిస్టర్ అయిన డ్రైవర్ల లిస్ట్ (${computedTotal})`
              : `Registered Drivers List (${computedTotal})`}
          </h3>
          <span className="text-[11px] text-amber-200/80">
            {lang === 'te'
              ? 'మరిన్ని వివరాలకు అడ్డంగా స్క్రోల్ చేయండి →'
              : 'Scroll horizontally to see all columns →'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="rounded-xl border border-amber-700/60 bg-[#2a1a10] px-3 py-2">
            <p className="text-[10px] sm:text-[11px] font-semibold text-amber-200/85">
              {lang === 'te' ? 'మొత్తం (Total)' : 'Total Registered'}
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-white leading-tight mt-0.5">
              {computedTotal}
            </p>
          </div>
          <div className="rounded-xl border border-blue-500/40 bg-blue-950/40 px-3 py-2">
            <p className="text-[10px] sm:text-[11px] font-semibold text-blue-200">
              {lang === 'te' ? 'పెండింగ్ (Pending)' : 'Pending Approval'}
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-blue-300 leading-tight mt-0.5">
              {computedPending}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-3 py-2">
            <p className="text-[10px] sm:text-[11px] font-semibold text-emerald-200">
              {lang === 'te' ? 'అప్రూవ్డ్ (Approved)' : 'Approved'}
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-emerald-300 leading-tight mt-0.5">
              {computedApproved}
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/40 bg-sky-950/40 px-3 py-2">
            <p className="text-[10px] sm:text-[11px] font-semibold text-sky-200">
              {lang === 'te' ? 'ఆన్‌లైన్ డ్యూటీ (Online)' : 'Online Duty'}
            </p>
            <p className="text-lg sm:text-xl font-extrabold font-mono tabular-nums text-sky-300 leading-tight mt-0.5">
              {computedOnline}
            </p>
          </div>
        </div>
      </div>

      <div className="w-full max-w-full overflow-x-auto overscroll-x-contain touch-pan-x touch-pan-y rounded-xl border border-amber-900/50">
        <table className="w-full text-xs sm:text-sm text-left border-collapse whitespace-nowrap">
          <thead>
            <tr className="bg-[#2a1a10] text-amber-300 border-b border-amber-800/60">
              <th className="p-3 font-bold">
                {lang === 'te' ? 'డ్రైవర్ పేరు' : 'Name'}
              </th>
              <th className="p-3 font-bold">
                {lang === 'te' ? 'ఫోన్' : 'Phone'}
              </th>
              <th className="p-3 font-bold">
                {lang === 'te' ? 'రోల్ / మోడల్' : 'Role / Model'}
              </th>
              <th className="p-3 font-bold text-center">
                {lang === 'te' ? 'అప్రూవల్ స్టేటస్' : 'Approval Status'}
              </th>
              {APPROVAL_FIVE_COLUMNS.map((col) => (
                <th key={col.key} className="p-3 font-bold text-center">
                  {col.label}
                </th>
              ))}
              <th className="p-3 font-bold text-center">
                {lang === 'te' ? 'KYC స్టేటస్' : '5-Col KYC'}
              </th>
              <th className="p-3 font-bold text-center">
                {lang === 'te' ? 'చర్యలు' : 'Actions'}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-amber-900/40 bg-[#180e08]">
            {sortedDrivers.map((driver) => {
              const displayStatus = toDisplayStatus(driver.status);
              const fiveDoc = getFiveDocState(driver);
              const uploadedFiveCount =
                APPROVAL_FIVE_COLUMNS.length - fiveDoc.missing.length;
              const statusClasses =
                driver.status === 'approved'
                  ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-600 hover:text-white'
                  : driver.status === 'rejected'
                    ? 'bg-red-600/20 text-red-300 border-red-500/40 hover:bg-red-600 hover:text-white'
                    : 'bg-blue-600/20 text-blue-300 border-blue-500/40 hover:bg-blue-600 hover:text-white';

              return (
                <tr
                  key={driver.driverDocId || driver.uid}
                  className="hover:bg-[#2a1a10]/70 transition-colors"
                >
                  <td className="p-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <DriverSelfieAvatar
                        src={driver.selfieUrl || driver.selfiePhotoDoc}
                        name={driver.name || 'Driver'}
                        className="w-9 h-9 rounded-full object-cover border border-amber-400/70 bg-[#2a1a10] shrink-0"
                        fallbackClassName="w-9 h-9 rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-200 font-bold text-xs flex items-center justify-center shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">{driver.name || '-'}</div>
                        <div className="text-[10px] font-mono text-amber-200/75 mt-0.5">
                          {driver.driverId || driver.partnerId || driver.uid.slice(0, 8)} ·{' '}
                          {driver.registerDate || formatRegisterDate(driver.createdAtMs)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    {driver.phone ? (
                      <a
                        href={`tel:${driver.phone}`}
                        className="inline-flex items-center gap-1 text-amber-200 hover:text-amber-400 font-mono"
                      >
                        <Phone className="w-3.5 h-3.5 shrink-0" />
                        <span>{driver.phone}</span>
                      </a>
                    ) : (
                      '-'
                    )}
                  </td>
                  <td className="p-3">
                    <div className="text-amber-100 font-medium">{getVehicleDisplay(driver)}</div>
                    <div className="text-[10px] text-gray-400 mt-0.5 font-mono">
                      {driver.bikeNumber || '-'}
                      {driver.area ? ` · ${driver.area}` : ''}
                    </div>
                  </td>
                  <td className="p-3 text-center">
                    <div className="inline-flex flex-col items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openModal(driver, 'personal')}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 border rounded-lg text-xs font-bold transition cursor-pointer ${statusClasses}`}
                        title={
                          lang === 'te'
                            ? 'వ్యక్తిగత వివరాలు & స్టేటస్ మార్చండి'
                            : 'View details & change status'
                        }
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>{displayStatus}</span>
                      </button>
                      {(driver.kycStatus === 'pending_offline' || driver.kycMode === 'offline') &&
                        driver.status === 'pending' && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-400/50 whitespace-nowrap">
                            Offline KYC Pending
                          </span>
                        )}
                      {driver.status === 'approved' && (() => {
                        const rcGate = getCaptainDutyAccess({
                          phone: driver.phone,
                          approvalStatus: driver.status,
                          isApproved: driver.isApproved,
                          subscriptionActive: driver.subscriptionActive,
                          subscriptionExpiresAt: driver.subscriptionExpiresAt,
                          rechargeExpiry: driver.rechargeExpiry,
                          rechargeStatus: driver.rechargeStatus,
                        });
                        const isActiveRecharge = rcGate.canGoOnline;
                        return (
                          <>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap border ${
                                isActiveRecharge
                                  ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40'
                                  : 'bg-amber-500/20 text-amber-200 border-amber-400/40'
                              }`}
                            >
                              {rcGate.reason === 'DEV_TEST_BYPASS'
                                ? 'Test Mode (Free)'
                                : isActiveRecharge
                                  ? `Recharge: Active (${rcGate.daysLeft}d)`
                                  : rcGate.isExpired
                                    ? 'Recharge: Expired'
                                    : 'Recharge: Pending ₹399'}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                driver.isOnline && isActiveRecharge
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : 'bg-slate-700/60 text-slate-300 border border-slate-600/40'
                              }`}
                            >
                              {driver.isOnline && isActiveRecharge ? 'Online Duty' : 'Offline'}
                            </span>
                          </>
                        );
                      })()}
                    </div>
                  </td>

                  {APPROVAL_FIVE_COLUMNS.map((col) => {
                    const docUrl = fiveDoc.docs[col.key];
                    const safe = isSafeDocumentUrl(docUrl);
                    return (
                      <td key={col.key} className="p-3 text-center">
                        {safe ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewImage({
                                url: docUrl!,
                                title: `${driver.name || 'Driver'} — ${col.label}`,
                              });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600/20 text-emerald-300 border border-emerald-500/40 text-[11px] font-bold hover:bg-emerald-600 hover:text-white transition cursor-pointer"
                          >
                            <Check className="w-3 h-3" />
                            <span>View</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center px-2 py-1 rounded-lg bg-amber-950/60 text-amber-300/80 border border-amber-800/60 text-[11px] font-semibold">
                            {lang === 'te' ? 'లేవు' : 'Missing'}
                          </span>
                        )}
                      </td>
                    );
                  })}

                  <td className="p-3 text-center">
                    <span
                      title={
                        fiveDoc.isComplete
                          ? 'All 5 KYC documents uploaded'
                          : `Missing: ${fiveDoc.missing.join(', ')}`
                      }
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                        fiveDoc.isComplete
                          ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-amber-600/20 text-amber-200 border-amber-500/40'
                      }`}
                    >
                      <FileText className="w-3 h-3" />
                      <span>
                        {uploadedFiveCount}/5 {fiveDoc.isComplete ? 'OK' : 'Pending'}
                      </span>
                    </span>
                  </td>

                  <td className="p-3 text-center">
                    <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
                      {driver.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={isQuotaExceeded}
                            onClick={() => void onUpdateDriverStatus(driver.uid, 'approved')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Approve</span>
                          </button>
                          <button
                            type="button"
                            disabled={isQuotaExceeded}
                            onClick={() => void onUpdateDriverStatus(driver.uid, 'rejected')}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white rounded-lg text-xs font-bold transition cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>{lang === 'te' ? 'Reject' : 'Reject'}</span>
                          </button>
                        </>
                      )}
                      {driver.status === 'approved' &&
                        onVerifyDriverRecharge &&
                        !getCaptainDutyAccess({
                          phone: driver.phone,
                          approvalStatus: driver.status,
                          isApproved: driver.isApproved,
                          subscriptionActive: driver.subscriptionActive,
                          subscriptionExpiresAt: driver.subscriptionExpiresAt,
                          rechargeExpiry: driver.rechargeExpiry,
                          rechargeStatus: driver.rechargeStatus,
                        }).canGoOnline && (
                          <button
                            type="button"
                            disabled={isQuotaExceeded}
                            onClick={() => void onVerifyDriverRecharge(driver.uid)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#f6c41c] hover:bg-[#eab308] disabled:opacity-50 text-[#0d2244] rounded-lg text-xs font-extrabold transition cursor-pointer whitespace-nowrap"
                          >
                            <IndianRupee className="w-3.5 h-3.5 shrink-0" />
                            <span>Verify ₹399</span>
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={() => openModal(driver, 'edit')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-amber-600/20 text-amber-300 border border-amber-500/40 rounded-lg text-xs font-bold hover:bg-amber-500 hover:text-black transition cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>{lang === 'te' ? 'ఎడిట్' : 'Edit'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openModal(driver, 'delete')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-600/20 text-red-300 border border-red-500/40 rounded-lg text-xs font-bold hover:bg-red-600 hover:text-white transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{lang === 'te' ? 'డిలీట్' : 'Delete'}</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Personal Documents & Status Modal */}
      {modalType === 'personal' && selectedDriver && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#2a1a10] border border-amber-700 rounded-2xl p-5 w-full max-w-md space-y-4 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-amber-400 flex items-center gap-2">
                <User className="w-4 h-4" />
                <span>
                  {lang === 'te' ? 'డ్రైవర్ వ్యక్తిగత వివరాలు' : 'Driver Personal Details'}
                </span>
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="p-1.5 rounded-lg text-amber-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-sm space-y-1.5 text-gray-200 bg-black/30 p-3 rounded-xl border border-amber-900/50">
              <p>
                <strong className="text-amber-300">{lang === 'te' ? 'పేరు:' : 'Name:'}</strong>{' '}
                {selectedDriver.name || '-'}
              </p>
              <p>
                <strong className="text-amber-300">{lang === 'te' ? 'ఫోన్:' : 'Phone:'}</strong>{' '}
                <a href={`tel:${selectedDriver.phone}`} className="underline text-amber-200">
                  {selectedDriver.phone || '-'}
                </a>
              </p>
              <p>
                <strong className="text-amber-300">
                  {lang === 'te' ? 'ఈమెయిల్:' : 'Email:'}
                </strong>{' '}
                {selectedDriver.email || '-'}
              </p>
              <p>
                <strong className="text-amber-300">
                  {lang === 'te' ? 'అడ్రస్:' : 'Address:'}
                </strong>{' '}
                {selectedDriver.houseAddress ||
                  (lang === 'te' ? 'నమోదు చేయలేదు' : 'Not provided')}
              </p>
              <p>
                <strong className="text-amber-300">
                  {lang === 'te' ? 'వాహనం నంబర్:' : 'Vehicle No:'}
                </strong>{' '}
                <span className="font-mono">{selectedDriver.bikeNumber || '-'}</span>
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
              {[
                {
                  label: lang === 'te' ? 'సెల్ఫీ ఫోటో' : 'Selfie',
                  url: selectedDriver.selfiePhotoDoc,
                  Icon: Camera,
                },
                {
                  label: lang === 'te' ? 'ఆధార్ కార్డు' : 'Aadhaar',
                  url: selectedDriver.aadhaarDoc,
                  Icon: IdCard,
                },
                {
                  label: lang === 'te' ? 'డ్రైవింగ్ లైసెన్స్' : 'License',
                  url: selectedDriver.licenseDoc,
                  Icon: Car,
                },
                {
                  label: lang === 'te' ? 'వెహికల్ ఇమేజ్' : 'Vehicle Image',
                  url: selectedDriver.vehiclePhotoDoc,
                  Icon: Truck,
                },
              ].map(({label, url, Icon}) => {
                const safe = isSafeDocumentUrl(url);
                return safe ? (
                  <button
                    key={label}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setPreviewImage({
                        url: url!,
                        title: `${selectedDriver.name || 'Driver'} — ${label}`,
                      });
                    }}
                    className="flex flex-col items-center gap-1 p-2.5 bg-black/40 rounded-xl border border-amber-800 hover:border-amber-400 transition text-amber-100 cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-amber-400" />
                    <span className="font-semibold leading-tight">{label}</span>
                    <ExternalLink className="w-3 h-3 text-amber-300/80" />
                  </button>
                ) : (
                  <div
                    key={label}
                    className="flex flex-col items-center gap-1 p-2.5 bg-black/25 rounded-xl border border-amber-900/40 text-gray-500"
                  >
                    <Icon className="w-4 h-4" />
                    <span className="font-semibold leading-tight">{label}</span>
                    <span className="text-[10px]">
                      {lang === 'te' ? 'అప్‌లోడ్ కాలేదు' : 'Missing'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-2 border-t border-amber-900 space-y-2">
              <label className="block text-xs font-semibold text-amber-300">
                {lang === 'te' ? 'డ్రైవర్ స్టేటస్ మార్చండి:' : 'Change Driver Status:'}
              </label>
              <select
                value={selectedDriver.status}
                disabled={saving || isQuotaExceeded}
                onChange={(e) =>
                  void handleStatusChange(
                    e.target.value as 'pending' | 'approved' | 'rejected'
                  )
                }
                className="w-full p-2.5 rounded-xl bg-[#1a1008] border border-amber-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                <option value="pending">Pending (పెండింగ్)</option>
                <option value="approved">Approved (అప్రూవ్డ్)</option>
                <option value="rejected">Rejected (రిజెక్టెడ్)</option>
              </select>
            </div>

            {onOpenFullVerifier && (
              <button
                type="button"
                onClick={() => {
                  const driver = selectedDriver;
                  closeModal();
                  onOpenFullVerifier(driver);
                }}
                className="w-full py-2 bg-[#1a1008] border border-amber-600/60 hover:border-amber-400 text-amber-200 font-semibold text-xs rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>
                  {lang === 'te'
                    ? 'పూర్తి 7-డాక్యుమెంట్ జూమ్ / రీ-అప్‌లోడ్ ఓపెన్ చేయండి'
                    : 'Open Full 7-Doc Zoom / Re-upload Verifier'}
                </span>
              </button>
            )}

            {formError && (
              <p className="text-xs text-red-300 bg-red-950/60 border border-red-700/60 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <button
              type="button"
              onClick={closeModal}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl cursor-pointer"
            >
              {lang === 'te' ? 'మూసివేయండి' : 'Close'}
            </button>
          </div>
        </div>
      )}

      {/* Vehicle Documents Approval Modal */}
      {modalType === 'vehicle' && selectedDriver && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#2a1a10] border border-emerald-700 rounded-2xl p-5 w-full max-w-md space-y-3 text-white shadow-2xl">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-emerald-400 flex items-center gap-2">
                <FileCheck2 className="w-4 h-4" />
                <span>
                  {lang === 'te'
                    ? 'వెహికల్ డాక్యుమెంట్స్ అప్రూవల్'
                    : 'Vehicle Documents Approval'}
                </span>
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="p-1.5 rounded-lg text-emerald-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {VEHICLE_DOC_ITEMS.map((item) => {
                const status: VehicleDocApprovalStatus =
                  selectedDriver.vehicleDocsStatus?.[item.key] || 'Pending';
                const docUrl = getVehicleDocUrl(selectedDriver, item.key);
                const hasUrl = isSafeDocumentUrl(docUrl);

                return (
                  <div
                    key={item.key}
                    className="flex items-center justify-between gap-2 p-2.5 bg-black/40 rounded-xl border border-amber-900/50"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-sm flex items-center gap-1.5 flex-wrap">
                        <span>{lang === 'te' ? item.labelTe : item.labelEn}</span>
                        {hasUrl && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPreviewImage({
                                url: docUrl!,
                                title: `${selectedDriver.name || 'Driver'} — ${lang === 'te' ? item.labelTe : item.labelEn}`,
                              });
                            }}
                            className="inline-flex items-center gap-0.5 text-[11px] text-amber-300 underline cursor-pointer"
                          >
                            <span>{lang === 'te' ? 'చూడండి' : 'View'}</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <div
                        className={`text-xs font-semibold ${
                          status === 'Approved'
                            ? 'text-emerald-400'
                            : status === 'Rejected'
                              ? 'text-red-400'
                              : 'text-amber-400'
                        }`}
                      >
                        {status}
                      </div>
                    </div>

                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={saving || isQuotaExceeded}
                        onClick={() => void handleDocApproval(item.key, 'Approved')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 text-white text-xs font-bold rounded-lg hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Approve</span>
                      </button>
                      <button
                        type="button"
                        disabled={saving || isQuotaExceeded}
                        onClick={() => void handleDocApproval(item.key, 'Rejected')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-600 text-white text-xs font-bold rounded-lg hover:bg-red-500 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Reject</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {onOpenFullVerifier && (
              <button
                type="button"
                onClick={() => {
                  const driver = selectedDriver;
                  closeModal();
                  onOpenFullVerifier(driver);
                }}
                className="w-full py-2 bg-[#1a1008] border border-emerald-600/60 hover:border-emerald-400 text-emerald-200 font-semibold text-xs rounded-xl inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>
                  {lang === 'te'
                    ? 'డాక్యుమెంట్ జూమ్ / రీ-అప్‌లోడ్ ఓపెన్ చేయండి'
                    : 'Open Document Zoom / Re-upload'}
                </span>
              </button>
            )}

            {formError && (
              <p className="text-xs text-red-300 bg-red-950/60 border border-red-700/60 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <button
              type="button"
              onClick={closeModal}
              className="w-full py-2.5 mt-1 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded-xl cursor-pointer"
            >
              {lang === 'te' ? 'పూర్తి అయ్యింది' : 'Done'}
            </button>
          </div>
        </div>
      )}

      {/* Edit Driver Modal */}
      {modalType === 'edit' && selectedDriver && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => void handleSaveEdit(e)}
            className="bg-[#2a1a10] border border-amber-600 rounded-2xl p-5 w-full max-w-md space-y-3 text-white shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-amber-400 flex items-center gap-2">
                <Edit3 className="w-4 h-4" />
                <span>
                  {lang === 'te' ? 'డ్రైవర్ వివరాలు ఎడిట్ చేయండి' : 'Edit Driver Details'}
                </span>
              </h3>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="p-1.5 rounded-lg text-amber-200 hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                  {lang === 'te' ? 'డ్రైవర్ నేమ్ *' : 'Driver Name *'}
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({...editForm, name: e.target.value})}
                  className="w-full p-2.5 rounded-xl bg-[#1a1008] border border-amber-800 text-white text-sm"
                  maxLength={100}
                  required
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                    {lang === 'te' ? 'ఫోన్ నెంబర్ *' : 'Phone Number *'}
                  </label>
                  <input
                    type="tel"
                    value={editForm.phone}
                    onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                    className="w-full p-2.5 rounded-xl bg-[#1a1008] border border-amber-800 text-white text-sm"
                    maxLength={15}
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                    {lang === 'te' ? 'వాహన నంబర్ *' : 'Vehicle No *'}
                  </label>
                  <input
                    type="text"
                    value={editForm.bikeNumber}
                    onChange={(e) => setEditForm({...editForm, bikeNumber: e.target.value})}
                    className="w-full p-2.5 rounded-xl bg-[#1a1008] border border-amber-800 text-white text-sm uppercase"
                    maxLength={30}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                  {lang === 'te' ? 'ఈమెయిల్ ఐడి' : 'Email ID'}
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                  className="w-full p-2.5 rounded-xl bg-[#1a1008] border border-amber-800 text-white text-sm"
                  maxLength={160}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                    {lang === 'te' ? 'వెహికల్ నేమ్ / మోడల్' : 'Vehicle Name / Model'}
                  </label>
                  <input
                    type="text"
                    value={editForm.vehicleModelLabel}
                    onChange={(e) =>
                      setEditForm({...editForm, vehicleModelLabel: e.target.value})
                    }
                    className="w-full p-2.5 rounded-xl bg-[#1a1008] border border-amber-800 text-white text-sm"
                    maxLength={100}
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                    {lang === 'te' ? 'జోన్ / ఏరియా *' : 'Zone / Area *'}
                  </label>
                  <input
                    type="text"
                    value={editForm.area}
                    onChange={(e) => setEditForm({...editForm, area: e.target.value})}
                    className="w-full p-2.5 rounded-xl bg-[#1a1008] border border-amber-800 text-white text-sm"
                    maxLength={120}
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-amber-200 mb-1">
                  {lang === 'te' ? 'ఇంటి అడ్రస్' : 'Address'}
                </label>
                <input
                  type="text"
                  value={editForm.houseAddress}
                  onChange={(e) => setEditForm({...editForm, houseAddress: e.target.value})}
                  className="w-full p-2.5 rounded-xl bg-[#1a1008] border border-amber-800 text-white text-sm"
                  maxLength={400}
                />
              </div>
            </div>

            {formError && (
              <p className="text-xs text-red-300 bg-red-950/60 border border-red-700/60 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="flex-1 py-2.5 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-xl inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{lang === 'te' ? 'సేవ్ చేయండి' : 'Save Changes'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={closeModal}
                className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-xl cursor-pointer"
              >
                {lang === 'te' ? 'రద్దు' : 'Cancel'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* In-App Delete Confirmation Modal */}
      {modalType === 'delete' && selectedDriver && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-[#2a1a10] border border-red-600 rounded-2xl p-5 w-full max-w-sm space-y-4 text-white shadow-2xl">
            <h3 className="text-base font-bold text-red-400 flex items-center gap-2">
              <Trash2 className="w-4 h-4" />
              <span>{lang === 'te' ? 'డ్రైవర్ డిలీట్ నిర్ధారణ' : 'Confirm Driver Deletion'}</span>
            </h3>
            <p className="text-sm text-gray-200">
              {lang === 'te'
                ? `${selectedDriver.name || selectedDriver.partnerId} (${selectedDriver.phone}) డ్రైవర్‌ను ఖచ్చితంగా డిలీట్ చేయాలనుకుంటున్నారా?`
                : `Are you sure you want to permanently delete driver ${selectedDriver.name || selectedDriver.partnerId} (${selectedDriver.phone})?`}
            </p>
            {formError && (
              <p className="text-xs text-red-300 bg-red-950/60 border border-red-700/60 rounded-lg px-3 py-2">
                {formError}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmDelete()}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl inline-flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{lang === 'te' ? 'అవును, డిలీట్' : 'Yes, Delete'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={closeModal}
                className="flex-1 py-2.5 bg-gray-700 hover:bg-gray-600 text-white font-semibold rounded-xl cursor-pointer"
              >
                {lang === 'te' ? 'రద్దు' : 'Cancel'}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminImagePreviewModal
        imageUrl={previewImage?.url ?? null}
        title={previewImage?.title ?? 'Document Verification'}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}
