import {
  ArrowLeft,
  ArrowRight,
  Bell,
  CheckCheck,
  Coins,
  Gift,
  History,
  Share2,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import {translations} from '../i18n';
import type {CustomerCoinsDashboard, Lang} from '../types';
import {GoldCoinStackIcon} from './CoinsPopupModal';

interface CoinsWalletPageProps {
  lang: Lang;
  loggedInPhone: string | null;
  dashboard: CustomerCoinsDashboard | null;
  loading?: boolean;
  onBackToHome: () => void;
  onOpenLogin: () => void;
  onOpenReferrals: () => void;
  onRedeemInBooking: () => void;
  onMarkNotificationsRead: () => void;
}

export function CoinsWalletPage({
  lang,
  loggedInPhone,
  dashboard,
  loading = false,
  onBackToHome,
  onOpenLogin,
  onOpenReferrals,
  onRedeemInBooking,
  onMarkNotificationsRead,
}: CoinsWalletPageProps) {
  const t = translations[lang];

  if (!loggedInPhone) {
    return (
      <div className="max-w-xl mx-auto space-y-5 py-4">
        <button
          type="button"
          onClick={onBackToHome}
          className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.backToCustomer}</span>
        </button>

        <section className="rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white p-6 sm:p-8 shadow-xl space-y-5">
          <div className="flex items-center gap-4">
            <GoldCoinStackIcon className="w-16 h-16 shrink-0" />
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                S Spot Coins Wallet
              </p>
              <h1 className="text-xl sm:text-2xl font-extrabold text-white mt-0.5">
                {t.coinsWelcomeBannerHeadline}
              </h1>
            </div>
          </div>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            {t.coinsWelcomeBannerSubTe}
          </p>
          <button
            type="button"
            onClick={onOpenLogin}
            className="w-full min-h-[48px] px-5 py-3 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-extrabold text-sm inline-flex items-center justify-center gap-2 cursor-pointer tap-spring"
          >
            <Gift className="w-4 h-4" />
            <span>{t.coinsRegisterClaimBtn}</span>
          </button>
        </section>
      </div>
    );
  }

  const wallet = dashboard?.wallet;
  const settings = dashboard?.settings;
  const balance = wallet?.balance ?? 0;
  const totalEarned = wallet?.totalEarned ?? 0;
  const totalRedeemed = wallet?.totalRedeemed ?? 0;
  const conversionCoins = settings?.conversionCoins ?? wallet?.conversionCoins ?? 60;
  const conversionDiscountInr = settings?.conversionDiscountInr ?? wallet?.conversionDiscountInr ?? 20;
  const approxInr =
    conversionCoins > 0 ? Math.floor((balance / conversionCoins) * conversionDiscountInr) : 0;
  const transactions = Array.isArray(dashboard?.transactions)
    ? dashboard.transactions.filter((tx) => Boolean(tx && typeof tx === 'object' && tx?.id))
    : [];
  const notifications = Array.isArray(dashboard?.notifications)
    ? dashboard.notifications.filter((n) => Boolean(n && typeof n === 'object' && n?.id))
    : [];
  const pendingCount = dashboard?.pendingRewardsCount ?? 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHome}
            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-white/20 bg-white/10 hover:bg-white/20 text-xs font-semibold text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>{t.backToCustomer}</span>
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white">
              {t.coinsWalletPageTitle}
            </h1>
            <p className="text-xs text-slate-300">{t.coinsWalletPageSub}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenReferrals}
          className="min-h-[42px] px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer tap-spring"
        >
          <Share2 className="w-4 h-4" />
          <span>{t.coinsInviteFriendsBtn}</span>
        </button>
      </div>

      {/* Main Balance Hero Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white p-6 sm:p-8 shadow-[0_24px_54px_-18px_rgba(2,6,23,0.8)] border-2 border-[#FACC15]/50 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center shrink-0">
              <GoldCoinStackIcon className="w-14 h-14 sm:w-16 sm:h-16" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {t.coinsWalletCardTitle}
              </p>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="font-mono text-3xl sm:text-4xl font-black tabular-nums text-white">
                  {loading && !dashboard ? '...' : balance}
                </span>
                <span className="text-sm font-bold text-amber-300">{t.coinsUnitLabel}</span>
              </div>
              <p className="text-xs sm:text-sm text-sky-200 mt-1">
                {t.coinsApproxDiscountLabel}:{' '}
                <strong className="font-mono tabular-nums text-emerald-300">₹{approxInr}</strong> ·{' '}
                <span className="text-slate-300">
                  {conversionCoins} {t.coinsUnitLabel} = ₹{conversionDiscountInr}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onRedeemInBooking}
              className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-400 to-yellow-500 hover:from-amber-300 hover:to-yellow-400 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer tap-spring"
            >
              <Wallet className="w-4 h-4" />
              <span>{t.coinsRedeemCoinsBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenReferrals}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer tap-spring"
            >
              <Users className="w-4 h-4 text-emerald-300" />
              <span>{t.coinsInviteFriendsBtn}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-white/15">
          <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
            <p className="text-[11px] text-slate-300">{t.coinsAvailableBalanceLabel}</p>
            <p className="font-mono text-xl font-extrabold tabular-nums text-amber-300 mt-0.5">
              {balance}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
            <p className="text-[11px] text-slate-300">{t.coinsTotalEarnedLabel}</p>
            <p className="font-mono text-xl font-extrabold tabular-nums text-emerald-300 mt-0.5">
              {totalEarned}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
            <p className="text-[11px] text-slate-300">{t.coinsTotalRedeemedLabel}</p>
            <p className="font-mono text-xl font-extrabold tabular-nums text-sky-300 mt-0.5">
              {totalRedeemed}
            </p>
          </div>
          <div className="rounded-2xl bg-white/[0.06] border border-white/10 p-3.5">
            <p className="text-[11px] text-slate-300">{t.coinsPendingReferralsLabel}</p>
            <p className="font-mono text-xl font-extrabold tabular-nums text-orange-300 mt-0.5">
              {pendingCount}
            </p>
          </div>
        </div>
      </section>

      {/* Conversion & Rules Strip */}
      <div className="bento-card p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div className="text-xs text-slate-700 space-y-0.5">
            <p className="font-bold text-slate-900">
              {conversionCoins} Coins = ₹{conversionDiscountInr} Delivery Discount
            </p>
            <p>
              {lang === 'te'
                ? 'కాయిన్స్‌ను S Spot కొరియర్ డెలివరీ ఛార్జీలపై తగ్గింపు కోసం మాత్రమే వాడవచ్చు (నగదు ఉపసంహరణ లేదు).'
                : 'Coins can be redeemed directly as instant discounts on S Spot Courier delivery charges (non-withdrawable & non-transferable).'}
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0">
          <ShieldCheck className="w-4 h-4" />
          <span>{lang === 'te' ? '100% సురక్షితం' : 'Verified Ledger'}</span>
        </span>
      </div>

      {/* Transaction History & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bento-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="w-4.5 h-4.5 text-[#2563EB]" />
              <h2 className="text-base font-extrabold text-slate-900">{t.coinsTransactionsTitle}</h2>
            </div>
            <span className="text-xs font-mono font-bold text-slate-500">
              {transactions.length}
            </span>
          </div>

          {transactions.length === 0 ? (
            <div className="py-10 text-center text-xs sm:text-sm text-slate-500">
              <Coins className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p>{t.coinsNoTransactionsMsg}</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {transactions.map((tx) => {
                const positive = tx.amount >= 0;
                return (
                  <div
                    key={tx.id}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-xs sm:text-sm font-bold text-slate-900">
                        {lang === 'te' && tx.descriptionTe ? tx.descriptionTe : tx.description}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                        {new Date(tx.createdAt).toLocaleString()} · Bal: {tx.balanceAfter}
                      </p>
                    </div>
                    <span
                      className={`font-mono text-sm font-extrabold tabular-nums shrink-0 ${
                        positive ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {positive ? `+${tx.amount}` : tx.amount}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-5 bento-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4.5 h-4.5 text-amber-600" />
              <h2 className="text-base font-extrabold text-slate-900">
                {t.coinsNotificationsTitle}
              </h2>
            </div>
            {notifications.some((n) => !n.read) && (
              <button
                type="button"
                onClick={onMarkNotificationsRead}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t.coinsMarkAllReadBtn}</span>
              </button>
            )}
          </div>

          {notifications.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">{t.coinsNoNotificationsMsg}</p>
          ) : (
            <div className="space-y-2.5">
              {notifications.slice(0, 12).map((n) => (
                <div
                  key={n.id}
                  className={`p-3 rounded-2xl border ${
                    n.read ? 'bg-slate-50/70 border-slate-200/80' : 'bg-amber-50/80 border-amber-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900">{n.title}</span>
                    <span
                      className={`font-mono text-xs font-extrabold tabular-nums ${
                        n.coinsDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {n.coinsDelta >= 0 ? `+${n.coinsDelta}` : n.coinsDelta}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">
                    {lang === 'te' && n.messageTe ? n.messageTe : n.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
