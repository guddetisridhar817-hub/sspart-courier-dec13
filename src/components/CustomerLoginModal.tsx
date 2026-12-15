import {useEffect, useState, type FormEvent} from 'react';
import {
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type ConfirmationResult,
} from 'firebase/auth';
import {
  CheckCircle2,
  Gift,
  KeyRound,
  LoaderCircle,
  LogOut,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {CARE_DEV_PHONE} from '../constants';
import {auth} from '../firebase';
import {translations} from '../i18n';
import type {Lang, UserProfile} from '../types';
import {
  previewReferralCode,
  type VerifyCustomerOtpResponse,
} from '../utils/coinsApi';
import {BrandLogo} from './BrandLogo';

declare global {
  interface Window {
    sspartRecaptchaVerifier?: RecaptchaVerifier | null;
  }
}

interface CustomerLoginModalProps {
  lang: Lang;
  profile?: UserProfile;
  loggedInPhone: string | null;
  initialReferralCode?: string;
  onLoginSuccess: (payload: {phone: string; name: string; isDeveloperBypass: boolean}) => Promise<void> | void;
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
  onOtpAuthComplete,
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
  const [otpStep, setOtpStep] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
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

  useEffect(() => {
    return () => {
      if (window.sspartRecaptchaVerifier) {
        try {
          window.sspartRecaptchaVerifier.clear();
        } catch {
          // ignore cleanup errors
        }
        window.sspartRecaptchaVerifier = null;
      }
    };
  }, []);

  const mapAuthError = (err: unknown): string => {
    const code = (err as {code?: string})?.code || '';
    if (code === 'auth/invalid-phone-number') {
      return t.invalidPhoneMsg;
    }
    if (code === 'auth/too-many-requests') {
      return lang === 'te'
        ? 'చాలా ఎక్కువ ప్రయత్నాలు జరిగాయి. కొద్దిసేపటి తర్వాత మళ్లీ ప్రయత్నించండి.'
        : 'Too many requests. Please try again after a short while.';
    }
    if (code === 'auth/quota-exceeded' || code === 'auth/billing-not-enabled') {
      return lang === 'te'
        ? 'ప్రస్తుతం SMS OTP సర్వీస్ లిమిట్ లేదా బిల్లింగ్ చెక్ చేయాలి. Firebase Console సెట్టింగ్స్ చూడండి.'
        : 'SMS OTP quota or billing needs to be checked in Firebase Console.';
    }
    if (code === 'auth/invalid-verification-code' || code === 'auth/code-expired') {
      return t.wrongOtpMsg;
    }
    if (err instanceof Error && err.message && !err.message.includes('405')) {
      return err.message;
    }
    return lang === 'te'
      ? 'OTP పంపడంలో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.'
      : 'Unable to send OTP right now. Please try again.';
  };

  const getOrCreateRecaptcha = (): RecaptchaVerifier => {
    if (!window.sspartRecaptchaVerifier) {
      window.sspartRecaptchaVerifier = new RecaptchaVerifier(auth, 'firebase-recaptcha-container', {
        size: 'invisible',
      });
    }
    return window.sspartRecaptchaVerifier;
  };

  const triggerFirebasePhoneOtp = async (digits: string) => {
    const verifier = getOrCreateRecaptcha();
    const result = await signInWithPhoneNumber(auth, `+91${digits}`, verifier);
    setConfirmationResult(result);
    setOtpStep(true);
    setOtpInput('');
  };

  const completeVerifiedSession = async (
    digits: string,
    cleanName: string,
    isDeveloperBypass: boolean,
    uid?: string
  ) => {
    if (onOtpAuthComplete) {
      await onOtpAuthComplete({
        ok: true,
        phone: digits,
        name: cleanName,
        uid,
        isDeveloperBypass,
      } as unknown as VerifyCustomerOtpResponse);
    }
    await onLoginSuccess({phone: digits, name: cleanName, isDeveloperBypass});
    setChangingNumber(false);
    setOtpStep(false);
    setOtpInput('');
    setConfirmationResult(null);
  };

  const handleDeveloperLogin = async () => {
    setErrorMsg('');
    setSubmitting(true);
    const cleanName = nameInput.trim() || 'S Spot Developer';
    try {
      await completeVerifiedSession(CARE_DEV_PHONE, cleanName, true);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendOtpSubmit = async (e: FormEvent) => {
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
      await triggerFirebasePhoneOtp(digits);
    } catch (err) {
      if (window.sspartRecaptchaVerifier) {
        try {
          window.sspartRecaptchaVerifier.clear();
        } catch {
          // ignore
        }
        window.sspartRecaptchaVerifier = null;
      }
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const digits = phoneInput.replace(/\D/g, '').slice(-10);
    const cleanName = nameInput.trim() || 'S Spot Customer';
    const cleanOtp = otpInput.replace(/\D/g, '').slice(0, 6);
    if (cleanOtp.length !== 6) {
      setErrorMsg(t.invalidOtpFormatMsg);
      return;
    }
    if (!confirmationResult) {
      setErrorMsg(lang === 'te' ? 'ముందుగా Mobile OTP పంపండి.' : 'Please send Mobile OTP first.');
      return;
    }
    setErrorMsg('');
    setSubmitting(true);
    try {
      const credential = await confirmationResult.confirm(cleanOtp);
      await completeVerifiedSession(digits, cleanName, false, credential.user.uid);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    const digits = phoneInput.replace(/\D/g, '').slice(-10);
    if (digits.length !== 10) return;
    setErrorMsg('');
    setSubmitting(true);
    try {
      await triggerFirebasePhoneOtp(digits);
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
                  <p className="text-base font-bold text-slate-900 mt-0.5 truncate">
                    {profile.name}
                  </p>
                )}
                <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                  +91 {loggedInPhone}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setChangingNumber(true);
                  setOtpStep(false);
                  setNameInput('');
                  setPhoneInput('');
                  setOtpInput('');
                  setConfirmationResult(null);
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
        ) : otpStep ? (
          <form onSubmit={handleVerifyOtpSubmit} className="space-y-4">
            <div className="flex items-center gap-3 mb-1 pr-8">
              <BrandLogo className="w-12 h-12 border border-slate-200/80 shadow-2xs shrink-0" />
              <div className="min-w-0">
                <h1 className="text-lg font-extrabold text-slate-900 leading-tight">
                  {t.loginOtpCodeLabel}
                </h1>
                <p className="text-xs text-slate-500 mt-0.5 font-mono tabular-nums">
                  +91 {phoneInput} · {nameInput.trim()}
                </p>
              </div>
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
              <label htmlFor="login-otp-code" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {t.enterOtpLabel}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="login-otp-code"
                  type="tel"
                  inputMode="numeric"
                  maxLength={6}
                  autoFocus
                  value={otpInput}
                  onChange={(e) => {
                    setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder={t.otpPlaceholder}
                  className="w-full h-12 pl-10 pr-4 rounded-2xl bg-slate-50/80 border border-slate-200 text-center text-lg font-mono font-bold tracking-[0.3em] tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white text-sm font-bold shadow-[0_12px_24px_-8px_rgba(5,150,105,0.45)] transition-colors inline-flex items-center justify-center gap-2 tap-spring cursor-pointer"
            >
              {submitting && <LoaderCircle className="w-4 h-4 animate-spin" />}
              <span>{t.loginVerifyOtpBtn}</span>
            </button>

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleResendOtp()}
                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#2563EB] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{t.resendOtpBtn}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpStep(false);
                  setOtpInput('');
                  setConfirmationResult(null);
                  setErrorMsg('');
                }}
                className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
              >
                {t.changeNumberBtn}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleSendOtpSubmit} className="space-y-4">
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

            <div className="p-3 rounded-2xl bg-amber-50 border border-amber-200 flex items-center gap-2.5 text-xs font-bold text-amber-950">
              <Gift className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                {lang === 'te'
                  ? 'కొత్త కస్టమర్లకు OTP వెరిఫికేషన్ తర్వాత 20 వెల్‌కమ్ కాయిన్స్ వెంటనే క్రెడిట్ అవుతాయి!'
                  : 'New customers receive 20 Welcome Coins right after Mobile OTP verification!'}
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
                        ? `చెల్లుబాటు అయ్యే కోడ్ (${referralHint.referrerFirstName}) — OTP తర్వాత మీకు ${referralHint.welcomeBonusCoins ?? 20} కాయిన్స్!`
                        : `Valid code from ${referralHint.referrerFirstName} — you earn ${referralHint.welcomeBonusCoins ?? 20} Welcome Coins!`
                      : lang === 'te'
                        ? 'రెఫరల్ కోడ్ సరిపోలలేదు (మీరు కోడ్ లేకుండా కూడా కొనసాగవచ్చు).'
                        : 'Referral code not found (you can still sign up without a code).'}
                  </span>
                </p>
              )}
            </div>

            <div id="firebase-recaptcha-container" />

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[50px] px-5 py-3 rounded-2xl bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 text-white text-sm font-bold shadow-[0_12px_24px_-8px_rgba(37,99,235,0.45)] transition-colors inline-flex items-center justify-center gap-2 tap-spring cursor-pointer"
            >
              {submitting && <LoaderCircle className="w-4 h-4 animate-spin" />}
              <span>{t.loginSendOtpBtn}</span>
            </button>

            <div className="pt-2 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => void handleDeveloperLogin()}
                disabled={submitting}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer tap-spring"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>{t.devBypassBtn}</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}

