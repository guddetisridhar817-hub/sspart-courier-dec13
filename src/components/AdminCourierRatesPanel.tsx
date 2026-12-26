import React, {useEffect, useState} from 'react';
import {doc, getDoc} from 'firebase/firestore';
import {CheckCircle2, Loader2, Save} from 'lucide-react';
import {db, OperationType} from '../firebase';
import {
  DEFAULT_COURIER_RATES,
  normalizeCourierRatesDocument,
  RATES_DOC_PATH,
  saveCourierRatesToAdmin,
  type CourierRateItem,
  type CourierRatesDocument,
} from '../utils/captainRecharge';

interface AdminCourierRatesPanelProps {
  onNotify?: (message: string) => void;
}

export const AdminCourierRatesPanel: React.FC<AdminCourierRatesPanelProps> = ({onNotify}) => {
  const [rates, setRates] = useState<CourierRatesDocument>(DEFAULT_COURIER_RATES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ok: boolean; text: string} | null>(null);

  useEffect(() => {
    let cancelled = false;
    getDoc(doc(db, RATES_DOC_PATH[0], RATES_DOC_PATH[1]))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          setRates(normalizeCourierRatesDocument(snap.data() as Partial<CourierRatesDocument>));
        }
      })
      .catch((err) => {
        console.warn('Firestore Error:', {
          operationType: OperationType.GET,
          path: `${RATES_DOC_PATH[0]}/${RATES_DOC_PATH[1]}`,
          error: err instanceof Error ? err.message : String(err),
        });
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const updateField = (
    key: keyof CourierRatesDocument,
    field: keyof CourierRateItem,
    value: number | boolean
  ) => {
    setRates((prev) => ({
      ...prev,
      [key]: {...prev[key], [field]: value},
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const saved = await saveCourierRatesToAdmin(rates);
      setRates(saved);
      const msg = '4 సర్వీసుల రేట్లు అప్‌డేట్ అయ్యాయి.';
      setStatusMsg({ok: true, text: msg});
      onNotify?.(msg);
    } catch (err) {
      console.warn('Firestore Error:', {
        operationType: OperationType.WRITE,
        path: `${RATES_DOC_PATH[0]}/${RATES_DOC_PATH[1]}`,
        error: err instanceof Error ? err.message : String(err),
      });
      setStatusMsg({ok: false, text: 'సేవ్ చేయడంలో సమస్య వచ్చింది. దయచేసి Admin లాగిన్ చెక్ చేయండి.'});
    } finally {
      setSaving(false);
    }
  };

  const cards: Array<{key: keyof CourierRatesDocument; title: string}> = [
    {key: 'local_delivery', title: 'Local Delivery (హైదరాబాద్ సేమ్-డే)'},
    {key: 'delivery_parcel', title: 'Delivery / Parcel (డెలివరీ & పార్సెల్)'},
    {key: 'domestic_courier', title: 'Domestic Courier (డొమెస్టిక్ కొరియర్)'},
    {key: 'international_courier', title: 'International Courier (ఇంటర్నేషనల్ కొరియర్)'},
  ];

  return (
    <section className="w-full max-w-full min-w-0 overflow-x-clip space-y-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-black text-slate-900">All Delivery &amp; Courier Rates</h2>
          <p className="text-xs text-slate-600 mt-0.5">
            Local, Delivery/Parcel, Domestic &amp; International ధరలను లైవ్‌గా మార్చండి.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleSave()}
          disabled={saving || loading}
          className="min-h-[38px] rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 px-4 py-2 text-xs font-bold text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer tap-spring"
        >
          {saving ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Save className="w-3.5 h-3.5" />
          )}
          <span>{saving ? 'Saving...' : 'Save All Rates'}</span>
        </button>
      </div>

      {statusMsg && (
        <div
          className={`rounded-xl px-3 py-2 text-xs font-bold flex items-center gap-2 ${
            statusMsg.ok
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-rose-50 text-rose-800 border border-rose-200'
          }`}
        >
          {statusMsg.ok && <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {loading ? (
        <div className="py-8 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading live rates...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {cards.map(({key, title}) => {
            const item = rates[key];
            const isInternational = key === 'international_courier';
            return (
              <div
                key={key}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5 space-y-3 min-w-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-slate-900 leading-snug">{title}</h3>
                    <p className="text-[11px] text-slate-600">{item.labelEn}</p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 shrink-0 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={item.active}
                      onChange={(e) => updateField(key, 'active', e.target.checked)}
                      className="h-4 w-4 accent-emerald-600"
                    />
                    <span>Active</span>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                  <label className="block space-y-1">
                    <span className="text-[11px] font-bold text-slate-700">Base Fare (₹)</span>
                    <input
                      type="number"
                      min={0}
                      value={item.baseFareInr}
                      onChange={(e) => updateField(key, 'baseFareInr', Number(e.target.value) || 0)}
                      className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono font-bold tabular-nums text-slate-900"
                    />
                  </label>

                  {isInternational ? (
                    <label className="block space-y-1 col-span-1 sm:col-span-2">
                      <span className="text-[11px] font-bold text-slate-700">Per Kg Rate (₹/kg)</span>
                      <input
                        type="number"
                        min={0}
                        value={item.perKgInr ?? 650}
                        onChange={(e) => updateField(key, 'perKgInr', Number(e.target.value) || 0)}
                        className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono font-bold tabular-nums text-slate-900"
                      />
                    </label>
                  ) : (
                    <>
                      <label className="block space-y-1">
                        <span className="text-[11px] font-bold text-slate-700">Base Km</span>
                        <input
                          type="number"
                          min={0}
                          value={item.baseKm}
                          onChange={(e) => updateField(key, 'baseKm', Number(e.target.value) || 0)}
                          className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono font-bold tabular-nums text-slate-900"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] font-bold text-slate-700">Extra ₹/km</span>
                        <input
                          type="number"
                          min={0}
                          value={item.perKmInr}
                          onChange={(e) => updateField(key, 'perKmInr', Number(e.target.value) || 0)}
                          className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono font-bold tabular-nums text-slate-900"
                        />
                      </label>
                    </>
                  )}
                </div>

                <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={item.showOnCard}
                    onChange={(e) => updateField(key, 'showOnCard', e.target.checked)}
                    className="h-3.5 w-3.5 accent-emerald-600"
                  />
                  <span>Show rate on Home card (హోమ్ కార్డుపై ధర చూపించు)</span>
                </label>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
