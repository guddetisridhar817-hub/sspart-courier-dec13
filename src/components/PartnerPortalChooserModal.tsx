import {useEffect} from 'react';
import {ArrowRight, Bike, Car, ShieldCheck, Truck, Wrench, X} from 'lucide-react';
import type {Lang} from '../types';
import {CAPTAIN_TYPE_OPTIONS, type CaptainTypeId, type CaptainTypeOption} from '../utils/captainTypes';
import {BrandLogo} from './BrandLogo';

interface PartnerPortalChooserModalProps {
  isOpen: boolean;
  lang: Lang;
  onClose: () => void;
  onSelectDeliveryRegistration: () => void;
  onSelectTechnicianRegistration: () => void;
  onSelectPartnerLogin: () => void;
  onSelectTechnicianLogin?: () => void;
  onSelectServiceCaptain?: (captainTypeId?: CaptainTypeId) => void;
}

function getCaptainIcon(category: CaptainTypeOption['vehicleCategory']) {
  switch (category) {
    case 'trolley':
    case 'truck':
      return Truck;
    case 'auto':
      return Car;
    case 'technician':
      return Wrench;
    case 'bike':
    default:
      return Bike;
  }
}

function getCaptainAccentClasses(category: CaptainTypeOption['vehicleCategory']) {
  switch (category) {
    case 'trolley':
      return 'border-sky-200 hover:bg-sky-50 text-[#0284C7]';
    case 'truck':
      return 'border-indigo-200 hover:bg-indigo-50 text-[#4338CA]';
    case 'auto':
      return 'border-amber-200 hover:bg-amber-50 text-[#B45309]';
    case 'technician':
      return 'border-orange-200 hover:bg-orange-50 text-[#EA580C]';
    case 'bike':
    default:
      return 'border-blue-200 hover:bg-blue-50 text-[#1D6FB8]';
  }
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
                    ? 'ఆటో ట్రాలీ, బిగ్ ట్రక్, ఆటో, టెక్నీషియన్ లేదా డెలివరీ బాయ్ కెప్టెన్'
                    : 'Auto Trolley, Big Truck, Auto, Technician, or Delivery Boy Captain'}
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
              onClick={() => onSelectServiceCaptain('auto_trolley')}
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
                      ? '5 రకాల కెప్టెన్లకు తక్షణ రిజిస్ట్రేషన్ & లాగిన్'
                      : 'Fast Registration & Login for all 5 Captain categories'}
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
                {lang === 'te' ? 'కెప్టెన్ రకాన్ని ఎంచుకోండి:' : 'Select Captain Type:'}
              </span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CAPTAIN_TYPE_OPTIONS.map((option) => {
                const Icon = getCaptainIcon(option.vehicleCategory);
                const accent = getCaptainAccentClasses(option.vehicleCategory);
                const isTech = option.id === 'technician';
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => {
                      if (onSelectServiceCaptain) {
                        onSelectServiceCaptain(option.id);
                      } else if (isTech) {
                        (onSelectTechnicianLogin ?? onSelectTechnicianRegistration)();
                      } else {
                        onSelectPartnerLogin();
                      }
                    }}
                    className={`min-h-[54px] px-2.5 py-2 rounded-xl bg-white border text-[11px] sm:text-xs font-extrabold flex flex-col items-center justify-center gap-1 text-center leading-tight cursor-pointer tap-spring ${accent}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{lang === 'te' ? option.badgeTe : option.badgeEn}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
