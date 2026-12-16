import {Bell, CheckCheck, Gift, Share2, Sparkles, Trophy, Wallet, X} from 'lucide-react';
import {translations} from '../i18n';
import type {CoinNotification, CoinPopupPayload, Lang} from '../types';

export function GoldCoinStackIcon({className = 'w-10 h-10'}: {className?: string}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="sspotCoinFace" x1="12" y1="8" x2="52" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="48%" stopColor="#FACC15" />
          <stop offset="100%" stopColor="#CA8A04" />
        </linearGradient>
        <linearGradient id="sspotCoinEdge" x1="10" y1="24" x2="54" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#EAB308" />
          <stop offset="100%" stopColor="#854D0E" />
        </linearGradient>
      </defs>
      {/* Back stack */}
      <ellipse cx="22" cy="49" rx="14" ry="5.5" fill="url(#sspotCoinEdge)" />
      <rect x="8" y="42" width="28" height="7" fill="url(#sspotCoinEdge)" />
      <ellipse cx="22" cy="42" rx="14" ry="5.5" fill="url(#sspotCoinFace)" stroke="#FEF9C3" strokeWidth="1" />
      <rect x="8" y="34" width="28" height="7" fill="url(#sspotCoinEdge)" />
      <ellipse cx="22" cy="34" rx="14" ry="5.5" fill="url(#sspotCoinFace)" stroke="#FEF9C3" strokeWidth="1" />
      <rect x="8" y="26" width="28" height="7" fill="url(#sspotCoinEdge)" />
      <ellipse cx="22" cy="26" rx="14" ry="5.5" fill="url(#sspotCoinFace)" stroke="#FEF9C3" strokeWidth="1" />
      <rect x="8" y="18" width="28" height="7" fill="url(#sspotCoinEdge)" />
      <ellipse cx="22" cy="18" rx="14" ry="5.5" fill="url(#sspotCoinFace)" stroke="#FEF9C3" strokeWidth="1.2" />
      {/* Front rupee coin */}
      <circle cx="42" cy="39" r="15.5" fill="url(#sspotCoinEdge)" />
      <circle cx="41" cy="37.5" r="15" fill="url(#sspotCoinFace)" stroke="#FEF9C3" strokeWidth="1.5" />
      <circle cx="41" cy="37.5" r="11.5" stroke="#A16207" strokeOpacity="0.45" strokeWidth="1.2" />
      <path
        d="M36 32.5h10M36 36h10M39.5 32.5c2.7 0 4 1.3 4 3.4 0 2.3-1.6 3.7-4.5 3.7h-2.4l6 6.4"
        stroke="#78350F"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Sparkles */}
      <path d="M49 11l1.4 3.6L54 16l-3.6 1.4L49 21l-1.4-3.6L44 16l3.6-1.4L49 11Z" fill="#FEF08A" />
      <circle cx="11" cy="12" r="1.8" fill="#FDE047" />
    </svg>
  );
}

interface CoinsPopupModalProps {
  lang: Lang;
  popup: CoinPopupPayload | null;
  walletBalance: number;
  onClose: () => void;
  onViewWallet: () => void;
  onInviteFriends: () => void;
}

