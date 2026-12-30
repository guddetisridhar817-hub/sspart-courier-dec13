import React, {useEffect, useMemo, useState} from 'react';
import {
  CheckCircle2,
  Clock,
  Copy,
  Droplets,
  ExternalLink,
  History,
  Phone,
  ShieldCheck,
  Smartphone,
  Tv,
  X,
  Zap,
} from 'lucide-react';
import {doc, serverTimestamp, setDoc} from 'firebase/firestore';
import {CARE_PHONE} from '../constants';
import {db, handleFirestoreError, OperationType} from '../firebase';
import type {Lang} from '../types';
import {CAPTAIN_MONTHLY_PLAN} from '../utils/captainRecharge';
import {getOrCreateClientId} from '../utils/storage';

export type BillPaymentCategory =
  | 'mobile_recharge'
  | 'dth_recharge'
  | 'electricity_bill'
  | 'water_bill';

type PaymentMethod = 'upi' | 'support_assisted';
type RechargeType = 'prepaid' | 'postpaid';

interface SavedBillPaymentRecord {
  requestId: string;
  category: BillPaymentCategory;
  provider: string;
  accountNumber: string;
  amount: number;
  paymentMethod: PaymentMethod;
  status: 'pending';
  createdAtLabel: string;
}

const HISTORY_STORAGE_KEY = 'sspart_bill_payment_history_v1';

const CATEGORY_META: Record<
  BillPaymentCategory,
  {
    shortEn: string;
    shortTe: string;
    titleEn: string;
    titleTe: string;
    descEn: string;
    descTe: string;
    providerLabelEn: string;
    providerLabelTe: string;
    accountLabelEn: string;
    accountLabelTe: string;
    accountPlaceholderEn: string;
    accountPlaceholderTe: string;
    providers: readonly string[];
    quickAmounts: readonly number[];
    minAmount: number;
    maxAmount: number;
    icon: React.ComponentType<{className?: string; strokeWidth?: number}>;
    iconBoxClass: string;
  }
