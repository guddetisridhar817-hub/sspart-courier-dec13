import React, {useState} from 'react';
import {AlertTriangle, Search, Trash2} from 'lucide-react';
import type {Lang} from '../types';
import {
  purgeAllTestPhoneBookingsAcrossCollections,
  TEST_DRIVER_PHONE,
  type PurgeAllTestBookingsResult,
} from '../utils/purgeTestBookings';

interface AdminTestBookingsPurgeCardProps {
  lang: Lang;
  onNotify?: (message: string) => void;
  onPurgeComplete?: () => Promise<void> | void;
}

export const AdminTestBookingsPurgeCard: React.FC<AdminTestBookingsPurgeCardProps> = ({
  lang,
  onNotify,
  onPurgeComplete,
}) => {
  const [phoneInput, setPhoneInput] = useState(TEST_DRIVER_PHONE);
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastResult, setLastResult] = useState<PurgeAllTestBookingsResult | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const normalizedPhone = phoneInput.replace(/\D/g, '').slice(-10);

  const handleRunScan = async (dryRun: boolean) => {
    setErrorMsg('');
    if (normalizedPhone.length !== 10) {
      setErrorMsg(
        lang === 'te'
          ? 'దయచేసి సరైన 10 అంకెల టెస్ట్ ఫోన్ నంబర్ నమోదు చేయండి.'
          : 'Please enter a valid 10-digit test phone number.'
      );
      return;
    }

    setBusy(true);
    try {
      const res = await purgeAllTestPhoneBookingsAcrossCollections({
        phone: normalizedPhone,
        dryRun,
      });
      setLastResult(res);
      setConfirmOpen(false);
      if (dryRun) {
        onNotify?.(
          lang === 'te'
            ? `చెక్ పూర్తయింది: ${res.totalMatched} టెస్ట్ బుకింగ్‌లు దొరికాయి.`
            : `Dry run complete: ${res.totalMatched} matching test booking(s) found.`
        );
      } else {
        onNotify?.(
          lang === 'te'
            ? `${res.totalDeleted} టెస్ట్ బుకింగ్‌లు డిలీట్ చేయబడ్డాయి.`
            : `Deleted ${res.totalDeleted} test booking(s).`
        );
        await onPurgeComplete?.();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setErrorMsg(
        lang === 'te'
          ? `డిలీట్ చేయలేకపోయాము (${msg}). దయచేసి Firebase Admin లాగిన్ నిర్ధారించుకోండి.`
          : `Operation failed (${msg}). Please ensure you are signed in as verified Admin.`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-labelledby="admin-test-purge-heading"
      className="bento-card rounded-2xl border border-red-200 bg-white p-4 sm:p-5 space-y-4"
    >
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center justify-center shrink-0">
          <Trash2 className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 id="admin-test-purge-heading" className="text-base font-bold text-slate-900">
            {lang === 'te'
              ? 'టెస్ట్ బుకింగ్స్ క్లీనప్ (Admin Only)'
              : 'Purge Test Phone Bookings (Admin Only)'}
          </h3>
          <p className="text-sm text-slate-600 mt-0.5">
            {lang === 'te'
              ? 'sspart_bookings, bookings, మరియు sspart_courier_dispatch నుండి టెస్టింగ్ నంబర్ బుకింగ్స్ చెక్ చేసి తొలగించండి.'
              : 'Scan and remove test bookings across sspart_bookings, bookings, and sspart_courier_dispatch.'}
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="tel"
          inputMode="numeric"
          maxLength={10}
          value={phoneInput}
          onChange={(e) => {
            setPhoneInput(e.target.value.replace(/\D/g, '').slice(0, 10));
            setConfirmOpen(false);
          }}
          aria-label="Test phone number"
          placeholder={TEST_DRIVER_PHONE}
          className="flex-1 min-h-[44px] rounded-xl border border-slate-300 px-3.5 text-base font-mono font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-red-500"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => handleRunScan(true)}
          className="min-h-[44px] px-4 rounded-xl bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Search className="w-4 h-4" />
          <span>{lang === 'te' ? 'చెక్ (Dry Run)' : 'Dry Run Check'}</span>
        </button>
        <button
          type="button"
          disabled={busy || (lastResult !== null && lastResult.totalMatched === 0)}
          onClick={() => setConfirmOpen(true)}
          className="min-h-[44px] px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
        >
          <Trash2 className="w-4 h-4" />
          <span>{lang === 'te' ? 'డిలీట్ చేయండి' : 'Delete Matches'}</span>
        </button>
      </div>

      {confirmOpen && (
        <div className="rounded-xl border border-red-300 bg-red-50 p-3.5 space-y-2.5">
          <div className="flex items-start gap-2 text-sm font-semibold text-red-800">
            <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>
              {lang === 'te'
                ? `${normalizedPhone} నంబర్‌కు మరియు isTestBooking=true ఉన్న బుకింగ్‌లన్నింటినీ శాశ్వతంగా డిలీట్ చేయాలా?`
                : `Permanently delete all bookings matching phone ${normalizedPhone} or isTestBooking=true?`}
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => handleRunScan(false)}
              className="min-h-[40px] px-4 rounded-xl bg-red-700 hover:bg-red-800 text-white text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              {busy
                ? lang === 'te'
                  ? 'డిలీట్ అవుతోంది...'
                  : 'Deleting...'
                : lang === 'te'
                  ? 'అవును, డిలీట్ చేయండి'
                  : 'Yes, Delete Permanently'}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmOpen(false)}
              className="min-h-[40px] px-4 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-bold cursor-pointer"
            >
              {lang === 'te' ? 'రద్దు' : 'Cancel'}
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm font-semibold text-red-700">
          {errorMsg}
        </p>
      )}

      {lastResult && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-sm">
          <p className="font-bold text-slate-900">
            {lastResult.dryRun
              ? lang === 'te'
                ? `Dry Run ఫలితం (${lastResult.phone}): ${lastResult.totalMatched} దొరికాయి`
                : `Dry Run (${lastResult.phone}): ${lastResult.totalMatched} matched`
              : lang === 'te'
                ? `పూర్తయింది (${lastResult.phone}): ${lastResult.totalDeleted} డిలీట్ అయ్యాయి`
                : `Completed (${lastResult.phone}): ${lastResult.totalDeleted} deleted`}
          </p>
          <div className="space-y-1">
            {lastResult.results.map((r) => (
              <div
                key={r.collectionName}
                className="flex flex-wrap items-center justify-between gap-2 text-slate-700"
              >
                <span className="font-mono font-semibold">{r.collectionName}</span>
                <span className="font-mono">
                  {lang === 'te'
                    ? `దొరికినవి: ${r.matchedCount} · డిలీట్: ${r.deletedCount}`
                    : `matched: ${r.matchedCount} · deleted: ${r.deletedCount}`}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
