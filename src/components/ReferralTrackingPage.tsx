import {useState, type FormEvent} from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Gift,
  MessageCircle,
  Send,
  Share2,
  UserPlus,
  Users,
} from 'lucide-react';
import {translations} from '../i18n';
import type {CustomerCoinsDashboard, Lang} from '../types';
import {createCustomerInvite, isApiUnavailableError} from '../utils/coinsApi';
import {getCustomerReferralShareUrl} from '../utils/routing';
import {GoldCoinStackIcon} from './CoinsPopupModal';

interface ReferralTrackingPageProps {
  lang: Lang;
  loggedInPhone: string | null;
  dashboard: CustomerCoinsDashboard | null;
  onBackToHome: () => void;
  onOpenWallet: () => void;
  onOpenLogin: () => void;
  onRefreshDashboard: () => Promise<void> | void;
  onNotify?: (msg: string) => void;
}

export function ReferralTrackingPage({
  lang,
  loggedInPhone,
  dashboard,
  onBackToHome,
  onOpenWallet,
  onOpenLogin,
  onRefreshDashboard,
  onNotify,
}: ReferralTrackingPageProps) {
  const t = translations[lang];
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [friendName, setFriendName] = useState('');
  const [friendPhone, setFriendPhone] = useState('');
  const [savingInvite, setSavingInvite] = useState(false);

  if (!loggedInPhone || !dashboard) {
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

        <section className="bento-card p-6 sm:p-8 text-center space-y-4">
          <GoldCoinStackIcon className="w-16 h-16 mx-auto" />
          <h1 className="text-xl font-extrabold text-slate-900">{t.referralPageTitle}</h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">{t.referralPageSub}</p>
          <button
            type="button"
            onClick={onOpenLogin}
            className="min-h-[46px] px-6 py-2.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold cursor-pointer tap-spring"
          >
            {t.coinsRegisterClaimBtn}
          </button>
        </section>
      </div>
    );
  }

  const referralCode = dashboard?.customer?.referralCode ?? '';
  const referralLink = getCustomerReferralShareUrl(referralCode);
  const settings = dashboard?.settings;
  const regCoins = settings?.referralRegCoins ?? 20;
  const deliveryCoins = settings?.firstDeliveryCoins ?? 40;
  const welcomeCoins = settings?.welcomeBonusCoins ?? 20;
  const walletBalance = dashboard?.wallet?.balance ?? 0;
  const referrals = Array.isArray(dashboard?.referrals)
    ? dashboard.referrals.filter((r) => Boolean(r && typeof r === 'object' && r?.id))
    : [];
  const shareText =
    lang === 'te'
      ? `S Spot Courier యాప్‌లో నా రెఫరల్ కోడ్ ${referralCode} తో జాయిన్ అవ్వండి! మీకు వెంటనే ${welcomeCoins} వెల్‌కమ్ కాయిన్స్ వస్తాయి. లింక్: ${referralLink}`
      : `Join S Spot Courier with my referral code ${referralCode} and get ${welcomeCoins} Welcome Coins on mobile OTP registration! ${referralLink}`;

  const handleCopy = (value: string, type: 'code' | 'link') => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(value);
    }
    if (type === 'code') {
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1600);
    } else {
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 1600);
    }
    onNotify?.(t.techLinkCopiedToast);
  };

  const handleNativeInvite = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'S Spot Courier — Earn Free Coins!',
          text: shareText,
          url: referralLink,
        });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopy(shareText, 'link');
  };

  const handleLogInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!friendName.trim()) return;
    setSavingInvite(true);
    try {
      await createCustomerInvite({
        friendName: friendName.trim(),
        friendPhone: friendPhone.replace(/\D/g, '').slice(-10) || undefined,
      });
      setFriendName('');
      setFriendPhone('');
      await onRefreshDashboard();
      onNotify?.(
        lang === 'te'
          ? 'ఆహ్వానం ట్రాకింగ్‌లో సేవ్ అయింది! ఇప్పుడు WhatsApp లో షేర్ చేయండి.'
          : 'Invite recorded! Share your link via WhatsApp or Social Share.'
      );
    } catch (err) {
      if (isApiUnavailableError(err)) {
        onNotify?.(
          lang === 'te'
            ? 'మీ రెఫరల్ లింక్‌ను నేరుగా WhatsApp లో షేర్ చేయండి!'
            : 'Share your referral link directly on WhatsApp!'
        );
      } else {
        onNotify?.(err instanceof Error ? err.message : 'Could not save invite');
      }
    } finally {
      setSavingInvite(false);
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(shareText)}`;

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
              {t.referralPageTitle}
            </h1>
            <p className="text-xs text-slate-300">{t.referralPageSub}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenWallet}
          className="min-h-[42px] px-4 py-2 rounded-2xl bg-[#FACC15] hover:bg-[#FDE047] text-slate-950 text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 cursor-pointer shadow-sm"
        >
          <Gift className="w-4 h-4 text-slate-950" />
          <span className="font-mono tabular-nums">{walletBalance} Coins</span>
        </button>
      </div>

      {/* Share Code & Link Card */}
      <section className="rounded-3xl bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white p-6 sm:p-8 shadow-xl border-2 border-[#FACC15]/50 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <GoldCoinStackIcon className="w-14 h-14 shrink-0" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                {lang === 'te'
                  ? `ప్రతి మిత్రుడిపై +${regCoins} (చేరినందుకు) +${deliveryCoins} (మొదటి రైడ్ / డెలివరీ) = ${regCoins + deliveryCoins} కాయిన్స్!`
                  : `Earn +${regCoins} + +${deliveryCoins} = ${regCoins + deliveryCoins} Coins per Friend`}
              </p>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                {lang === 'te'
                  ? `మీ మిత్రుడికి ${welcomeCoins} వెల్‌కమ్ కాయిన్స్ వస్తాయి & వారు మొదటి బైక్ రైడ్ లేదా కొరియర్ పూర్తి చేసిన వెంటనే మీకు +${deliveryCoins} Coins జమ అవుతాయి`
                  : `Your friend receives ${welcomeCoins} Welcome Coins on sign-in, and you automatically receive +${deliveryCoins} Coins when they complete their first bike ride or delivery`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer tap-spring"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{t.referralWhatsappShareBtn}</span>
            </a>
            <button
              type="button"
              onClick={() => void handleNativeInvite()}
              className="min-h-[44px] px-4 py-2 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold text-xs sm:text-sm inline-flex items-center gap-2 cursor-pointer tap-spring"
            >
              <Share2 className="w-4 h-4" />
              <span>{t.referralInviteFriendsBtn}</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="p-4 rounded-2xl bg-white/[0.07] border border-white/15 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-slate-300">{t.referralYourCodeLabel}</p>
              <p className="font-mono text-lg sm:text-xl font-black tracking-widest text-amber-300 mt-0.5 truncate">
                {referralCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(referralCode, 'code')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copiedCode ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{t.referralCopyCodeBtn}</span>
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-white/[0.07] border border-white/15 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-slate-300">{t.referralYourLinkLabel}</p>
              <p className="font-mono text-xs text-sky-200 mt-1 truncate">{referralLink}</p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy(referralLink, 'link')}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copiedLink ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              <span>{t.referralCopyLinkBtn}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Optional Track Invitation Sent + Progress List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-4 bento-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <UserPlus className="w-4.5 h-4.5 text-[#2563EB]" />
            <h2 className="text-base font-extrabold text-slate-900">
              {lang === 'te' ? 'ఆహ్వానం నమోదు చేయండి' : 'Log Friend Invite'}
            </h2>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            {lang === 'te'
              ? 'మీరు ఆహ్వానించే మిత్రుడి పేరు నమోదు చేసి "ఆహ్వానం పంపబడింది" స్టేజ్‌ను ట్రాక్ చేయండి.'
              : 'Optionally record a friend before sharing on WhatsApp to track Stage 1 ("Invitation Sent").'}
          </p>
          <form onSubmit={handleLogInvite} className="space-y-3">
            <input
              type="text"
              required
              maxLength={80}
              value={friendName}
              onChange={(e) => setFriendName(e.target.value)}
              placeholder={lang === 'te' ? 'మిత్రుడి పేరు (ఉదా: సురేష్)' : 'Friend Name (e.g. Suresh)'}
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              value={friendPhone}
              onChange={(e) => setFriendPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={
                lang === 'te' ? 'మొబైల్ నంబర్ (ఐచ్ఛికం)' : '10-digit Mobile (Optional)'
              }
              className="w-full h-11 px-3 rounded-xl border border-slate-200 text-sm font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            />
            <button
              type="submit"
              disabled={savingInvite}
              className="w-full min-h-[44px] px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{lang === 'te' ? 'ఆహ్వానం సేవ్ చేయి' : 'Save & Track Invite'}</span>
            </button>
          </form>
        </section>

        <section className="lg:col-span-8 bento-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="w-4.5 h-4.5 text-emerald-600" />
              <h2 className="text-base font-extrabold text-slate-900">{t.referralProgressTitle}</h2>
            </div>
            <span className="font-mono text-xs font-bold text-slate-500">
              {referrals.length}
            </span>
          </div>

          {referrals.length === 0 ? (
            <p className="py-10 text-center text-xs sm:text-sm text-slate-500">
              {t.referralNoInvitesMsg}
            </p>
          ) : (
            <div className="space-y-3.5">
              {referrals.map((ref) => {
                const step1Done = true;
                const step2Done =
                  ref.status === 'registered' || ref.status === 'completed_first_delivery';
                const step3Done = ref.status === 'completed_first_delivery';

                return (
                  <article
                    key={ref.id}
                    className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-sm font-extrabold text-slate-900">
                          {ref.referredName}{' '}
                          <span className="font-mono text-xs font-semibold text-slate-500">
                            · {ref.referredPhoneMasked}
                          </span>
                        </p>
                        <p className="text-[11px] font-mono text-slate-500 mt-0.5">
                          {new Date(ref.registeredAt || ref.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <span className="font-mono text-xs font-extrabold text-emerald-700">
                        +
                        {(ref.registrationRewardCredited ? ref.registrationRewardCoins : 0) +
                          (ref.deliveryRewardCredited ? ref.deliveryRewardCoins : 0)}{' '}
                        / {ref.registrationRewardCoins + ref.deliveryRewardCoins} Coins
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                          step1Done
                            ? 'bg-blue-50 border-blue-200 text-blue-900'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#2563EB] shrink-0" />
                        <span>{t.referralStageInvited}</span>
                      </div>

                      <div
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                          step2Done
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        {step2Done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span>{t.referralStageRegistered}</span>
                      </div>

                      <div
                        className={`p-2.5 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                          step3Done
                            ? 'bg-amber-50 border-amber-300 text-amber-950'
                            : 'bg-white border-slate-200 text-slate-500'
                        }`}
                      >
                        {step3Done ? (
                          <CheckCircle2 className="w-4 h-4 text-amber-600 shrink-0" />
                        ) : (
                          <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                        <span>{t.referralStageFirstDelivery}</span>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
