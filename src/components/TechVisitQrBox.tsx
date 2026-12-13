import {useState} from 'react';
import {Check, Copy, QrCode, Smartphone} from 'lucide-react';
import {TECH_VISIT_QR_IMAGE, UPI_ID, UPI_MERCHANT_NAME, UPI_PAY_URL} from '../constants';
import {translations} from '../i18n';
import type {Lang} from '../types';

interface TechVisitQrBoxProps {
  lang: Lang;
  compact?: boolean;
}

export function TechVisitQrBox({lang, compact = false}: TechVisitQrBoxProps) {
  const t = translations[lang];
  const [copied, setCopied] = useState(false);

  const handleCopyUpi = () => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(UPI_ID).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="p-4 sm:p-5 rounded-2xl bg-orange-50/70 border border-orange-200 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0">
            <QrCode className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">{t.techVisitChargeTitle}</h3>
            <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{t.techVisitChargeSub}</p>
          </div>
        </div>
        <span className="font-mono text-base sm:text-lg font-extrabold tabular-nums text-[#c2410c] shrink-0">
          ₹199
        </span>
      </div>

      <div
        className={`flex flex-col ${
          compact ? 'sm:flex-row' : 'md:flex-row'
        } items-center gap-4 bg-white border border-orange-200/80 rounded-xl p-3.5 sm:p-4`}
      >
        <div className="w-40 sm:w-44 shrink-0 rounded-xl overflow-hidden border border-slate-200 bg-white p-1">
          <img
            src={TECH_VISIT_QR_IMAGE}
            alt="Karty Transportation Union Bank UPI Scan and Pay QR Code for Rs 199"
            referrerPolicy="no-referrer"
            className="w-full h-auto object-contain rounded-lg"
          />
        </div>

        <div className="flex-1 w-full space-y-3 text-center sm:text-left">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-[#1D6FB8]">
              {t.scanAndPayQrTitle}
            </p>
            <p className="text-xs font-semibold text-slate-700 mt-0.5">{UPI_MERCHANT_NAME}</p>
          </div>

          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
            <span className="px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200 text-xs font-mono font-semibold text-slate-900">
              {t.upiIdLabel}: {UPI_ID}
            </span>
            <button
              type="button"
              onClick={handleCopyUpi}
              className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium text-slate-700 inline-flex items-center gap-1 transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
              <span>{copied ? t.upiCopiedToast : t.copyUpiBtn}</span>
            </button>
          </div>

          <p className="text-[11px] text-slate-500">{t.upiAppsSupported}</p>

          <a
            href={UPI_PAY_URL}
            className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors shadow-xs"
          >
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>{t.pay199NowBtn}</span>
          </a>
        </div>
      </div>
    </div>
  );
}
