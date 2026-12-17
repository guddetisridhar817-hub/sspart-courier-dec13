import {type FormEvent, type RefObject, useEffect, useState} from 'react';
import {
  Bike,
  CheckCircle2,
  Clock,
  LocateFixed,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import {CARE_PHONE} from '../constants';
import type {Booking, Coord, Lang} from '../types';

export interface DirectBikeRideInput {
  pickup: string;
  drop: string;
  phone: string;
  pickupLat?: number;
  pickupLng?: number;
}

interface SpotBikeRidePanelProps {
  lang: Lang;
  defaultPhone?: string;
  panelRef?: RefObject<HTMLDivElement | null>;
  triggerLocationNonce?: number;
  onNotify?: (message: string) => void;
  onSubmitDirectBikeRide?: (
    input: DirectBikeRideInput
  ) => Promise<{ok: boolean; booking?: Booking; error?: string}>;
  liveBikeRides?: Booking[];
  onTrackBooking?: (booking: Booking) => void;
  compact?: boolean;
  onClose?: () => void;
}

export function SpotBikeRideCard({
  lang,
  onClick,
}: {
  lang: Lang;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group text-left bento-card bento-card-interactive rounded-2xl p-4 sm:p-5 border-2 border-blue-200/90 hover:border-blue-400 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB] flex flex-col justify-between"
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div className="w-11 h-11 bg-blue-50 border border-blue-200 rounded-2xl flex items-center justify-center text-[#1D4ED8] shadow-2xs transition-transform duration-150 group-hover:scale-105">
            <Bike className="w-5 h-5" strokeWidth={2.2} />
          </div>
          <span className="text-[11px] font-bold text-[#1D4ED8] whitespace-nowrap">
            {lang === 'te' ? 'డైరెక్ట్ డిస్పాచ్' : 'Direct Ride'}
          </span>
        </div>
        <div className="font-extrabold text-sm sm:text-base text-slate-900 leading-snug">
          {lang === 'te' ? 'స్పాట్ బైక్ రైడ్' : 'Spot Bike Ride'}
        </div>
        <div className="text-[11px] sm:text-xs text-slate-600 mt-1 leading-relaxed">
          {lang === 'te'
            ? 'లైవ్ లొకేషన్ నుండి డ్రైవర్లకు డైరెక్ట్ బైక్ రైడ్ బుకింగ్'
            : 'Direct bike ride dispatch from your live location'}
        </div>
      </div>
      <div className="text-[11px] font-bold text-[#2563EB] mt-2.5">
        {lang === 'te' ? 'ఇప్పుడే బుక్ చేయండి →' : 'Book now →'}
      </div>
    </button>
  );
}