> = {
  mobile_recharge: {
    shortEn: 'Mobile',
    shortTe: 'మొబైల్',
    titleEn: 'Mobile Recharge',
    titleTe: 'మొబైల్ రీఛార్జ్',
    descEn: 'Instant prepaid & postpaid mobile recharge requests',
    descTe: 'ప్రీపెయిడ్ & పోస్ట్‌పెయిడ్ మొబైల్ రీఛార్జ్ సేవ',
    providerLabelEn: 'Select Operator',
    providerLabelTe: 'ఆపరేటర్ ఎంచుకోండి',
    accountLabelEn: 'Mobile Number (10 digits)',
    accountLabelTe: 'మొబైల్ నంబర్ (10 అంకెలు)',
    accountPlaceholderEn: 'Enter 10-digit mobile number',
    accountPlaceholderTe: '10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి',
    providers: ['Jio', 'Airtel', 'Vi', 'BSNL'],
    quickAmounts: [199, 299, 349, 479, 719],
    minAmount: 10,
    maxAmount: 25000,
    icon: Smartphone,
    iconBoxClass: 'bg-emerald-50 text-[#0d5c2d] border-emerald-200',
  },
  dth_recharge: {
    shortEn: 'DTH',
    shortTe: 'DTH',
    titleEn: 'DTH Recharge',
    titleTe: 'DTH రీఛార్జ్',
    descEn: 'Recharge Tata Play, Airtel Digital TV, Dish TV & more',
    descTe: 'టాటా ప్లే, ఎయిర్‌టెల్, డిష్ టీవీ మరియు ఇతర DTH రీఛార్జ్',
    providerLabelEn: 'Select DTH Operator',
    providerLabelTe: 'DTH ఆపరేటర్ ఎంచుకోండి',
    accountLabelEn: 'Subscriber ID / VC Number',
    accountLabelTe: 'సబ్‌స్క్రైబర్ ID / VC నంబర్',
    accountPlaceholderEn: 'Enter Subscriber ID or Viewing Card No.',
    accountPlaceholderTe: 'సబ్‌స్క్రైబర్ ID లేదా VC నంబర్ నమోదు చేయండి',
    providers: ['Tata Play', 'Airtel Digital TV', 'Dish TV', 'Sun Direct', 'd2h'],
    quickAmounts: [150, 250, 350, 500, 1000],
    minAmount: 50,
    maxAmount: 25000,
    icon: Tv,
    iconBoxClass: 'bg-amber-50 text-[#B45309] border-amber-200',
  },
  electricity_bill: {
    shortEn: 'Electricity',
    shortTe: 'కరెంట్',
    titleEn: 'Electricity Bill',
    titleTe: 'కరెంట్ బిల్లు చెల్లింపు',
    descEn: 'Pay your Telangana or Andhra Pradesh electricity bill',
    descTe: 'తెలంగాణ / ఆంధ్రప్రదేశ్ కరెంట్ బిల్లు సులభంగా చెల్లించండి',
    providerLabelEn: 'Select Electricity Board',
    providerLabelTe: 'ఎలక్ట్రిసిటీ బోర్డ్ ఎంచుకోండి',
    accountLabelEn: 'USC / Service Number',
    accountLabelTe: 'USC / సర్వీస్ నంబర్',
    accountPlaceholderEn: 'Enter Unique Service / Consumer No.',
    accountPlaceholderTe: 'USC / కన్స్యూమర్ నంబర్ నమోదు చేయండి',
    providers: ['TGSPDCL (TSSPDCL)', 'TGNPDCL', 'APSPDCL', 'APEPDCL', 'Other Board'],
    quickAmounts: [500, 1000, 1500, 2000],
    minAmount: 10,
    maxAmount: 100000,
    icon: Zap,
    iconBoxClass: 'bg-orange-50 text-[#C2410C] border-orange-200',
  },
  water_bill: {
    shortEn: 'Water',
    shortTe: 'వాటర్',
    titleEn: 'Water Bill',
    titleTe: 'వాటర్ బిల్లు చెల్లింపు',
    descEn: 'Pay HMWSSB Hyderabad or municipal water bills',
    descTe: 'HMWSSB హైదరాబాద్ లేదా మున్సిపల్ వాటర్ బిల్లు చెల్లించండి',
    providerLabelEn: 'Select Water Board',
    providerLabelTe: 'వాటర్ బోర్డ్ ఎంచుకోండి',
    accountLabelEn: 'CAN / Consumer Number',
    accountLabelTe: 'CAN / కన్స్యూమర్ నంబర్',
    accountPlaceholderEn: 'Enter CAN or Consumer Number',
    accountPlaceholderTe: 'CAN లేదా కన్స్యూమర్ నంబర్ నమోదు చేయండి',
    providers: ['HMWSSB Hyderabad', 'Municipal Water Board', 'Other Water Board'],
    quickAmounts: [200, 500, 800, 1200],
    minAmount: 10,
    maxAmount: 100000,
    icon: Droplets,
    iconBoxClass: 'bg-sky-50 text-[#0369A1] border-sky-200',
    },
};

const ALL_CATEGORIES: readonly BillPaymentCategory[] = [
  'mobile_recharge',
  'dth_recharge',
  'electricity_bill',
  'water_bill',
];

function loadHistory(): SavedBillPaymentRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed.slice(0, 20) as SavedBillPaymentRecord[]) : [];
  } catch {
    return [];
  }
}

function saveHistory(record: SavedBillPaymentRecord): SavedBillPaymentRecord[] {
  const next = [record, ...loadHistory()].slice(0, 20);
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore quota issues
  }
  return next;
}

function sanitizePhone(value: string): string {
  return value.replace(/\D/g, '').slice(0, 10);
}

function generateRequestId(): string {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 7);
  return `bpr_${ts}_${rand}`;
}

interface RechargeBillPaymentModalProps {
  isOpen: boolean;
  initialCategory: BillPaymentCategory;
  lang: Lang;
  loggedInPhone?: string | null;
  defaultName?: string;
  onClose: () => void;
  onNotify?: (message: string) => void;
}

