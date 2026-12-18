import {useState} from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Gift,
  LogIn,
  MessageCircle,
  RefreshCw,
  Share2,
  Users,
} from 'lucide-react';
import {translations} from '../i18n';
import type {Lang} from '../types';
import {getCustomerReferralShareUrl} from '../utils/routing';

interface ReferralCoinsAddonCardProps {
  lang: Lang;
  loggedInPhone: string | null;
  referralCode?: string;
  firstDeliveryCoins?: number;
  referralRegCoins?: number;
  welcomeBonusCoins?: number;
  referralsCount?: number;
  completedFirstRideCount?: number;
  variant?: 'dark' | 'light';
  compact?: boolean;
  onOpenLogin?: () => void;
  onOpenReferrals?: () => void;
  onRefreshDashboard?: () => Promise<void> | void;
  onNotify?: (message: string) => void;
}

export function ReferralCoinsAddonCard({
  lang,
  loggedInPhone,
  referralCode = '',
  firstDeliveryCoins = 40,
  referralRegCoins = 20,
  welcomeBonusCoins = 20,
  referralsCount = 0,
  completedFirstRideCount = 0,
  variant = 'dark',
  compact = false,
  onOpenLogin,
  onOpenReferrals,
  onRefreshDashboard,
  onNotify,
}: ReferralCoinsAddonCardProps) {
  const t = translations[lang];
  const [copiedCode, setCopiedCode] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<string>('');

  const cleanCode = referralCode.trim().toUpperCase();
  const hasActiveCode = Boolean(loggedInPhone && cleanCode);
  const referralLink = getCustomerReferralShareUrl(cleanCode);
  const totalPerFriend = referralRegCoins + firstDeliveryCoins;

  const shareMessage = hasActiveCode
    ? lang === 'te'
      ? `S Spot Courier యాప్‌లో నా రెఫరల్ కోడ్ ${cleanCode} తో జాయిన్ అవ్వండి! మీకు ${welcomeBonusCoins} వెల్‌కమ్ కాయిన్స్ వస్తాయి. లింక్: ${referralLink}`
      : `Join S Spot Courier with my referral code ${cleanCode} & get ${welcomeBonusCoins} Welcome Coins! ${referralLink}`
    : '';
  const whatsappUrl = hasActiveCode
    ? `https://wa.me/?text=${encodeURIComponent(shareMessage)}`
    : '';

  const handleCopyCode = () => {
    if (!hasActiveCode) {
      onOpenLogin?.();
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(cleanCode);
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
    onNotify?.(
      lang === 'te'
        ? `రెఫరల్ కోడ్ ${cleanCode} కాపీ అయింది!`
        : `Referral code ${cleanCode} copied!`
    );
  };

  const handleInviteFriend = async () => {
    if (!hasActiveCode) {
      onOpenLogin?.();
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'S Spot Courier — Earn Free Coins',
          text: shareMessage,
          url: referralLink,
        });
        return;
      } catch {
        // Fallback to copying share message if share sheet dismissed/unsupported
      }
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(shareMessage);
    }
    onNotify?.(
      lang === 'te'
        ? 'రెఫరల్ ఆహ్వాన సందేశం కాపీ అయింది — మీ ఫ్రెండ్స్‌కు పంపండి!'
        : 'Referral invite message copied — share it with your friends!'
    );
  };

  const handleCheckRewardStatus = async () => {
    if (!loggedInPhone) {
      onOpenLogin?.();
      return;
    }
    setCheckingStatus(true);
    try {
      await onRefreshDashboard?.();
      const msg =
        lang === 'te'
          ? `మొదటి రైడ్ +${firstDeliveryCoins} Coins రివార్డు యాక్టివ్‌లో ఉంది · ${completedFirstRideCount} ఫ్రెండ్(స్) పూర్తిచేశారు.`
          : `First Ride +${firstDeliveryCoins} Coins reward is Active · ${completedFirstRideCount} completed so far.`;
      setStatusFeedback(msg);
      onNotify?.(msg);
    } finally {
      setCheckingStatus(false);
    }
  };

  const isDark = variant === 'dark';

  return (
    <div
      id="spotReferralAddon"
      className={
        isDark
          ? `rounded-2xl bg-[#0B1120]/70 border border-[#FACC15]/35 text-white ${
              compact ? 'p-2.5 sm:p-3 space-y-2' : 'p-4 space-y-3'
            }`
          : `rounded-2xl bg-slate-50 border border-slate-200 text-slate-900 ${
              compact ? 'p-2.5 sm:p-3 space-y-2' : 'p-4 space-y-3'
            }`
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Gift
            className={`w-4 h-4 shrink-0 ${isDark ? 'text-[#FACC15]' : 'text-[#2563EB]'}`}
            strokeWidth={2.2}
          />
          <h3
            className={`text-xs font-extrabold truncate ${
              isDark ? 'text-[#FDE047]' : 'text-slate-900'
            }`}
          >
            {lang === 'te'
              ? `రెఫరల్ కోడ్ & +${firstDeliveryCoins} కాయిన్స్`
              : `Referral Code & +${firstDeliveryCoins} Coins`}
          </h3>
        </div>
        <span
          className={`inline-flex items-center gap-1 text-[11px] font-bold whitespace-nowrap shrink-0 ${
            hasActiveCode
              ? isDark
                ? 'text-emerald-300'
                : 'text-emerald-700'
              : isDark
                ? 'text-amber-300'
                : 'text-amber-700'
          }`}
        >
          <CheckCircle2 className="w-3 h-3 shrink-0" />
          <span>
            {hasActiveCode
              ? lang === 'te'
                ? 'యాక్టివ్'
                : 'Active'
              : lang === 'te'
                ? 'సైన్ ఇన్ అవసరం'
                : 'Sign in required'}
          </span>
        </span>
      </div>

      <div
        className={`rounded-xl border border-dashed flex ${
          compact
            ? 'p-2.5 flex-wrap items-center justify-between gap-2'
            : 'p-3 flex-col sm:flex-row sm:items-center justify-between gap-3'
        } ${
          isDark
            ? 'bg-white/[0.05] border-[#FACC15]/40'
            : 'bg-white border-slate-300'
        }`}
      >
        <div className="min-w-0">
          <p className={`text-[11px] font-medium ${isDark ? 'text-slate-300' : 'text-slate-500'}`}>
            {t.referralYourCodeLabel}
          </p>
          <p
            className={`font-mono font-black mt-0.5 truncate ${
              hasActiveCode
                ? isDark
                  ? `${compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'} tracking-widest text-[#FDE047]`
                  : `${compact ? 'text-sm sm:text-base' : 'text-base sm:text-lg'} tracking-widest text-slate-900`
                : isDark
                  ? 'text-slate-300 text-xs tracking-normal font-semibold'
                  : 'text-slate-500 text-xs tracking-normal font-semibold'
            }`}
          >
            {hasActiveCode
              ? cleanCode
              : lang === 'te'
                ? 'కోడ్ కోసం సైన్ ఇన్ చేయండి'
                : 'Sign in to get your code'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {hasActiveCode ? (
            <>
              <button
                type="button"
                onClick={handleCopyCode}
                className={`${compact ? 'min-h-[36px] px-2.5 py-1.5' : 'min-h-[44px] px-3.5 py-2'} rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring`}
              >
                {copiedCode ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCode ? (lang === 'te' ? 'కాపీ అయింది' : 'Copied') : lang === 'te' ? 'కాపీ' : 'Copy'}</span>
              </button>

              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`${compact ? 'min-h-[36px] px-2.5 py-1.5' : 'min-h-[44px] px-3.5 py-2'} rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 tap-spring`}
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => void handleInviteFriend()}
                className={`${compact ? 'min-h-[36px] px-2.5 py-1.5' : 'min-h-[44px] px-3.5 py-2'} rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring ${
                  isDark
                    ? 'bg-[#FACC15] hover:bg-[#FDE047] text-slate-950'
                    : 'bg-slate-900 hover:bg-slate-800 text-white'
                }`}
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>{lang === 'te' ? 'ఆహ్వానించండి' : 'Invite'}</span>
              </button>
            </>
          ) : (
            onOpenLogin && (
              <button
                type="button"
                onClick={onOpenLogin}
                className={`${compact ? 'min-h-[36px] px-3 py-1.5 text-[11px]' : 'min-h-[44px] px-4 py-2 text-xs'} rounded-xl bg-gradient-to-r from-[#FACC15] to-[#F59E0B] hover:from-[#FDE047] hover:to-[#FACC15] text-slate-950 font-extrabold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{t.signInWithOtpBtn}</span>
              </button>
            )
          )}
        </div>
      </div>

      {!compact && (
        <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-200' : 'text-slate-600'}`}>
          {lang === 'te'
            ? `ఫ్రెండ్ ఈ కోడ్‌తో చేరితే +${referralRegCoins} Coins, మొదటి బైక్ రైడ్ లేదా కొరియర్ పూర్తయిన వెంటనే +${firstDeliveryCoins} Coins (మొత్తం ${totalPerFriend} Coins) మీ వాలెట్‌కు జమ అవుతాయి.`
            : `Earn +${referralRegCoins} Coins when a friend joins with your code, plus +${firstDeliveryCoins} Coins automatically when their first bike ride or delivery finishes (${totalPerFriend} Coins total).`}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div
          className={`flex items-center gap-1.5 text-[11px] tabular-nums ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span>
            {hasActiveCode
              ? lang === 'te'
                ? `${referralsCount} ఆహ్వానాలు · ${completedFirstRideCount} పూర్తి`
                : `${referralsCount} invited · ${completedFirstRideCount} completed`
              : lang === 'te'
                ? `+${referralRegCoins} జాయిన్ + +${firstDeliveryCoins} మొదటి రైడ్ = +${totalPerFriend} Coins`
                : `+${referralRegCoins} join + +${firstDeliveryCoins} 1st ride = +${totalPerFriend} Coins`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {hasActiveCode && onRefreshDashboard && (
            <button
              type="button"
              onClick={() => void handleCheckRewardStatus()}
              disabled={checkingStatus}
              className={`${compact ? 'min-h-[34px] px-2.5 py-1 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'} rounded-xl font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-60 ${
                isDark
                  ? 'bg-white/10 hover:bg-white/20 text-white border border-white/15'
                  : 'bg-white hover:bg-slate-100 text-slate-800 border border-slate-200'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
              <span>{lang === 'te' ? 'స్టేటస్ చెక్' : 'Check Status'}</span>
            </button>
          )}
          {onOpenReferrals && (
            <button
              type="button"
              onClick={onOpenReferrals}
              className={`${compact ? 'min-h-[34px] px-2.5 py-1 text-[11px]' : 'min-h-[40px] px-3 py-1.5 text-xs'} rounded-xl font-bold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                isDark
                  ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-200 border border-emerald-400/30'
                  : 'bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] border border-blue-200'
              }`}
            >
              <span>{lang === 'te' ? 'ట్రాకింగ్ చూడండి' : 'Track Referrals'}</span>
            </button>
          )}
        </div>
      </div>

      {statusFeedback && (
        <p
          className={`text-xs font-semibold ${
            isDark ? 'text-emerald-300' : 'text-emerald-700'
          }`}
        >
          {statusFeedback}
        </p>
      )}
    </div>
  );
}
