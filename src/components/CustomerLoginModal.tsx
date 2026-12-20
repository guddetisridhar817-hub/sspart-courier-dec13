import {useEffect, useState, type FormEvent} from 'react';
import {
  CheckCircle2,
  Gift,
  LoaderCircle,
  LogOut,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {CARE_DEV_PHONE} from '../constants';
import {registerOrSignInCustomer} from '../customerAuth';
import {translations} from '../i18n';
import type {Lang, UserProfile} from '../types';
import {
  previewReferralCode,
  type VerifyCustomerOtpResponse,
} from '../utils/coinsApi';
import {BrandLogo} from './BrandLogo';

interface CustomerLoginModalProps {
  lang: Lang;
  profile?: UserProfile;
  loggedInPhone: string | null;
  initialReferralCode?: string;
  onLoginSuccess: (payload: {
    phone: string;
    name: string;
    isDeveloperBypass: boolean;
    coins?: number;
    isNewAccount?: boolean;
    referralCode?: string;
  }) => Promise<void> | void;
  onOtpAuthComplete?: (res: VerifyCustomerOtpResponse) => Promise<void> | void;
  onLogout: () => void;
  onBackToHome?: () => void;
  onClose?: () => void;
  isBookingPrompt?: boolean;
}

export function CustomerLoginModal({
  lang,
  profile,
  loggedInPhone,
  initialReferralCode = '',
  onLoginSuccess,
  onLogout,
  onBackToHome,
  onClose,
  isBookingPrompt = false,
}: CustomerLoginModalProps) {
  const t = translations[lang];
  const [nameInput, setNameInput] = useState(profile?.name || '');
  const [phoneInput, setPhoneInput] = useState(
    loggedInPhone ? loggedInPhone.replace(/\D/g, '').slice(-10) : ''
  );
  const [referralInput, setReferralInput] = useState(initialReferralCode.toUpperCase());
  const [referralHint, setReferralHint] = useState<{
    valid: boolean;
    referrerFirstName?: string;
    welcomeBonusCoins?: number;
  } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [changingNumber, setChangingNumber] = useState(false);

  useEffect(() => {
    const clean = referralInput.trim().toUpperCase();
    if (clean.length < 4) {
      setReferralHint(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void previewReferralCode(clean)
        .then((res) => {
          if (!cancelled) {
            setReferralHint(res);
          }
        })
        .catch(() => {
          if (!cancelled) setReferralHint(null);
        });
    }, 280);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [referralInput]);

  const mapAuthError = (err: unknown): string => {
    if (err instanceof Error && err.message) {
      const raw = err.message.trim();
      const low = raw.toLowerCase();
      if (low.includes('permission-denied') || low.includes('permission denied')) {
        return lang === 'te'
          ? 'సైన్ ఇన్ అనుమతి లోపం వచ్చింది. దయచేసి మళ్ళీ ప్రయత్నించండి.'
          : 'Could not complete sign in right now. Please try again.';
      }
      if (low.includes('offline') || low.includes('unavailable') || low.includes('network')) {
        return lang === 'te'
          ? 'ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేసి మళ్ళీ ప్రయత్నించండి.'
          : 'Please check your internet connection and try again.';
      }
      if (!raw.startsWith('{') && !low.includes('request failed') && !low.includes('unexpected html')) {
        return raw;
      }
    }
    return lang === 'te'
      ? 'సైన్ ఇన్ చేయలేకపోయాము. దయచేసి మళ్ళీ ప్రయత్నించండి.'
      : 'Could not sign in. Please try again.';
  };

  const handleDeveloperLogin = async () => {
    setErrorMsg('');
    setSubmitting(true);
    const cleanName = nameInput.trim() || 'Admin / Developer';
    try {
      const record = await registerOrSignInCustomer({
        name: cleanName,
        phone: CARE_DEV_PHONE,
        referralCode: referralInput.trim().toUpperCase(),
      });
      await onLoginSuccess({
        phone: record.phone,
        name: record.name,
        isDeveloperBypass: true,
        isNewAccount: false,
      });
      setChangingNumber(false);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDirectLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '').slice(-10);
    if (digits === CARE_DEV_PHONE) {
      await handleDeveloperLogin();
      return;
    }
    const cleanName = nameInput.trim();
    if (!cleanName) {
      setErrorMsg(t.invalidNameMsg);
      return;
    }
    if (digits.length !== 10) {
      setErrorMsg(t.invalidPhoneMsg);
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const cleanRef = referralInput.trim().toUpperCase();
      const record = await registerOrSignInCustomer({
        name: cleanName,
        phone: digits,
        referralCode: cleanRef,
      });
      await onLoginSuccess({
        phone: record.phone,
        name: record.name,
        isDeveloperBypass: Boolean(record.isDirectDeveloper),
        coins: record.coins,
        isNewAccount: Boolean(record.isNewAccount),
        referralCode: record.referralCode || cleanRef,
      });
      setChangingNumber(false);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const isDevSession = loggedInPhone?.replace(/\D/g, '').slice(-10) === CARE_DEV_PHONE;

  return (
    <div className="max-w-md w-full mx-auto">
      <section className="bento-card p-6 sm:p-8 relative">
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in dialog"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        )}

        {loggedInPhone && !changingNumber ? (
          <div className="space-y-5">
            <div className="flex items-center gap-3 pr-8">
              <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-medium text-emerald-700">
                  {isDevSession
                    ? lang === 'te'
                      ? 'డెవలపర్ / అడ్మిన్ సెషన్ యాక్టివ్'
                      : 'Developer / Admin Session Active'
                    : t.loggedInAccountLabel}
                </p>
                {profile?.name && (
                  <p className="customer-header-name text-base font-bold text-slate-900 mt-0.5 truncate">
                    {profile.name}
                  </p>
                )}
                <p className="customer-header-phone text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  +91 {loggedInPhone}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setChangingNumber(true);
                  setNameInput('');
                  setPhoneInput('');
                  setErrorMsg('');
                }}
                className="min-h-[46px] flex-1 px-4 py-2.5 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-bold shadow-[0_10px_22px_-8px_rgba(37,99,235,0.45)] transition-colors whitespace-nowrap tap-spring cursor-pointer"
              >
                {t.changeNumberBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  onLogout();
                  setChangingNumber(false);
                }}
                className="min-h-[46px] px-4 py-2.5 rounded-2xl border border-slate-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap tap-spring cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>{t.logoutBtn}</span>
              </button>
            </div>

            {onBackToHome && (
              <button
                type="button"
                onClick={onBackToHome}
                className="w-full min-h-[44px] px-4 py-2 rounded-2xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer"
              >
                {t.backToCustomer}
              </button>
            )}
          </div>
        ) : (
          <form onSubmit={handleDirectLoginSubmit} className="space-y-4">
            <div className="flex items-center gap-3 mb-2 pr-8">
              <BrandLogo className="w-12 h-12 border border-slate-200/80 shadow-2xs shrink-0" />
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold text-slate-900 leading-tight">
                  {isBookingPrompt ? t.bookingSignInPromptTitle : t.loginTitle}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5">
                  {isBookingPrompt ? t.bookingSignInPromptSub : t.loginSub}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-[#FFFBEB] border border-[#FACC15] flex items-center gap-2.5 text-xs font-bold text-slate-900">
              <Gift className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {lang === 'te'
                  ? 'కొత్త కస్టమర్లకు సైన్ ఇన్ చేసిన వెంటనే 20 వెల్‌కమ్ కాయిన్స్ క్రెడిట్ అవుతాయి!'
                  : 'New customers receive 20 Welcome Coins right after signing in!'}
              </span>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3 rounded-2xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-800"
              >
                {errorMsg}
              </div>
            )}

            <div>
              <label htmlFor="login-full-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.loginNameLabel}
              </label>
              <input
                id="login-full-name"
                type="text"
                maxLength={100}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  if (errorMsg) setErrorMsg('');
                }}
                placeholder={t.loginNamePlaceholder}
                autoComplete="name"
                className="w-full h-12 px-3.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
            </div>

            <div>
              <label htmlFor="login-phone-number" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.loginPhoneLabel}
              </label>
              <div className="flex items-center gap-2">
                <span className="h-12 px-3.5 rounded-2xl bg-slate-100 border border-slate-200 text-sm font-mono font-semibold text-slate-700 flex items-center shrink-0">
                  +91
                </span>
                <input
                  id="login-phone-number"
                  type="tel"
                  inputMode="numeric"
                  maxLength={13}
                  value={phoneInput}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/\D/g, '');
                    const clean =
                      digits.length >= 12 && digits.startsWith('91')
                        ? digits.slice(2, 12)
                        : digits.length >= 11 && digits.startsWith('0')
                          ? digits.slice(1, 11)
                          : digits.slice(0, 10);
                    setPhoneInput(clean);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={t.loginPhonePlaceholder}
                  autoComplete="tel-national"
                  className="w-full h-12 px-3.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-base font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-referral-code" className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.loginReferralCodeLabel}
              </label>
              <input
                id="login-referral-code"
                type="text"
                maxLength={20}
                value={referralInput}
                onChange={(e) => setReferralInput(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''))}
                placeholder={t.loginReferralCodePlaceholder}
                className="w-full h-11 px-3.5 rounded-2xl bg-slate-50/80 border border-slate-200 text-xs font-mono font-bold tracking-wider uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              {referralHint && referralInput.trim().length >= 4 && (
                <p
                  className={`mt-1.5 text-[11px] font-semibold flex items-center gap-1 ${
                    referralHint.valid ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {referralHint.valid
                      ? lang === 'te'
                        ? `చెల్లుబాటు అయ్యే కోడ్ (${referralHint.referrerFirstName}) — సైన్ ఇన్ తర్వాత మీకు ${referralHint.welcomeBonusCoins ?? 20} కాయిన్స్!`
                        : `Valid code from ${referralHint.referrerFirstName} — you earn ${referralHint.welcomeBonusCoins ?? 20} Welcome Coins!`
                      : lang === 'te'
                        ? 'రెఫరల్ కోడ్ సరిపోలలేదు (మీరు కోడ్ లేకుండా కూడా కొనసాగవచ్చు).'
                        : 'Referral code not found (you can still sign up without a code).'}
                  </span>
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-bold shadow-[0_12px_24px_-8px_rgba(37,99,235,0.45)] transition-colors inline-flex items-center justify-center gap-2 tap-spring cursor-pointer"
            >
              {submitting && <LoaderCircle className="w-4 h-4 animate-spin" />}
              <span>{t.continueSignInBtn}</span>
            </button>

            <div className="pt-2 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => void handleDeveloperLogin()}
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-[#0B1120] hover:bg-[#172554] disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer tap-spring"
              >
                <ShieldCheck className="w-4 h-4 text-[#FACC15] shrink-0" />
                <span>{t.devBypassBtn}</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
                                }


