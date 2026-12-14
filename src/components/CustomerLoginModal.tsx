import {useState, type FormEvent} from 'react';
import {CheckCircle2, LoaderCircle, LogOut, ShieldCheck, X} from 'lucide-react';
import {CARE_DEV_PHONE} from '../constants';
import {translations} from '../i18n';
import type {Lang, UserProfile} from '../types';
import {BrandLogo} from './BrandLogo';

interface CustomerLoginModalProps {
  lang: Lang;
  profile?: UserProfile;
  loggedInPhone: string | null;
  onLoginSuccess: (payload: {phone: string; name: string; isDeveloperBypass: boolean}) => Promise<void> | void;
  onLogout: () => void;
  onBackToHome?: () => void;
  onClose?: () => void;
  isBookingPrompt?: boolean;
}

export function CustomerLoginModal({
  lang,
  profile,
  loggedInPhone,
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
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [changingNumber, setChangingNumber] = useState(false);

  const mapAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err && typeof err.code === 'string'
        ? err.code
        : '';
    switch (code) {
      case 'auth/operation-not-allowed':
        return t.phoneAuthDisabledMsg;
      case 'auth/unauthorized-domain':
        return t.phoneAuthDomainErrorMsg;
      case 'auth/billing-not-enabled':
        return t.phoneAuthBillingErrorMsg;
      case 'auth/too-many-requests':
        return t.phoneAuthTooManyMsg;
      case 'auth/invalid-phone-number':
        return t.invalidPhoneMsg;
      case 'auth/invalid-verification-code':
        return t.wrongOtpMsg;
      case 'auth/code-expired':
      case 'auth/session-expired':
        return t.otpExpiredMsg;
      default:
        return err instanceof Error && err.message ? err.message : t.wrongOtpMsg;
    }
  };

  const handleDeveloperLogin = async () => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onLoginSuccess({
        phone: CARE_DEV_PHONE,
        name: nameInput.trim() || 'S Spot Developer',
        isDeveloperBypass: true,
      });
      setChangingNumber(false);
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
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
      await onLoginSuccess({phone: digits, name: cleanName, isDeveloperBypass: false});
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
          <form onSubmit={handleSubmit} className="space-y-4">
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
