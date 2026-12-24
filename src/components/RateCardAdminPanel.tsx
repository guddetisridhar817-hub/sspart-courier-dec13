import React, {useEffect, useState} from 'react';
import {CheckCircle2, Loader2, ReceiptIndianRupee, RotateCcw, Save, Truck} from 'lucide-react';
import {CARE_PHONE} from '../constants';
import {
  calculateCargoFare,
  DEFAULT_RATE_CARD,
  type RateCardConfig,
  type RateTier,
  useCourierAppConfig,
} from '../hooks/useCourierAppConfig';

interface RateCardAdminPanelProps {
  currentUserPhone: string;
  onNotify?: (message: string) => void;
  onRatesSaved?: () => Promise<void> | void;
  defaultExpanded?: boolean;
  onBack?: () => void;
}

type TierKey = 'smallTrolley' | 'bigTruck';

const TIER_META: {key: TierKey; title: string; subtitle: string}[] = [
  {
    key: 'smallTrolley',
    title: '1. ఆటో ట్రాలీ (Auto Trolley)',
    subtitle: 'Goods Auto Trolley (Bajaj / Tata Ace / Mahindra Jeeto)',
  },
  {
    key: 'bigTruck',
    title: '2. బిగ్ ట్రక్ (Big Truck)',
    subtitle: 'Heavy goods / full load (Dost / Bolero / Ashok Leyland / DCM)',
  },
];

const FIELD_META: {key: keyof RateTier; label: string; unit: string}[] = [
  {key: 'baseKm', label: 'Base Km', unit: 'km'},
  {key: 'baseFare', label: 'Base Fare', unit: '₹'},
  {key: 'perKm', label: 'Extra per Km', unit: '₹/km'},
  {key: 'extraPerHour', label: 'Extra per Hour', unit: '₹/hr'},
  {key: 'extraCharge', label: 'Extra / Helper', unit: '₹'},
];

export const RateCardAdminPanel: React.FC<RateCardAdminPanelProps> = ({
  currentUserPhone,
  onNotify,
  onRatesSaved,
  defaultExpanded = false,
  onBack,
}) => {
  const cleanPhone = String(currentUserPhone || '').replace(/\D/g, '').slice(-10);
  const isAdmin = cleanPhone === CARE_PHONE;

  const {rateCard, saveRateCard, refreshConfig} = useCourierAppConfig();
  const [draft, setDraft] = useState<RateCardConfig>(rateCard);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [previewKm, setPreviewKm] = useState('10');
  const [previewHours, setPreviewHours] = useState('1');

  useEffect(() => {
    setDraft(rateCard);
  }, [rateCard]);

  if (!isAdmin) return null;

  const updateField = (tierKey: TierKey, fieldKey: keyof RateTier, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    const numeric = cleaned === '' ? 0 : Math.min(100000, Number(cleaned));
    setDraft((prev) => ({
      ...prev,
      [tierKey]: {
        ...prev[tierKey],
        [fieldKey]: numeric,
      },
    }));
    setSavedAt(null);
    setErrorMsg(null);
  };

  const handleSave = async () => {
    if (saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await saveRateCard(draft);
      await refreshConfig(true);
      await onRatesSaved?.();
      const timeLabel = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
      setSavedAt(timeLabel);
      onNotify?.('Cargo rate settings saved & cache refreshed.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save cargo rates.';
      setErrorMsg(msg);
      onNotify?.('Failed to save cargo rates.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_RATE_CARD);
    setSavedAt(null);
    setErrorMsg(null);
  };

  const safePreviewKm = Math.max(0, Number(previewKm) || 0);
  const safePreviewHours = Math.max(0, Number(previewHours) || 0);

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-xs text-slate-900 overflow-hidden">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 bg-slate-50/70">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-800 cursor-pointer shrink-0"
          >
            ← Back
          </button>
        )}
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="flex-1 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50/60 transition-colors min-w-0 py-0.5"
        >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <ReceiptIndianRupee className="w-4.5 h-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
              Cargo Rate Settings — Auto Trolley &amp; Big Truck
            </div>
            <p className="text-[11px] font-medium text-slate-600 truncate">
              Trolley: ₹{rateCard.smallTrolley.baseFare}/{rateCard.smallTrolley.baseKm}km · ₹
              {rateCard.smallTrolley.perKm}/km · ₹{rateCard.smallTrolley.extraPerHour}/hr | Truck: ₹
              {rateCard.bigTruck.baseFare}/{rateCard.bigTruck.baseKm}km · ₹{rateCard.bigTruck.perKm}
              /km · ₹{rateCard.bigTruck.extraPerHour}/hr
            </p>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold shrink-0">
          {expanded ? 'Hide' : 'Edit'}
        </span>
        </button>
      </div>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {TIER_META.map(({key, title, subtitle}) => {
              const preview = calculateCargoFare(safePreviewKm, safePreviewHours, draft[key]);
              return (
                <div
                  key={key}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-900">{title}</div>
                        <div className="text-[10px] text-slate-500">{subtitle}</div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {FIELD_META.map((field) => (
                      <label key={field.key} className="block space-y-1">
                        <span className="block text-[10px] font-bold text-slate-600">
                          {field.label} ({field.unit})
                        </span>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={String(draft[key][field.key])}
                          onChange={(e) => updateField(key, field.key, e.target.value)}
                          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                      </label>
                    ))}
                  </div>

                  <p className="text-[11px] font-semibold text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                    Preview ({safePreviewKm} km, {safePreviewHours} hr):{' '}
                    <span className="font-mono font-extrabold">₹{preview.totalFare}</span>
                    <span className="text-[10px] font-normal text-emerald-800">
                      {' '}
                      (Base ₹{draft[key].baseFare} + {preview.extraKm}km ₹{preview.extraKmAmount} +{' '}
                      {safePreviewHours}hr ₹{preview.extraHourAmount})
                    </span>
                  </p>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex flex-wrap items-center gap-3 text-xs">
            <span className="font-bold text-slate-700">Live Fare Check:</span>
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
              <span>Distance (km)</span>
              <input
                type="text"
                inputMode="numeric"
                value={previewKm}
                onChange={(e) => setPreviewKm(e.target.value.replace(/\D/g, '').slice(0, 3))}
                className="w-16 h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono text-xs font-bold text-slate-900"
              />
            </label>
            <label className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
              <span>Extra Hours</span>
              <input
                type="text"
                inputMode="numeric"
                value={previewHours}
                onChange={(e) => setPreviewHours(e.target.value.replace(/\D/g, '').slice(0, 2))}
                className="w-14 h-8 px-2 rounded-lg border border-slate-300 bg-white font-mono text-xs font-bold text-slate-900"
              />
            </label>
          </div>

          {errorMsg && (
            <p className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
              {errorMsg}
            </p>
          )}

          {savedAt && (
            <p className="text-xs font-bold text-emerald-700 inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Saved to live Firestore at {savedAt}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleResetDefaults}
              disabled={saving}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Defaults</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Rate Card</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
