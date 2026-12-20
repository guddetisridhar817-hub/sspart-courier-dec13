import {useCallback, useEffect, useState, type FormEvent} from 'react';
import {
  CheckCircle2,
  Coins,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  Save,
  Search,
  Settings,
  Users,
} from 'lucide-react';
import {collection, doc, getDoc, getDocs, limit, query} from 'firebase/firestore';
import {addCustomerCoins} from '../customerAuth';
import {CUSTOMERS_COLLECTION, db} from '../firebase';
import type {AdminCoinsOverview, Lang} from '../types';
import {
  adjustCustomerCoinsByAdmin,
  fetchAdminCoinsOverview,
  isApiUnavailableError,
  updateAdminCoinSettings,
} from '../utils/coinsApi';

const DEFAULT_FALLBACK_SETTINGS = {
  welcomeBonusCoins: 20,
  referralRegCoins: 20,
  firstDeliveryCoins: 40,
  conversionCoins: 60,
  conversionDiscountInr: 20,
  referralEnabled: true,
  updatedAt: '',
};

interface AdminCoinsPanelProps {
  lang: Lang;
  onNotify?: (msg: string) => void;
}

export function AdminCoinsPanel({lang, onNotify}: AdminCoinsPanelProps) {
  const [overview, setOverview] = useState<AdminCoinsOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneSearch, setPhoneSearch] = useState('');
  const [usingFirestoreFallback, setUsingFirestoreFallback] = useState(false);

  // Manual Adjustment Form
  const [targetPhone, setTargetPhone] = useState('');
  const [adjustAction, setAdjustAction] = useState<'add' | 'deduct'>('add');
  const [adjustAmount, setAdjustAmount] = useState('20');
  const [adjustReason, setAdjustReason] = useState('');
  const [submittingAdjust, setSubmittingAdjust] = useState(false);

  // Settings Form
  const [welcomeBonus, setWelcomeBonus] = useState('20');
  const [referralRegCoins, setReferralRegCoins] = useState('20');
  const [firstDeliveryCoins, setFirstDeliveryCoins] = useState('40');
  const [conversionCoins, setConversionCoins] = useState('60');
  const [conversionInr, setConversionInr] = useState('20');
  const [referralEnabled, setReferralEnabled] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const loadFirestoreFallback = useCallback(async (search = '') => {
    const q = query(collection(db, CUSTOMERS_COLLECTION), limit(200));
    const snap = await getDocs(q);
    const filter = search.trim().toLowerCase();
    const accounts: AdminCoinsOverview['customers'] = [];
    let totalActive = 0;

    snap.forEach((d) => {
      if (!/^[0-9]{10}$/.test(d.id)) return;
      const data = d.data() as Record<string, unknown>;
      const phone = typeof data.phone === 'string' && data.phone ? data.phone : d.id;
      const name = typeof data.name === 'string' && data.name.trim() ? data.name.trim() : 'Customer';
      const balance = typeof data.coins === 'number' && Number.isFinite(data.coins) ? Math.max(0, Math.round(data.coins)) : 0;
      const referralCode = typeof data.referralCode === 'string' ? data.referralCode : `SSP-${phone.slice(-4)}`;
      if (filter && !phone.includes(filter) && !name.toLowerCase().includes(filter)) {
        return;
      }
      totalActive += balance;
      accounts.push({
        id: d.id,
        phone,
        name,
        referralCode,
        referredByCustomerId: null,
        referredByCode: null,
        welcomeBonusCredited: Boolean(data.welcomeCoinsGranted),
        firstDeliveryCompleted: false,
        firstDeliveryRewardCredited: false,
        walletBalance: balance,
        totalEarned: balance,
        totalRedeemed: 0,
        createdAt: '',
        updatedAt: '',
        lastLoginAt: '',
      });
    });

    const fallback: AdminCoinsOverview = {
      settings: DEFAULT_FALLBACK_SETTINGS,
      totals: {
        totalCustomers: accounts.length,
        totalCoinsIssued: totalActive,
        totalCoinsRedeemed: 0,
        totalActiveBalance: totalActive,
        pendingReferrals: 0,
        completedReferrals: 0,
      },
      customers: accounts,
      referrals: [],
      recentTransactions: [],
    };
    setUsingFirestoreFallback(true);
    setOverview(fallback);
  }, []);

  const loadOverview = useCallback(async (search = '') => {
    setLoading(true);
    setErrorMsg('');
    try {
      const data = await fetchAdminCoinsOverview(search);
      setUsingFirestoreFallback(false);
      setOverview(data);
      setWelcomeBonus(String(data.settings.welcomeBonusCoins));
      setReferralRegCoins(String(data.settings.referralRegCoins));
      setFirstDeliveryCoins(String(data.settings.firstDeliveryCoins));
      setConversionCoins(String(data.settings.conversionCoins));
      setConversionInr(String(data.settings.conversionDiscountInr));
      setReferralEnabled(data.settings.referralEnabled);
    } catch (err) {
      if (isApiUnavailableError(err)) {
        try {
          await loadFirestoreFallback(search);
        } catch {
          setErrorMsg(
            lang === 'te'
              ? 'కాయిన్స్ వివరాలు లోడ్ చేయలేకపోయాము.'
              : 'Could not load coin accounts right now.'
          );
        }
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to load Coins overview');
      }
    } finally {
      setLoading(false);
    }
  }, [lang, loadFirestoreFallback]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleAdjustSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const digits = targetPhone.replace(/\D/g, '').slice(-10);
    const amt = Number(adjustAmount);
    if (digits.length !== 10 || !Number.isInteger(amt) || amt <= 0 || !adjustReason.trim()) {
      setErrorMsg(
        lang === 'te'
          ? 'దయచేసి 10 అంకెల మొబైల్ నంబర్, కాయిన్స్ మరియు కారణం నమోదు చేయండి.'
          : 'Enter a valid 10-digit phone number, whole coin amount, and reason.'
      );
      return;
    }
    setSubmittingAdjust(true);
    setErrorMsg('');
    try {
      if (usingFirestoreFallback) {
        const userRef = doc(db, CUSTOMERS_COLLECTION, digits);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          setErrorMsg(
            lang === 'te'
              ? 'ఈ మొబైల్ నంబర్‌తో కస్టమర్ ఖాతా లేదు.'
              : 'No registered customer found with this phone number.'
          );
          return;
        }
        const currentCoins =
          typeof snap.data()?.coins === 'number' && Number.isFinite(snap.data()?.coins)
            ? Number(snap.data()?.coins)
            : 0;
        if (adjustAction === 'deduct' && currentCoins < amt) {
          setErrorMsg(
            lang === 'te'
              ? `తగినన్ని కాయిన్స్ లేవు (ప్రస్తుత బ్యాలెన్స్: ${currentCoins}).`
              : `Insufficient coins (current balance: ${currentCoins}).`
          );
          return;
        }
        await addCustomerCoins(digits, adjustAction === 'add' ? amt : -amt);
      } else {
        await adjustCustomerCoinsByAdmin({
          phone: digits,
          action: adjustAction,
          amount: amt,
          reason: adjustReason.trim(),
        });
      }
      setAdjustReason('');
      await loadOverview(phoneSearch);
      onNotify?.(
        lang === 'te'
          ? 'కస్టమర్ కాయిన్ బ్యాలెన్స్ అప్‌డేట్ చేయబడింది!'
          : 'Customer Coin balance updated!'
      );
    } catch (err) {
      if (isApiUnavailableError(err)) {
        setErrorMsg(
          lang === 'te'
            ? 'లైవ్ సర్వర్ లేకపోవడంతో కాయిన్స్ అప్‌డేట్ చేయలేకపోయాము.'
            : 'Could not update coins right now.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Could not update coins');
      }
    } finally {
      setSubmittingAdjust(false);
    }
  };

  const handleSaveSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (usingFirestoreFallback) {
      onNotify?.(
        lang === 'te'
          ? 'డిఫాల్ట్ కాయిన్స్ నియమాలు లైవ్‌లో ఉన్నాయి (20 వెల్‌కమ్ కాయిన్స్).'
          : 'Default coin rewards are active (20 Welcome Coins on signup).'
      );
      return;
    }
    setSavingSettings(true);
    setErrorMsg('');
    try {
      await updateAdminCoinSettings({
        welcomeBonusCoins: Number(welcomeBonus),
        referralRegCoins: Number(referralRegCoins),
        firstDeliveryCoins: Number(firstDeliveryCoins),
        conversionCoins: Number(conversionCoins),
        conversionDiscountInr: Number(conversionInr),
        referralEnabled,
      });
      await loadOverview(phoneSearch);
      onNotify?.(
        lang === 'te'
          ? 'కాయిన్స్ & రెఫరల్ సెట్టింగ్స్ సేవ్ అయ్యాయి!'
          : 'Coins & Referral settings updated!'
      );
    } catch (err) {
      if (!isApiUnavailableError(err)) {
        setErrorMsg(err instanceof Error ? err.message : 'Failed to save coin settings');
      }
    } finally {
      setSavingSettings(false);
    }
  };

  const totals = overview?.totals;

  return (
    <section className="bento-card p-5 sm:p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
            <Coins className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
              {lang === 'te'
                ? 'కాయిన్స్, రివార్డ్స్ & రెఫరల్ మేనేజ్‌మెంట్'
                : 'Coins, Rewards & Referral Management'}
            </h2>
            <p className="text-xs text-slate-500">
              {lang === 'te'
                ? 'కస్టమర్ కాయిన్ బ్యాలెన్స్‌లు, రెఫరల్స్ & రేటు నియంత్రణ'
                : 'Inspect customer coin wallets, manage referrals, adjust balances, and configure rates'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadOverview(phoneSearch)}
          disabled={loading}
          className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>{lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}</span>
        </button>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800"
        >
          {errorMsg}
        </div>
      )}

      {/* Totals */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="dashboard-stat-card p-3.5">
          <p className="text-[11px] text-slate-500">
            {lang === 'te' ? 'మొత్తం కాయిన్ ఖాతాలు' : 'Coin Accounts'}
          </p>
          <p className="font-mono text-xl font-extrabold tabular-nums text-slate-900 mt-0.5">
            {totals?.totalCustomers ?? 0}
          </p>
        </div>
        <div className="dashboard-stat-card p-3.5">
          <p className="text-[11px] text-slate-500">
            {lang === 'te' ? 'మొత్తం జారీ చేసినవి' : 'Total Issued'}
          </p>
          <p className="font-mono text-xl font-extrabold tabular-nums text-emerald-700 mt-0.5">
            {totals?.totalCoinsIssued ?? 0}
          </p>
        </div>
        <div className="dashboard-stat-card p-3.5">
          <p className="text-[11px] text-slate-500">
            {lang === 'te' ? 'మొత్తం రిడీమ్ అయినవి' : 'Total Redeemed'}
          </p>
          <p className="font-mono text-xl font-extrabold tabular-nums text-[#2563EB] mt-0.5">
            {totals?.totalCoinsRedeemed ?? 0}
          </p>
        </div>
        <div className="dashboard-stat-card p-3.5">
          <p className="text-[11px] text-slate-500">
            {lang === 'te' ? 'యాక్టివ్ బ్యాలెన్స్' : 'Active Wallet Pool'}
          </p>
          <p className="font-mono text-xl font-extrabold tabular-nums text-amber-700 mt-0.5">
            {totals?.totalActiveBalance ?? 0}
          </p>
        </div>
        <div className="dashboard-stat-card p-3.5">
          <p className="text-[11px] text-slate-500">
            {lang === 'te' ? 'రెఫరల్స్ (పెండింగ్ / పూర్తి)' : 'Referrals (Pend / Done)'}
          </p>
          <p className="font-mono text-xl font-extrabold tabular-nums text-slate-900 mt-0.5">
            {totals?.pendingReferrals ?? 0} / {totals?.completedReferrals ?? 0}
          </p>
        </div>
      </div>

      {/* Adjust Balance + Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={handleAdjustSubmit}
          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
        >
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <PlusCircle className="w-4 h-4 text-[#2563EB]" />
            <span>
              {lang === 'te'
                ? 'మాన్యువల్ కాయిన్స్ యాడ్ / డిడక్ట్'
                : 'Manual Coin Credit / Deduction'}
            </span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="tel"
              inputMode="numeric"
              maxLength={10}
              required
              value={targetPhone}
              onChange={(e) => setTargetPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
              placeholder="10-digit Mobile"
              className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-mono tabular-nums"
            />
            <select
              value={adjustAction}
              onChange={(e) => setAdjustAction(e.target.value === 'deduct' ? 'deduct' : 'add')}
              className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-semibold"
            >
              <option value="add">+ Add Coins</option>
              <option value="deduct">- Deduct Coins</option>
            </select>
            <input
              type="number"
              min={1}
              max={100000}
              required
              value={adjustAmount}
              onChange={(e) => setAdjustAmount(e.target.value)}
              placeholder="Coins"
              className="h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs font-mono tabular-nums"
            />
          </div>
          <input
            type="text"
            required
            maxLength={180}
            value={adjustReason}
            onChange={(e) => setAdjustReason(e.target.value)}
            placeholder={
              lang === 'te'
                ? 'కారణం రాయండి (ఉదా: కస్టమర్ సపోర్ట్ బోనస్)'
                : 'Mandatory reason (e.g. Promotional adjustment)'
            }
            className="w-full h-10 px-3 rounded-xl bg-white border border-slate-200 text-xs"
          />
          <button
            type="submit"
            disabled={submittingAdjust}
            className={`min-h-[40px] px-4 py-2 rounded-xl text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer ${
              adjustAction === 'add'
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-rose-600 hover:bg-rose-700'
            }`}
          >
            {adjustAction === 'add' ? (
              <PlusCircle className="w-3.5 h-3.5" />
            ) : (
              <MinusCircle className="w-3.5 h-3.5" />
            )}
            <span>
              {adjustAction === 'add' ? 'Credit Coins' : 'Deduct Coins'}
            </span>
          </button>
        </form>

        <form
          onSubmit={handleSaveSettings}
          className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
              <Settings className="w-4 h-4 text-amber-600" />
              <span>{lang === 'te' ? 'రివార్డ్స్ & కన్వర్షన్ రేట్లు' : 'Program Settings'}</span>
            </h3>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={referralEnabled}
                onChange={(e) => setReferralEnabled(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span>{lang === 'te' ? 'రెఫరల్ రివార్డ్స్ ON' : 'Referrals Enabled'}</span>
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-[11px]">
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Welcome Coins</span>
              <input
                type="number"
                min={0}
                value={welcomeBonus}
                onChange={(e) => setWelcomeBonus(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-white border border-slate-200 font-mono text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Ref. Signup</span>
              <input
                type="number"
                min={0}
                value={referralRegCoins}
                onChange={(e) => setReferralRegCoins(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-white border border-slate-200 font-mono text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">1st Delivery</span>
              <input
                type="number"
                min={0}
                value={firstDeliveryCoins}
                onChange={(e) => setFirstDeliveryCoins(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-white border border-slate-200 font-mono text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Redeem Coins</span>
              <input
                type="number"
                min={1}
                value={conversionCoins}
                onChange={(e) => setConversionCoins(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-white border border-slate-200 font-mono text-xs"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-slate-600">Discount (₹)</span>
              <input
                type="number"
                min={1}
                value={conversionInr}
                onChange={(e) => setConversionInr(e.target.value)}
                className="w-full h-9 px-2.5 rounded-lg bg-white border border-slate-200 font-mono text-xs"
              />
            </label>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="w-full h-9 px-3 rounded-lg bg-[#0F172A] hover:bg-slate-800 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Customer Search & Wallets */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-[#2563EB]" />
            <span>
              {lang === 'te' ? 'కస్టమర్ కాయిన్ వాలెట్లు' : 'Customer Coin Wallets'} (
              {overview?.customers.length ?? 0})
            </span>
          </h3>
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={phoneSearch}
                onChange={(e) => setPhoneSearch(e.target.value)}
                placeholder="Search mobile or name..."
                className="h-9 pl-8 pr-3 rounded-xl border border-slate-200 text-xs w-56"
              />
            </div>
            <button
              type="button"
              onClick={() => void loadOverview(phoneSearch)}
              className="h-9 px-3 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer"
            >
              Find
            </button>
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-2xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3">Mobile</th>
                <th className="py-2.5 px-3">Ref Code</th>
                <th className="py-2.5 px-3">Balance</th>
                <th className="py-2.5 px-3">Earned / Used</th>
                <th className="py-2.5 px-3">Referred By</th>
                <th className="py-2.5 px-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(overview?.customers ?? []).slice(0, 40).map((acc) => (
                <tr key={acc.id} className="hover:bg-slate-50/70">
                  <td className="py-2.5 px-3 font-bold text-slate-900">{acc.name}</td>
                  <td className="py-2.5 px-3 font-mono tabular-nums">{acc.phone}</td>
                  <td className="py-2.5 px-3 font-mono font-semibold text-[#2563EB]">
                    {acc.referralCode}
                  </td>
                  <td className="py-2.5 px-3 font-mono font-extrabold text-amber-700">
                    {acc.walletBalance}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-600">
                    +{acc.totalEarned} / -{acc.totalRedeemed}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-500">
                    {acc.referredByCode || '—'}
                  </td>
                  <td className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => setTargetPhone(acc.phone)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-[#2563EB] font-bold cursor-pointer"
                    >
                      Select
                    </button>
                  </td>
                </tr>
              ))}
              {(!overview || overview.customers.length === 0) && (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-slate-500">
                    No customer coin accounts found yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Referrals Table */}
      {overview && overview.referrals.length > 0 && (
        <div className="space-y-2.5">
          <h3 className="text-sm font-extrabold text-slate-900">
            {lang === 'te' ? 'రెఫరల్ సంబంధాలు & రివార్డ్స్' : 'Referral Relationships & Rewards'}
          </h3>
          <div className="overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2.5 px-3">Referrer</th>
                  <th className="py-2.5 px-3">Invited Friend</th>
                  <th className="py-2.5 px-3">Stage</th>
                  <th className="py-2.5 px-3">Signup (+20)</th>
                  <th className="py-2.5 px-3">1st Delivery (+40)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {overview.referrals.slice(0, 40).map((r) => (
                  <tr key={r.id}>
                    <td className="py-2.5 px-3 font-semibold">
                      {r.referrerName} · <span className="font-mono">{r.referrerPhone}</span>
                    </td>
                    <td className="py-2.5 px-3">
                      {r.referredName} · <span className="font-mono">{r.referredPhoneMasked}</span>
                    </td>
                    <td className="py-2.5 px-3 font-mono">{r.status}</td>
                    <td className="py-2.5 px-3 font-bold text-emerald-700">
                      {r.registrationRewardCredited ? (
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />+{r.registrationRewardCoins}
                        </span>
                      ) : (
                        'Pending'
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-amber-700">
                      {r.deliveryRewardCredited ? (
                        <span className="inline-flex items-center gap-1 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />+{r.deliveryRewardCoins}
                        </span>
                      ) : (
                        'Pending'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
