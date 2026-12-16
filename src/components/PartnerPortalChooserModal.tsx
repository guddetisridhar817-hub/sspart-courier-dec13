import {useEffect} from 'react';
import {ArrowRight, Bike, KeyRound, ShieldCheck, Wrench, X} from 'lucide-react';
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
}

export function PartnerPortalChooserModal({
  isOpen,
  lang,
  onClose,
  onSelectDeliveryRegistration,
  onSelectTechnicianRegistration,
  onSelectPartnerLogin,
  onSelectTechnicianLogin,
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
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl shadow-[0_24px_70px_-15px_rgba(15,23,42,0.55)] border border-slate-200 overflow-hidden animate-[slideUpModal_0.2s_cubic-bezier(0.16,1,0.3,1)]"
      >
        <div className="bg-gradient-to-br from-[#0B1120] via-[#172554] to-[#1D4ED8] text-white px-5 pt-3 pb-5 sm:py-5">
          <div aria-hidden="true" className="sm:hidden w-10 h-1.5 rounded-full bg-white/25 mx-auto mb-3" />
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo className="w-11 h-11 ring-2 ring-white/80 shadow-md shrink-0" />
              <div className="min-w-0">
                <h2
                  id="partner-portal-chooser-title"
                  className="text-lg font-extrabold tracking-tight text-white truncate"
                >
                  Partner Portal
                </h2>
                <p className="text-xs text-sky-200 mt-0.5">
                  {lang === 'te'
                    ? 'డెలివరీ పార్టనర్ లేదా టెక్నీషియన్ పోర్టల్ ఎంచుకోండి'
                    : 'Choose Delivery Partner or Technician Portal'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Partner Portal menu"
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 space-y-3.5 bg-[#F8FAFC]">
          <button
            type="button"
            onClick={onSelectDeliveryRegistration}
            className="group w-full text-left rounded-2xl bg-white hover:bg-blue-50/60 border-2 border-blue-200 hover:border-[#1D6FB8] p-4 shadow-xs transition-all flex items-center justify-between gap-3.5 cursor-pointer tap-spring min-h-[72px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-[#1D6FB8] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Bike className="w-6 h-6" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-[#1D6FB8] transition-colors">
                  {lang === 'te' ? 'డెలివరీ / బైక్ రైడ్ డ్రైవర్ రిజిస్ట్రేషన్' : 'Delivery & Bike Ride Driver Registration'}
                </p>
                <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                  {lang === 'te'
                    ? 'కొరియర్, పార్సల్ & స్పాట్ బైక్ రైడ్ డ్రైవర్ రిజిస్ట్రేషన్'
                    : 'Courier, parcel & Spot Bike Ride driver registration'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#1D6FB8] shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={onSelectTechnicianRegistration}
            className="group w-full text-left rounded-2xl bg-white hover:bg-orange-50/60 border-2 border-orange-200 hover:border-[#EA580C] p-4 shadow-xs transition-all flex items-center justify-between gap-3.5 cursor-pointer tap-spring min-h-[72px]"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 text-[#EA580C] flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform">
                <Wrench className="w-6 h-6" strokeWidth={2.2} />
              </div>
              <div className="min-w-0">
                <p className="text-sm sm:text-base font-extrabold text-slate-900 group-hover:text-[#EA580C] transition-colors">
                  Technician Registration
                </p>
                <p className="text-xs text-slate-600 mt-0.5 leading-snug">
                  {lang === 'te'
                    ? 'ఆధార్, డ్రైవింగ్ లైసెన్స్ & ఇంటి అడ్రస్‌తో టెక్నీషియన్ రిజిస్ట్రేషన్'
                    : 'Technician registration with Aadhaar, License & Address'}
                </p>
              </div>
            </div>
            <ArrowRight className="w-5 h-5 text-[#EA580C] shrink-0 group-hover:translate-x-0.5 transition-transform" />
          </button>

          <div className="pt-2.5 border-t border-slate-200/80 space-y-2">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                {lang === 'te' ? 'ఇప్పటికే అకౌంట్ ఉందా? డైరెక్ట్ లాగిన్:' : 'Already registered? Quick Sign In:'}
              </span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onSelectPartnerLogin}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-200 text-[#1D6FB8] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring"
              >
                <KeyRound className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'te' ? 'డెలివరీ / రైడ్ లాగిన్' : 'Driver / Delivery Login'}</span>
              </button>
              <button
                type="button"
                onClick={onSelectTechnicianLogin ?? onSelectTechnicianRegistration}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-white hover:bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring"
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
