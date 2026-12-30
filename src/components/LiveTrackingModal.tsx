import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import L from 'leaflet';
import {
  Bike,
  ExternalLink,
  KeyRound,
  MapPin,
  Navigation,
  Phone,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  buildDirectionsUrl,
  buildSearchUrl,
  DEFAULT_HYD_COORD,
  haversineKm,
  resolveLocalityCoord,
} from '../constants';
import {
  collection,
  db,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  SERVICE_CAPTAINS_COLLECTION,
  SSPART_PARTNERS_COLLECTION,
  SSPART_TECHNICIANS_COLLECTION,
  where,
} from '../firebase';
import {translations} from '../i18n';
import type {Booking, Coord, Lang, PartnerProfile} from '../types';
import {CACHE_KEYS, readCache, writeCache} from '../utils/firestoreCache';

function createTrackingPinIcon(color: 'blue' | 'red') {
  const fill = color === 'blue' ? '#2563EB' : '#DC2626';
  const halo = color === 'blue' ? 'rgba(37,99,235,0.28)' : 'rgba(220,38,38,0.28)';
  const label = color === 'blue' ? 'P' : 'D';
  return L.divIcon({
    className: 'sspart-tracking-pin',
    html: `<div style="width:24px;height:24px;border-radius:9999px;background:${fill};color:#ffffff;font-size:11px;font-weight:800;display:flex;align-items:center;justify-content:center;border:2.5px solid #ffffff;box-shadow:0 0 0 4px ${halo},0 3px 8px rgba(15,23,42,0.35);">${label}</div>`,
    iconSize: [24, 24],
    iconAnchor: [12, 12],
  });
}

