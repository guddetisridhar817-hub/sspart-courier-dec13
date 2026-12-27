import React, {useState} from 'react';
import {ArrowRight, Droplets, ReceiptText, Smartphone, Tv, Zap} from 'lucide-react';
import type {Lang} from '../types';
import {
  RechargeBillPaymentModal,
  type BillPaymentCategory,
} from './RechargeBillPaymentModal';

export interface RechargeBillCardConfig {
  id: BillPaymentCategory;
  titleEn: string;
  titleTe: string;
  subtitleEn: string;
  subtitleTe: string;
  ctaEn: string;
  ctaTe: string;
  icon: React.ComponentType<{className?: string; strokeWidth?: number}>;
  iconBoxClass: string;
  hoverBorderClass: string;
  ctaColorClass: string;
}

export const RECHARGE_BILL_CARDS: readonly RechargeBillCardConfig[] = [
  {
    id: 'mobile_recharge',
    titleEn: 'Mobile Recharge',
    titleTe: 'మొబైల్ రీఛార్జ్',
    subtitleEn: 'Jio · Airtel · Vi · BSNL',
    subtitleTe: 'జియో · ఎయిర్‌టెల్ · వి · BSNL',
    ctaEn: 'Recharge now',
    ctaTe: 'రీఛార్జ్ చేయండి',
    icon: Smartphone,
    iconBoxClass: 'bg-emerald-50 text-[#0d5c2d] border-emerald-200',
    hoverBorderClass: 'hover:border-[#0d5c2d]',
    ctaColorClass: 'text-[#0d5c2d]',
  },
  {
    id: 'dth_recharge',
    titleEn: 'DTH Recharge',
    titleTe: 'DTH రీఛార్జ్',
    subtitleEn: 'Tata Play · Airtel · Dish TV',
    subtitleTe: 'టాటా ప్లే · ఎయిర్‌టెల్ · డిష్ టీవీ',
    ctaEn: 'Recharge DTH',
    ctaTe: 'DTH రీఛార్జ్',
    icon: Tv,
    iconBoxClass: 'bg-amber-50 text-[#B45309] border-amber-200',
    hoverBorderClass: 'hover:border-amber-500',
    ctaColorClass: 'text-[#B45309]',
  },
  {
    id: 'electricity_bill',
    titleEn: 'Electricity Bill',
    titleTe: 'కరెంట్ బిల్లు',
    subtitleEn: 'TGSPDCL · TGNPDCL · AP',
    subtitleTe: 'TGSPDCL · TGNPDCL · AP',
    ctaEn: 'Pay bill',
    ctaTe: 'బిల్లు చెల్లించండి',
    icon: Zap,
    iconBoxClass: 'bg-orange-50 text-[#C2410C] border-orange-200',
    hoverBorderClass: 'hover:border-orange-500',
    ctaColorClass: 'text-[#C2410C]',
  },
  {
    id: 'water_bill',
    titleEn: 'Water Bill',
    titleTe: 'వాటర్ బిల్లు',
    subtitleEn: 'HMWSSB · Municipal Board',
    subtitleTe: 'HMWSSB · మున్సిపల్ వాటర్',
    ctaEn: 'Pay bill',
    ctaTe: 'బిల్లు చెల్లించండి',
    icon: Droplets,
    iconBoxClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
    hoverBorderClass: 'hover:border-sky-500',
    ctaColorClass: 'text-[#0369A1]',
  },
] as const;

interface RechargeBillPaymentsSectionProps {
  lang: Lang;
  loggedInPhone?: string | null;
  defaultName?: string;
  onNotify?: (message: string) => void;
}

export const RechargeBillPaymentsSection: React.FC<RechargeBillPaymentsSectionProps> = ({
  lang,
  loggedInPhone = null,
  defaultName = '',
  onNotify,
}) => {
  const [activeCategory, setActiveCategory] = useState<BillPaymentCategory | null>(null);

  const handleOpenCategory = (card: RechargeBillCardConfig) => {
    onNotify?.(
      lang === 'te'
        ? `${card.titleTe} ఓపెన్ అవుతోంది...`
        : `Opening ${card.titleEn}...`
    );
    setActiveCategory(card.id);
  };

  return (
    <section
      id="recharge-bill-payments"
      aria-labelledby="recharge-bill-payments-heading"
      className="space-y-4 w-full max-w-full min-w-0 overflow-x-clip box-border"
    >
      {/* Section Header */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#0d5c2d] border border-emerald-900/20 text-[#f6c41c] flex items-center justify-center shrink-0 shadow-sm">
            <ReceiptText className="w-[18px] h-[18px]" strokeWidth={2.3} />
          </div>
          <div className="min-w-0">
            <h2
              id="recharge-bill-payments-heading"
              className="text-[length:var(--font-section)] font-bold tracking-tight text-[#0d2244] leading-snug"
            >
              {lang === 'te'
                ? 'రీఛార్జ్ & బిల్ చెల్లింపులు'
                : 'Recharge & Bill Payments'}
            </h2>
            <p className="text-[length:var(--font-body)] font-medium text-[#1b4332] leading-snug">
              {lang === 'te'
                ? 'మొబైల్, DTH, కరెంట్ & వాటర్ బిల్లులు తక్షణమే చెల్లించండి'
                : 'Pay mobile, DTH, electricity & water bills directly'}
            </p>
          </div>
        </div>
      </div>

      {/* Four Clickable Service Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5 w-full min-w-0">
        {RECHARGE_BILL_CARDS.map((card) => {
          const Icon = card.icon;
          const title = lang === 'te' ? card.titleTe : card.titleEn;
          const subtitle = lang === 'te' ? card.subtitleTe : card.subtitleEn;
          const cta = lang === 'te' ? card.ctaTe : card.ctaEn;

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleOpenCategory(card)}
              className={`group text-left bento-card bento-card-interactive rounded-2xl p-3.5 sm:p-4 border border-emerald-900/12 ${card.hoverBorderClass} flex flex-col justify-between gap-3 cursor-pointer tap-spring min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0d5c2d]`}
            >
              <div className="space-y-2.5 min-w-0">
                <div
                  className={`w-12 h-12 sm:w-13 sm:h-13 rounded-2xl border flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${card.iconBoxClass}`}
                >
                  <Icon className="w-6 h-6" strokeWidth={2.2} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-[length:var(--font-title)] font-bold text-[#0d2244] leading-snug group-hover:text-[#0d5c2d] transition-colors">
                    {title}
                  </h3>
                  <p className="text-[length:var(--font-body)] font-medium text-slate-600 mt-0.5 leading-snug line-clamp-2">
                    {subtitle}
                  </p>
                </div>
              </div>

              <span
                className={`text-[length:var(--font-body)] font-bold inline-flex items-center gap-1 ${card.ctaColorClass}`}
              >
                <span className="truncate">{cta}</span>
                <ArrowRight
                  className="w-4 h-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </span>
            </button>
          );
        })}
      </div>

      {/* Booking / Payment Modal */}
      {activeCategory && (
        <RechargeBillPaymentModal
          isOpen={Boolean(activeCategory)}
          initialCategory={activeCategory}
          lang={lang}
          loggedInPhone={loggedInPhone}
          defaultName={defaultName}
          onClose={() => setActiveCategory(null)}
          onNotify={onNotify}
        />
      )}
    </section>
  );
};
