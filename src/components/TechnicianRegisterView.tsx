import {useEffect, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  FileBadge,
  FileText,
  Home,
  IdCard,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Share2,
  Truck,
  Upload,
  User,
  Wrench,
  ZoomIn,
} from 'lucide-react';
import {CARE_PHONE, HYDERABAD_LOCALITIES, MENU_TECH_SERVICES} from '../constants';
import {translations} from '../i18n';
import type {Lang, PartnerProfile} from '../types';
import {prepareKycDocument, type PreparedKycDocument} from '../utils/imageCompress';
import {getPartnerPortalShareUrl, getTechnicianRegistrationShareUrl} from '../utils/routing';
import {BrandLogo} from './BrandLogo';
import {DocPreviewZoomModal} from './ZoomableDocViewer';

interface TechnicianRegisterViewProps {
  lang: Lang;
  isSubmitting: boolean;
  onRegisterTechnician: (payload: {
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
  onOpenPartnerPortal: (techId?: string) => void;
  onBackToHome: () => void;
  onNotify: (msg: string) => void;
  embedded?: boolean;
  onSwitchToTechLogin?: (techIdOrPhone?: string) => void;
}

export function TechnicianRegisterView({
  lang,
  isSubmitting,
  onRegisterTechnician,
  onOpenPartnerPortal,
  onBackToHome,
  onNotify,
  embedded = false,
  onSwitchToTechLogin,
}: TechnicianRegisterViewProps) {
  const t = translations[lang];
  const defaultTrade = MENU_TECH_SERVICES[0];

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceId, setServiceId] = useState(defaultTrade?.id || 'elec');
  const [area, setArea] = useState('');
  const [houseAddress, setHouseAddress] = useState('');
  const [bikeNumber, setBikeNumber] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);

  const [aadhaarFile, setAadhaarFile] = useState<PreparedKycDocument | null>(null);
  const [aadhaarPreviewUrl, setAadhaarPreviewUrl] = useState('');
  const [licenseFile, setLicenseFile] = useState<PreparedKycDocument | null>(null);
  const [licensePreviewUrl, setLicensePreviewUrl] = useState('');
  const [vehiclePhotoFile, setVehiclePhotoFile] = useState<PreparedKycDocument | null>(null);
  const [vehiclePhotoPreviewUrl, setVehiclePhotoPreviewUrl] = useState('');
  const [compressingDoc, setCompressingDoc] = useState<'aadhaar' | 'license' | 'vehiclePhoto' | null>(null);
  const [zoomedDocPreview, setZoomedDocPreview] = useState<{
    src: string;
    title: string;
    isPdf?: boolean;
  } | null>(null);

  const [formError, setFormError] = useState('');
  const [createdTech, setCreatedTech] = useState<PartnerProfile | null>(null);
  const [copiedRegLink, setCopiedRegLink] = useState(false);
  const [copiedPortalLink, setCopiedPortalLink] = useState(false);

