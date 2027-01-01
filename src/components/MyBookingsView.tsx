import {useState} from 'react';
import {
  Bike,
  CheckCircle2,
  ClipboardList,
  Clock,
  KeyRound,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  RefreshCw,
  RotateCcw,
  Star,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {SERVICES, TIME_SLOTS} from '../constants';
import {formatCacheTime} from '../utils/firestoreCache';
import {translations} from '../i18n';
import {
  getCustomerTripStartBanner,
  useOrderLiveSync,
} from '../hooks/useOrderLiveSync';
import type {Booking, BookingStatus, Lang, ServiceItem} from '../types';
import {buildTechnicianBookingWhatsAppUrl} from '../utils/technicianServices';
import {isTestBookingRecord} from '../utils/testBookings';
import {BrandLogo} from './BrandLogo';
import {DefaultTrolleyVehicleCard} from './DefaultTrolleyBadge';
import {DriverRadarPulse} from './DriverRadarPulse';
import {DriverSelfieAvatar} from './DriverSelfieAvatar';
import {RideCancelPanel} from './RideCancelPanel';
import {ServiceIcon} from './ServiceIcon';

interface MyBookingsViewProps {
  lang: Lang;
  bookings: Booking[];
  lastConfirmedBooking: Booking | null;
  onDismissConfirmedBanner?: () => void;
  onCancelBooking: (
    bookingId: number,
    docId?: string,
    cancelMeta?: {cancelledBy?: 'customer' | 'rider' | 'admin'; cancellationReason?: string}
  ) => void;
  onRateBooking: (booking: Booking) => void;
  onTrackBooking?: (booking: Booking) => void;
  onRebook: (service: ServiceItem) => void;
  onExploreServices: () => void;
  onClearTestBookings?: () => Promise<void> | void;
  isClearingTestBookings?: boolean;
  onRefresh?: () => Promise<void> | void;
  isRefreshing?: boolean;
  lastUpdatedMs?: number | null;
}

export function MyBookingsView({
  lang,
  bookings,
  lastConfirmedBooking,
  onDismissConfirmedBanner,
  onCancelBooking,
  onRateBooking,
  onTrackBooking,
  onRebook,
  onExploreServices,
  onClearTestBookings,
  isClearingTestBookings = false,
  onRefresh,
  isRefreshing = false,
  lastUpdatedMs = null,
}: MyBookingsViewProps) {
  const t = translations[lang];
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'accepted' | 'completed'>('all');
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [cancellingBooking, setCancellingBooking] = useState<Booking | null>(null);

  const safeBookings = (Array.isArray(bookings) ? bookings : []).filter(
    (b): b is Booking => Boolean(b && typeof b === 'object' && (b.id !== undefined || b.docId || b.bookingId))
  );
  const rawLastConfirmed =
    lastConfirmedBooking && typeof lastConfirmedBooking === 'object' ? lastConfirmedBooking : null;
  const confirmedLiveDocId = rawLastConfirmed
    ? rawLastConfirmed.docId || rawLastConfirmed.bookingId || null
    : null;
  const {order: liveConfirmedOrder} = useOrderLiveSync(confirmedLiveDocId);
  const safeLastConfirmed: Booking | null = rawLastConfirmed
    ? liveConfirmedOrder
      ? {
          ...rawLastConfirmed,
          status: liveConfirmedOrder.status as BookingStatus,
          pickupOtp:
            liveConfirmedOrder.pickupOtp ?? liveConfirmedOrder.otp ?? rawLastConfirmed.pickupOtp,
          acceptedByName: liveConfirmedOrder.captainName ?? rawLastConfirmed.acceptedByName,
          acceptedByPhone: liveConfirmedOrder.captainPhone ?? rawLastConfirmed.acceptedByPhone,
          acceptedByPartnerId:
            liveConfirmedOrder.captainPartnerId ?? rawLastConfirmed.acceptedByPartnerId,
          acceptedByBikeNumber:
            liveConfirmedOrder.vehicleNumber ?? rawLastConfirmed.acceptedByBikeNumber,
          cancelledBy:
            (liveConfirmedOrder.cancelledBy as Booking['cancelledBy']) ??
            rawLastConfirmed.cancelledBy,
          cancellationReason:
            liveConfirmedOrder.cancellationReason ?? rawLastConfirmed.cancellationReason,
        }
      : rawLastConfirmed
    : null;
  const testBookingsCount = (() => {
    const keys = new Set<string>();
    for (const b of safeBookings) {
      if (isTestBookingRecord(b)) {
        keys.add(b.docId || b.bookingId || String(b.orderNumber ?? b.id ?? keys.size));
      }
    }
    if (safeLastConfirmed && isTestBookingRecord(safeLastConfirmed)) {
      keys.add(
        safeLastConfirmed.docId ||
          safeLastConfirmed.bookingId ||
          String(safeLastConfirmed.orderNumber ?? safeLastConfirmed.id ?? 'last')
      );
    }
    return keys.size;
  })();

  const isPendingLike = (s: BookingStatus) =>
    s === 'pending' || s === 'available' || s === 'searching_rider';
  const isAcceptedLike = (s: BookingStatus) =>
    s === 'accepted' || s === 'picked_up' || s === 'out_for_delivery';
  const isCompletedLike = (s: BookingStatus) => s === 'delivered' || s === 'completed';

  const pendingCount = safeBookings.filter((b) => isPendingLike(b.status)).length;
  const acceptedCount = safeBookings.filter((b) => isAcceptedLike(b.status)).length;
  const completedCount = safeBookings.filter((b) => isCompletedLike(b.status)).length;
  const filteredBookings = safeBookings.filter((b) => {
    if (filterStatus === 'all') return true;
    if (filterStatus === 'pending') return isPendingLike(b.status);
    if (filterStatus === 'accepted') return isAcceptedLike(b.status);
    if (filterStatus === 'completed') return isCompletedLike(b.status);
    return b.status === filterStatus;
  });

  const renderStatus = (status: BookingStatus) => {
    switch (status) {
      case 'available':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.statusAvailable}</span>
          </span>
        );
      case 'pending':
      case 'searching_rider':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
            <Clock className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.statusPending}</span>
          </span>
        );
      case 'accepted':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.statusAccepted}</span>
          </span>
        );
      case 'picked_up':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
            <Bike className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.statusPickedUp}</span>
          </span>
        );
      case 'out_for_delivery':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-orange-700">
            <Bike className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.statusOutForDelivery}</span>
          </span>
        );
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.statusDelivered}</span>
          </span>
        );
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.statusCompleted}</span>
          </span>
        );
      case 'cancelled':
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <XCircle className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} />
            <span>{t.statusCancelled}</span>
          </span>
        );
    }
  };

  const formatSlot = (slotId: string) => {
    const slot = TIME_SLOTS.find((s) => s?.id === slotId);
    return slot ? (lang === 'te' ? slot.te : slot.en) : slotId;
  };

  return (
    <div className="space-y-6 sm:space-y-7 w-full max-w-full min-w-0 overflow-x-clip box-border pb-24">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <BrandLogo className="w-11 h-11 sm:w-12 sm:h-12 ring-2 ring-[#FACC15]/60 shadow-sm" />
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {t.bookingsHistory}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5">{t.bookingsSub}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto max-w-full">
          <div className="inline-flex items-center gap-1 p-1.5 bg-white/10 border border-white/15 rounded-2xl shadow-xs overflow-x-auto max-w-full">
            {(
              [
                {id: 'all', label: t.statusAll},
                {id: 'pending', label: t.statusPending},
                {id: 'accepted', label: t.statusAccepted},
                {id: 'completed', label: t.statusCompleted},
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`min-h-[38px] px-3.5 py-1.5 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer tap-spring ${
                  filterStatus === tab.id
                    ? 'bg-[#FACC15] text-slate-950 shadow-xs'
                    : 'text-slate-200 hover:text-white hover:bg-white/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {onRefresh && (
            <button
              type="button"
              disabled={isRefreshing}
              onClick={() => void onRefresh()}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-[#FACC15]/45 bg-[#231107] hover:bg-[#3A1D0D] disabled:opacity-60 text-[#FACC15] text-xs font-extrabold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
              title={formatCacheTime(lastUpdatedMs, lang) || undefined}
            >
              <RefreshCw className={`w-3.5 h-3.5 shrink-0 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span>
                {isRefreshing
                  ? lang === 'te'
                    ? 'రీఫ్రెష్ అవుతోంది...'
                    : 'Refreshing...'
                  : lang === 'te'
                    ? 'రీఫ్రెష్'
                    : 'Refresh'}
              </span>
            </button>
          )}

          {onClearTestBookings && (
            <button
              type="button"
              disabled={isClearingTestBookings}
              onClick={() => {
                if (testBookingsCount === 0) {
                  void onClearTestBookings();
                  return;
                }
                setConfirmClearOpen(true);
              }}
              className="min-h-[40px] px-3.5 py-2 rounded-2xl border border-rose-400/40 bg-rose-500/20 hover:bg-rose-500/30 disabled:opacity-60 text-rose-200 text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'te'
                  ? 'టెస్ట్ బుకింగ్స్ అన్నీ క్లియర్'
                  : 'Clear All Test Bookings'}
                {testBookingsCount > 0 ? ` (${testBookingsCount})` : ''}
              </span>
            </button>
          )}
        </div>
      </div>

      {safeBookings.length > 0 && (
        <div className="grid grid-cols-3 gap-3 sm:gap-4">
          <div className="dashboard-stat-card p-3.5 sm:p-4">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              {t.statusPending}
            </p>
            <p className="font-mono text-xl sm:text-2xl font-extrabold tabular-nums text-amber-600 mt-0.5">
              {pendingCount}
            </p>
          </div>
          <div className="dashboard-stat-card p-3.5 sm:p-4">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              {t.statusAccepted}
            </p>
            <p className="font-mono text-xl sm:text-2xl font-extrabold tabular-nums text-[#2563EB] mt-0.5">
              {acceptedCount}
            </p>
          </div>
          <div className="dashboard-stat-card p-3.5 sm:p-4">
            <p className="text-[11px] sm:text-xs font-medium text-slate-500 truncate">
              {t.statusCompleted}
            </p>
            <p className="font-mono text-xl sm:text-2xl font-extrabold tabular-nums text-emerald-700 mt-0.5">
              {completedCount}
            </p>
          </div>
        </div>
      )}

      {safeLastConfirmed && (
        <div
          role="status"
          className="w-full max-w-full min-w-0 overflow-x-clip box-border p-4 sm:p-6 rounded-3xl bg-emerald-50/95 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
        >
          <div className="flex items-start gap-3 min-w-0 w-full flex-1">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-[#059669] text-white flex items-center justify-center shrink-0 shadow-xs">
              <CheckCircle2 className="w-6 h-6" strokeWidth={2.3} />
            </div>
            <div className="min-w-0 space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-emerald-800">
                  {lang === 'te' ? 'ఆర్డర్ కన్ఫర్మ్ అయింది' : 'Order Confirmed'}
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/90 border border-emerald-200 text-[11px] font-bold">
                  {renderStatus(safeLastConfirmed.status)}
                </span>
              </div>
              <p className="text-sm sm:text-base font-extrabold text-emerald-950 font-mono tabular-nums break-words">
                <span className="break-all">#SSP-{safeLastConfirmed?.id ?? safeLastConfirmed?.orderNumber ?? '0000'}</span> ·{' '}
                <span className="font-sans">
                  {lang === 'te' ? safeLastConfirmed.serviceTe : safeLastConfirmed.serviceEn}
                </span>{' '}
                (₹{safeLastConfirmed.estimatedAmount})
              </p>
              <p className="text-xs text-emerald-900/90 leading-relaxed break-words">
                {safeLastConfirmed.address}
              </p>
              <p className="text-xs font-medium text-emerald-800 leading-relaxed break-words">
                {isAcceptedLike(safeLastConfirmed.status) || isCompletedLike(safeLastConfirmed.status)
                  ? lang === 'te'
                    ? safeLastConfirmed.type === 'courier'
                      ? 'మీ ఆర్డర్‌కు డెలివరీ పార్ట్‌నర్ అసైన్ అయ్యారు.'
                      : 'మీ సర్వీస్‌కు టెక్నీషియన్ అసైన్ అయ్యారు.'
                    : safeLastConfirmed.type === 'courier'
                      ? 'Delivery partner assigned to your order.'
                      : 'Technician assigned to your booking.'
                  : t.bookingDispatchedNote}
              </p>

              {safeLastConfirmed.type === 'service' && (
                <div className="pt-1.5">
                  <a
                    href={buildTechnicianBookingWhatsAppUrl({
                      orderId: safeLastConfirmed.id ?? safeLastConfirmed.orderNumber,
                      serviceTe: safeLastConfirmed.serviceTe,
                      serviceEn: safeLastConfirmed.serviceEn,
                      customerName: safeLastConfirmed.customerName || safeLastConfirmed.customer,
                      phone: safeLastConfirmed.customerPhone || safeLastConfirmed.phone,
                      address: safeLastConfirmed.address,
                      timeSlotLabel: formatSlot(safeLastConfirmed.timeSlot),
                      estimatedAmount: safeLastConfirmed.estimatedAmount,
                      notes: safeLastConfirmed.notes,
                    })}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-2xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-colors tap-spring"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'te'
                        ? 'WhatsApp (9491954341) కు మెసేజ్ పంపండి'
                        : 'Send to WhatsApp (9491954341)'}
                    </span>
                  </a>
                </div>
              )}

              {(() => {
                const tripStartBanner = getCustomerTripStartBanner(
                  liveConfirmedOrder ?? safeLastConfirmed
                );
                if (!tripStartBanner) return null;
                return (
                  <div
                    role="status"
                    className="rounded-xl border border-emerald-400 bg-emerald-50 px-3.5 py-2.5 flex items-center gap-2.5 text-emerald-900 shadow-xs"
                  >
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-sm font-extrabold leading-tight">
                        {tripStartBanner}
                      </p>
                      {lang === 'te' && (
                        <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                          మీ ట్రిప్ ప్రారంభమైంది — డ్రైవర్ మార్గంలో ఉన్నారు.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

              {safeLastConfirmed.status !== 'cancelled' && (
                <div className="pt-1">
                  <DriverRadarPulse
                    compact
                    lang={lang}
                    status={safeLastConfirmed.status}
                    vehicleKind={
                      safeLastConfirmed.vehicleCategory === 'big_truck'
                        ? 'big_truck'
                        : safeLastConfirmed.vehicleCategory === 'auto_trolley' ||
                            safeLastConfirmed.serviceId === 'auto_delivery'
                          ? safeLastConfirmed.loadSize === 'full'
                            ? 'big_truck'
                            : 'auto_trolley'
                          : safeLastConfirmed.serviceId === 'spot_bike_ride'
                            ? 'bike'
                            : 'parcel'
                    }
                    acceptedByName={safeLastConfirmed.acceptedByName}
                    acceptedByPartnerId={safeLastConfirmed.acceptedByPartnerId}
                    acceptedByPhone={safeLastConfirmed.acceptedByPhone}
                    acceptedByBikeNumber={safeLastConfirmed.acceptedByBikeNumber}
                  />
                </div>
              )}

              {(safeLastConfirmed.acceptedByPartnerId ||
                safeLastConfirmed.acceptedByName ||
                safeLastConfirmed.acceptedByPhone ||
                isAcceptedLike(safeLastConfirmed.status) ||
                isCompletedLike(safeLastConfirmed.status)) && (
                <div className="mt-2 p-3 rounded-2xl bg-white/90 border border-blue-200 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950">
                  <div className="flex items-center gap-2 min-w-0">
                    <Bike className="w-4 h-4 text-[#1D6FB8] shrink-0" />
                    <span className="font-semibold truncate">
                      {safeLastConfirmed.type === 'courier'
                        ? t.partnerAssignedLabel
                        : lang === 'te'
                          ? 'టెక్నీషియన్'
                          : 'Technician'}
                      :{' '}
                      {safeLastConfirmed.acceptedByName ||
                        (safeLastConfirmed.type === 'courier'
                          ? 'MitroSpot Rider'
                          : 'MitroSpot Technician')}
                      {safeLastConfirmed.acceptedByPartnerId ||
                      (safeLastConfirmed.acceptedByBikeNumber &&
                        safeLastConfirmed.acceptedByBikeNumber.toUpperCase() !== 'N/A' &&
                        safeLastConfirmed.acceptedByBikeNumber.toUpperCase() !== 'NA') ? (
                        <>
                          {' '}(
                          {safeLastConfirmed.acceptedByPartnerId && (
                            <span className="font-mono">
                              {safeLastConfirmed.acceptedByPartnerId}
                            </span>
                          )}
                          {safeLastConfirmed.acceptedByBikeNumber &&
                          safeLastConfirmed.acceptedByBikeNumber.toUpperCase() !== 'N/A' &&
                          safeLastConfirmed.acceptedByBikeNumber.toUpperCase() !== 'NA'
                            ? `${safeLastConfirmed.acceptedByPartnerId ? ' · ' : ''}${safeLastConfirmed.acceptedByBikeNumber}`
                            : ''}
                          )
                        </>
                      ) : null}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {safeLastConfirmed.acceptedByPhone && (
                      <a
                        href={`tel:${safeLastConfirmed.acceptedByPhone}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-mono font-bold tabular-nums shrink-0 transition-colors"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{safeLastConfirmed.acceptedByPhone}</span>
                      </a>
                    )}
                    {safeLastConfirmed.type === 'courier' &&
                      isAcceptedLike(safeLastConfirmed.status) &&
                      onTrackBooking && (
                        <button
                          type="button"
                          onClick={() => onTrackBooking(safeLastConfirmed)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#059669] hover:bg-emerald-700 text-white font-bold shrink-0 cursor-pointer tap-spring"
                        >
                          <Navigation className="w-3 h-3" />
                          <span>{t.trackingLiveTrackBtn}</span>
                        </button>
                      )}
                  </div>
                </div>
              )}

              {safeLastConfirmed.pickupOtp &&
                !isCompletedLike(safeLastConfirmed.status) &&
                safeLastConfirmed.status !== 'cancelled' &&
                safeLastConfirmed.status !== 'picked_up' &&
                safeLastConfirmed.status !== 'out_for_delivery' && (
                  <div className="mt-2 w-full max-w-full min-w-0 inline-flex items-start sm:items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100/90 border border-amber-300 text-xs font-extrabold text-amber-950 break-words">
                    <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5 sm:mt-0" />
                    <span className="min-w-0 break-words">
                      {lang === 'te' ? 'కస్టమర్ OTP' : 'Customer OTP'}:{' '}
                      <span className="font-mono tracking-widest">
                        {safeLastConfirmed.pickupOtp}
                      </span>{' '}
                      <span className="font-semibold text-amber-900">
                        ({lang === 'te'
                          ? 'డెలివరీ అబ్బాయి ఐటెం రిసీవ్ చేసుకున్నప్పుడు చెప్పండి'
                          : 'Share when rider receives item'})
                      </span>
                    </span>
                  </div>
                )}
            </div>
          </div>
          {onDismissConfirmedBanner && (
            <button
              type="button"
              onClick={onDismissConfirmedBanner}
              aria-label={t.cancelBtn}
              className="w-full sm:w-auto min-h-[44px] px-4 py-2 rounded-2xl border border-emerald-300 bg-white text-emerald-900 hover:bg-emerald-100 text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 tap-spring cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>{lang === 'te' ? 'సరే' : 'Done'}</span>
            </button>
          )}
        </div>
      )}

      {filteredBookings.length === 0 ? (
        <div className="bento-card p-10 sm:p-14 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mb-4">
            <ClipboardList className="w-7 h-7" />
          </div>
          <h2 className="text-base font-bold text-slate-900">{t.noBookingsTitle}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {t.noBookingsDesc}
          </p>
          <button
            type="button"
            onClick={onExploreServices}
            className="mt-5 min-h-[46px] px-6 py-2.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold transition-colors shadow-[0_10px_22px_-8px_rgba(37,99,235,0.45)] cursor-pointer tap-spring"
          >
            {t.exploreServices}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredBookings.map((booking) => {
            if (!booking || typeof booking !== 'object') return null;
            const isCourier = booking.type === 'courier';
            const serviceObj = SERVICES.find((s) => s?.id === booking.serviceId);
            const displayOrderId = booking?.id ?? booking?.orderNumber ?? booking?.docId ?? '0000';
            const itemKey = booking?.docId || booking?.bookingId || String(displayOrderId);
            return (
              <article
                key={itemKey}
                className="bento-card bento-card-interactive p-5 sm:p-6 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                          isCourier
                            ? 'bg-blue-50 text-[#2563EB] border border-blue-200/80'
                            : 'bg-orange-50 text-[#EA580C] border border-orange-200/80'
                        }`}
                      >
                        <ServiceIcon serviceId={booking.serviceId} className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                          {lang === 'te' ? booking.serviceTe : booking.serviceEn}
                        </h2>
                        <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                          #SSP-{displayOrderId} · {booking.createdAtLabel}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0">{renderStatus(booking.status)}</div>
                  </div>

                  <div className="mt-4 space-y-2 text-xs text-slate-600">
                    <div className="flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      <span className="leading-relaxed text-slate-700">{booking.address}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4 text-slate-400 shrink-0" />
                      <span className="font-mono tabular-nums">
                        {t.phoneLabel}: {booking.phone}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>
                        {t.timeSlotLabel}: {formatSlot(booking.timeSlot)}
                      </span>
                    </div>
                    {booking.notes && (
                      <p className="text-xs text-slate-500 pt-1 italic">&ldquo;{booking.notes}&rdquo;</p>
                    )}

                    {(booking.acceptedByPartnerId || booking.acceptedByName || booking.acceptedByPhone || isAcceptedLike(booking.status) || isCompletedLike(booking.status)) && (
                      <div className="mt-2 p-3 rounded-2xl bg-blue-50/80 border border-blue-200/80 space-y-2 text-xs text-blue-950">
                        {(booking.acceptedByPartnerId || booking.acceptedByName || booking.acceptedByPhone) && (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <DriverSelfieAvatar
                                src={booking.acceptedBySelfieUrl}
                                name={booking.acceptedByName}
                                alt={booking.acceptedByName || 'Driver'}
                                className="w-9 h-9 rounded-full object-cover border-2 border-[#1D6FB8]/50 bg-white shrink-0"
                                fallbackClassName="w-9 h-9 rounded-full border border-[#1D6FB8]/40 bg-blue-100 text-[#1D6FB8] font-extrabold text-xs flex items-center justify-center shrink-0"
                                fallbackIcon={<Bike className="w-4 h-4 text-[#1D6FB8]" />}
                              />
                              <span className="truncate font-semibold">
                                {isCourier
                                  ? t.partnerAssignedLabel
                                  : lang === 'te'
                                    ? 'టెక్నీషియన్'
                                    : 'Technician'}
                                : {booking.acceptedByName || (isCourier ? 'MitroSpot Rider' : 'MitroSpot Technician')}
                                {booking.acceptedByPartnerId ||
                                (booking.acceptedByBikeNumber &&
                                  booking.acceptedByBikeNumber.toUpperCase() !== 'N/A' &&
                                  booking.acceptedByBikeNumber.toUpperCase() !== 'NA') ? (
                                  <>
                                    {' '}(
                                    {booking.acceptedByPartnerId && (
                                      <span className="font-mono">{booking.acceptedByPartnerId}</span>
                                    )}
                                    {booking.acceptedByBikeNumber &&
                                    booking.acceptedByBikeNumber.toUpperCase() !== 'N/A' &&
                                    booking.acceptedByBikeNumber.toUpperCase() !== 'NA'
                                      ? `${booking.acceptedByPartnerId ? ' · ' : ''}${booking.acceptedByBikeNumber}`
                                      : ''}
                                    )
                                  </>
                                ) : null}
                              </span>
                            </div>
                            {booking.acceptedByPhone && (
                              <a
                                href={`tel:${booking.acceptedByPhone}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-mono font-bold tabular-nums shrink-0 transition-colors"
                              >
                                <Phone className="w-3 h-3" />
                                <span>{booking.acceptedByPhone}</span>
                              </a>
                            )}
                          </div>
                        )}
                        <DefaultTrolleyVehicleCard
                          compact
                          vehicleLabel={
                            booking.acceptedByVehicleLabel ||
                            (booking.vehicleCategory === 'big_truck' || booking.loadSize === 'full'
                              ? `Truck${booking.truckSize ? ` · ${booking.truckSize}` : ''}`
                              : booking.vehicleCategory === 'auto_trolley'
                                ? 'Auto Trolley / Goods Auto'
                                : booking.serviceEn || 'Auto Trolley / Goods Auto')
                          }
                          className="w-full"
                        />

                        {isCourier ? (
                          (isAcceptedLike(booking.status) || isCompletedLike(booking.status)) && (
                            <div className="grid grid-cols-4 gap-1 pt-1 text-[10px] font-bold text-center">
                              {(
                                [
                                  {
                                    key: 'accepted',
                                    label: lang === 'te' ? 'యాక్సెప్ట్' : 'Accepted',
                                    active: true,
                                  },
                                  {
                                    key: 'picked_up',
                                    label: lang === 'te' ? 'పికప్' : 'Picked Up',
                                    active:
                                      booking.status === 'picked_up' ||
                                      booking.status === 'out_for_delivery' ||
                                      isCompletedLike(booking.status),
                                  },
                                  {
                                    key: 'out_for_delivery',
                                    label: lang === 'te' ? 'బయలుదేరారు' : 'Out for Del.',
                                    active:
                                      booking.status === 'out_for_delivery' ||
                                      isCompletedLike(booking.status),
                                  },
                                  {
                                    key: 'delivered',
                                    label: lang === 'te' ? 'డెలివరీ' : 'Delivered',
                                    active: isCompletedLike(booking.status),
                                  },
                                ] as const
                              ).map((step) => (
                                <div
                                  key={step.key}
                                  className={`px-1 py-1 rounded-lg border ${
                                    step.active
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white/80 text-slate-500 border-slate-200'
                                  }`}
                                >
                                  {step.label}
                                </div>
                              ))}
                            </div>
                          )
                        ) : (
                          (isAcceptedLike(booking.status) || isCompletedLike(booking.status)) && (
                            <div className="grid grid-cols-3 gap-1 pt-1 text-[10px] font-bold text-center">
                              {(
                                [
                                  {
                                    key: 'booked',
                                    label: lang === 'te' ? 'బుక్ అయింది' : 'Booked',
                                    active: true,
                                  },
                                  {
                                    key: 'accepted',
                                    label: lang === 'te' ? 'యాక్సెప్ట్ అయింది' : 'Accepted',
                                    active: true,
                                  },
                                  {
                                    key: 'completed',
                                    label: lang === 'te' ? 'పూర్తయింది' : 'Completed',
                                    active: isCompletedLike(booking.status),
                                  },
                                ] as const
                              ).map((step) => (
                                <div
                                  key={step.key}
                                  className={`px-1 py-1 rounded-lg border ${
                                    step.active
                                      ? 'bg-emerald-600 text-white border-emerald-600'
                                      : 'bg-white/80 text-slate-500 border-slate-200'
                                  }`}
                                >
                                  {step.label}
                                </div>
                              ))}
                            </div>
                          )
                        )}

                        {booking.pickupOtp &&
                          !isCompletedLike(booking.status) &&
                          booking.status !== 'cancelled' &&
                          booking.status !== 'picked_up' &&
                          booking.status !== 'out_for_delivery' && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-2.5 py-1.5 rounded-lg w-fit">
                              <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                              <span>
                                {lang === 'te' ? 'కస్టమర్ OTP' : t.trackingPickupOtpLabel}:{' '}
                                <span className="font-mono tabular-nums tracking-wider text-amber-950">
                                  {booking.pickupOtp}
                                </span>
                                <span className="font-medium text-amber-800 ml-1">
                                  (
                                  {lang === 'te'
                                    ? 'డెలివరీ అబ్బాయి ఐటెం రిసీవ్ చేసుకున్నప్పుడు ఈ OTP చెప్పండి'
                                    : 'Share with rider after item pickup'}
                                  )
                                </span>
                              </span>
                            </div>
                          )}
                      </div>
                    )}

                    {booking.pickupOtp &&
                      !isAcceptedLike(booking.status) &&
                      !isCompletedLike(booking.status) &&
                      booking.status !== 'cancelled' &&
                      !(
                        booking.acceptedByPartnerId ||
                        booking.acceptedByName ||
                        booking.acceptedByPhone
                      ) && (
                        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-amber-900 bg-amber-50 border border-amber-200 px-3 py-2 rounded-xl w-fit">
                          <KeyRound className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                          <span>
                            {lang === 'te' ? 'కస్టమర్ OTP' : t.trackingPickupOtpLabel}:{' '}
                            <span className="font-mono tabular-nums tracking-wider text-amber-950">
                              {booking.pickupOtp}
                            </span>
                            <span className="font-medium text-amber-800 ml-1">
                              (
                              {lang === 'te'
                                ? 'డెలివరీ అబ్బాయి ఐటెం రిసీవ్ చేసుకున్నప్పుడు ఈ OTP చెప్పండి'
                                : 'Share with rider after item pickup'}
                              )
                            </span>
                          </span>
                        </div>
                      )}

                    {booking.status === 'cancelled' &&
                      (booking.cancellationReason || booking.cancelledBy) && (
                        <div className="mt-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-0.5">
                          <p className="font-extrabold">
                            {lang === 'te' ? 'రద్దు చేసిన వారు' : 'Cancelled by'}:{' '}
                            {booking.cancelledBy === 'rider'
                              ? lang === 'te'
                                ? 'రైడర్ (Rider)'
                                : 'Rider'
                              : booking.cancelledBy === 'admin'
                                ? lang === 'te'
                                  ? 'అడ్మిన్ (Admin)'
                                  : 'Admin'
                                : lang === 'te'
                                  ? 'కస్టమర్ (Customer)'
                                  : 'Customer'}
                          </p>
                          {booking.cancellationReason && (
                            <p className="text-[11px] font-medium text-rose-700">
                              {lang === 'te' ? 'కారణం' : 'Reason'}: {booking.cancellationReason}
                            </p>
                          )}
                        </div>
                      )}

                    {booking.rating && (
                      <div className="mt-2 p-3 rounded-2xl bg-amber-50/80 border border-amber-200/80 space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                          <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500 shrink-0" />
                          <span>
                            {t.ratedBadgeLabel}: {booking.rating}/5
                          </span>
                        </div>
                        {booking.ratingTags && booking.ratingTags.length > 0 && (
                          <p className="text-[11px] text-amber-800">
                            {booking.ratingTags.join(' · ')}
                          </p>
                        )}
                        {booking.ratingComment && (
                          <p className="text-[11px] text-slate-700 italic">
                            &ldquo;{booking.ratingComment}&rdquo;
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <span className="block text-[11px] text-slate-500">
                      {isCourier ? t.courierFareTag : t.regFeeTag}
                    </span>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="font-mono text-base font-extrabold tabular-nums text-slate-900">
                        ₹{booking.estimatedAmount}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {isCourier &&
                      isAcceptedLike(booking.status) &&
                      (booking.acceptedByUid || booking.acceptedByPartnerId || booking.acceptedByName) &&
                      onTrackBooking && (
                        <button
                          type="button"
                          onClick={() => onTrackBooking(booking)}
                          className="min-h-[42px] px-3.5 py-1.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-[0_8px_18px_-6px_rgba(37,99,235,0.45)] transition-colors whitespace-nowrap cursor-pointer tap-spring"
                        >
                          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                            <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-lime-300" />
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-lime-300" />
                          </span>
                          <Navigation className="w-3.5 h-3.5" />
                          <span>{t.trackingLiveTrackBtn}</span>
                        </button>
                      )}
                    {(booking.status === 'completed' || booking.status === 'delivered') &&
                      !booking.rating &&
                      booking?.docId && (
                        <button
                          type="button"
                          onClick={() => onRateBooking(booking)}
                          className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer tap-spring"
                        >
                          <Star className="w-3.5 h-3.5 fill-white" />
                          <span>{t.rateServiceBtn}</span>
                        </button>
                      )}
                    {(isPendingLike(booking.status) || booking.status === 'accepted') && (
                      <button
                        type="button"
                        onClick={() => setCancellingBooking(booking)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-xs font-bold text-rose-700 transition-colors whitespace-nowrap cursor-pointer tap-spring"
                      >
                        {t.cancelBooking}
                      </button>
                    )}
                    {!isCourier && (
                      <a
                        href={buildTechnicianBookingWhatsAppUrl({
                          orderId: displayOrderId,
                          serviceTe: booking.serviceTe,
                          serviceEn: booking.serviceEn,
                          customerName: booking.customerName || booking.customer,
                          phone: booking.customerPhone || booking.phone,
                          address: booking.address,
                          timeSlotLabel: formatSlot(booking.timeSlot),
                          estimatedAmount: booking.estimatedAmount,
                          notes: booking.notes,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap tap-spring"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'te' ? 'WhatsApp 9491954341' : 'WhatsApp 9491954341'}</span>
                      </a>
                    )}
                    {serviceObj && (
                      <button
                        type="button"
                        onClick={() => onRebook(serviceObj)}
                        className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 text-xs font-bold text-slate-800 hover:text-[#2563EB] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer tap-spring"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.rebookService}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {confirmClearOpen && onClearTestBookings && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-test-orders-title"
          onClick={(e) => {
            if (e.target === e.currentTarget && !isClearingTestBookings) {
              setConfirmClearOpen(false);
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
                <h2 id="clear-test-orders-title" className="text-base font-extrabold text-slate-900">
                  {lang === 'te'
                    ? '94919 54341 టెస్ట్ బుకింగ్స్ అన్నీ క్లియర్ చేయాలా?'
                    : 'Clear All 94919 54341 Test Bookings?'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  {lang === 'te'
                    ? `${testBookingsCount} టెస్ట్ బుకింగ్‌లు కస్టమర్ & డ్రైవర్ రెండు సైడ్ల నుండి క్లియర్ చేయబడతాయి. అసలు ఆర్డర్లు సురక్షితంగా ఉంటాయి.`
                    : `${testBookingsCount} test booking(s) will be cleared from both Customer and Driver sides. Real production orders remain untouched.`}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={isClearingTestBookings}
                onClick={() => setConfirmClearOpen(false)}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold cursor-pointer"
              >
                {lang === 'te' ? 'రద్దు' : 'Cancel'}
              </button>
              <button
                type="button"
                disabled={isClearingTestBookings}
                onClick={() => {
                  void Promise.resolve(onClearTestBookings()).finally(() => {
                    setConfirmClearOpen(false);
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
      {cancellingBooking && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCancellingBooking(null);
          }}
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl overflow-hidden shadow-2xl">
            <RideCancelPanel
              lang={lang}
              defaultRole="customer"
              bookingId={
                cancellingBooking.docId ||
                cancellingBooking.bookingId ||
                String(cancellingBooking.id ?? cancellingBooking.orderNumber ?? '')
              }
              trackingId={cancellingBooking.trackingId}
              bookingLabel={`#SSP-${cancellingBooking.id ?? cancellingBooking.orderNumber ?? '0000'} · ${
                lang === 'te' ? cancellingBooking.serviceTe : cancellingBooking.serviceEn
              }`}
              onClose={() => setCancellingBooking(null)}
              onConfirmCancel={({cancelledBy, reason}) => {
                onCancelBooking(
                  cancellingBooking.id ?? cancellingBooking.orderNumber ?? 0,
                  cancellingBooking.docId || cancellingBooking.bookingId,
                  {cancelledBy, cancellationReason: reason}
                );
                setCancellingBooking(null);
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
