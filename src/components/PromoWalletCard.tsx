import { ArrowRightLeft, Coins, Landmark, Lock, ShieldCheck, Wallet } from 'lucide-react';
import type { Lang } from '../types';

interface PromoWalletCardProps {
  lang: Lang;
  promoBalance: number;
  withdrawableBalance: number;
  maxPromoPerOrder: number;
  loading?: boolean;
  claiming?: boolean;
  alreadyClaimed?: boolean;
  onClaimWelcomeBonus?: () => void;
}

export function PromoWalletCard({
  lang,
  promoBalance,
  withdrawableBalance,
  maxPromoPerOrder,
  loading = false,
  claiming = false,
  alreadyClaimed = false,
  onClaimWelcomeBonus,
}: PromoWalletCardProps) {
  return (
    <section
      aria-labelledby="promo-wallet-heading"
      className="bento-card p-5 sm:p-6 space-y-4 overflow-x-clip border border-emerald-200/80 bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/40"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-[#0B5E2E] text-[#FACC15] flex items-center justify-center shrink-0 shadow-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2
              id="promo-wallet-heading"
              className="text-base font-extrabold text-[#0B1938] leading-tight truncate"
            >
              {lang === 'te' ? 'MitroSpot కస్టమర్ వాలెట్' : 'MitroSpot Customer Wallet'}
            </h2>
            <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
              {lang === 'te'
                ? 'ప్రోమో & విత్‌డ్రాయబుల్ బ్యాలెన్స్ వివరాలు'
                : 'Separate promo credit & withdrawable balances'}
            </p>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 border border-amber-300 px-3 py-1 text-[11px] font-extrabold text-amber-950 whitespace-nowrap shrink-0">
          <Lock className="w-3 h-3 shrink-0" />
          <span>Service bookings only · Non-transferable</span>
        </span>
      </div>

      {/* Separated Promo & Withdrawable balances */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#0B1938] text-white p-4 space-y-1.5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-amber-300">
              {lang === 'te' ? 'ప్రోమో బ్యాలెన్స్' : 'Promo Balance'}
            </span>
            <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          </div>
          <p className="text-3xl font-black font-mono tabular-nums text-[#FACC15] leading-none">
            {loading ? '₹...' : `₹${promoBalance}`}
          </p>
          <p className="text-[11px] text-slate-300 leading-snug pt-0.5">
            {lang === 'te'
              ? `కేవలం సర్వీస్ బుకింగ్స్ మాత్రమే · ఆర్డర్‌కు గరిష్ఠం ₹${maxPromoPerOrder}`
              : `Booking discount only · Up to ₹${maxPromoPerOrder} per order`}
          </p>
        </div>

        <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wide text-emerald-700">
              {lang === 'te' ? 'విత్‌డ్రాయబుల్ బ్యాలెన్స్' : 'Withdrawable Balance'}
            </span>
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          </div>
          <p className="text-3xl font-black font-mono tabular-nums text-slate-900 leading-none">
            {loading ? '₹...' : `₹${withdrawableBalance}`}
          </p>
          <p className="text-[11px] text-slate-500 leading-snug pt-0.5">
            {lang === 'te'
              ? 'ప్రోమో బోనస్ నుండి విడిగా ఉంటుంది'
              : 'Kept strictly separate from promo bonus'}
          </p>
        </div>
      </div>

      {/* Explicit disabled transfer / withdraw buttons for promoBalance */}
      <div className="space-y-2">
        <p className="text-[11px] font-bold text-slate-600">
          {lang === 'te'
            ? 'ప్రోమో బ్యాలెన్స్‌కు బదిలీ / విత్‌డ్రా అనుమతి లేదు:'
            : 'Disabled actions for Promo Balance:'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Disabled for promo balance — Service bookings only"
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-not-allowed opacity-70"
          >
            <Landmark className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Bank/UPI Withdraw</span>
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Disabled for promo balance — Non-transferable"
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-not-allowed opacity-70"
          >
            <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Peer-to-Peer Transfer</span>
          </button>

          <button
            type="button"
            disabled
            aria-disabled="true"
            title="Disabled for promo balance — Non-transferable"
            className="min-h-[42px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-100 text-slate-400 text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-not-allowed opacity-70"
          >
            <Coins className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Coin Transfer</span>
          </button>
        </div>
      </div>

      {/* Claim Welcome Bonus CTA (only when not yet claimed on this device) */}
      {!alreadyClaimed && onClaimWelcomeBonus && promoBalance === 0 && (
        <button
          type="button"
          onClick={onClaimWelcomeBonus}
          disabled={claiming}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#0B5E2E] hover:bg-[#084923] disabled:opacity-60 text-white text-xs font-extrabold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer tap-spring"
        >
          <Wallet className="w-4 h-4 text-[#FACC15]" />
          <span>
            {claiming
              ? lang === 'te'
                ? 'బోనస్ క్రెడిట్ అవుతోంది...'
                : 'Crediting bonus...'
              : lang === 'te'
                ? '₹100 వెల్‌కమ్ ప్రోమో బోనస్ క్లెయిమ్ చేయండి'
                : 'Claim ₹100 Welcome Promo Bonus'}
          </span>
        </button>
      )}
    </section>
  );
}