  useEffect(() => {
    return () => {
      if (aadhaarPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(aadhaarPreviewUrl);
      if (licensePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(licensePreviewUrl);
      if (vehiclePhotoPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(vehiclePhotoPreviewUrl);
    };
  }, [aadhaarPreviewUrl, licensePreviewUrl, vehiclePhotoPreviewUrl]);

  const registrationShareUrl = getTechnicianRegistrationShareUrl();
  const bookingsPortalShareUrl = getPartnerPortalShareUrl(
    'technician',
    createdTech?.partnerId
  );

  const handleCopyUrl = (url: string, which: 'reg' | 'portal') => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(url);
    }
    if (which === 'reg') {
      setCopiedRegLink(true);
      window.setTimeout(() => setCopiedRegLink(false), 1800);
    } else {
      setCopiedPortalLink(true);
      window.setTimeout(() => setCopiedPortalLink(false), 1800);
    }
    onNotify(t.techLinkCopiedToast);
  };

  const handleDocumentChange = async (
    e: ChangeEvent<HTMLInputElement>,
    kind: 'aadhaar' | 'license' | 'vehiclePhoto'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError('');
    setCompressingDoc(kind);
    const imagesOnly = kind === 'vehiclePhoto';
    try {
      const prepared = await prepareKycDocument(
        file,
        imagesOnly
          ? {
              maxDimension: 640,
              quality: 0.5,
              maxDataUrlLength: 115000,
              imagesOnly: true,
            }
          : undefined
      );
      const previewUrl = prepared.isPdf
        ? ''
        : prepared.fallbackDataUrl || URL.createObjectURL(prepared.blob);
      if (kind === 'aadhaar') {
        if (aadhaarPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(aadhaarPreviewUrl);
        setAadhaarFile(prepared);
        setAadhaarPreviewUrl(previewUrl);
      } else if (kind === 'license') {
        if (licensePreviewUrl.startsWith('blob:')) URL.revokeObjectURL(licensePreviewUrl);
        setLicenseFile(prepared);
        setLicensePreviewUrl(previewUrl);
      } else {
        if (vehiclePhotoPreviewUrl.startsWith('blob:')) URL.revokeObjectURL(vehiclePhotoPreviewUrl);
        setVehiclePhotoFile(prepared);
        setVehiclePhotoPreviewUrl(previewUrl);
      }
    } catch (err) {
      setFormError(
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');
    const cleanName = name.trim();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    const cleanArea = area.trim();
    const cleanAddress = houseAddress.trim();

    if (!cleanName || cleanPhone.length !== 10 || !cleanArea || cleanAddress.length < 4) {
      setFormError(t.validationError);
      return;
    }
    if (!aadhaarFile) {
      setFormError(t.partnerAadhaarRequiredError);
      return;
    }
    if (!licenseFile) {
      setFormError(t.partnerLicenseRequiredError);
      return;
    }
    if (password.length < 6) {
      setFormError(t.partnerPasswordMinError);
      return;
    }

    const trade = MENU_TECH_SERVICES.find((s) => s.id === serviceId) ?? defaultTrade;
    const res = await onRegisterTechnician({
      name: cleanName,
      phone: cleanPhone,
      specialty: trade?.en || 'Home Technician',
      specialtyTe: trade?.te || 'హోమ్ టెక్నీషియన్',
      serviceId: trade?.id || serviceId,
      area: cleanArea,
      houseAddress: cleanAddress,
      bikeNumber: bikeNumber.trim().toUpperCase() || undefined,
      aadhaarFile,
      licenseFile,
      vehiclePhotoFile: vehiclePhotoFile ?? undefined,
      password,
    });

    if (res.ok && res.technician) {
      setCreatedTech(res.technician);
      setName('');
      setPhone('');
      setArea('');
      setHouseAddress('');
      setBikeNumber('');
      setPassword('');
      setAadhaarFile(null);
      setAadhaarPreviewUrl('');
      setLicenseFile(null);
      setLicensePreviewUrl('');
      setVehiclePhotoFile(null);
      setVehiclePhotoPreviewUrl('');
    } else if (res.error) {
      setFormError(res.error);
    }
  };

  const shareWhatsappRegUrl = `https://wa.me/?text=${encodeURIComponent(
    `🛠️ *S Spot Courier - Technician Registration Form*\n${
      lang === 'te'
        ? 'ఆధార్ కార్డ్, డ్రైవింగ్ లైసెన్స్ & ఇంటి చిరునామాతో రిజిస్టర్ అయి హోమ్ సర్వీస్ బుకింగ్స్ పొందండి:'
        : 'Register with Aadhaar Card, Driving License & Current House Address to receive live bookings:'
    }\n${registrationShareUrl}`
  )}`;

  const notifyCareWhatsappUrl = createdTech
    ? `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(
        `🛠️ *S Spot Courier - కొత్త టెక్నీషియన్ రిజిస్ట్రేషన్*\n🆔 ID: ${createdTech.partnerId}\n👤 పేరు: ${createdTech.name}\n🔧 విభాగం: ${createdTech.specialty}\n📞 ఫోన్: ${createdTech.phone}\n📍 ప్రాంతం: ${createdTech.area}\n🏠 చిరునామా: ${createdTech.houseAddress || ''}\n📄 ఆధార్ & డ్రైవింగ్ లైసెన్స్ అప్‌లోడ్ చేయబడ్డాయి.`
      )}`
    : '#';

  return (
    <div
      id={embedded ? 'partner-technician-register-panel' : 'technician-register-page'}
      className={embedded ? 'space-y-4' : 'max-w-3xl mx-auto space-y-6'}
    >
      {!embedded && (
        <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#172554] to-[#EA580C] text-white p-5 sm:p-7 shadow-[0_20px_48px_-18px_rgba(15,23,42,0.55)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo className="w-12 h-12 sm:w-14 sm:h-14 ring-2 ring-white/90 shadow-lg" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-amber-300 truncate">
                S Spot Courier · sspartcourier.online
              </p>
              <h1 className="text-lg sm:text-xl font-extrabold tracking-tight text-white">
                {t.techRegisterPageTitle}
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/90 mt-0.5">{t.techRegisterPageSub}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onBackToHome}
            className="min-h-[42px] px-4 py-2 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 self-start sm:self-auto transition-colors whitespace-nowrap shrink-0 cursor-pointer tap-spring"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.navHome}</span>
          </button>
        </section>
      )}

      <div className="bento-card p-4 sm:p-5 bg-blue-50/70 border-blue-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-xs font-extrabold text-blue-950 flex items-center gap-1.5">
            <Share2 className="w-4 h-4 text-[#1D6FB8] shrink-0" />
            <span>{t.techShareLinkTitle}</span>
          </p>
          <p className="font-mono text-xs text-[#1D6FB8] bg-white border border-blue-200 rounded-lg px-2.5 py-1.5 truncate">
            {registrationShareUrl}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => handleCopyUrl(registrationShareUrl, 'reg')}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white hover:bg-blue-100 border border-blue-200 text-[#1D6FB8] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedRegLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedRegLink ? t.upiCopiedToast : t.techCopyLinkBtn}</span>
          </button>
          <a
            href={shareWhatsappRegUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>{t.techShareWhatsappBtn}</span>
          </a>
        </div>
      </div>

      {createdTech ? (
        <div className="bento-card p-6 sm:p-8 space-y-5 border-2 border-emerald-400 bg-emerald-50/35">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-emerald-950">
                {t.techRegistrationSuccessTitle}
              </h2>
              <p className="text-xs sm:text-sm text-emerald-900 mt-1 leading-relaxed">
                {t.techRegistrationSuccessDesc}
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-emerald-200 p-4 space-y-2 text-xs sm:text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-600">Technician ID:</span>
              <span className="font-mono text-base font-black tabular-nums text-[#1D6FB8]">
                {createdTech.partnerId}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-600">{t.techSpecialtyLabel}:</span>
              <span className="font-bold text-slate-900">
                {lang === 'te' ? createdTech.specialtyTe || createdTech.specialty : createdTech.specialty}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-bold text-slate-600">{t.partnerPhoneLabel}:</span>
              <span className="font-mono font-bold tabular-nums text-slate-900">
                {createdTech.phone}
              </span>
            </div>
            {createdTech.houseAddress && (
              <p className="text-xs text-slate-700 pt-1.5 border-t border-slate-100">
                <strong>{t.techHouseAddressLabel}:</strong> {createdTech.houseAddress}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-blue-50 border border-blue-200 p-4 space-y-3">
            <p className="text-xs font-extrabold text-blue-950">{t.techDirectPortalLinkLabel}</p>
            <p className="font-mono text-xs text-[#1D6FB8] bg-white border border-blue-200 rounded-xl px-3 py-2 break-all">
              {bookingsPortalShareUrl}
            </p>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleCopyUrl(bookingsPortalShareUrl, 'portal')}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-white hover:bg-blue-100 border border-blue-300 text-[#1D6FB8] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {copiedPortalLink ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                <span>{copiedPortalLink ? t.upiCopiedToast : t.techCopyLinkBtn}</span>
              </button>
              <button
                type="button"
                onClick={() =>
                  onSwitchToTechLogin
                    ? onSwitchToTechLogin(createdTech.partnerId || createdTech.phone)
                    : onOpenPartnerPortal(createdTech.partnerId)
                }
                className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1D6FB8] hover:bg-[#1557b0] text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span>{t.techOpenBookingsPortalBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <a
                href={notifyCareWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t.sendCareAlertWhatsappBtn}</span>
              </a>
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="bento-card p-5 sm:p-7 space-y-5">
          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-start gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tech-reg-name"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                {t.partnerNameLabel} *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="tech-reg-name"
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.partnerNamePlaceholder}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="tech-reg-phone"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                {t.partnerPhoneLabel} *
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="tech-reg-phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder={t.partnerPhonePlaceholder}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tech-reg-specialty"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                {t.techSpecialtyLabel} *
              </label>
              <div className="relative">
                <Wrench className="w-4 h-4 text-[#EA580C] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  id="tech-reg-specialty"
                  value={serviceId}
                  onChange={(e) => setServiceId(e.target.value)}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                >
                  {MENU_TECH_SERVICES.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {lang === 'te' ? `${svc.te} (${svc.en})` : svc.en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="tech-reg-area"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                {t.partnerAreaLabel} *
              </label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-[#1D6FB8] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="tech-reg-area"
                  type="text"
                  list="hyderabad-tech-areas"
                  required
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                  placeholder={t.partnerAreaPlaceholder}
                  className="w-full h-11 pl-10 pr-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
                <datalist id="hyderabad-tech-areas">
                  {HYDERABAD_LOCALITIES.map((loc) => (
                    <option key={loc} value={loc} />
                  ))}
                </datalist>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="tech-reg-house-address"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              {t.techHouseAddressLabel} *
            </label>
            <div className="relative">
              <Home className="w-4 h-4 text-slate-400 absolute left-3.5 top-3 pointer-events-none" />
              <textarea
                id="tech-reg-house-address"
                rows={3}
                required
                value={houseAddress}
                onChange={(e) => setHouseAddress(e.target.value)}
                placeholder={t.techHouseAddressPlaceholder}
                className="w-full pl-10 pr-3.5 py-2.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <IdCard className="w-4 h-4 text-[#1D6FB8]" />
                  <span>{t.techAadhaarUploadLabel} *</span>
                </span>
                {aadhaarFile && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              </div>

              {aadhaarFile && (
                <button
                  type="button"
                  onClick={() =>
                    aadhaarPreviewUrl &&
                    setZoomedDocPreview({
                      src: aadhaarPreviewUrl,
                      title: t.techAadhaarUploadLabel,
                      isPdf: aadhaarFile.isPdf,
                    })
                  }
                  className="group relative w-full text-left rounded-xl overflow-hidden border border-slate-200 bg-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D6FB8]"
                >
                  {aadhaarFile.isPdf ? (
                    <div className="p-4 flex items-center justify-between gap-3 bg-blue-50/60">
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-8 h-8 text-[#1D6FB8] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">PDF Document</p>
                          <p className="text-[11px] font-mono text-slate-600 truncate">
                            {aadhaarFile.fileName}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/85 text-amber-300 text-[10px] font-bold shrink-0">
                        <ZoomIn className="w-3 h-3" />
                        <span>{lang === 'te' ? 'చూడండి' : 'View'}</span>
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <img
                          src={aadhaarPreviewUrl}
                          alt={t.techAadhaarUploadLabel}
                          className="w-full h-32 object-cover"
                        />
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/80 text-amber-300 text-[11px] font-bold shadow-sm">
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>{lang === 'te' ? 'జూమ్' : 'Zoom'}</span>
                        </span>
                      </div>
                      <p className="px-2.5 py-1 text-[11px] font-mono text-slate-600 truncate">
                        {aadhaarFile.fileName}
                      </p>
                    </>
                  )}
                </button>
              )}

              <label className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-200 text-[#1D6FB8] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
                {compressingDoc === 'aadhaar' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{aadhaarFile ? t.techChangePhotoBtn : t.techUploadPhotoBtn}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf,.pdf"
                  onChange={(e) => void handleDocumentChange(e, 'aadhaar')}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <FileBadge className="w-4 h-4 text-[#EA580C]" />
                  <span>{t.techLicenseUploadLabel} *</span>
                </span>
                {licenseFile && <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
              </div>

              {licenseFile && (
                <button
                  type="button"
                  onClick={() =>
                    licensePreviewUrl &&
                    setZoomedDocPreview({
                      src: licensePreviewUrl,
                      title: t.techLicenseUploadLabel,
                      isPdf: licenseFile.isPdf,
                    })
                  }
                  className="group relative w-full text-left rounded-xl overflow-hidden border border-slate-200 bg-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C]"
                >
                  {licenseFile.isPdf ? (
                    <div className="p-4 flex items-center justify-between gap-3 bg-orange-50/60">
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-8 h-8 text-[#EA580C] shrink-0" />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900">PDF Document</p>
                          <p className="text-[11px] font-mono text-slate-600 truncate">
                            {licenseFile.fileName}
                          </p>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-900/85 text-amber-300 text-[10px] font-bold shrink-0">
                        <ZoomIn className="w-3 h-3" />
                        <span>{lang === 'te' ? 'చూడండి' : 'View'}</span>
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="relative">
                        <img
                          src={licensePreviewUrl}
                          alt={t.techLicenseUploadLabel}
                          className="w-full h-32 object-cover"
                        />
                        <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/80 text-amber-300 text-[11px] font-bold shadow-sm">
                          <ZoomIn className="w-3.5 h-3.5" />
                          <span>{lang === 'te' ? 'జూమ్' : 'Zoom'}</span>
                        </span>
                      </div>
                      <p className="px-2.5 py-1 text-[11px] font-mono text-slate-600 truncate">
                        {licenseFile.fileName}
                      </p>
                    </>
                  )}
                </button>
              )}

              <label className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-white hover:bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors">
                {compressingDoc === 'license' ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                <span>{licenseFile ? t.techChangePhotoBtn : t.techUploadPhotoBtn}</span>
                <input
                  type="file"
                  accept="image/*,application/pdf,.pdf"
                  onChange={(e) => void handleDocumentChange(e, 'license')}
                  className="sr-only"
                />
              </label>
            </div>

            <div
              className={`sm:col-span-2 rounded-2xl border border-dashed p-4 space-y-3 ${
                vehiclePhotoFile
                  ? 'border-emerald-400 bg-emerald-50/30'
                  : 'border-amber-400 bg-amber-50/60'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      {lang === 'te'
                        ? 'వెహికల్ ఇమేజ్ / ఫోటో (Vehicle Image — ఐచ్ఛికం)'
                        : 'Vehicle Image / Photo (Optional)'}
                    </span>
                  </span>
                  {!vehiclePhotoFile && (
                    <p className="text-[11px] text-amber-800 mt-1">
                      {lang === 'te'
                        ? 'వాహనం ఉంటే దాని ఫోటో & నంబర్ ప్లేట్ స్పష్టంగా అప్‌లోడ్ చేయండి.'
                        : 'If you use a vehicle, upload a clear photo showing the vehicle & number plate.'}
                    </p>
                  )}
                </div>
                {vehiclePhotoFile && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                )}
              </div>

              {vehiclePhotoFile && (
                <button
                  type="button"
                  onClick={() =>
                    vehiclePhotoPreviewUrl &&
                    setZoomedDocPreview({
                      src: vehiclePhotoPreviewUrl,
                      title:
                        lang === 'te'
                          ? 'వెహికల్ ఇమేజ్ / ఫోటో (Vehicle Image)'
                          : 'Vehicle Image / Photo',
                      isPdf: false,
                    })
                  }
                  className="group relative w-full text-left rounded-xl overflow-hidden border border-slate-200 bg-white cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
                >
                  <div className="relative">
                    <img
                      src={vehiclePhotoPreviewUrl}
                      alt={lang === 'te' ? 'వెహికల్ ఇమేజ్' : 'Vehicle Image'}
                      className="w-full h-36 object-cover"
                    />
                    <span className="absolute bottom-2 right-2 inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-950/80 text-amber-300 text-[11px] font-bold shadow-sm">
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>{lang === 'te' ? 'జూమ్' : 'Zoom'}</span>
                    </span>
                  </div>
                  <p className="px-2.5 py-1 text-[11px] font-mono text-slate-600 truncate">
                    {vehiclePhotoFile.fileName}
                  </p>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <label className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-amber-50 border border-amber-300 text-amber-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  {compressingDoc === 'vehiclePhoto' ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Upload className="w-4 h-4 shrink-0" />
                  )}
                  <span>
                    {vehiclePhotoFile
                      ? lang === 'te'
                        ? 'ఫోటో మార్చండి'
                        : 'Change Photo'
                      : lang === 'te'
                        ? 'ఫోటో అప్‌లోడ్'
                        : 'Upload Image'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleDocumentChange(e, 'vehiclePhoto')}
                    className="sr-only"
                  />
                </label>
                <label className="min-h-[42px] px-3 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                  <Camera className="w-4 h-4 shrink-0" />
                  <span>{lang === 'te' ? 'కెమెరా' : 'Camera'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => void handleDocumentChange(e, 'vehiclePhoto')}
                    className="sr-only"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="tech-reg-bike"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                {t.techVehicleOptionalLabel}
              </label>
              <input
                id="tech-reg-bike"
                type="text"
                value={bikeNumber}
                onChange={(e) => setBikeNumber(e.target.value.toUpperCase())}
                placeholder={t.partnerBikePlaceholder}
                className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
              />
            </div>

            <div>
              <label
                htmlFor="tech-reg-password"
                className="block break-words text-sm leading-snug font-bold text-slate-700 mb-1.5"
              >
                {t.partnerPasswordLabel} *
              </label>
              <div className="relative flex items-center w-full min-w-0">
                <input
                  id="tech-reg-password"
                  type={showPwd ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t.partnerPasswordPlaceholder}
                  className="w-full min-w-0 max-w-full h-12 px-3.5 pr-11 rounded-xl box-border bg-white border border-slate-300 text-[16px] text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D6FB8]"
                />
                <button
                  type="button"
                  aria-label={showPwd ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 inline-flex items-center justify-center w-8 h-8 p-0 text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || compressingDoc !== null}
            className="w-full whitespace-nowrap py-3 px-4 rounded-xl min-h-[48px] bg-gradient-to-r from-[#1D6FB8] to-[#EA580C] hover:opacity-95 disabled:opacity-50 text-white text-sm font-extrabold shadow-md transition-opacity cursor-pointer tap-spring"
          >
            {isSubmitting
              ? lang === 'te'
                ? 'సేవ్ అవుతోంది...'
                : 'Submitting...'
              : t.techRegisterSubmitBtn}
          </button>
        </form>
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
    </div>
  );
}
