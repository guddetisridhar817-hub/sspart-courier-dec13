import {AlertTriangle, ShieldAlert} from 'lucide-react';
import {translations} from '../i18n';
import type {Lang} from '../types';

interface TechTermsBoxProps {
  lang: Lang;
  compact?: boolean;
}

export function TechTermsBox({lang, compact = false}: TechTermsBoxProps) {
  const t = translations[lang];
  return (
    <section
      aria-label={t.techTermsTitle}
      className={`rounded-3xl border border-amber-200/85 bg-amber-50/60 shadow-[0_1px_2px_rgba(15,23,42,0.03),0_12px_28px_-12px_rgba(217,119,6,0.12)] ${
        compact ? 'p-4 sm:p-5 space-y-3.5' : 'p-6 sm:p-7 space-y-4'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-xl bg-white border border-amber-200 text-amber-700 flex items-center justify-center shrink-0 shadow-2xs">
          <ShieldAlert className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-xs sm:text-sm font-extrabold text-amber-950">{t.techTermsTitle}</h3>
          <p className="text-[11px] font-medium text-amber-800 mt-0.5">{t.techTermsKicker}</p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="p-3.5 rounded-2xl bg-white/95 border border-amber-200/75 space-y-1 shadow-2xs">
          <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>1. {t.techPlatformRoleTitle}</span>
          </p>
          {lang === 'te' && (
            <p className="text-xs text-slate-800 leading-relaxed">{t.techPlatformRoleTe}</p>
          )}
          <p className="text-xs text-slate-600 leading-relaxed">{t.techPlatformRoleEn}</p>
        </div>

        <div className="p-3.5 rounded-2xl bg-white/95 border border-amber-200/75 space-y-1 shadow-2xs">
          <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
            <span>2. {t.techCustomerLiabilityTitle}</span>
          </p>
          {lang === 'te' && (
            <p className="text-xs text-slate-800 leading-relaxed">{t.techCustomerLiabilityTe}</p>
          )}
          <p className="text-xs text-slate-600 leading-relaxed">{t.techCustomerLiabilityEn}</p>
        </div>
      </div>
    </section>
  );
}