export const RechargeBillPaymentModal: React.FC<RechargeBillPaymentModalProps> = ({
  isOpen,
  initialCategory,
  lang,
  loggedInPhone = null,
  defaultName = '',
  onClose,
  onNotify,
}) => {
  const [category, setCategory] = useState<BillPaymentCategory>(initialCategory);
  const [provider, setProvider] = useState<string>(CATEGORY_META[initialCategory].providers[0]);
  const [rechargeType, setRechargeType] = useState<RechargeType>('prepaid');
  const [accountNumber, setAccountNumber] = useState('');
  const [amountStr, setAmountStr] = useState('');
  const [customerName, setCustomerName] = useState(defaultName);
  const [customerPhone, setCustomerPhone] = useState(sanitizePhone(loggedInPhone ?? ''));
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiTxnRef, setUpiTxnRef] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<SavedBillPaymentRecord | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<SavedBillPaymentRecord[]>(() => loadHistory());

  useEffect(() => {
    setCategory(initialCategory);
    setProvider(CATEGORY_META[initialCategory].providers[0]);
    setAccountNumber('');
    setAmountStr('');
    setError('');
    setSubmittedRecord(null);
    setShowHistory(false);
  }, [initialCategory, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const meta = CATEGORY_META[category];
  const HeaderIcon = meta.icon;
  const parsedAmount = Math.round(Number(amountStr) || 0);

  const upiIntentUrl = useMemo(() => {
    const safeAmt = parsedAmount >= meta.minAmount ? parsedAmount : 1;
    const cleanAcc = accountNumber.trim().slice(0, 20) || 'bill';
    const note = `Sspot ${meta.shortEn} ${provider} ${cleanAcc}`.slice(0, 60);
    const params = new URLSearchParams({
      pa: CAPTAIN_MONTHLY_PLAN.upiId,
      pn: CAPTAIN_MONTHLY_PLAN.payeeName,
      am: String(safeAmt),
      cu: 'INR',
      tn: note,
    });
    return `upi://pay?${params.toString()}`;
  }, [accountNumber, meta.minAmount, meta.shortEn, parsedAmount, provider]);

  if (!isOpen) return null;

  const handleSelectCategory = (nextCat: BillPaymentCategory) => {
    setCategory(nextCat);
    setProvider(CATEGORY_META[nextCat].providers[0]);
    setAccountNumber('');
    setAmountStr('');
    setError('');
    setSubmittedRecord(null);
    setShowHistory(false);
  };

  const handleCopyText = async (value: string, successTe: string, successEn: string) => {
    try {
      await navigator.clipboard.writeText(value);
      onNotify?.(lang === 'te' ? successTe : successEn);
    } catch {
      onNotify?.(value);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const trimmedAccount = accountNumber.trim();
    const cleanPhone = sanitizePhone(customerPhone);
    const cleanName = customerName.trim().slice(0, 100);
    const cleanUtr = upiTxnRef.trim().replace(/\s+/g, '');

    if (category === 'mobile_recharge') {
      const mobileDigits = sanitizePhone(trimmedAccount);
      if (mobileDigits.length !== 10) {
        setError(
          lang === 'te'
            ? 'దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ నమోదు చేయండి.'
            : 'Please enter a valid 10-digit mobile number.'
        );
        return;
      }
    } else if (trimmedAccount.length < 4 || trimmedAccount.length > 40) {
      setError(
        lang === 'te'
          ? `దయచేసి సరైన ${meta.accountLabelTe} నమోదు చేయండి.`
          : `Please enter a valid ${meta.accountLabelEn}.`
      );
      return;
    }

    if (
      !Number.isFinite(parsedAmount) ||
      parsedAmount < meta.minAmount ||
      parsedAmount > meta.maxAmount
    ) {
      setError(
        lang === 'te'
          ? `దయచేసి ₹${meta.minAmount} నుండి ₹${meta.maxAmount.toLocaleString('en-IN')} మధ్య మొత్తం నమోదు చేయండి.`
          : `Please enter an amount between ₹${meta.minAmount} and ₹${meta.maxAmount.toLocaleString('en-IN')}.`
      );
      return;
    }

    if (cleanPhone.length !== 10) {
      setError(
        lang === 'te'
          ? 'రసీదు కోసం సరైన 10 అంకెల ఫోన్ నంబర్ నమోదు చేయండి.'
          : 'Please enter a valid 10-digit contact number for confirmation.'
      );
      return;
    }

    if (cleanUtr && !/^([0-9]{12}|[A-Za-z0-9]{8,22})$/.test(cleanUtr)) {
      setError(
        lang === 'te'
          ? 'UTR / రిఫరెన్స్ నంబర్ సరైన ఫార్మాట్‌లో లేదు (12 అంకెలు లేదా 8-22 అక్షరాలు).'
          : 'Please enter a valid UTR / transaction reference (12 digits or 8–22 characters).'
      );
      return;
    }

    const requestId = generateRequestId();
    const ownerUid = getOrCreateClientId();
    const finalAccount =
      category === 'mobile_recharge' ? sanitizePhone(trimmedAccount) : trimmedAccount;
    const createdAtLabel = new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });

    const payload: Record<string, unknown> = {
      requestId,
      ownerUid,
      category,
      provider: provider.trim().slice(0, 80),
      accountNumber: finalAccount.slice(0, 40),
      amount: parsedAmount,
      customerPhone: cleanPhone,
      paymentMethod,
      upiId: CAPTAIN_MONTHLY_PLAN.upiId,
      status: 'pending',
      createdAtLabel: createdAtLabel.slice(0, 60),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    if (category === 'mobile_recharge') {
      payload.rechargeType = rechargeType;
    }
    if (cleanName) {
      payload.customerName = cleanName;
    }
    if (cleanUtr) {
      payload.upiTxnRef = cleanUtr;
    }

    setSubmitting(true);
    try {
      await setDoc(doc(db, 'bill_payment_requests', requestId), payload);
      const record: SavedBillPaymentRecord = {
        requestId,
        category,
        provider,
        accountNumber: finalAccount,
        amount: parsedAmount,
        paymentMethod,
        status: 'pending',
        createdAtLabel,
      };
      setHistory(saveHistory(record));
      setSubmittedRecord(record);
      onNotify?.(
        lang === 'te'
          ? `${meta.titleTe} అభ్యర్థన నమోదు అయ్యింది!`
          : `${meta.titleEn} request submitted!`
      );
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `bill_payment_requests/${requestId}`);
      } catch {
        setError(
          lang === 'te'
            ? 'అభ్యర్థన సేవ్ చేయడంలో సమస్య వచ్చింది. దయచేసి మళ్లీ ప్రయత్నించండి లేదా 9491954341 కు కాల్ చేయండి.'
            : 'Could not save your request. Please try again or call 9491954341.'
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="bill-payment-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[92vh] bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl border border-emerald-900/15 flex flex-col overflow-hidden">
        {/* Top Header */}
        <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#0d5c2d] to-[#116b36] text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 bg-white text-[#0d5c2d] border-white/30`}>
              <HeaderIcon className="w-5 h-5" strokeWidth={2.3} />
            </div>
            <div className="min-w-0">
              <h2
                id="bill-payment-modal-title"
                className="text-lg font-bold leading-tight truncate text-white"
              >
                {lang === 'te' ? meta.titleTe : meta.titleEn}
              </h2>
              <p className="text-xs font-medium text-emerald-100 truncate">
                {lang === 'te' ? 'రీఛార్జ్ & బిల్ చెల్లింపులు' : 'MitroSpot Recharge & Bill Payments'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setShowHistory((prev) => !prev);
                setError('');
              }}
              aria-label={lang === 'te' ? 'గత అభ్యర్థనలు' : 'Recent requests'}
              className="min-h-[40px] px-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <History className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">
                {lang === 'te' ? 'హిస్టరీ' : 'History'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={lang === 'te' ? 'మూసివేయండి' : 'Close'}
              className="w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Switcher Tabs */}
        <div className="grid grid-cols-4 gap-1 p-2 bg-[#e6f5ea] border-b border-emerald-200/80 shrink-0">
          {ALL_CATEGORIES.map((cat) => {
            const catMeta = CATEGORY_META[cat];
            const CatIcon = catMeta.icon;
            const active = cat === category && !showHistory;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => handleSelectCategory(cat)}
                className={`min-h-[44px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-xs font-semibold cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0d5c2d] text-white shadow-sm'
                    : 'bg-white/80 text-[#0d2244] hover:bg-white'
                }`}
              >
                <CatIcon className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                <span className="truncate max-w-full">
                  {lang === 'te' ? catMeta.shortTe : catMeta.shortEn}
                </span>
              </button>
            );
          })}
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto p-4 sm:p-5 space-y-4">
          {showHistory ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-bold text-[#0d2244]">
                  {lang === 'te' ? 'ఇటీవలి రీఛార్జ్ & బిల్ అభ్యర్థనలు' : 'Recent Bill & Recharge Requests'}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowHistory(false)}
                  className="text-sm font-bold text-[#0d5c2d] cursor-pointer"
                >
                  {lang === 'te' ? 'వెనుకకు' : 'Back'}
                </button>
              </div>
              {history.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-1.5">
                  <Clock className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-700">
                    {lang === 'te'
                      ? 'ఇంకా ఎలాంటి రీఛార్జ్ / బిల్ అభ్యర్థనలు లేవు.'
                      : 'No recharge or bill requests yet on this phone.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {history.map((item) => {
                    const itemMeta = CATEGORY_META[item.category];
                    return (
                      <div
                        key={item.requestId}
                        className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-base font-bold text-[#0d2244] truncate">
                            {lang === 'te' ? itemMeta.titleTe : itemMeta.titleEn} · {item.provider}
                          </p>
                          <p className="text-sm font-medium text-slate-700 font-mono truncate">
                            {item.accountNumber}
                          </p>
                          <p className="text-xs font-medium text-slate-500 mt-0.5">
                            {item.createdAtLabel} · {item.requestId}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-base font-bold font-mono text-[#0d5c2d]">
                            ₹{item.amount}
                          </p>
                          <span className="text-xs font-semibold text-amber-800">
                            {lang === 'te' ? 'నమోదు అయ్యింది' : 'Submitted'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : submittedRecord ? (
            <div className="space-y-4 py-2 text-center">
              <div className="w-16 h-16 rounded-full bg-[#e6f5ea] border-2 border-[#0d5c2d]/30 text-[#0d5c2d] flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-9 h-9" strokeWidth={2.2} />
              </div>
              <div className="space-y-1">
                <h3 className="text-xl font-bold text-[#0d2244]">
                  {lang === 'te' ? 'అభ్యర్థన నమోదు అయ్యింది!' : 'Request Submitted!'}
                </h3>
                <p className="text-sm font-medium text-slate-600">
                  {lang === 'te'
                    ? 'పేమెంట్ ధృవీకరణ తర్వాత మీ రీఛార్జ్ / బిల్ ప్రాసెస్ చేయబడుతుంది.'
                    : 'Your recharge / bill will be processed right after payment confirmation.'}
                </p>
              </div>

              <div className="rounded-2xl border border-emerald-200 bg-[#e6f5ea]/60 p-4 text-left space-y-2">
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-slate-600 font-medium">
                    {lang === 'te' ? 'రిఫరెన్స్ ID' : 'Reference ID'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyText(
                        submittedRecord.requestId,
                        'రిఫరెన్స్ ID కాపీ అయ్యింది',
                        'Reference ID copied'
                      )
                    }
                    className="font-mono font-bold text-[#0d5c2d] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>{submittedRecord.requestId}</span>
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-slate-600 font-medium">
                    {lang === 'te' ? 'సేవ' : 'Service'}
                  </span>
                  <span className="font-bold text-[#0d2244]">
                    {lang === 'te' ? meta.titleTe : meta.titleEn}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-slate-600 font-medium">
                    {lang === 'te' ? 'ఆపరేటర్ / బోర్డ్' : 'Provider'}
                  </span>
                  <span className="font-bold text-[#0d2244]">{submittedRecord.provider}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-sm">
                  <span className="text-slate-600 font-medium">
                    {lang === 'te' ? 'నంబర్ / ID' : 'Account / Number'}
                  </span>
                  <span className="font-mono font-bold text-[#0d2244]">
                    {submittedRecord.accountNumber}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 text-base border-t border-emerald-200 pt-2">
                  <span className="font-bold text-[#0d2244]">
                    {lang === 'te' ? 'మొత్తం' : 'Amount'}
                  </span>
                  <span className="font-mono font-bold text-[#0d5c2d]">
                    ₹{submittedRecord.amount}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={upiIntentUrl}
                  className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#0d5c2d] hover:bg-[#094722] text-white text-base font-bold inline-flex items-center justify-center gap-2"
                >
                  <ExternalLink className="w-4 h-4 text-[#f6c41c]" />
                  <span>
                    {lang === 'te'
                      ? `UPI తో ₹${submittedRecord.amount} పే చేయండి`
                      : `Pay ₹${submittedRecord.amount} via UPI`}
                  </span>
                </a>
                <a
                  href={`tel:${CARE_PHONE}`}
                  className="min-h-[48px] px-4 py-2.5 rounded-2xl bg-amber-50 border border-amber-300 text-[#0d2244] text-base font-bold inline-flex items-center justify-center gap-2"
                >
                  <Phone className="w-4 h-4 text-[#0d5c2d]" />
                  <span>{lang === 'te' ? `సపోర్ట్: ${CARE_PHONE}` : `Support: ${CARE_PHONE}`}</span>
                </a>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[46px] rounded-2xl border border-slate-300 text-slate-800 font-bold text-base cursor-pointer hover:bg-slate-50"
              >
                {lang === 'te' ? 'హోమ్‌కు వెళ్లండి' : 'Done'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <p className="text-sm font-medium text-[#1b4332]">
                {lang === 'te' ? meta.descTe : meta.descEn}
              </p>

              {/* Prepaid / Postpaid toggle for Mobile */}
              {category === 'mobile_recharge' && (
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-slate-100 border border-slate-200">
                  {(['prepaid', 'postpaid'] as const).map((typeOpt) => (
                    <button
                      key={typeOpt}
                      type="button"
                      onClick={() => setRechargeType(typeOpt)}
                      className={`min-h-[40px] rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                        rechargeType === typeOpt
                          ? 'bg-[#0d5c2d] text-white shadow-sm'
                          : 'text-slate-700 hover:bg-white'
                      }`}
                    >
                      {typeOpt === 'prepaid'
                        ? lang === 'te'
                          ? 'ప్రీపెయిడ్ (Prepaid)'
                          : 'Prepaid'
                        : lang === 'te'
                          ? 'పోస్ట్‌పెయిడ్ (Postpaid)'
                          : 'Postpaid'}
                    </button>
                  ))}
                </div>
              )}

              {/* Provider Selector */}
              <div className="space-y-1.5">
                <label className="block text-sm font-bold text-[#0d2244]">
                  {lang === 'te' ? meta.providerLabelTe : meta.providerLabelEn}
                </label>
                <div className="flex flex-wrap gap-2">
                  {meta.providers.map((item) => {
                    const selected = provider === item;
                    return (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setProvider(item)}
                        className={`min-h-[38px] px-3.5 py-1.5 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
                          selected
                            ? 'bg-[#0d5c2d] border-[#0d5c2d] text-white shadow-sm'
                            : 'bg-white border-slate-300 text-slate-800 hover:border-[#0d5c2d]'
                        }`}
                      >
                        {item}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Account / Number Input */}
              <div className="space-y-1.5">
                <label
                  htmlFor="bill-account-number"
                  className="block text-sm font-bold text-[#0d2244]"
                >
                  {lang === 'te' ? meta.accountLabelTe : meta.accountLabelEn}
                </label>
                <input
                  id="bill-account-number"
                  type={category === 'mobile_recharge' ? 'tel' : 'text'}
                  inputMode={category === 'mobile_recharge' ? 'numeric' : 'text'}
                  maxLength={category === 'mobile_recharge' ? 10 : 40}
                  value={accountNumber}
                  onChange={(e) =>
                    setAccountNumber(
                      category === 'mobile_recharge'
                        ? sanitizePhone(e.target.value)
                        : e.target.value
                    )
                  }
                  placeholder={
                    lang === 'te' ? meta.accountPlaceholderTe : meta.accountPlaceholderEn
                  }
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3.5 text-base font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0d5c2d] focus:border-[#0d5c2d]"
                  required
                />
              </div>

              {/* Amount Input + Quick Picks */}
              <div className="space-y-2">
                <label
                  htmlFor="bill-amount-input"
                  className="block text-sm font-bold text-[#0d2244]"
                >
                  {lang === 'te' ? 'మొత్తం (₹)' : 'Amount (₹)'}
                </label>
                <div className="flex flex-wrap gap-2">
                  {meta.quickAmounts.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setAmountStr(String(amt))}
                      className={`min-h-[38px] px-3 py-1 rounded-xl border text-sm font-bold font-mono cursor-pointer transition-colors ${
                        parsedAmount === amt
                          ? 'bg-[#f6c41c] border-amber-500 text-[#0d2244]'
                          : 'bg-[#e6f5ea] border-emerald-200 text-[#0d5c2d] hover:bg-emerald-100'
                      }`}
                    >
                      ₹{amt}
                    </button>
                  ))}
                </div>
                <input
                  id="bill-amount-input"
                  type="number"
                  inputMode="numeric"
                  min={meta.minAmount}
                  max={meta.maxAmount}
                  value={amountStr}
                  onChange={(e) => setAmountStr(e.target.value)}
                  placeholder={
                    lang === 'te'
                      ? `మొత్తం నమోదు చేయండి (₹${meta.minAmount}+)`
                      : `Enter amount (₹${meta.minAmount}–₹${meta.maxAmount.toLocaleString('en-IN')})`
                  }
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 px-3.5 text-base font-bold font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0d5c2d] focus:border-[#0d5c2d]"
                  required
                />
              </div>

              {/* Contact Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="bill-customer-phone"
                    className="block text-sm font-bold text-[#0d2244]"
                  >
                    {lang === 'te' ? 'మీ ఫోన్ నంబర్ *' : 'Your Phone *'}
                  </label>
                  <input
                    id="bill-customer-phone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(sanitizePhone(e.target.value))}
                    placeholder="9491954341"
                    className="w-full min-h-[46px] rounded-xl border border-slate-300 px-3.5 text-base font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0d5c2d] focus:border-[#0d5c2d]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label
                    htmlFor="bill-customer-name"
                    className="block text-sm font-bold text-[#0d2244]"
                  >
                    {lang === 'te' ? 'పేరు (ఐచ్ఛికం)' : 'Name (Optional)'}
                  </label>
                  <input
                    id="bill-customer-name"
                    type="text"
                    maxLength={100}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder={lang === 'te' ? 'మీ పేరు' : 'Your name'}
                    className="w-full min-h-[46px] rounded-xl border border-slate-300 px-3.5 text-base font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0d5c2d] focus:border-[#0d5c2d]"
                  />
                </div>
              </div>

              {/* Payment Method */}
              <div className="rounded-2xl border border-emerald-200 bg-[#e6f5ea]/60 p-3.5 space-y-3">
                <p className="text-sm font-bold text-[#0d2244] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#0d5c2d] shrink-0" />
                  <span>{lang === 'te' ? 'పేమెంట్ విధానం' : 'Payment Method'}</span>
                </p>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('upi')}
                    className={`min-h-[42px] px-2.5 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
                      paymentMethod === 'upi'
                        ? 'bg-[#0d5c2d] border-[#0d5c2d] text-white'
                        : 'bg-white border-emerald-200 text-[#0d2244]'
                    }`}
                  >
                    {lang === 'te' ? 'UPI పేమెంట్' : 'Pay via UPI'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('support_assisted')}
                    className={`min-h-[42px] px-2.5 rounded-xl border text-sm font-bold cursor-pointer transition-colors ${
                      paymentMethod === 'support_assisted'
                        ? 'bg-[#0d5c2d] border-[#0d5c2d] text-white'
                        : 'bg-white border-emerald-200 text-[#0d2244]'
                    }`}
                  >
                    {lang === 'te' ? 'సపోర్ట్ ద్వారా' : 'Call & Pay Later'}
                  </button>
                </div>

                {paymentMethod === 'upi' ? (
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 bg-white rounded-xl border border-emerald-200 px-3 py-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-500">
                          {lang === 'te' ? 'అధికారిక MitroSpot UPI ID' : 'Official MitroSpot UPI ID'}
                        </p>
                        <p className="text-sm font-bold font-mono text-[#0d2244] truncate">
                          {CAPTAIN_MONTHLY_PLAN.upiId}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleCopyText(
                            CAPTAIN_MONTHLY_PLAN.upiId,
                            'UPI ID కాపీ అయ్యింది',
                            'UPI ID copied'
                          )
                        }
                        className="min-h-[36px] px-3 rounded-lg bg-[#e6f5ea] hover:bg-emerald-100 text-[#0d5c2d] text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{lang === 'te' ? 'కాపీ' : 'Copy'}</span>
                      </button>
                    </div>

                    {parsedAmount >= meta.minAmount && (
                      <a
                        href={upiIntentUrl}
                        className="w-full min-h-[44px] rounded-xl bg-[#f6c41c] hover:bg-[#fde047] text-[#0d2244] text-sm font-bold inline-flex items-center justify-center gap-2 border border-amber-400"
                      >
                        <ExternalLink className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'te'
                            ? `PhonePe / GPay ద్వారా ₹${parsedAmount} పే చేయండి`
                            : `Open UPI App to Pay ₹${parsedAmount}`}
                        </span>
                      </a>
                    )}

                    <input
                      type="text"
                      maxLength={32}
                      value={upiTxnRef}
                      onChange={(e) => setUpiTxnRef(e.target.value)}
                      placeholder={
                        lang === 'te'
                          ? 'UTR / ట్రాన్సాక్షన్ ID (చెల్లించిన తర్వాత - ఐచ్ఛికం)'
                          : 'UTR / Transaction Ref No. (Optional if paying after submit)'
                      }
                      className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0d5c2d]"
                    />
                  </div>
                ) : (
                  <p className="text-sm font-medium text-[#1b4332]">
                    {lang === 'te'
                      ? `మీ అభ్యర్థన నమోదు చేయండి. మా సపోర్ట్ టీమ్ (${CARE_PHONE}) మీకు కాల్ చేసి బిల్/రీఛార్జ్ పూర్తి చేయడంలో సహాయం చేస్తుంది.`
                      : `Submit your details and our support team (${CARE_PHONE}) will help confirm and complete your payment.`}
                  </p>
                )}
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-semibold text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[52px] rounded-2xl bg-[#0d5c2d] hover:bg-[#094722] disabled:opacity-60 text-white text-base font-bold shadow-md cursor-pointer tap-spring"
              >
                {submitting
                  ? lang === 'te'
                    ? 'నమోదు అవుతోంది...'
                    : 'Submitting...'
                  : parsedAmount >= meta.minAmount
                    ? lang === 'te'
                      ? `₹${parsedAmount} ${meta.shortTe} అభ్యర్థన సబ్మిట్ చేయండి`
                      : `Submit ₹${parsedAmount} ${meta.shortEn} Request`
                    : lang === 'te'
                      ? 'అభ్యర్థన సబ్మిట్ చేయండి'
                      : 'Submit Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
