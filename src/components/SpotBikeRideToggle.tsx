import React, {useCallback, useEffect, useRef, useState} from 'react';
import {doc, getDoc, serverTimestamp, setDoc} from 'firebase/firestore';
import {Bike} from 'lucide-react';
import {CARE_PHONE} from '../constants';
import {APP_CONFIG_DOC_ID, db, OperationType, SETTINGS_COLLECTION} from '../firebase';
import {CACHE_KEYS, readCache, writeCache} from '../utils/firestoreCache';

interface SpotBikeRideToggleProps {
  currentUserPhone: string;
  onNotify?: (message: string) => void;
}

export const SpotBikeRideToggle: React.FC<SpotBikeRideToggleProps> = ({
  currentUserPhone,
  onNotify,
}) => {
  const cached = readCache<{spotBikeRideEnabled: boolean}>(CACHE_KEYS.appConfig());
  const [enabled, setEnabled] = useState(Boolean(cached?.data?.spotBikeRideEnabled));
  const [saving, setSaving] = useState(false);
  const fetchedRef = useRef(false);
  const isLoadingRef = useRef(false);

  // 9491954341 అడ్మిన్/డెవలపర్‌కు మాత్రమే ఈ స్విచ్ కనిపిస్తుంది
  const cleanPhone = String(currentUserPhone || '').replace(/\D/g, '').slice(-10);
  const isAdmin = cleanPhone === CARE_PHONE;

  const loadConfig = useCallback(async (forceRefresh = false) => {
    if (isLoadingRef.current) return;
    if (!forceRefresh) {
      const hit = readCache<{spotBikeRideEnabled: boolean}>(CACHE_KEYS.appConfig());
      if (hit) {
        setEnabled(Boolean(hit.data?.spotBikeRideEnabled));
        fetchedRef.current = true;
        return;
      }
    }
    isLoadingRef.current = true;
    try {
      const snap = await getDoc(doc(db, SETTINGS_COLLECTION, APP_CONFIG_DOC_ID));
      const nextVal = Boolean(snap.data()?.spotBikeRideEnabled);
      setEnabled(nextVal);
      writeCache(CACHE_KEYS.appConfig(), {spotBikeRideEnabled: nextVal});
      fetchedRef.current = true;
    } catch (err) {
      console.warn('Firestore Error:', {
        operationType: OperationType.GET,
        path: `${SETTINGS_COLLECTION}/${APP_CONFIG_DOC_ID}`,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      isLoadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!isAdmin || fetchedRef.current) return;
    void loadConfig(false);
  }, [isAdmin, loadConfig]);

  if (!isAdmin) return null;

  const handleToggle = async () => {
    if (saving) return;
    const nextValue = !enabled;
    try {
      setSaving(true);
      await setDoc(
        doc(db, SETTINGS_COLLECTION, APP_CONFIG_DOC_ID),
        {
          spotBikeRideEnabled: nextValue,
          updatedBy: CARE_PHONE,
          updatedAt: serverTimestamp(),
        },
        {merge: true}
      );
      setEnabled(nextValue);
      writeCache(CACHE_KEYS.appConfig(), {spotBikeRideEnabled: nextValue});
      onNotify?.(
        nextValue
          ? 'Spot Bike Ride ఆన్ చేయబడింది — కస్టమర్లకు కనిపిస్తుంది'
          : 'Spot Bike Ride ఆఫ్ చేయబడింది — కస్టమర్లకు కనిపించదు'
      );
    } catch (err) {
      console.error('Firestore Error:', {
        operationType: OperationType.WRITE,
        path: `${SETTINGS_COLLECTION}/${APP_CONFIG_DOC_ID}`,
        error: err instanceof Error ? err.message : String(err),
      });
      onNotify?.('Spot Bike Ride స్టేటస్ మార్చడం విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="rounded-2xl bg-white border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-3 shadow-xs text-slate-900">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
            enabled
              ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
              : 'bg-slate-100 border-slate-200 text-slate-600'
          }`}
        >
          <Bike className="w-4.5 h-4.5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
              Spot Bike Ride
            </span>
            <span
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wide shrink-0 ${
                enabled
                  ? 'bg-emerald-100 text-emerald-800'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {enabled ? 'ON' : 'OFF'}
            </span>
          </div>
          <p className="text-[11px] font-medium text-slate-600 truncate">
            {enabled
              ? 'ప్రస్తుతం ఆన్‌లో ఉంది — కస్టమర్లకు కనిపిస్తుంది'
              : 'ప్రస్తుతం ఆఫ్‌లో ఉంది — లైసెన్స్ పూర్తయ్యాక Enable చేయండి'}
          </p>
        </div>
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        disabled={saving}
        onClick={handleToggle}
        className={`min-h-[40px] px-3.5 py-1.5 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-60 tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 ${
          enabled
            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
            : 'bg-slate-900 hover:bg-slate-800 text-white'
        }`}
      >
        <span
          aria-hidden="true"
          className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
            enabled ? 'bg-white/30' : 'bg-slate-600'
          }`}
        >
          <span
            className={`inline-block h-3 w-3 transform rounded-full bg-white shadow transition-transform ${
              enabled ? 'translate-x-3.5' : 'translate-x-0.5'
            }`}
          />
        </span>
        <span>{saving ? 'Saving...' : enabled ? 'Disable' : 'Enable'}</span>
      </button>
    </div>
  );
};
