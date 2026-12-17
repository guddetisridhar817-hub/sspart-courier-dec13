import {type FormEvent, useEffect, useState} from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  MapPin,
  Package,
  Phone,
  Truck,
  User,
  X,
} from 'lucide-react';
import {CARE_PHONE, GOODS_AUTO_TROLLEY_BANNER_URL} from '../constants';
import type {Lang} from '../types';

interface GoodsAutoTrolleySectionProps {
  lang: Lang;
  defaultName?: string;
  defaultPhone?: string;
  onNotify?: (message: string) => void;
}

const SERVICE_LABEL_TE = 'గూడ్స్ ఆటో ట్రాలీ';
const SERVICE_LABEL_EN = 'Goods Auto Trolley';

export function GoodsAutoTrolleySection({
  lang,
  defaultName = '',
  defaultPhone = '',
  onNotify,
}: GoodsAutoTrolleySectionProps) {
  const [imgError, setImgError] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [customerName, setCustomerName] = useState(defaultName);
  const [customerPhone, setCustomerPhone] = useState(defaultPhone);
  const [pickupLocation, setPickupLocation] = useState('');
  const [dropLocation, setDropLocation] = useState('');
  const [goodsDetails, setGoodsDetails] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [readyBooking, setReadyBooking] = useState<{
    message: string;
    whatsappUrl: string;
  } | null>(null);

  useEffect(() => {
    if (defaultName && !customerName) {
      setCustomerName(defaultName);
    }
  }, [defaultName, customerName]);

  useEffect(() => {
    const cleanDefault = defaultPhone.replace(/\D/g, '').slice(-10);
    if (cleanDefault && !customerPhone) {
      setCustomerPhone(cleanDefault);
    }
  }, [defaultPhone, customerPhone]);

  useEffect(() => {
    if (!isModalOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isModalOpen]);

  const openModal = () => {
    setFormError(null);
    setReadyBooking(null);
    const cleanDefault = defaultPhone.replace(/\D/g, '').slice(-10);
    if (cleanDefault && !customerPhone) {
      setCustomerPhone(cleanDefault);
    }
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setFormError(null);
    setReadyBooking(null);
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = customerName.trim();
    const cleanPhone = customerPhone.replace(/\D/g, '').slice(-10);
    const trimmedPickup = pickupLocation.trim();
    const trimmedDrop = dropLocation.trim();
    const trimmedGoods = goodsDetails.trim() || 'వివరాలు రాయలేదు';

    if (!trimmedName) {
      setFormError(
        lang === 'te' ? 'దయచేసి మీ పేరు నమోదు చేయండి.' : 'Please enter your name.'
      );
      return;
    }
    if (cleanPhone.length !== 10) {
      setFormError(
        lang === 'te'
          ? 'దయచేసి సరైన 10 అంకెల ఫోన్ నంబర్ ఇవ్వండి.'
          : 'Please enter a valid 10-digit phone number.'
      );
      return;
    }
    if (!trimmedPickup || !trimmedDrop) {
      setFormError(
        lang === 'te'
          ? 'దయచేసి పికప్ మరియు డ్రాప్ లొకేషన్లు నమోదు చేయండి.'
          : 'Please enter both pickup and drop locations.'
      );
      return;
    }

    const message = [
      'కొత్త ట్రాలీ ఆటో బుకింగ్ రిక్వెస్ట్:',
      `• సర్వీస్: ${SERVICE_LABEL_TE}`,
      `• పేరు: ${trimmedName}`,
      `• ఫోన్: ${cleanPhone}`,
      `• పికప్: ${trimmedPickup}`,
      `• డ్రాప్: ${trimmedDrop}`,
      `• సరుకు వివరాలు: ${trimmedGoods}`,
    ].join('\n');

    const whatsappUrl = `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(message)}`;
    setFormError(null);
    setReadyBooking({message, whatsappUrl});
    onNotify?.(
      lang === 'te'
        ? 'ట్రాలీ ఆటో WhatsApp బుకింగ్ లింక్ సిద్ధంగా ఉంది.'
        : 'Goods Auto Trolley WhatsApp request is ready.'
    );
  };

  const handleCopyMessage = async () => {
    if (!readyBooking) return;
    try {
      await navigator.clipboard.writeText(readyBooking.message);
      onNotify?.(
        lang === 'te' ? 'బుకింగ్ వివరాలు కాపీ చేయబడ్డాయి.' : 'Booking details copied.'
      );
    } catch {
      onNotify?.(
        lang === 'te' ? 'కాపీ చేయడం సాధ్యం కాలేదు.' : 'Could not copy details.'
      );
    }
  };

  return (
    <>
      <div className="bento-card overflow-hidden border border-emerald-200/80 shadow-[0_14px_34px_-14px_rgba(22,163,74,0.2)]">
        <div className="grid grid-cols-1 md:grid-cols-12">
          <div className="md:col-span-5 relative bg-slate-100 min-h-[190px] sm:min-h-[215px]">
            {!imgError ? (
              <img
                src={GOODS_AUTO_TROLLEY_BANNER_URL}
                alt={
                  lang === 'te'
                    ? 'ఎస్ స్పాట్ ట్రాన్స్‌పోర్ట్ సర్వీసెస్ - గూడ్స్ ఆటో ట్రాలీ'
                    : 'S Spot Transport Services - Goods Auto Trolley'
                }
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full max-h-[250px] md:max-h-none object-cover block"
              />
            ) : (
              <div className="w-full h-full min-h-[190px] bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900 text-white flex flex-col items-center justify-center p-6 text-center gap-2.5">
                <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
                  <Truck className="w-6 h-6 text-emerald-200" strokeWidth={2.2} />
                </div>
                <p className="font-extrabold text-base">{SERVICE_LABEL_TE}</p>
                <p className="text-xs text-emerald-100/90">
                  S Spot Transport Services
                </p>
              </div>
            )}
          </div>

          <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-white">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-700">
                  <Truck className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                  <span>
                    {lang === 'te'
                      ? 'ఎస్ స్పాట్ ట్రాన్స్‌పోర్ట్ సర్వీసెస్'
                      : 'S Spot Transport Services'}
                  </span>
                </div>
                <span className="text-[11px] font-bold text-slate-500">
                  {lang === 'te' ? '24/7 అందుబాటులో ఉంటుంది' : 'Available 24/7'}
                </span>
              </div>

              <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                {lang === 'te'
                  ? `${SERVICE_LABEL_TE} · ${SERVICE_LABEL_EN}`
                  : `${SERVICE_LABEL_EN} · ${SERVICE_LABEL_TE}`}
              </h3>

              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                {lang === 'te'
                  ? 'ఎస్ స్పాట్ ట్రాన్స్‌పోర్ట్ సర్వీసెస్ - నమ్మకమైన మరియు వేగవంతమైన రవాణా సేవలు (24/7 అందుబాటులో ఉంటుంది).'
                  : 'S Spot Transport Services — Reliable and fast commercial goods transport available 24/7 across Hyderabad.'}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-medium text-slate-500">
                  {lang === 'te' ? 'రవాణా ఛార్జీలు' : 'Transport Tariff'}
                </p>
                <p className="text-sm font-extrabold text-emerald-700">
                  {lang === 'te'
                    ? 'బేస్ ఛార్జ్ బట్టి / కి.మీ ప్రకారం'
                    : 'Based on Base Charge / per km'}
                </p>
              </div>

              <button
                type="button"
                onClick={openModal}
                className="w-full sm:w-auto min-h-[52px] px-5 py-3 rounded-2xl bg-gradient-to-r from-[#059669] via-[#10B981] to-[#047857] hover:brightness-110 border-2 border-[#FACC15]/75 text-white font-extrabold text-sm shadow-[0_10px_24px_-8px_rgba(16,185,129,0.55)] inline-flex items-center justify-center gap-2.5 cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
              >
                <Truck className="w-[18px] h-[18px] text-[#FDE047] shrink-0" strokeWidth={2.2} />
                <span>
                  {lang === 'te'
                    ? 'గూడ్స్ ఆటో ట్రాలీ బుక్ చేయండి'
                    : 'Book Goods Auto Trolley'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="trolley-booking-modal-title"
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeModal();
          }}
        >
          <div className="w-full sm:max-w-[440px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto">
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-10 h-1.5 bg-slate-300 rounded-full" />
            </div>

            <div className="px-5 pt-3 sm:pt-5 pb-3 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <h2
                  id="trolley-booking-modal-title"
                  className="text-lg font-extrabold text-slate-900"
                >
                  {lang === 'te'
                    ? 'గూడ్స్ ఆటో ట్రాలీ బుకింగ్'
                    : 'Goods Auto Trolley Booking'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'te'
                    ? 'వివరాలు నమోదు చేసి WhatsApp ద్వారా బుకింగ్ పంపండి'
                    : 'Fill in your trip details and send your request via WhatsApp'}
                </p>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {readyBooking ? (
              <div className="p-5 space-y-4">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-sm font-extrabold text-emerald-950">
                      {lang === 'te'
                        ? 'WhatsApp బుకింగ్ రిక్వెస్ట్ సిద్ధంగా ఉంది!'
                        : 'WhatsApp booking request is ready!'}
                    </p>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      {lang === 'te'
                        ? 'కింది బటన్ నొక్కి +91 9491954341 నంబర్‌కు నేరుగా పంపండి.'
                        : 'Tap the button below to open WhatsApp and send directly to +91 9491954341.'}
                    </p>
                  </div>
                </div>

                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed font-medium">
                  {readyBooking.message}
                </div>

                <a
                  href={readyBooking.whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onNotify?.(
                      lang === 'te'
                        ? 'WhatsApp ఓపెన్ అవుతోంది...'
                        : 'Opening WhatsApp...'
                    )
                  }
                  className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-extrabold text-sm shadow-sm flex items-center justify-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'te'
                      ? 'WhatsApp లో పంపండి'
                      : 'Open WhatsApp & Send'}
                  </span>
                </a>

                <div className="grid grid-cols-3 gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => void handleCopyMessage()}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'te' ? 'కాపీ' : 'Copy'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReadyBooking(null)}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold cursor-pointer"
                  >
                    {lang === 'te' ? 'సవరించండి' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="min-h-[42px] px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold cursor-pointer"
                  >
                    {lang === 'te' ? 'మూసివేయండి' : 'Close'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {lang === 'te' ? 'ఎంచుకున్న సర్వీస్' : 'Selected Service'}
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={SERVICE_LABEL_TE}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-100 text-sm font-bold text-slate-800"
                  />
                </div>

                <div>
                  <label
                    htmlFor="trolley-customer-name"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                  >
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>{lang === 'te' ? 'కస్టమర్ పేరు' : 'Customer Name'} *</span>
                  </label>
                  <input
                    id="trolley-customer-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={
                      lang === 'te' ? 'మీ పేరు రాయండి' : 'Enter your name'
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="trolley-customer-phone"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                  >
                    <Phone className="w-3.5 h-3.5 text-slate-400" />
                    <span>{lang === 'te' ? 'ఫోన్ నంబర్' : 'Phone Number'} *</span>
                  </label>
                  <input
                    id="trolley-customer-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    required
                    value={customerPhone}
                    onChange={(e) =>
                      setCustomerPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                    }
                    placeholder={
                      lang === 'te'
                        ? '10 అంకెల మొబైల్ నంబర్'
                        : '10-digit mobile number'
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="trolley-pickup-location"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    <span>
                      {lang === 'te'
                        ? 'పికప్ లొకేషన్ (ఎక్కడి నుండి)'
                        : 'Pickup Location (From)'}{' '}
                      *
                    </span>
                  </label>
                  <input
                    id="trolley-pickup-location"
                    type="text"
                    required
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    placeholder={
                      lang === 'te' ? 'పికప్ చిరునామా' : 'Pickup address or area'
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="trolley-drop-location"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                  >
                    <MapPin className="w-3.5 h-3.5 text-orange-600" />
                    <span>
                      {lang === 'te'
                        ? 'డ్రాప్ లొకేషన్ (ఎక్కడికి)'
                        : 'Drop Location (To)'}{' '}
                      *
                    </span>
                  </label>
                  <input
                    id="trolley-drop-location"
                    type="text"
                    required
                    value={dropLocation}
                    onChange={(e) => setDropLocation(e.target.value)}
                    placeholder={
                      lang === 'te' ? 'డ్రాప్ చిరునామా' : 'Drop address or area'
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="trolley-goods-details"
                    className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mb-1"
                  >
                    <Package className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      {lang === 'te'
                        ? 'సరుకు వివరాలు / బరువు'
                        : 'Goods Details / Weight'}
                    </span>
                  </label>
                  <textarea
                    id="trolley-goods-details"
                    rows={2}
                    value={goodsDetails}
                    onChange={(e) => setGoodsDetails(e.target.value)}
                    placeholder={
                      lang === 'te'
                        ? 'ఉదా: బస్తాలు, ఫర్నిచర్, బాక్సులు'
                        : 'e.g. Bags, Furniture, Boxes, approx weight'
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 resize-y focus:outline-none focus:ring-2 focus:ring-[#16a34a]"
                  />
                </div>

                {formError && (
                  <p className="text-xs font-bold text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                    {formError}
                  </p>
                )}

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="flex-1 min-h-[46px] px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm cursor-pointer"
                  >
                    {lang === 'te' ? 'రద్దు' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    className="flex-[1.6] min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] text-slate-950 font-extrabold text-sm shadow-sm cursor-pointer tap-spring"
                  >
                    {lang === 'te'
                      ? 'WhatsApp లో బుక్ చేయండి'
                      : 'Book via WhatsApp'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
