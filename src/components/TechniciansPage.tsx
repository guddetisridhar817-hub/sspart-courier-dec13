import {useState} from 'react';
import {ArrowLeft, ArrowRight, Check, Copy, UserPlus, Wrench} from 'lucide-react';
import {SERVICES, TECH_SERVICE_ORDER} from '../constants';
import {translations} from '../i18n';
import type {Lang, ServiceItem} from '../types';
import {getTechnicianRegistrationShareUrl} from '../utils/routing';
import {BrandLogo} from './BrandLogo';
import {ServiceIcon} from './ServiceIcon';
import {TechTermsBox} from './TechTermsBox';

interface TechniciansPageProps {
  lang: Lang;
  onSelectService: (service: ServiceItem) => void;
  onOpenTechRegister?: () => void;
  onNotify?: (msg: string) => void;
  onBackToHome: () => void;
}

export function TechniciansPage({
  lang,
  onSelectService,
  onOpenTechRegister,
  onNotify,
  onBackToHome,
}: TechniciansPageProps) {
  const t = translations[lang];
  const [copied, setCopied] = useState(false);
  const shareUrl = getTechnicianRegistrationShareUrl();

  const orderedServices = SERVICES.filter((s) => s.type === 'service').sort((a, b) => {
    const ia = TECH_SERVICE_ORDER.indexOf(a.id);
    const ib = TECH_SERVICE_ORDER.indexOf(b.id);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  const handleCopyShareUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(shareUrl);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
    onNotify?.(t.techLinkCopiedToast);
  };

  return (
    <div id="technicians-page" className="space-y-6 sm:space-y-7">
      <div className="bento-card p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="relative shrink-0">
            <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#EA580C] border border-orange-200/80 flex items-center justify-center">
              <Wrench className="w-6 h-6" strokeWidth={2.1} />
            </div>
            <BrandLogo className="w-5 h-5 ring-2 ring-white absolute -bottom-1 -right-1 shadow-xs" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#1D6FB8]">S Spot Courier · sspartcourier.online</p>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 truncate">
              {t.homeTechSectionTitle}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {lang === 'te'
                ? 'హైదరాబాద్ అంతటా వెరిఫైడ్ టెక్నీషియన్లు · విజిటింగ్ ఛార్జ్: ₹199'
                : 'Verified doorstep technicians across Hyderabad · Visiting Charge: ₹199'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onBackToHome}
          className="min-h-[44px] px-4 py-2 rounded-2xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs sm:text-sm font-semibold text-slate-700 inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>{t.navHome}</span>
        </button>
      </div>

      {onOpenTechRegister && (
        <div className="bento-card p-4 sm:p-5 bg-gradient-to-r from-orange-50/80 via-white to-blue-50/80 border-orange-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
          <div className="min-w-0 space-y-1">
            <p className="text-sm font-extrabold text-slate-900">
              {t.techRegisterPageTitle}
            </p>
            <p className="text-xs text-slate-600">{t.techRegisterPageSub}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyShareUrl}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? t.upiCopiedToast : t.techCopyLinkBtn}</span>
            </button>
            <button
              type="button"
              onClick={onOpenTechRegister}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#EA580C] hover:bg-[#c2410c] text-white text-xs font-extrabold inline-flex items-center gap-1.5 shadow-xs cursor-pointer tap-spring"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{t.techRegisterLinkCta}</span>
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        {orderedServices.map((svc) => (
          <button
            key={svc.id}
            type="button"
            onClick={() => onSelectService(svc)}
            className="group text-left bento-card bento-card-interactive p-5 sm:p-6 hover:border-orange-300/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EA580C] flex flex-col justify-between cursor-pointer tap-spring"
          >
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="w-12 h-12 rounded-2xl bg-orange-50 text-[#EA580C] border border-orange-200/80 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                  <ServiceIcon serviceId={svc.id} className="w-6 h-6" />
                </div>
                <span className="text-xs font-medium text-slate-500">
                  {lang === 'te' ? svc.etaTe : svc.etaEn}
                </span>
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900 group-hover:text-[#EA580C] transition-colors">
                {lang === 'te' ? svc.te : svc.en}
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                {lang === 'te' ? svc.descTe : svc.descEn}
              </p>
            </div>
            <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
              <span className="text-xs font-bold font-mono tabular-nums text-emerald-700">
                {t.regChargeLabel}
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2563EB] group-hover:translate-x-0.5 transition-transform whitespace-nowrap shrink-0">
                {t.bookNow}
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </button>
        ))}
      </div>

      <TechTermsBox lang={lang} />
    </div>
  );
}
