import {useEffect} from 'react';
import {ArrowRight, Package, ShieldCheck, Truck, Wrench, X} from 'lucide-react';
import type {Lang} from '../types';
import {BrandLogo} from './BrandLogo';

interface PartnerPortalChooserModalProps {
  isOpen: boolean;
  lang: Lang;
  onClose: () => void;
  onSelectDeliveryRegistration: () => void;
  onSelectTechnicianRegistration: () => void;
  onSelectPartnerLogin: () => void;
  onSelectTechnicianLogin?: () => void;
  onSelectServiceCaptain?: () => void;
}

export function PartnerPortalChooserModal({
  isOpen,
  lang,
  onClose,
  onSelectTechnicianRegistration,
  onSelectPartnerLogin,
  onSelectTechnicianLogin,
  onSelectServiceCaptain,
}: PartnerPortalChooserModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="partner-portal-chooser-title"
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_24px_70px_-15px_rgba(2,6,23,0.75)] border border-[#FACC15]/30 overflow-hidden animate-[slideUpModal_0.2s_cubic-bezier(0.16,1,0.3,1)]"
      >
        <div className="bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white px-5 pt-3 pb-5 sm:py-5 border-b border-[#FACC15]/25">
          <div aria-hidden="true" className="sm:hidden w-10 h-1.5 rounded-full bg-white/25 mx-auto mb-3" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo className="w-11 h-11 ring-2 ring-[#FACC15]/85 shadow-md shrink-0" />
              <div className="min-w-0">
                <h2
                  id="partner-portal-chooser-title"
                  className="text-lg font-extrabold tracking-tight text-white truncate"
                >
                  {lang === 'te' ? 'సర్వీస్ కెప్టెన్' : 'Service Captain'}
                </h2>
                <p className="text-xs text-[#FDE047] mt-0.5">
                  {lang === 'te'
                    ? 'ఆటో ట్రాలీ, డెలివరీ లేదా టెక్నీషియన్ సర్వీస్ కెప్టెన్ ఎంచుకోండి'
                    : 'Choose Auto Trolley, Delivery, or Technician Service Captain'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Service Captain menu"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-3.5 bg-[#F8FAFC]">
          {onSelectServiceCaptain && (
            <button
              type="button"
              onClick={onSelectServiceCaptain}
              className="group w-full text-left rounded-2xl bg-white hover:bg-amber-50/50 border-2 border-[#FACC15] hover:border-[#F59E0B] p-4 shadow-xs transition-all flex items-center justify-between gap-3.5 cursor-pointer tap-spring min-h-[72px]"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#FFFBEB] border border-[#FACC15] text-slate-950 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                  <ShieldCheck className="w-6 h-6 text-[#2563EB]" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-[#2563EB] transition-colors">
                    {lang === 'te' ? 'సర్వీస్ కెప్టెన్ పోర్టల్' : 'Service Captain Portal'}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                    {lang === 'te'
                      ? 'ఆటో ట్రాలీ, డెలివరీ & టెక్నీషియన్ కెప్టెన్ తక్షణ రిజిస్ట్రేషన్ / లాగిన్'
                      : 'Fast Auto Trolley, Delivery & Technician Captain Registration / Login'}
                  </p>
                </div>
              </div>
              <ArrowRight className="w-5 h-5 text-[#2563EB] shrink-0 group-hover:translate-x-0.5 transition-transform" />
            </button>
          )}

          <div className="pt-2.5 border-t border-slate-200/80 space-y-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                {lang === 'te' ? 'ఇప్పటికే అకౌంట్ ఉందా? డైరెక్ట్ లాగిన్:' : 'Already registered? Quick Sign In:'}
              </span>
            </span>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={onSelectPartnerLogin}
                className="min-h-[48px] px-2 py-2 rounded-xl bg-white hover:bg-sky-50 border border-sky-200 text-[#0284C7] text-[11px] sm:text-xs font-extrabold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center leading-tight cursor-pointer tap-spring"
              >
                <Truck className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'te' ? 'ఆటో ట్రాలీ కెప్టెన్' : 'Auto Trolley Captain'}</span>
              </button>
              <button
                type="button"
                onClick={onSelectPartnerLogin}
                className="min-h-[48px] px-2 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-200 text-[#1D6FB8] text-[11px] sm:text-xs font-extrabold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center leading-tight cursor-pointer tap-spring"
              >
                <Package className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'te' ? 'డెలివరీ లాగిన్' : 'Delivery Login'}</span>
              </button>
              <button
                type="button"
                onClick={onSelectTechnicianLogin ?? onSelectTechnicianRegistration}
                className="min-h-[48px] px-2 py-2 rounded-xl bg-white hover:bg-orange-50 border border-orange-200 text-[#EA580C] text-[11px] sm:text-xs font-extrabold flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-1.5 text-center leading-tight cursor-pointer tap-spring"
              >
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'te' ? 'టెక్నీషియన్ లాగిన్' : 'Technician Login'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
