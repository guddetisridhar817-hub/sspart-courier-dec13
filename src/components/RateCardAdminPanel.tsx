import React, {useEffect, useState} from 'react';
import {CheckCircle2, Loader2, ReceiptIndianRupee, RotateCcw, Save, Truck} from 'lucide-react';
import {CARE_PHONE} from '../constants';
import {
  DEFAULT_RATE_CARD,
  type RateCardConfig,
  type RateTier,
  useCourierAppConfig,
} from '../hooks/useCourierAppConfig';

interface RateCardAdminPanelProps {
  currentUserPhone: string;
  onNotify?: (message: string) => void;
}

type TierKey = 'smallTrolley' | 'bigTruck';

const TIER_META: {key: TierKey; title: string; subtitle: string}[] = [
  {
    key: 'smallTrolley',
    title: 'Small / Medium Trolley',
    subtitle: 'Goods Auto Trolley (up to 350 kg)',
  },
  {
    key: 'bigTruck',
    title: 'Big Truck / Full Load',
    subtitle: 'Heavy goods / full load (350–500+ kg)',
  },
];

const FIELD_META: {key: keyof RateTier; label: string; unit: string}[] = [
  {key: 'baseFare', label: 'Base Fare', unit: '₹'},
  {key: 'baseKm', label: 'Base Distance', unit: 'km'},
  {key: 'perKm', label: 'Extra per km', unit: '₹/km'},
  {key: 'extraCharge', label: 'Extra / Helper', unit: '₹'},
];

export const RateCardAdminPanel: React.FC<RateCardAdminPanelProps> = ({
  currentUserPhone,
  onNotify,
}) => {
  const cleanPhone = String(currentUserPhone || '').replace(/\D/g, '').slice(-10);
  const isAdmin = cleanPhone === CARE_PHONE;

  const {rateCard, saveRateCard} = useCourierAppConfig();
  const [draft, setDraft] = useState<RateCardConfig>(rateCard);
  const [expanded, setExpanded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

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
      const timeLabel = new Date().toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'});
      setSavedAt(timeLabel);
      onNotify?.('Transport rate card saved to Firestore.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save rate card.';
      setErrorMsg(msg);
      onNotify?.('Failed to save rate card.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setDraft(DEFAULT_RATE_CARD);
    setSavedAt(null);
    setErrorMsg(null);
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 shadow-xs text-slate-900 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <ReceiptIndianRupee className="w-4.5 h-4.5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
              Transport Rate Card (Admin)
            </div>
            <p className="text-[11px] font-medium text-slate-600 truncate">
              Trolley: ₹{rateCard.smallTrolley.baseFare}/{rateCard.smallTrolley.baseKm}km · ₹
              {rateCard.smallTrolley.perKm}/km | Truck: ₹{rateCard.bigTruck.baseFare}/
              {rateCard.bigTruck.baseKm}km · ₹{rateCard.bigTruck.perKm}/km
            </p>
          </div>
        </div>
        <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-800 text-xs font-bold shrink-0">
          {expanded ? 'Hide' : 'Edit'}
        </span>
      </button>

      {expanded && (
        <div className="px-3.5 pb-3.5 pt-2 border-t border-slate-100 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {TIER_META.map(({key, title, subtitle}) => (
              <div
                key={key}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-emerald-700 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900">{title}</div>
                    <div className="text-[10px] text-slate-500">{subtitle}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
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
              </div>
            ))}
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
