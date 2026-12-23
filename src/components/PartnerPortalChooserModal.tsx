import {useEffect, useState} from 'react';
import {
  KeyRound,
  Package,
  ShieldCheck,
  Truck,
  UserPlus,
  Wrench,
  X,
} from 'lucide-react';
import type {Lang} from '../types';
import type {CaptainTypeId} from '../utils/captainTypes';
import {BrandLogo} from './BrandLogo';

export type SheetCaptainOptionId =
  | 'auto_trolley'
  | 'big_truck'
  | 'technician'
  | 'delivery_and_courier';

interface PartnerPortalChooserModalProps {
  isOpen: boolean;
  lang: Lang;
  onClose: () => void;
  onSelectDeliveryRegistration: (
    captainTypeId?: CaptainTypeId,
    serviceScope?: 'delivery_and_courier'
  ) => void;
  onSelectCourierRegistration?: () => void;
  onSelectTechnicianRegistration: () => void;
  onSelectPartnerLogin: (
    captainTypeId?: CaptainTypeId,
    serviceScope?: 'delivery_and_courier'
  ) => void;
  onSelectTechnicianLogin?: () => void;
  onSelectServiceCaptain?: (captainTypeId?: CaptainTypeId) => void;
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
  const [selectedOption, setSelectedOption] = useState<SheetCaptainOptionId | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setSelectedOption(null);
      return;
    }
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

  const options: Array<{
    id: SheetCaptainOptionId;
    labelEn: string;
    labelTe: string;
    subEn: string;
    subTe: string;
    borderClass: string;
    activeClass: string;
    textClass: string;
    loginBtnClass: string;
    Icon: typeof Truck;
  }> = [
    {
      id: 'auto_trolley',
      labelEn: 'Auto Trolley',
      labelTe: 'ఆటో ట్రాలీ',
      subEn: 'Goods Auto Trolley',
      subTe: 'గూడ్స్ ఆటో ట్రాలీ',
      borderClass: 'border-sky-200 hover:bg-sky-50',
      activeClass: 'border-[#0284C7] bg-sky-50 ring-2 ring-sky-300',
      textClass: 'text-[#0284C7]',
      loginBtnClass: 'bg-[#0284C7] hover:bg-[#0369A1]',
      Icon: Truck,
    },
    {
      id: 'big_truck',
      labelEn: 'Truck (Big Truck)',
      labelTe: 'ట్రక్ (బిగ్ ట్రక్)',
      subEn: 'Dost / Bolero / DCM',
      subTe: 'దోస్త్ / బొలెరో / డీసీఎం',
      borderClass: 'border-indigo-200 hover:bg-indigo-50',
      activeClass: 'border-[#4338CA] bg-indigo-50 ring-2 ring-indigo-300',
      textClass: 'text-[#4338CA]',
      loginBtnClass: 'bg-[#4338CA] hover:bg-[#3730A3]',
      Icon: Truck,
    },
    {
      id: 'technician',
      labelEn: 'Technician Captain',
      labelTe: 'టెక్నీషియన్ కెప్టెన్',
      subEn: 'AC, Plumber, Electrician',
      subTe: 'ఏసీ, ప్లంబర్, ఎలక్ట్రీషియన్',
      borderClass: 'border-orange-200 hover:bg-orange-50',
      activeClass: 'border-[#EA580C] bg-orange-50 ring-2 ring-orange-300',
      textClass: 'text-[#EA580C]',
      loginBtnClass: 'bg-[#EA580C] hover:bg-[#C2410C]',
      Icon: Wrench,
    },
    {
      id: 'delivery_and_courier',
      labelEn: 'Delivery / Courier',
      labelTe: 'డెలివరీ / కొరియర్',
      subEn: 'Unified Parcel & Bike Delivery',
      subTe: 'పార్సెల్ & బైక్ డెలివరీ (ఒకే ఫారమ్)',
      borderClass: 'border-cyan-200 hover:bg-cyan-50',
      activeClass: 'border-[#0E7490] bg-cyan-50 ring-2 ring-cyan-300',
      textClass: 'text-[#0E7490]',
      loginBtnClass: 'bg-[#0E7490] hover:bg-[#155E75]',
      Icon: Package,
    },
  ];

  const activeMeta = options.find((opt) => opt.id === selectedOption) ?? null;

  const handleOpenLogin = () => {
    if (!activeMeta) return;
    if (activeMeta.id === 'technician') {
      (onSelectTechnicianLogin ?? onSelectTechnicianRegistration)();
      return;
    }
    if (activeMeta.id === 'delivery_and_courier') {
      onSelectPartnerLogin('delivery_bike', 'delivery_and_courier');
      return;
    }
    onSelectPartnerLogin(activeMeta.id);
  };

  const handleOpenRegister = () => {
    if (!activeMeta) return;
    if (activeMeta.id === 'technician') {
      onSelectTechnicianRegistration();
      return;
    }
    if (activeMeta.id === 'delivery_and_courier') {
      onSelectDeliveryRegistration('delivery_bike', 'delivery_and_courier');
      return;
    }
    onSelectDeliveryRegistration(activeMeta.id);
  };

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
                    ? 'ఆటో ట్రాలీ, బిగ్ ట్రక్, టెక్నీషియన్ లేదా డెలివరీ / కొరియర్'
                    : 'Auto Trolley, Big Truck, Technician Captain, or Delivery / Courier'}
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
                {lang === 'te'
                  ? 'కెప్టెన్ రకాన్ని ఎంచుకోండి (లాగిన్ / కొత్త రిజిస్టర్):'
                  : 'Select Captain Type to open Login / New Register:'}
              </span>
            </span>

            <div className="grid grid-cols-2 gap-2.5">
              {options.map((opt) => {
                const Icon = opt.Icon;
                const isSelected = selectedOption === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => setSelectedOption(opt.id)}
                    className={`min-h-[72px] px-2.5 py-2.5 rounded-xl border text-center flex flex-col items-center justify-center gap-1 leading-tight cursor-pointer tap-spring transition-all ${
                      isSelected ? opt.activeClass : `bg-white ${opt.borderClass}`
                    } ${opt.textClass}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-[11px] sm:text-xs font-extrabold">
                      {lang === 'te' ? opt.labelTe : opt.labelEn}
                    </span>
                    <span className="text-[10px] font-medium text-slate-500">
                      {lang === 'te' ? opt.subTe : opt.subEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {activeMeta && (
            <div className="rounded-2xl bg-white border border-slate-200 p-3 space-y-2.5 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-extrabold inline-flex items-center gap-1.5 ${activeMeta.textClass}`}>
                  <activeMeta.Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'te' ? activeMeta.labelTe : activeMeta.labelEn}</span>
                </span>
                {activeMeta.id === 'delivery_and_courier' && (
                  <span className="px-2 py-0.5 rounded-md bg-cyan-50 border border-cyan-200 text-[10px] font-bold text-[#0E7490]">
                    {lang === 'te' ? 'డెలివరీ + కొరియర్' : 'Delivery & Courier'}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleOpenLogin}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring ${activeMeta.loginBtnClass}`}
                >
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'te' ? 'లాగిన్' : 'Login'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenRegister}
                  className={`min-h-[44px] px-3 py-2 rounded-xl bg-white border-[1.5px] border-current text-xs font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer tap-spring hover:bg-slate-50 ${activeMeta.textClass}`}
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'te' ? 'కొత్త రిజిస్టర్' : 'New Register'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