export function CoinsPopupModal({
  lang,
  popup,
  walletBalance = 0,
  onClose,
  onViewWallet,
  onInviteFriends,
}: CoinsPopupModalProps) {
  if (!popup || typeof popup !== 'object') return null;
  const safeWalletBalance = Number(walletBalance ?? 0) || 0;

  const isDelivery = popup.eventType === 'referral_first_delivery';
  const isReferralReg = popup.eventType === 'referral_registration';
  const isRedemption = popup.eventType === 'redemption';

  const Icon = isDelivery ? Trophy : isReferralReg ? Share2 : isRedemption ? Wallet : Gift;
  const primaryText = lang === 'te' && popup.messageTe ? popup.messageTe : popup.message;
  const secondaryEnText = lang === 'te' ? popup.message : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="coin-reward-popup-title"
      onClick={onClose}
      className="fixed inset-0 z-[105] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-3xl bg-white border border-amber-200 shadow-[0_28px_70px_-15px_rgba(15,23,42,0.5)] overflow-hidden animate-[slideUpModal_0.22s_cubic-bezier(0.16,1,0.3,1)]"
      >
        <div className="relative bg-gradient-to-br from-[#0B1120] via-[#172554] to-[#1E3A8A] px-6 py-6 text-white">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close reward popup"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-4 pr-8">
            <div className="w-16 h-16 rounded-2xl bg-amber-400/15 border border-amber-300/40 flex items-center justify-center shrink-0">
              <GoldCoinStackIcon className="w-13 h-13" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-amber-300">
                <Icon className="w-3.5 h-3.5" />
                <span>S Spot Coins</span>
              </div>
              <h2 id="coin-reward-popup-title" className="text-lg sm:text-xl font-extrabold text-white mt-0.5">
                {popup.title}
              </h2>
              <p className="font-mono text-sm font-extrabold tabular-nums text-emerald-300 mt-1">
                {(popup?.coinsDelta ?? 0) > 0 ? `+${popup?.coinsDelta ?? 0}` : (popup?.coinsDelta ?? 0)}{' '}
                {lang === 'te' ? 'కాయిన్స్' : 'Coins'} · Balance: {safeWalletBalance}
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
            <p className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
              {primaryText}
            </p>
            {secondaryEnText && secondaryEnText !== primaryText && (
              <p className="text-xs font-semibold text-amber-900/90 leading-snug">
                {secondaryEnText}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                onClose();
                onViewWallet();
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer tap-spring"
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span>{lang === 'te' ? 'నా కాయిన్స్ చూడండి' : 'View My Coins'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onInviteFriends();
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer tap-spring"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>{lang === 'te' ? 'మిత్రులను ఆహ్వానించండి' : 'Invite Friends'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface NotificationsModalProps {
  isOpen: boolean;
  lang: Lang;
  notifications: CoinNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onOpenWallet: () => void;
}

export function CoinNotificationsModal({
  isOpen,
  lang,
  notifications,
  onClose,
  onMarkAllRead,
  onOpenWallet,
}: NotificationsModalProps) {
  if (!isOpen) return null;
  const t = translations[lang];
  const safeNotifications = (Array.isArray(notifications) ? notifications : []).filter(
    (n): n is CoinNotification => Boolean(n && typeof n === 'object' && n?.id)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.coinsNotificationsTitle}
      onClick={onClose}
      className="fixed inset-0 z-[95] bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-white rounded-t-3xl sm:rounded-3xl border border-slate-200 shadow-2xl max-h-[85vh] flex flex-col overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <Bell className="w-4.5 h-4.5" />
            </div>
            <h2 className="text-base font-extrabold text-slate-900 truncate">
              {t.coinsNotificationsTitle}
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {safeNotifications.some((n) => !n.read) && (
              <button
                type="button"
                onClick={onMarkAllRead}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#2563EB] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>{t.coinsMarkAllReadBtn}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notifications"
              className="w-9 h-9 rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-4 space-y-2.5 flex-1">
          {safeNotifications.length === 0 ? (
            <p className="text-center text-xs sm:text-sm text-slate-500 py-8">
              {t.coinsNoNotificationsMsg}
            </p>
          ) : (
            safeNotifications.map((n) => (
              <div
                key={n.id}
                className={`p-3.5 rounded-2xl border ${
                  n.read
                    ? 'bg-white border-slate-200/80'
                    : 'bg-amber-50/75 border-amber-300/90'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-xs font-bold text-slate-900">{n.title}</p>
                  <span
                    className={`font-mono text-xs font-extrabold tabular-nums shrink-0 ${
                      n.coinsDelta >= 0 ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {n.coinsDelta >= 0 ? `+${n.coinsDelta}` : n.coinsDelta} Coins
                  </span>
                </div>
                <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                  {lang === 'te' && n.messageTe ? n.messageTe : n.message}
                </p>
                <p className="text-[10px] font-mono text-slate-400 mt-1.5">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
            ))
          )}
        </div>

        <div className="p-4 border-t border-slate-100 bg-slate-50/70">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWallet();
            }}
            className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-[#0F172A] hover:bg-slate-800 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            {t.coinsViewMyCoinsBtn}
          </button>
        </div>
      </div>
    </div>
  );
}