function createTrackingRiderIcon() {
  return L.divIcon({
    className: 'sspart-tracking-rider',
    html: `<div style="width:34px;height:34px;border-radius:9999px;background:#059669;color:#ffffff;border:2.5px solid #ffffff;box-shadow:0 0 0 5px rgba(5,150,105,0.3),0 4px 12px rgba(15,23,42,0.35);display:flex;align-items:center;justify-content:center;"><svg xmlns="http://www.w3.org/2000/svg" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/></svg></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
  });
}

interface LiveTrackingModalProps {
  booking: Booking | null;
  lang: Lang;
  onClose: () => void;
}

export function LiveTrackingModal({booking, lang, onClose}: LiveTrackingModalProps) {
  const t = translations[lang];
  const [partner, setPartner] = useState<Pick<
    PartnerProfile,
    'uid' | 'partnerId' | 'name' | 'phone' | 'area' | 'bikeNumber' | 'status' | 'isOnline' | 'lat' | 'lng'
  > | null>(null);
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const pickupMarkerRef = useRef<L.Marker | null>(null);
  const dropMarkerRef = useRef<L.Marker | null>(null);
  const riderMarkerRef = useRef<L.Marker | null>(null);
  const polylineRef = useRef<L.Polyline | null>(null);

  const [isRefreshing, setIsRefreshing] = useState(false);
  const fetchedKeyRef = useRef<string | null>(null);
  const isLoadingRef = useRef(false);

  const mapTrackedPartnerData = useCallback(
    (
      id: string,
      d: Record<string, unknown>,
      fallbackCode: string
    ): Pick<
      PartnerProfile,
      | 'uid'
      | 'partnerId'
      | 'name'
      | 'phone'
      | 'area'
      | 'bikeNumber'
      | 'status'
      | 'isOnline'
      | 'lat'
      | 'lng'
    > => ({
      uid: typeof d.uid === 'string' ? d.uid : id,
      partnerId: typeof d.partnerId === 'string' ? d.partnerId : fallbackCode,
      name: typeof d.name === 'string' ? d.name : '',
      phone: typeof d.phone === 'string' ? d.phone : '',
      area: typeof d.area === 'string' ? d.area : '',
      bikeNumber: typeof d.bikeNumber === 'string' ? d.bikeNumber : '',
      status:
        d.status === 'approved' || d.status === 'active'
          ? 'approved'
          : d.status === 'rejected'
            ? 'rejected'
            : 'pending',
      isOnline: d.isOnline === true,
      lat: typeof d.lat === 'number' ? d.lat : undefined,
      lng: typeof d.lng === 'number' ? d.lng : undefined,
    }),
    []
  );

  const fetchTrackedPartner = useCallback(
    async (forceRefresh = false) => {
      const partnerUid = booking?.acceptedByUid?.trim() || '';
      const partnerCode = booking?.acceptedByPartnerId?.trim() || '';
      const lookupKey = partnerUid || partnerCode;
      if (!lookupKey) {
        setPartner(null);
        return;
      }
      if (isLoadingRef.current) return;

      const cacheKey = CACHE_KEYS.trackingPartner(lookupKey);
      if (!forceRefresh) {
        const hit = readCache<
          Pick<
            PartnerProfile,
            | 'uid'
            | 'partnerId'
            | 'name'
            | 'phone'
            | 'area'
            | 'bikeNumber'
            | 'status'
            | 'isOnline'
            | 'lat'
            | 'lng'
          >
        >(cacheKey);
        if (hit) {
          setPartner(hit.data);
          fetchedKeyRef.current = lookupKey;
          return;
        }
      }

      const targetCollection =
        partnerUid.startsWith('cap_') || partnerCode.toUpperCase().startsWith('CAP-')
          ? SERVICE_CAPTAINS_COLLECTION
          : booking?.type === 'service' || partnerCode.toUpperCase().startsWith('TECH-')
            ? SSPART_TECHNICIANS_COLLECTION
            : SSPART_PARTNERS_COLLECTION;

      isLoadingRef.current = true;
      setIsRefreshing(true);
      try {
        // Prefer direct 1-read getDoc by UID before falling back to limit(1) query
        if (partnerUid) {
          const directSnap = await getDoc(doc(db, targetCollection, partnerUid));
          if (directSnap.exists()) {
            const mapped = mapTrackedPartnerData(
              directSnap.id,
              (directSnap.data() || {}) as Record<string, unknown>,
              partnerCode
            );
            setPartner(mapped);
            writeCache(cacheKey, mapped);
            fetchedKeyRef.current = lookupKey;
            return;
          }
        }
        const qByField = partnerCode
          ? query(
              collection(db, targetCollection),
              where('partnerId', '==', partnerCode),
              limit(1)
            )
          : query(
              collection(db, targetCollection),
              where('uid', '==', partnerUid),
              limit(1)
            );
        const snap = await getDocs(qByField);
        const matched = snap.docs[0];
        if (!matched) {
          setPartner(null);
          return;
        }
        const mapped = mapTrackedPartnerData(
          matched.id,
          (matched.data() || {}) as Record<string, unknown>,
          partnerCode
        );
        setPartner(mapped);
        writeCache(cacheKey, mapped);
        fetchedKeyRef.current = lookupKey;
      } catch (err) {
        console.warn('Live tracking partner fetch error:', err);
      } finally {
        isLoadingRef.current = false;
        setIsRefreshing(false);
      }
    },
    [booking?.acceptedByUid, booking?.acceptedByPartnerId, booking?.type, mapTrackedPartnerData]
  );

  useEffect(() => {
    const lookupKey =
      booking?.acceptedByUid?.trim() || booking?.acceptedByPartnerId?.trim() || '';
    if (!lookupKey) {
      setPartner(null);
      fetchedKeyRef.current = null;
      return;
    }
    if (fetchedKeyRef.current === lookupKey) return;
    void fetchTrackedPartner(false);
  }, [booking?.acceptedByUid, booking?.acceptedByPartnerId, fetchTrackedPartner]);

  useEffect(() => {
    if (!booking) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [booking, onClose]);

  const pickupCoord: Coord = useMemo(
    () =>
      booking
        ? typeof booking.pickupLat === 'number' && typeof booking.pickupLng === 'number'
          ? {lat: booking.pickupLat, lng: booking.pickupLng}
          : resolveLocalityCoord(booking.pickupLocality || booking.address)
        : DEFAULT_HYD_COORD,
    [booking]
  );

  const dropCoord: Coord = useMemo(
    () =>
      booking
        ? typeof booking.dropLat === 'number' && typeof booking.dropLng === 'number'
          ? {lat: booking.dropLat, lng: booking.dropLng}
          : resolveLocalityCoord(booking.dropLocality || booking.address)
        : DEFAULT_HYD_COORD,
    [booking]
  );

  const riderCoord: Coord | null = useMemo(
    () =>
      typeof partner?.lat === 'number' && typeof partner?.lng === 'number'
        ? {lat: partner.lat, lng: partner.lng}
        : null,
    [partner?.lat, partner?.lng]
  );

  const mapKey = booking?.docId || booking?.bookingId || (booking?.id !== undefined ? String(booking.id) : '');

  useEffect(() => {
    if (!mapKey) return;
    const el = mapContainerRef.current;
    if (!el || mapRef.current) return;
    const center = pickupCoord || DEFAULT_HYD_COORD;
    const map = L.map(el, {center: [center.lat, center.lng], zoom: 14, zoomControl: true});
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);
    mapRef.current = map;

    const invalidate = () => map.invalidateSize();
    const ro = new ResizeObserver(invalidate);
    ro.observe(el);
    const t1 = window.setTimeout(invalidate, 60);
    const t2 = window.setTimeout(invalidate, 240);
    const t3 = window.setTimeout(invalidate, 550);

    return () => {
      ro.disconnect();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      map.remove();
      mapRef.current = null;
      pickupMarkerRef.current = null;
      dropMarkerRef.current = null;
      riderMarkerRef.current = null;
      polylineRef.current = null;
    };
  }, [mapKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !booking) return;

    if (pickupMarkerRef.current) {
      pickupMarkerRef.current.setLatLng([pickupCoord.lat, pickupCoord.lng]);
    } else {
      pickupMarkerRef.current = L.marker([pickupCoord.lat, pickupCoord.lng], {
        icon: createTrackingPinIcon('blue'),
      }).addTo(map);
    }

    if (dropMarkerRef.current) {
      dropMarkerRef.current.setLatLng([dropCoord.lat, dropCoord.lng]);
    } else {
      dropMarkerRef.current = L.marker([dropCoord.lat, dropCoord.lng], {
        icon: createTrackingPinIcon('red'),
      }).addTo(map);
    }

    if (riderCoord) {
      if (riderMarkerRef.current) {
        riderMarkerRef.current.setLatLng([riderCoord.lat, riderCoord.lng]);
      } else {
        riderMarkerRef.current = L.marker([riderCoord.lat, riderCoord.lng], {
          icon: createTrackingRiderIcon(),
          zIndexOffset: 500,
        }).addTo(map);
      }
    } else if (riderMarkerRef.current) {
      riderMarkerRef.current.remove();
      riderMarkerRef.current = null;
    }

    if (polylineRef.current) {
      polylineRef.current.remove();
      polylineRef.current = null;
    }

    const pts: [number, number][] = [
      ...(riderCoord ? ([[riderCoord.lat, riderCoord.lng]] as [number, number][]) : []),
      [pickupCoord.lat, pickupCoord.lng],
      [dropCoord.lat, dropCoord.lng],
    ];
    polylineRef.current = L.polyline(pts, {
      color: '#1D6FB8',
      weight: 4,
      opacity: 0.85,
      dashArray: '6 6',
    }).addTo(map);
    map.invalidateSize();
    const bounds = L.latLngBounds(pts);
    if (bounds.isValid()) {
      map.fitBounds(bounds, {padding: [40, 40], maxZoom: 16});
    }
  }, [booking, pickupCoord, dropCoord, riderCoord]);

  if (!booking) return null;

  const awayKm = riderCoord
    ? haversineKm(riderCoord.lat, riderCoord.lng, pickupCoord.lat, pickupCoord.lng)
    : null;
  const riderName = partner?.name || booking.acceptedByName || 'MitroSpot Rider';
  const riderCode = partner?.partnerId || booking.acceptedByPartnerId || 'SSP-RIDER';
  const bikeNumber = partner?.bikeNumber || booking.acceptedByBikeNumber || '—';
  const riderPhone = partner?.phone || booking.acceptedByPhone || '';
  const liveMapUrl = riderCoord
    ? buildDirectionsUrl(riderCoord, pickupCoord)
    : buildSearchUrl(pickupCoord.lat, pickupCoord.lng);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/70 backdrop-blur-md p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="customer-tracking-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-xl bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_24px_60px_-15px_rgba(2,6,23,0.75)] border border-[#FACC15]/30 max-h-[94vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#0B1120] via-[#0F172A] to-[#059669] text-white px-5 pt-3 pb-4 sm:py-4 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
              <Bike className="w-6 h-6 text-white" />
            </div>
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white/20 text-[11px] font-bold">
                <span className="w-2 h-2 rounded-full bg-lime-300 animate-pulse" />
                {booking.status === 'delivered' || booking.status === 'completed'
                  ? t.statusDelivered
                  : booking.status === 'out_for_delivery'
                    ? t.statusOutForDelivery
                    : booking.status === 'picked_up'
                      ? t.statusPickedUp
                      : t.trackingRiderOnWayBadge}
              </span>
              <h2
                id="customer-tracking-modal-title"
                className="text-base sm:text-lg font-bold tracking-tight mt-1 truncate"
              >
                {t.trackingModalTitle} (#SSP-{booking?.id ?? booking?.orderNumber ?? ''})
              </h2>
              <p className="text-xs text-emerald-100 mt-0.5">{t.trackingModalSub}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchTrackedPartner(true)}
              disabled={isRefreshing}
              title={lang === 'te' ? 'లొకేషన్ రీఫ్రెష్ చేయండి' : 'Refresh location'}
              aria-label={lang === 'te' ? 'లొకేషన్ రీఫ్రెష్ చేయండి' : 'Refresh location'}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.cancelBtn}
              className="min-h-[40px] min-w-[40px] rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-5 space-y-4">
          <div className="grid grid-cols-4 gap-1.5 text-[11px] font-bold text-center">
            {(
              [
                {
                  key: 'accepted',
                  label: t.statusAccepted,
                  done: true,
                },
                {
                  key: 'picked_up',
                  label: t.statusPickedUp,
                  done:
                    booking.status === 'picked_up' ||
                    booking.status === 'out_for_delivery' ||
                    booking.status === 'delivered' ||
                    booking.status === 'completed',
                },
                {
                  key: 'out_for_delivery',
                  label: t.statusOutForDelivery,
                  done:
                    booking.status === 'out_for_delivery' ||
                    booking.status === 'delivered' ||
                    booking.status === 'completed',
                },
                {
                  key: 'delivered',
                  label: t.statusDelivered,
                  done: booking.status === 'delivered' || booking.status === 'completed',
                },
              ] as const
            ).map((step) => (
              <div
                key={step.key}
                className={`px-1.5 py-1.5 rounded-xl border leading-tight ${
                  step.done
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-2xs'
                    : 'bg-slate-50 text-slate-500 border-slate-200'
                }`}
              >
                {step.label}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-7 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {t.partnerAssignedLabel}
                  </p>
                  <p className="text-base font-extrabold text-slate-900">{riderName}</p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs font-mono font-bold text-[#1D6FB8]">
                  {riderCode}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <span className="block text-[11px] text-slate-500">
                    {t.trackingBikeNumberLabel}
                  </span>
                  <span className="font-mono font-bold text-slate-900 uppercase">{bikeNumber}</span>
                </div>
                <div className="p-2.5 rounded-xl bg-white border border-slate-200">
                  <span className="block text-[11px] text-slate-500">
                    {t.trackingDistanceAwayLabel}
                  </span>
                  <span className="font-mono font-bold text-emerald-700">
                    {awayKm === null
                      ? partner?.isOnline
                        ? 'GPS Active'
                        : 'Connecting...'
                      : `${awayKm} km`}
                  </span>
                </div>
              </div>
            </div>

            {booking.pickupOtp ? (
              <div className="sm:col-span-5 p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 flex flex-col justify-center items-center text-center">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wide text-amber-900">
                  <KeyRound className="w-3.5 h-3.5 text-amber-700" />
                  {t.trackingPickupOtpLabel}
                </span>
                <p className="mt-1 font-mono text-3xl font-black tracking-[0.25em] text-amber-950 pl-2">
                  {booking.pickupOtp}
                </p>
                <p className="mt-1 text-[11px] text-amber-900 leading-snug">
                  {t.trackingPickupOtpHint}
                </p>
              </div>
            ) : (
              <div className="sm:col-span-5 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col justify-center items-center text-center">
                <ShieldCheck className="w-6 h-6 text-emerald-700 mb-1" />
                <p className="text-xs font-bold text-emerald-900">₹{booking.estimatedAmount}</p>
                <p className="text-[11px] text-emerald-800 mt-0.5">
                  {booking.courierMode || 'SpotDelivery'}
                </p>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-[#1D6FB8]" />
                <span>{t.trackingLiveMapTitle}</span>
              </h3>
              {!riderCoord && (
                <span className="text-[11px] text-amber-700 font-medium">
                  {t.trackingWaitingGpsNote}
                </span>
              )}
            </div>
            <div className="w-full h-56 rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 relative isolate z-0">
              <div ref={mapContainerRef} className="w-full h-full" />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 text-xs text-slate-700">
            <p className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
              <span>
                <strong>{t.partnerPickupLabel}:</strong> {booking.pickupLocality || booking.address}
              </span>
            </p>
            {booking.dropLocality && (
              <p className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                <span>
                  <strong>{t.partnerDropLabel}:</strong> {booking.dropLocality}
                </span>
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {riderPhone && (
              <a
                href={`tel:${riderPhone}`}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>
                  {t.trackingCallRiderBtn} ({riderPhone})
                </span>
              </a>
            )}
            <a
              href={liveMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              <span>{t.trackingOpenLiveMapBtn}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
