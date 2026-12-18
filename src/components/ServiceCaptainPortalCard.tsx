import {useEffect, useState, type FormEvent} from 'react';
import {AlertTriangle, Bike, CheckCircle2, KeyRound, ShieldCheck, Wrench} from 'lucide-react';
import {CARE_PHONE} from '../constants';
import type {Lang, PartnerProfile, ServiceCaptain, ServiceCaptainType} from '../types';

interface ServiceCaptainPortalCardProps {
  lang: Lang;
  isSubmitting?: boolean;
  requestedMode?: 'register' | 'login';
  modeRequestNonce?: number;
  defaultServiceType?: ServiceCaptainType;
  onRegisterServiceCaptain?: (payload: {
    name: string;
    phone: string;
    serviceType: ServiceCaptainType;
    vehicleNo: string;
  }) => Promise<{ok: boolean; captain?: ServiceCaptain; error?: string}>;
  onLoginServiceCaptain?: (payload: {
    phone: string;
    vehicleNo: string;
  }) => Promise<{ok: boolean; partner?: PartnerProfile; error?: string}>;
}

export function ServiceCaptainPortalCard({
  lang,
  isSubmitting = false,
  requestedMode,
  modeRequestNonce = 0,
  defaultServiceType = 'Delivery Captain',
  onRegisterServiceCaptain,
  onLoginServiceCaptain,
}: ServiceCaptainPortalCardProps) {
  const [mode, setMode] = useState<'register' | 'login'>(requestedMode ?? 'register');

  const [capRegName, setCapRegName] = useState('');
  const [capRegPhone, setCapRegPhone] = useState('');
  const [capRegType, setCapRegType] = useState<ServiceCaptainType>(defaultServiceType);
  const [capRegVehicle, setCapRegVehicle] = useState('');

  const [capLoginPhone, setCapLoginPhone] = useState('');
  const [capLoginVehicle, setCapLoginVehicle] = useState('');

  const [statusMessage, setStatusMessage] = useState<{ok: boolean; text: string} | null>(null);

  useEffect(() => {
    if (!modeRequestNonce || !requestedMode) return;
    setMode(requestedMode);
    setCapRegType(defaultServiceType);
    setStatusMessage(null);
  }, [modeRequestNonce, requestedMode, defaultServiceType]);

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const name = capRegName.trim();
    const phone = capRegPhone.replace(/\D/g, '').slice(-10);
    const vehicleNo = capRegVehicle.trim().toUpperCase();

    if (!name || phone.length !== 10 || vehicleNo.length < 2) {
      setStatusMessage({
        ok: false,
        text:
          lang === 'te'
            ? 'దయచేసి పేరు, 10 అంకెల మొబైల్ నంబర్ మరియు వాహన / ఐడి నంబర్ నమోదు చేయండి.'
            : 'Please enter full name, 10-digit mobile number, and Vehicle / ID number.',
      });
      return;
    }

    if (!onRegisterServiceCaptain) return;
    const res = await onRegisterServiceCaptain({
      name,
      phone,
      serviceType: capRegType,
      vehicleNo,
    });

    if (res.ok && res.captain) {
      setStatusMessage({
        ok: true,
        text:
          lang === 'te'
            ? `సర్వీస్ కెప్టెన్ (${res.captain.name} · ${res.captain.captainId}) రిజిస్ట్రేషన్ నమోదైంది! అప్రూవల్ తర్వాత లాగిన్ అవ్వవచ్చు.`
            : `Service Captain (${res.captain.name} · ${res.captain.captainId}) registration submitted! You can sign in after Care approval.`,
      });
      setCapLoginPhone(phone);
      setCapLoginVehicle(vehicleNo);
      setCapRegName('');
      setCapRegPhone('');
      setCapRegVehicle('');
    } else {
      setStatusMessage({
        ok: false,
        text:
          res.error ||
          (lang === 'te'
            ? 'రిజిస్ట్రేషన్ సేవ్ చేయడంలో సమస్య వచ్చింది.'
            : 'Could not submit registration.'),
      });
    }
  };

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    const phone = capLoginPhone.replace(/\D/g, '').slice(-10);
    const vehicleNo = capLoginVehicle.trim().toUpperCase();

    if (phone.length !== 10 || !vehicleNo) {
      setStatusMessage({
        ok: false,
        text:
          lang === 'te'
            ? 'దయచేసి రిజిస్టర్డ్ 10 అంకెల మొబైల్ నంబర్ మరియు వాహన / ఐడి నంబర్ నమోదు చేయండి.'
            : 'Please enter registered 10-digit mobile number and Vehicle / ID number.',
      });
      return;
    }

    if (!onLoginServiceCaptain) return;
    const res = await onLoginServiceCaptain({phone, vehicleNo});
    if (res.ok) {
      setStatusMessage({
        ok: true,
        text:
          lang === 'te'
            ? `స్వాగతం ${res.partner?.name || 'Service Captain'}! డ్యాష్‌బోర్డ్ ఓపెన్ అవుతోంది...`
            : `Welcome ${res.partner?.name || 'Service Captain'}! Opening your dashboard...`,
      });
    } else {
      setStatusMessage({
        ok: false,
        text:
          res.error ||
          (lang === 'te'
            ? 'లాగిన్ విఫలమైంది. దయచేసి వివరాలు సరిచూసుకోండి.'
            : 'Sign in failed. Please check your details.'),
      });
    }
  };

  return (
    <div className="max-w-xl mx-auto bento-card p-5 sm:p-7 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight">
            {lang === 'te' ? 'సర్వీస్ కెప్టెన్ పోర్టల్' : 'Service Captain Portal'}
          </h2>
          <p className="text-xs text-slate-600 mt-0.5">
            {lang === 'te'
              ? 'బైక్ రైడ్, డెలివరీ మరియు టెక్నీషియన్ కెప్టెన్ తక్షణ రిజిస్ట్రేషన్ & లాగిన్'
              : 'Quick onboarding & sign in for Bike Ride, Delivery, and Technician Captains'}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FACC15] border border-amber-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0">
          <ShieldCheck className="w-3.5 h-3.5 text-slate-950" />
          <span>Service Captain</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setStatusMessage(null);
          }}
          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer tap-spring ${
            mode === 'register'
              ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
          }`}
        >
          <Bike className="w-4 h-4 shrink-0" />
          <span>{lang === 'te' ? 'సర్వీస్ కెప్టెన్ రిజిస్ట్రేషన్' : 'Captain Registration'}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMode('login');
            setStatusMessage(null);
          }}
          className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer tap-spring ${
            mode === 'login'
              ? 'bg-[#2563EB] text-white border-[#2563EB] shadow-xs'
              : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-blue-50'
          }`}
        >
          <KeyRound className="w-4 h-4 shrink-0" />
          <span>{lang === 'te' ? 'సర్వీస్ కెప్టెన్ లాగిన్' : 'Captain Login'}</span>
        </button>
      </div>

      {statusMessage && (
        <div
          role={statusMessage.ok ? 'status' : 'alert'}
          className={`p-3.5 rounded-xl border text-xs font-bold flex items-start gap-2 ${
            statusMessage.ok
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          {statusMessage.ok ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {mode === 'register' ? (
        <form onSubmit={(e) => void handleRegisterSubmit(e)} className="space-y-3.5">
          <div>
            <label htmlFor="capRegName" className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'te' ? 'సర్వీస్ కెప్టెన్ పేరు' : 'Service Captain Name'}
            </label>
            <input
              id="capRegName"
              type="text"
              required
              maxLength={100}
              value={capRegName}
              onChange={(e) => setCapRegName(e.target.value)}
              placeholder={lang === 'te' ? 'మీ పూర్తి పేరు' : 'Your full name'}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>

          <div>
            <label htmlFor="capRegPhone" className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'te' ? 'మొబైల్ నంబర్' : 'Mobile Number'}
            </label>
            <input
              id="capRegPhone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={capRegPhone}
              onChange={(e) => setCapRegPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={lang === 'te' ? '10 అంకెల మొబైల్ నంబర్' : '10-digit mobile number'}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>

          <div>
            <label htmlFor="capRegType" className="block text-xs font-bold text-slate-700 mb-1.5">
              {lang === 'te' ? 'సర్వీస్ రకం' : 'Service Type'}
            </label>
            <select
              id="capRegType"
              value={capRegType}
              onChange={(e) => setCapRegType(e.target.value as ServiceCaptainType)}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            >
              <option value="Bike Ride Captain">
                {lang === 'te' ? 'బైక్ రైడ్ కెప్టెన్ (Bike Ride Captain)' : 'Bike Ride Captain'}
              </option>
              <option value="Delivery Captain">
                {lang === 'te' ? 'డెలివరీ కెప్టెన్ (Delivery Captain)' : 'Delivery Captain'}
              </option>
              <option value="Technician Captain">
                {lang === 'te' ? 'టెక్నీషియన్ కెప్టెన్ (Technician Captain)' : 'Technician Captain'}
              </option>
            </select>
          </div>

          <div>
            <label
              htmlFor="capRegVehicle"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              {lang === 'te' ? 'వాహన / ఐడి నంబర్' : 'Vehicle / ID Number'}
            </label>
            <input
              id="capRegVehicle"
              type="text"
              required
              maxLength={30}
              value={capRegVehicle}
              onChange={(e) => setCapRegVehicle(e.target.value.toUpperCase())}
              placeholder={
                lang === 'te'
                  ? 'ఉదా: TS07 AB 1234 లేదా స్కిల్ ఐడి'
                  : 'e.g. TS07 AB 1234 or Skill ID'
              }
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-sm font-extrabold transition-colors cursor-pointer tap-spring"
          >
            {isSubmitting
              ? lang === 'te'
                ? 'నమోదు అవుతోంది...'
                : 'Submitting...'
              : lang === 'te'
                ? 'సర్వీస్ కెప్టెన్‌గా రిజిస్టర్ అవ్వండి'
                : 'Register as Service Captain'}
          </button>
        </form>
      ) : (
        <form onSubmit={(e) => void handleLoginSubmit(e)} className="space-y-3.5">
          <div>
            <label
              htmlFor="capLoginPhone"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              {lang === 'te' ? 'రిజిస్టర్డ్ మొబైల్ నంబర్' : 'Registered Mobile Number'}
            </label>
            <input
              id="capLoginPhone"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={capLoginPhone}
              onChange={(e) => setCapLoginPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder={lang === 'te' ? '10 అంకెల మొబైల్ నంబర్' : '10-digit mobile number'}
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>

          <div>
            <label
              htmlFor="capLoginVehicle"
              className="block text-xs font-bold text-slate-700 mb-1.5"
            >
              {lang === 'te' ? 'వాహన / ఐడి నంబర్' : 'Vehicle / ID Number'}
            </label>
            <input
              id="capLoginVehicle"
              type="text"
              required
              maxLength={30}
              value={capLoginVehicle}
              onChange={(e) => setCapLoginVehicle(e.target.value.toUpperCase())}
              placeholder={
                lang === 'te'
                  ? 'రిజిస్ట్రేషన్‌లో ఇచ్చిన నంబర్'
                  : 'Vehicle or ID number used in registration'
              }
              className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0284C7]"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] disabled:bg-slate-400 text-white text-sm font-extrabold transition-colors cursor-pointer tap-spring"
          >
            {isSubmitting
              ? lang === 'te'
                ? 'తనిఖీ చేస్తోంది...'
                : 'Signing In...'
              : lang === 'te'
                ? 'సర్వీస్ కెప్టెన్ లాగిన్'
                : 'Service Captain Login'}
          </button>

          <p className="text-[11px] text-slate-500 flex items-center gap-1.5 pt-1">
            <Wrench className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>
              {lang === 'te'
                ? `అప్రూవల్ కోసం కస్టమర్ కేర్: ${CARE_PHONE}`
                : `Customer Care for Approval: ${CARE_PHONE}`}
            </span>
          </p>
        </form>
      )}
    </div>
  );
}
