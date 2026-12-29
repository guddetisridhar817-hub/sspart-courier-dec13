import {useState} from 'react';
import {CheckCircle2, Copy, ExternalLink, IndianRupee, Loader2, ShieldCheck, X} from 'lucide-react';
import type {Lang} from '../types';
import {
  activateCaptainMonthlyPlan,
  buildUpiIntentUrl,
  CAPTAIN_MONTHLY_PLAN,
  isValidUtr,
} from '../utils/captainRecharge';

interface CaptainRechargeModalProps {
  isOpen: boolean;
  lang: Lang;
  captainDocId: string;
  captainDisplayId: string;
  collectionName?: string;
  onClose: () => void;
  onActivated: (expiresAt: number, utr: string) => void;
  onNotify?: (msg: string) => void;
}

export function CaptainRechargeModal({
  isOpen,
  lang,
  captainDocId,
  captainDisplayId,
  collectionName,
  onClose,
  onActivated,
  onNotify,
}: CaptainRechargeModalProps) {
  const [utr, setUtr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const upiIntentUrl = buildUpiIntentUrl(captainDisplayId || captainDocId);

  const handleCopyUpi = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(CAPTAIN_MONTHLY_PLAN.upiId);
    }
    setCopied(true);
    onNotify?.(
      lang === 'te'
        ? `UPI ID కాపీ అయ్యింది: ${CAPTAIN_MONTHLY_PLAN.upiId}`
        : `Copied UPI ID: ${CAPTAIN_MONTHLY_PLAN.upiId}`
    );
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleActivate = async () => {
    const trimmed = utr.trim();
    if (!isValidUtr(trimmed)) {
      setErrorMsg(
        lang === 'te'
          ? 'సరైన 12-అంకెల UTR / Transaction Reference నంబర్ ఎంటర్ చేయండి.'
          : 'Please enter a valid 12-digit UTR or 8–22 char transaction reference.'
      );
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    try {
      const expiresAt = await activateCaptainMonthlyPlan(captainDocId, trimmed, collectionName);
      onActivated(expiresAt, trimmed);
      setUtr('');
    } catch {
      setErrorMsg(
        lang === 'te'
          ? 'ప్లాన్ యాక్టివేట్ చేయడంలో సమస్య వచ్చింది. మళ్లీ ప్రయత్నించండి.'
          : 'Could not activate plan right now. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="captain-recharge-title"
      onClick={onClose}
      className="fixed inset-0 z-[95] bg-slate-950/75 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl bg-white border border-emerald-200 shadow-2xl overflow-hidden"
      >
        <div className="bg-[#0d5c2d] text-white px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#f6c41c] text-[#0d2244] flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5" strokeWidth={2.5} />
            </div>
            <div className="min-w-0">
              <h2 id="captain-recharge-title" className="text-base font-black truncate">
                {lang === 'te' ? '₹399 నెలవారీ రీఛార్జ్ ప్లాన్' : '₹399 Monthly Captain Plan'}
              </h2>
              <p className="text-xs text-emerald-100 mt-0.5">
                {lang === 'te'
                  ? '30 రోజుల చెల్లుబాటు · ఆన్‌లైన్ డ్యూటీ కోసం'
                  : '30 days validity · Required for Online Duty'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close recharge modal"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="rounded-2xl bg-[#e8f4ea] border border-emerald-200 p-4 space-y-2">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#1b4332]">
              <span>{lang === 'te' ? 'UPI ID చెల్లించండి' : 'Pay to UPI ID'}</span>
              <span className="font-mono font-black text-[#0d5c2d]">₹{CAPTAIN_MONTHLY_PLAN.amountInr}</span>
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl bg-white border border-emerald-200 px-3 py-2">
              <span className="font-mono text-sm font-black text-slate-900 truncate">
                {CAPTAIN_MONTHLY_PLAN.upiId}
              </span>
              <button
                type="button"
                onClick={handleCopyUpi}
                className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-emerald-100 hover:bg-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-900 cursor-pointer"
              >
                {copied ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <a
              href={upiIntentUrl}
              className="mt-1 w-full min-h-[44px] rounded-xl bg-[#0d5c2d] hover:bg-[#094722] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm tap-spring"
            >
              <span>
                {lang === 'te'
                  ? `UPI యాప్‌లో ₹${CAPTAIN_MONTHLY_PLAN.amountInr} చెల్లించండి`
                  : `Pay ₹${CAPTAIN_MONTHLY_PLAN.amountInr} via UPI App`}
              </span>
              <ExternalLink className="w-4 h-4 text-[#f6c41c]" />
            </a>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-800">
              {lang === 'te'
                ? 'పేమెంట్ తర్వాత 12-అంకెల UTR నంబర్ నమోదు చేయండి'
                : 'Enter 12-digit UTR / Transaction Ref after payment'}
            </label>
            <input
              type="text"
              value={utr}
              onChange={(e) => {
                setUtr(e.target.value);
                if (errorMsg) setErrorMsg('');
              }}
              placeholder="e.g. 436123456789"
              className="w-full h-11 rounded-xl border border-slate-300 px-3 text-[16px] font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            {errorMsg && <p className="text-xs font-bold text-rose-600">{errorMsg}</p>}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleActivate()}
            className="w-full min-h-[46px] rounded-xl bg-[#f6c41c] hover:bg-[#eab308] disabled:opacity-60 text-[#0d2244] text-sm font-black inline-flex items-center justify-center gap-2 cursor-pointer tap-spring"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ShieldCheck className="w-4 h-4" />
            )}
            <span>
              {submitting
                ? lang === 'te'
                  ? 'యాక్టివేట్ అవుతోంది...'
                  : 'Activating...'
                : lang === 'te'
                  ? '₹399 ప్లాన్ యాక్టివేట్ చేయండి'
                  : 'Activate 30-Day Plan'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