export function SpotBikeRideBookingPanel({
  lang,
  defaultPhone = '',
  panelRef,
  triggerLocationNonce = 0,
  onNotify,
  onSubmitDirectBikeRide,
  liveBikeRides = [],
  onTrackBooking,
  compact = false,
  onClose,
}: SpotBikeRidePanelProps) {
  const [pickup, setPickup] = useState('');
  const [pickupCoord, setPickupCoord] = useState<Coord | null>(null);
  const [drop, setDrop] = useState('');
  const [phone, setPhone] = useState(() => defaultPhone.replace(/\D/g, '').slice(-10));
  const [statusMessage, setStatusMessage] = useState('');
  const [statusTone, setStatusTone] = useState<'info' | 'success' | 'error'>('info');
  const [isLocating, setIsLocating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastDispatchedRide, setLastDispatchedRide] = useState<Booking | null>(null);

  useEffect(() => {
    const cleanDefault = defaultPhone.replace(/\D/g, '').slice(-10);
    if (cleanDefault && !phone) {
      setPhone(cleanDefault);
    }
  }, [defaultPhone, phone]);

  const requestLiveLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setStatusTone('error');
      setStatusMessage(
        lang === 'te'
          ? 'ఈ బ్రౌజర్‌లో GPS సపోర్ట్ లేదు. పికప్ లొకేషన్ చేతితో రాయండి.'
          : 'GPS is not supported in this browser. Please enter pickup location manually.'
      );
      return;
    }

    setIsLocating(true);
    setStatusTone('info');
    setStatusMessage(
      lang === 'te' ? 'లైవ్ లొకేషన్ తీసుకుంటోంది...' : 'Fetching your live location...'
    );

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const latNum = Number(pos.coords.latitude.toFixed(6));
        const lngNum = Number(pos.coords.longitude.toFixed(6));
        setPickupCoord({lat: latNum, lng: lngNum});
        setPickup(`https://maps.google.com/?q=${latNum},${lngNum}`);
        setIsLocating(false);
        setStatusTone('success');
        const msg =
          lang === 'te' ? 'లైవ్ లొకేషన్ సెట్ అయింది!' : 'Live pickup location captured!';
        setStatusMessage(msg);
        onNotify?.(msg);
      },
      () => {
        setIsLocating(false);
        setStatusTone('error');
        setStatusMessage(
          lang === 'te'
            ? 'లొకేషన్ పర్మిషన్ ఇవ్వండి లేదా పికప్ లొకేషన్ రాయండి.'
            : 'Please allow location access or type your pickup location.'
        );
      },
      {enableHighAccuracy: true, timeout: 10000, maximumAge: 10000}
    );
  };

  useEffect(() => {
    if (triggerLocationNonce > 0) {
      requestLiveLocation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [triggerLocationNonce]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedPickup = pickup.trim();
    const trimmedDrop = drop.trim();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);

    if (!trimmedPickup || !trimmedDrop || cleanPhone.length !== 10) {
      setStatusTone('error');
      setStatusMessage(
        lang === 'te'
          ? 'దయచేసి పికప్, డ్రాప్ లొకేషన్ మరియు 10 అంకెల ఫోన్ నంబర్ నింపండి.'
          : 'Please enter pickup, drop location, and a valid 10-digit phone number.'
      );
      return;
    }

    if (!onSubmitDirectBikeRide) return;

    setIsSubmitting(true);
    setStatusTone('info');
    setStatusMessage(
      lang === 'te'
        ? 'మీ బైక్ రైడ్ బుకింగ్ ఆన్‌లైన్ డ్రైవర్లకు పంపబడుతోంది...'
        : 'Dispatching your bike ride to online drivers...'
    );

    const res = await onSubmitDirectBikeRide({
      pickup: trimmedPickup,
      drop: trimmedDrop,
      phone: cleanPhone,
      pickupLat: pickupCoord?.lat,
      pickupLng: pickupCoord?.lng,
    });
    setIsSubmitting(false);

    if (res.ok && res.booking) {
      setLastDispatchedRide(res.booking);
      setDrop('');
      setStatusTone('success');
      setStatusMessage(
        lang === 'te'
          ? `బుకింగ్ #${res.booking.trackingId || `SSP-${res.booking.orderNumber}`} డైరెక్ట్‌గా ఆన్‌లైన్ డ్రైవర్లకు పంపబడింది! డ్రైవర్ యాక్సెప్ట్ చేసిన వెంటనే ఇక్కడే వివరాలు వస్తాయి.`
          : `Ride #${res.booking.trackingId || `SSP-${res.booking.orderNumber}`} sent directly to online drivers! Driver details will appear live below.`
      );
    } else {
      setStatusTone('error');
      setStatusMessage(
        res.error ||
          (lang === 'te'
            ? 'బుకింగ్ పంపడంలో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.'
            : 'Could not dispatch booking. Please try again.')
      );
    }
  };

  const visibleRides = (() => {
    const byId = new Map<string, Booking>();
    for (const r of liveBikeRides) {
      if (!r || r.status === 'cancelled') continue;
      const key = r.docId || r.bookingId || String(r.orderNumber ?? r.id);
      if (key) byId.set(key, r);
    }
    if (lastDispatchedRide) {
      const key =
        lastDispatchedRide.docId ||
        lastDispatchedRide.bookingId ||
        String(lastDispatchedRide.orderNumber ?? lastDispatchedRide.id);
      if (key && !byId.has(key)) {
        byId.set(key, lastDispatchedRide);
      }
    }
    return Array.from(byId.values())
      .sort((a, b) => (b.createdAtMs ?? 0) - (a.createdAtMs ?? 0))
      .slice(0, 3);
  })();

  const whatsappCareMsg = encodeURIComponent(
    [
      'స్పాట్ బైక్ రైడ్ సాయం:',
      pickup.trim() ? `• పికప్: ${pickup.trim()}` : '',
      drop.trim() ? `• డ్రాప్: ${drop.trim()}` : '',
      phone.trim() ? `• ఫోన్: ${phone.trim()}` : '',
    ]
      .filter(Boolean)
      .join('\n')
  );

  return (
    <div
      id={compact ? 'spot-bike-hero-direct-panel' : 'spot-bike-booking-panel'}
      ref={panelRef}
      className={
        compact
          ? 'rounded-2xl bg-white p-4 border border-slate-200 text-slate-900 shadow-lg space-y-3'
          : 'bento-card p-5 sm:p-6 border border-blue-200/90 shadow-[0_14px_34px_-14px_rgba(37,99,235,0.18)] space-y-4 scroll-mt-24'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 text-[#1D4ED8] flex items-center justify-center shrink-0">
            <Bike className="w-4.5 h-4.5" strokeWidth={2.2} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight">
              {lang === 'te'
                ? 'స్పాట్ బైక్ రైడ్ బుకింగ్'
                : 'Spot Bike Ride Booking'}
            </h3>
            {!compact && (
              <p className="text-xs text-slate-500 mt-0.5">
                {lang === 'te'
                  ? 'డైరెక్ట్‌గా ఆన్‌లైన్ పార్టనర్ బైక్ డ్రైవర్లకు రైడ్ పంపండి & లైవ్‌లో స్టేటస్ చూడండి'
                  : 'Dispatch live GPS pickup directly to approved online bike drivers'}
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
            {lang === 'te' ? 'డైరెక్ట్ డిస్పాచ్' : 'Direct Dispatch'}
          </span>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3">
        <div>
          <label
            htmlFor="spot-bike-pickup"
            className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
          >
            <MapPin className="w-3.5 h-3.5 text-[#2563EB]" />
            <span>{lang === 'te' ? 'లైవ్ పికప్ లొకేషన్' : 'Live Pickup Location'}</span>
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              id="spot-bike-pickup"
              type="text"
              value={pickup}
              onChange={(e) => {
                setPickup(e.target.value);
                setPickupCoord(null);
              }}
              placeholder={
                lang === 'te'
                  ? 'లైవ్ లొకేషన్ తీసుకోండి లేదా పికప్ రాయండి'
                  : 'Tap Live Location or enter pickup'
              }
              className="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="button"
              disabled={isLocating}
              onClick={requestLiveLocation}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
            >
              <LocateFixed className="w-4 h-4 shrink-0" />
              <span>{lang === 'te' ? 'లైవ్ లొకేషన్' : 'Live Location'}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label
              htmlFor="spot-bike-drop"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
            >
              <MapPin className="w-3.5 h-3.5 text-orange-600" />
              <span>
                {lang === 'te'
                  ? 'డ్రాప్ లొకేషన్ (ఎక్కడికి వెళ్ళాలి?)'
                  : 'Drop Location (Where to?)'}
              </span>
            </label>
            <input
              id="spot-bike-drop"
              type="text"
              value={drop}
              onChange={(e) => setDrop(e.target.value)}
              placeholder={
                lang === 'te' ? 'మీరు వెళ్ళాల్సిన ప్రాంతం రాయండి' : 'Enter drop area or address'
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>

          <div>
            <label
              htmlFor="spot-bike-phone"
              className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
            >
              <Phone className="w-3.5 h-3.5 text-slate-500" />
              <span>{lang === 'te' ? 'ఫోన్ నంబర్' : 'Phone Number'}</span>
            </label>
            <input
              id="spot-bike-phone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={
                lang === 'te' ? '10 అంకెల మొబైల్ నంబర్' : '10-digit mobile number'
              }
              className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex-1 min-w-0 min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#059669] via-[#10B981] to-[#047857] hover:brightness-110 disabled:bg-slate-400 border-2 border-[#FACC15]/75 text-white font-extrabold text-sm shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)] flex items-center justify-center gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <Bike className="w-[18px] h-[18px] text-[#FDE047] shrink-0" strokeWidth={2.2} />
            <span className="truncate">
              {isSubmitting
                ? lang === 'te'
                  ? 'డ్రైవర్లకు పంపబడుతోంది...'
                  : 'Dispatching Ride...'
                : lang === 'te'
                  ? 'డైరెక్ట్ బైక్ రైడ్ బుక్ చేయండి'
                  : 'Book Direct Bike Ride'}
            </span>
          </button>

          <a
            href={`https://wa.me/91${CARE_PHONE}?text=${whatsappCareMsg}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[52px] px-4 py-3 rounded-2xl bg-slate-100 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-300 text-slate-800 text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 transition-colors tap-spring"
          >
            <MessageCircle className="w-[18px] h-[18px] text-emerald-600 shrink-0" strokeWidth={2.2} />
            <span>{lang === 'te' ? 'WhatsApp కేర్' : 'WhatsApp Care'}</span>
          </a>
        </div>

        {statusMessage && (
          <p
            role="status"
            className={`text-xs font-bold px-3 py-2 rounded-xl border ${
              statusTone === 'error'
                ? 'text-rose-700 bg-rose-50 border-rose-200'
                : statusTone === 'success'
                  ? 'text-emerald-800 bg-emerald-50 border-emerald-200'
                  : 'text-blue-800 bg-blue-50 border-blue-200'
            }`}
          >
            {statusMessage}
          </p>
        )}
      </form>

      {visibleRides.length > 0 && (
        <div className="pt-3 border-t border-slate-200/80 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
              <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                <span className="live-pulse-ring absolute inline-flex h-full w-full rounded-full bg-emerald-500" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>
                {lang === 'te' ? 'మీ లైవ్ బైక్ రైడ్ స్టేటస్' : 'Your Live Bike Ride Status'}
              </span>
            </p>
            <span className="text-[11px] font-semibold text-slate-500">
              {visibleRides.length} {lang === 'te' ? 'రైడ్(లు)' : 'ride(s)'}
            </span>
          </div>

          <div className="space-y-2.5">
            {visibleRides.map((ride) => {
              const isAccepted =
                ride.status === 'accepted' ||
                ride.status === 'picked_up' ||
                ride.status === 'out_for_delivery';
              const isDone = ride.status === 'delivered' || ride.status === 'completed';
              const driverName =
                ride.acceptedByName || (lang === 'te' ? 'S Spot బైక్ డ్రైవర్' : 'S Spot Bike Driver');
              const bikeNumber = ride.acceptedByBikeNumber || '';
              const driverPhone = ride.acceptedByPhone || '';
              const driverCode = ride.acceptedByPartnerId || '';
              return (
                <div
                  key={ride.docId || ride.bookingId || ride.orderNumber}
                  className={`rounded-2xl border p-3.5 space-y-2.5 ${
                    isDone
                      ? 'bg-slate-50 border-slate-200'
                      : isAccepted
                        ? 'bg-emerald-50/75 border-emerald-300'
                        : 'bg-amber-50/75 border-amber-200'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-extrabold text-slate-900">
                        #{ride.trackingId || `SSP-${ride.orderNumber}`}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${
                          isDone
                            ? 'bg-indigo-100 text-indigo-800'
                            : isAccepted
                              ? 'bg-emerald-100 text-emerald-900'
                              : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-3 h-3 shrink-0" />
                        ) : (
                          <Clock className="w-3 h-3 shrink-0" />
                        )}
                        <span>
                          {isDone
                            ? lang === 'te'
                              ? 'రైడ్ పూర్తయింది'
                              : 'Ride Completed'
                            : ride.status === 'picked_up' || ride.status === 'out_for_delivery'
                              ? lang === 'te'
                                ? 'రైడ్ ప్రారంభమైంది'
                                : 'Ride In Progress'
                              : isAccepted
                                ? lang === 'te'
                                  ? 'డ్రైవర్ యాక్సెప్ట్ చేశారు'
                                  : 'Driver Assigned'
                                : lang === 'te'
                                  ? 'ఆన్‌లైన్ డ్రైవర్ల కోసం వెతుకుతోంది...'
                                  : 'Searching online drivers...'}
                        </span>
                      </span>
                    </div>
                    <span className="font-mono text-sm font-extrabold text-emerald-700">
                      ₹{ride.estimatedAmount}
                    </span>
                  </div>

                  <div className="text-xs text-slate-700 space-y-1">
                    <p className="truncate">
                      <strong>{lang === 'te' ? 'పికప్' : 'Pickup'}:</strong>{' '}
                      {ride.pickupLocality || ride.pickup}
                    </p>
                    <p className="truncate">
                      <strong>{lang === 'te' ? 'డ్రాప్' : 'Drop'}:</strong>{' '}
                      {ride.dropLocality || ride.drop}
                    </p>
                  </div>

                  {(isAccepted || isDone) && (
                    <div className="rounded-xl bg-white border border-emerald-200 p-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span className="truncate">
                            {driverName}
                            {driverCode ? ` (${driverCode})` : ''}
                          </span>
                        </p>
                        <p className="text-[11px] font-mono font-semibold text-slate-600 mt-0.5">
                          {bikeNumber ? `${bikeNumber}` : ''}
                          {driverPhone ? `${bikeNumber ? ' · ' : ''}${driverPhone}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {driverPhone && (
                          <a
                            href={`tel:${driverPhone}`}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{lang === 'te' ? 'కాల్' : 'Call'}</span>
                          </a>
                        )}
                        {onTrackBooking && (
                          <button
                            type="button"
                            onClick={() => onTrackBooking(ride)}
                            className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Navigation className="w-3 h-3" />
                            <span>{lang === 'te' ? 'లైవ్ ట్రాక్' : 'Track'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
