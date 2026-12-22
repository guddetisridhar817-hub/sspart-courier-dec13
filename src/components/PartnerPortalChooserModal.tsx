import {useEffect} from 'react';
import {ArrowRight, Bike, Package, ShieldCheck, Truck, X} from 'lucide-react';
import type {Lang} from '../types';
import type {CaptainTypeId} from '../utils/captainTypes';
import {BrandLogo} from './BrandLogo';

interface PartnerPortalChooserModalProps {
  isOpen: boolean;
  lang: Lang;
  onClose: () => void;
  onSelectDeliveryRegistration: (captainTypeId?: CaptainTypeId) => void;
  onSelectCourierRegistration?: () => void;
  onSelectTechnicianRegistration: () => void;
  onSelectPartnerLogin: () => void;
  onSelectTechnicianLogin?: () => void;
  onSelectServiceCaptain?: (captainTypeId?: CaptainTypeId) => void;
}

export function PartnerPortalChooserModal({
  isOpen,
  lang,
  onClose,
  onSelectDeliveryRegistration,
  onSelectCourierRegistration,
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
                    ? 'ఆటో ట్రాలీ, బిగ్ ట్రక్, కొరియర్ & డెలివరీ లేదా బైక్ డెలివరీ'
                    : 'Auto Trolley, Big Truck, Courier & Delivery, or Delivery Boy'}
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
          <div className="space-y-2.5">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>
                {lang === 'te' ? 'కెప్టెన్ రకాన్ని ఎంచుకోండి:' : 'Select Captain Type:'}
              </span>
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onSelectDeliveryRegistration('auto_trolley')}
                className="min-h-[58px] px-2.5 py-2.5 rounded-xl bg-white border border-sky-200 hover:bg-sky-50 text-[#0284C7] text-[11px] sm:text-xs font-extrabold flex flex-col items-center justify-center gap-1 text-center leading-tight cursor-pointer tap-spring"
              >
                <Truck className="w-4 h-4 shrink-0" />
                <span>{lang === 'te' ? 'ఆటో ట్రాలీ' : 'Auto Trolley'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectDeliveryRegistration('big_truck')}
                className="min-h-[58px] px-2.5 py-2.5 rounded-xl bg-white border border-indigo-200 hover:bg-indigo-50 text-[#4338CA] text-[11px] sm:text-xs font-extrabold flex flex-col items-center justify-center gap-1 text-center leading-tight cursor-pointer tap-spring"
              >
                <Truck className="w-4 h-4 shrink-0" />
                <span>{lang === 'te' ? 'ట్రక్' : 'Truck'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  if (onSelectCourierRegistration) {
                    onSelectCourierRegistration();
                  } else {
                    onSelectDeliveryRegistration('delivery_bike');
                  }
                }}
                className="min-h-[58px] px-2.5 py-2.5 rounded-xl bg-white border border-cyan-200 hover:bg-cyan-50 text-[#0E7490] text-[11px] sm:text-xs font-extrabold flex flex-col items-center justify-center gap-1 text-center leading-tight cursor-pointer tap-spring"
              >
                <Package className="w-4 h-4 shrink-0" />
                <span>{lang === 'te' ? 'కొరియర్ & డెలివరీ' : 'Courier & Delivery'}</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectDeliveryRegistration('delivery_bike')}
                className="min-h-[58px] px-2.5 py-2.5 rounded-xl bg-white border border-blue-200 hover:bg-blue-50 text-[#1D6FB8] text-[11px] sm:text-xs font-extrabold flex flex-col items-center justify-center gap-1 text-center leading-tight cursor-pointer tap-spring"
              >
                <Bike className="w-4 h-4 shrink-0" />
                <span>{lang === 'te' ? 'డెలివరీ బాయ్' : 'Delivery Boy'}</span>
              </button>
            </div>
          </div>

          <div className="pt-2.5 border-t border-slate-200/80 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={onSelectPartnerLogin}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-blue-50 border border-blue-200 text-[#1D6FB8] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring"
            >
              <span>{lang === 'te' ? 'డెలివరీ లాగిన్' : 'Delivery Login'}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
            <button
              type="button"
              onClick={onSelectTechnicianLogin ?? onSelectTechnicianRegistration}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-white hover:bg-orange-50 border border-orange-200 text-[#EA580C] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring"
            >
              <span>{lang === 'te' ? 'టెక్నీషియన్ లాగిన్' : 'Technician Login'}</span>
              <ArrowRight className="w-3.5 h-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
