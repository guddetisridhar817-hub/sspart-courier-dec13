import {useCallback, useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  IndianRupee,
  LayoutDashboard,
  Link2,
  MapPin,
  MessageCircle,
  Package,
  RefreshCw,
  Search,
  Truck,
  UserCheck,
  Users,
  Wrench,
} from 'lucide-react';
import {fetchRegisteredCounts, type RegistrationStats} from '../services/registrationStats';
import type {Booking, Lang, PartnerProfile} from '../types';
import {getDriverRegistrationDirectUrl} from '../utils/routing';

export type AdminSectionTab =
  | 'dashboard'
  | 'drivers'
  | 'bookings'
  | 'technicians'
  | 'rates'
  | 'zones';

export interface AdminDashboardCounts {
  totalBookings: number;
  pendingBookings: number;
  acceptedBookings: number;
  completedBookings: number;
  totalDrivers: number;
  pendingDrivers: number;
  approvedDrivers: number;
  bigTruckBookings: number;
  technicianBookings: number;
  totalTechnicians: number;
  pendingTechnicians: number;
}

interface AdminNavTabsProps {
  activeTab: AdminSectionTab;
  showCustomers: boolean;
  counts: AdminDashboardCounts;
  lang: Lang;
  onSelectTab: (tab: AdminSectionTab) => void;
}

export function AdminNavTabs({
  activeTab,
  showCustomers,
  counts,
  lang,
  onSelectTab,
}: AdminNavTabsProps) {
  const tabs: Array<{
    id: AdminSectionTab;
    labelEn: string;
    labelTe: string;
    badge?: number;
    badgeTone?: string;
    Icon: typeof LayoutDashboard;
  }> = [
    {
      id: 'dashboard',
      labelEn: 'Dashboard',
      labelTe: 'డాష్‌బోర్డ్',
      Icon: LayoutDashboard,
    },
    {
      id: 'drivers',
      labelEn: 'Drivers & Captains',
      labelTe: 'డ్రైవర్లు & కెప్టెన్లు',
      badge: counts.pendingDrivers > 0 ? counts.pendingDrivers : counts.totalDrivers,
      badgeTone:
        counts.pendingDrivers > 0
          ? 'bg-orange-500 text-white'
          : 'bg-amber-400/20 text-amber-200',
      Icon: Users,
    },
    {
      id: 'bookings',
      labelEn: 'Customer Bookings',
      labelTe: 'కస్టమర్ బుకింగ్‌లు',
      badge: counts.pendingBookings > 0 ? counts.pendingBookings : counts.totalBookings,
      badgeTone:
        counts.pendingBookings > 0
          ? 'bg-emerald-500 text-black'
          : 'bg-emerald-400/20 text-emerald-200',
      Icon: ClipboardList,
    },
    {
      id: 'technicians',
      labelEn: 'Technicians',
      labelTe: 'టెక్నీషియన్ సర్వీసులు',
      badge: counts.technicianBookings,
      badgeTone: 'bg-amber-400/20 text-amber-200',
      Icon: Wrench,
    },
    {
      id: 'rates',
      labelEn: 'Rate Card & Pricing',
      labelTe: 'రేట్ కార్డ్ & ధరలు',
      Icon: IndianRupee,
    },
    {
      id: 'zones',
      labelEn: 'Zones / Areas',
      labelTe: 'జోన్లు & ఏరియాలు',
      Icon: MapPin,
    },
  ];

  return (
    <nav
      aria-label={lang === 'te' ? 'అడ్మిన్ మెనూ' : 'Admin navigation'}
      className="rounded-2xl bg-[#1e120a] border border-amber-700/50 p-2 shadow-md overflow-x-auto"
    >
      <div className="flex items-center gap-1.5 min-w-max">
        {tabs.map(({id, labelEn, labelTe, badge, badgeTone, Icon}) => {
          const isActive = !showCustomers && activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              data-active={isActive ? 'true' : undefined}
              className={`min-h-[44px] px-3.5 py-2 rounded-xl text-left transition-all inline-flex items-center gap-2 cursor-pointer whitespace-nowrap ${
                isActive ? 'active-tab ' : ''
              }${
                isActive
                  ? 'bg-gradient-to-r from-[#FACC15] to-[#FF7A18] text-[#1e120a] shadow-sm'
                  : 'text-amber-100 hover:bg-[#2a1a10] hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex flex-col leading-tight">
                <span className="text-xs font-extrabold">
                  {lang === 'te' ? labelTe : labelEn}
                </span>
                <span
                  className={`text-[10px] font-medium ${
                    isActive ? 'text-[#231107]/85' : 'text-amber-300/75'
                  }`}
                >
                  {lang === 'te' ? labelEn : labelTe}
                </span>
              </span>
              {typeof badge === 'number' && badge > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                    isActive ? 'bg-[#1e120a] text-[#FACC15]' : badgeTone || 'bg-amber-400/20 text-amber-200'
                  }`}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

interface AdminDashboardHomeProps {
  counts: AdminDashboardCounts;
  lang: Lang;
  onOpenBookings: (category?: 'all' | 'parcel' | 'trolley' | 'big_truck' | 'technician') => void;
  onOpenDrivers: (statusFilter?: 'all' | 'pending' | 'approved' | 'rejected') => void;
  onOpenTechnicians: () => void;
  onOpenRates: () => void;
  onOpenZones: () => void;
}

export function AdminDashboardHome({
  counts,
  lang,
  onOpenBookings,
  onOpenDrivers,
  onOpenTechnicians,
  onOpenRates,
  onOpenZones,
}: AdminDashboardHomeProps) {
  const [copiedRegLink, setCopiedRegLink] = useState(false);
  const [regStats, setRegStats] = useState<RegistrationStats | null>(null);
  const [regLoading, setRegLoading] = useState(false);

  const loadRegStats = useCallback(async () => {
    setRegLoading(true);
    try {
      const stats = await fetchRegisteredCounts();
      setRegStats(stats);
    } catch {
      // Keep previous stats if a quota/network error occurs
    } finally {
      setRegLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRegStats();
  }, [loadRegStats]);

  const directRegUrl = getDriverRegistrationDirectUrl();
  const whatsappInviteText = `🚚 *MitroSpot - డ్రైవర్ / కెప్టెన్ రిజిస్ట్రేషన్*\n\nమాతో బైక్ డెలివరీ, పార్సెల్ కొరియర్, ఆటో ట్రాలీ లేదా బిగ్ ట్రక్ డ్రైవర్‌గా చేరి ప్రతిరోజూ ఆదాయం సంపాదించండి!\n\nకింది లింక్ పై క్లిక్ చేసి వెంటనే రిజిస్టర్ అవ్వండి:\n${directRegUrl}`;
  const whatsappShareUrl = `https://wa.me/?text=${encodeURIComponent(whatsappInviteText)}`;

  const handleCopyRegLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      void navigator.clipboard.writeText(directRegUrl);
    }
    setCopiedRegLink(true);
    window.setTimeout(() => setCopiedRegLink(false), 2000);
  };

  const overviewCards = [
    {
      id: 'total_bookings',
      titleEn: 'Total Orders / Bookings',
      titleTe: 'మొత్తం బుకింగ్‌లు',
      subEn: 'Open Orders List',
      subTe: 'ఆర్డర్ల లిస్ట్ చూడండి',
      value: counts.totalBookings,
      border: 'border-[#FACC15]/60 hover:border-[#FACC15]',
      accent: 'text-[#FACC15]',
      iconBg: 'bg-[#FACC15]/15 text-[#FACC15] border-[#FACC15]/40',
      Icon: Package,
      onClick: () => onOpenBookings('all'),
    },
    {
      id: 'registered_drivers',
      titleEn: 'Registered Drivers',
      titleTe: 'రిజిస్టర్ అయిన డ్రైవర్లు',
      subEn: 'Single-row table & docs',
      subTe: 'డ్రైవర్ల టేబుల్ తెరవండి',
      value: counts.totalDrivers,
      border: 'border-emerald-500/50 hover:border-emerald-400',
      accent: 'text-emerald-400',
      iconBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
      Icon: Users,
      onClick: () => onOpenDrivers('all'),
    },
    {
      id: 'pending_approvals',
      titleEn: 'Pending Approvals',
      titleTe: 'పెండింగ్ అప్రూవల్స్',
      subEn: "Filter drivers: status 'Pending'",
      subTe: 'పెండింగ్ డ్రైవర్లను చూడండి',
      value: counts.pendingDrivers,
      border: 'border-orange-500/60 hover:border-orange-400',
      accent: 'text-orange-400',
      iconBg: 'bg-orange-500/15 text-orange-400 border-orange-500/40',
      Icon: Clock,
      onClick: () => onOpenDrivers('pending'),
    },
    {
      id: 'big_truck_bookings',
      titleEn: 'Big Truck Bookings',
      titleTe: 'బిగ్ ట్రక్ బుకింగ్‌లు',
      subEn: '10–16 Ft & 16–20 Ft orders',
      subTe: '10–16 & 16–20 ఫీట్ ఆర్డర్లు',
      value: counts.bigTruckBookings,
      border: 'border-amber-500/55 hover:border-amber-300',
      accent: 'text-amber-300',
      iconBg: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      Icon: Truck,
      onClick: () => onOpenBookings('big_truck'),
    },
    {
      id: 'technician_bookings',
      titleEn: 'Technician Bookings',
      titleTe: 'టెక్నీషియన్ బుకింగ్‌లు',
      subEn: '₹199 service requests',
      subTe: '₹199 టెక్నీషియన్ రిక్వెస్ట్‌లు',
      value: counts.technicianBookings,
      border: 'border-emerald-400/50 hover:border-emerald-300',
      accent: 'text-emerald-300',
      iconBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
      Icon: Wrench,
      onClick: () => onOpenTechnicians(),
    },
  ];

  const quickMenuItems = [
    {
      id: 'q_drivers',
      titleEn: 'Drivers & Captains',
      titleTe: 'డ్రైవర్లు & కెప్టెన్లు',
      descEn: 'Single-row table • Personal & Vehicle Docs • Edit & Delete',
      descTe: 'పర్సనల్ & వెహికల్ డాక్యుమెంట్స్ • ఎడిట్ • డిలీట్',
      iconBg: 'bg-amber-500/15 text-amber-300 border-amber-500/40',
      Icon: Users,
      onClick: () => onOpenDrivers('all'),
    },
    {
      id: 'q_bookings',
      titleEn: 'Customer Bookings',
      titleTe: 'కస్టమర్ బుకింగ్‌లు',
      descEn: 'Parcel, Auto Trolley & Big Truck (10–16 / 16–20 Ft)',
      descTe: 'పార్సెల్, ఆటో ట్రాలీ, బిగ్ ట్రక్ ఆర్డర్లు',
      iconBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40',
      Icon: ClipboardList,
      onClick: () => onOpenBookings('all'),
    },
    {
      id: 'q_technicians',
      titleEn: 'Technicians',
      titleTe: 'టెక్నీషియన్ సర్వీసులు',
      descEn: '₹199 service requests & technician approvals',
      descTe: '₹199 రిక్వెస్ట్‌లు & టెక్నీషియన్ అప్రూవల్స్',
      iconBg: 'bg-orange-500/15 text-orange-400 border-orange-500/40',
      Icon: Wrench,
      onClick: () => onOpenTechnicians(),
    },
    {
      id: 'q_rates',
      titleEn: 'Rate Card & Pricing',
      titleTe: 'రేట్ కార్డ్ & ధరలు',
      descEn: '3 km ₹30 minimum • ₹8/km extra • Truck rates',
      descTe: '3 km ₹30 మినిమం • ₹8/km అదనపు • ట్రక్ రేట్లు',
      iconBg: 'bg-[#FACC15]/15 text-[#FACC15] border-[#FACC15]/40',
      Icon: IndianRupee,
      onClick: () => onOpenRates(),
    },
    {
      id: 'q_zones',
      titleEn: 'Zones / Areas',
      titleTe: 'జోన్లు & ఏరియాలు',
      descEn: 'Live driver & booking counts by operating zone',
      descTe: 'ఏరియాల వారీగా డ్రైవర్లు & బుకింగ్‌ల వివరాలు',
      iconBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40',
      Icon: MapPin,
      onClick: () => onOpenZones(),
    },
  ];

  return (
    <div className="space-y-4">
      <section className="rounded-2xl bg-[#1e120a] border border-amber-700/55 p-4 sm:p-5 space-y-4 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#FACC15]">
              {lang === 'te' ? 'అడ్మిన్ డాష్‌బోర్డ్' : 'Admin Dashboard Overview'}
            </h2>
            <p className="text-xs text-amber-200/80 mt-0.5">
              {lang === 'te'
                ? 'లైవ్ Firestore గణాంకాలు — ఏదైనా కార్డ్‌పై క్లిక్ చేసి ఆ సెక్షన్‌కు వెళ్లండి'
                : 'Live Firestore counts — tap any card to jump directly to that section'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                {counts.approvedDrivers} {lang === 'te' ? 'అప్రూవ్డ్ డ్రైవర్లు' : 'Approved Drivers'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200">
              <span>
                {counts.acceptedBookings} {lang === 'te' ? 'యాక్సెప్టెడ్' : 'Accepted'} •{' '}
                {counts.completedBookings} {lang === 'te' ? 'పూర్తి' : 'Completed'}
              </span>
            </span>
          </div>
        </div>

        {/* Live Firestore Registration Counts (getCountFromServer) */}
        <div className="rounded-2xl bg-[#150c07] border border-amber-600/40 p-3.5 sm:p-4 space-y-3 overflow-x-clip">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-amber-300">
                {lang === 'te'
                  ? 'లైవ్ రిజిస్ట్రేషన్ కౌంట్లు (Customers & Drivers)'
                  : 'Live Registration Counts (Customers & Drivers)'}
              </p>
              <p className="text-[11px] text-amber-200/70 mt-0.5 truncate">
                {regStats
                  ? `${lang === 'te' ? 'చివరి చెక్' : 'Checked'}: ${regStats.checkedAt} · ${regStats.customerSource} / ${regStats.driverSource}`
                  : lang === 'te'
                    ? 'డేటాబేస్ నుండి కౌంట్ చేస్తోంది...'
                    : 'Loading server counts...'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadRegStats()}
              disabled={regLoading}
              className="min-h-[36px] px-3 py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 disabled:opacity-50 border border-amber-400/40 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${regLoading ? 'animate-spin' : ''}`} />
              <span>{lang === 'te' ? 'రిఫ్రెష్' : 'Refresh'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="rounded-xl bg-[#2a1a10] border border-sky-500/40 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-sky-300">
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {lang === 'te' ? 'మొత్తం కస్టమర్లు' : 'Total Customers'}
                </span>
              </div>
              <p className="text-xl sm:text-2xl font-black font-mono tabular-nums text-white mt-1 leading-none">
                {regStats ? regStats.totalCustomers : regLoading ? '...' : 0}
              </p>
            </div>

            <div className="rounded-xl bg-[#2a1a10] border border-amber-500/40 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-300">
                <Truck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {lang === 'te' ? 'మొత్తం డ్రైవర్లు' : 'Total Drivers'}
                </span>
              </div>
              <p className="text-xl sm:text-2xl font-black font-mono tabular-nums text-white mt-1 leading-none">
                {regStats ? regStats.totalDrivers : regLoading ? '...' : 0}
              </p>
            </div>

            <div className="rounded-xl bg-[#2a1a10] border border-emerald-500/40 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {lang === 'te' ? 'వెరిఫైడ్ డ్రైవర్లు' : 'Verified Drivers'}
                </span>
              </div>
              <p className="text-xl sm:text-2xl font-black font-mono tabular-nums text-emerald-300 mt-1 leading-none">
                {regStats ? regStats.verifiedDrivers : regLoading ? '...' : 0}
              </p>
            </div>

            <div className="rounded-xl bg-[#2a1a10] border border-orange-500/40 px-3 py-2.5">
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-orange-300">
                <Clock className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {lang === 'te' ? 'పెండింగ్ డ్రైవర్లు' : 'Pending Drivers'}
                </span>
              </div>
              <p className="text-xl sm:text-2xl font-black font-mono tabular-nums text-orange-300 mt-1 leading-none">
                {regStats ? regStats.pendingDrivers : regLoading ? '...' : 0}
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {overviewCards.map((card) => {
            const Icon = card.Icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className={`group rounded-2xl bg-[#2a1a10] border-2 ${card.border} p-4 text-left flex flex-col justify-between gap-3 transition-all hover:-translate-y-0.5 cursor-pointer shadow-md`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${card.iconBg}`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-amber-200/60 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                </div>
                <div>
                  <p className={`font-mono text-3xl font-extrabold tabular-nums ${card.accent}`}>
                    {card.value}
                  </p>
                  <p className="text-xs font-extrabold text-white mt-1 leading-snug">
                    {lang === 'te' ? card.titleTe : card.titleEn}
                  </p>
                  <p className="text-[11px] font-medium text-amber-200/80 leading-snug">
                    {lang === 'te' ? card.titleEn : card.titleTe}
                  </p>
                  <p className="text-[10px] text-amber-300/75 mt-1.5">
                    {lang === 'te' ? card.subTe : card.subEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl bg-[#1e120a] border border-amber-600/60 p-4 sm:p-5 space-y-3 shadow-lg">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/40 text-[#FACC15] flex items-center justify-center shrink-0">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-extrabold text-[#FACC15]">
                {lang === 'te'
                  ? 'డ్రైవర్ రిజిస్ట్రేషన్ డైరెక్ట్ లింక్'
                  : 'Driver Registration Direct Link'}
              </h3>
              <p className="text-xs text-amber-200/80 mt-0.5">
                {lang === 'te'
                  ? 'ఈ లింక్ ఓపెన్ చేస్తే నేరుగా Captain రిజిస్ట్రేషన్ ఫారమ్ తెరుచుకుంటుంది'
                  : 'Opens the Captain tab and Driver Registration form directly'}
              </p>
            </div>
          </div>
          {copiedRegLink && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/50 text-emerald-300 text-xs font-bold self-start sm:self-auto">
              <Check className="w-3.5 h-3.5" />
              <span>{lang === 'te' ? 'లింక్ కాపీ అయింది!' : 'Link Copied!'}</span>
            </span>
          )}
        </div>

        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
          <div className="flex-1 min-w-0 rounded-xl bg-[#2a1a10] border border-amber-800/70 px-3.5 py-2.5 font-mono text-xs sm:text-sm text-amber-100 truncate select-all">
            {directRegUrl}
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopyRegLink}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-[#1e120a] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              {copiedRegLink ? (
                <Check className="w-4 h-4" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              <span>{lang === 'te' ? 'లింక్ కాపీ చేయండి' : 'Copy Link'}</span>
            </button>
            <a
              href={whatsappShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[42px] px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition"
            >
              <MessageCircle className="w-4 h-4" />
              <span>
                {lang === 'te' ? 'వాట్సాప్‌లో షేర్ చేయండి' : 'Share on WhatsApp'}
              </span>
            </a>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-[#1e120a] border border-amber-900/60 p-4 sm:p-5 space-y-3 shadow-md">
        <h3 className="text-sm font-extrabold text-amber-300">
          {lang === 'te' ? 'త్వరిత మెనూ (Quick Menu)' : 'Quick Menu (త్వరిత మెనూ)'}
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {quickMenuItems.map((item) => {
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onClick}
                className="group rounded-xl bg-[#2a1a10] border border-amber-800/60 hover:border-[#FACC15] p-3.5 text-left flex items-start gap-3 transition-all cursor-pointer"
              >
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${item.iconBg}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-extrabold text-white truncate">
                      {lang === 'te' ? item.titleTe : item.titleEn}
                    </span>
                    <ArrowRight className="w-4 h-4 text-amber-400/70 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                  <p className="text-[11px] font-semibold text-amber-300/90">
                    {lang === 'te' ? item.titleEn : item.titleTe}
                  </p>
                  <p className="text-[11px] text-amber-100/70 mt-1 leading-snug">
                    {lang === 'te' ? item.descTe : item.descEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

interface AdminZonesPanelProps {
  drivers: PartnerProfile[];
  technicians: PartnerProfile[];
  bookings: Booking[];
  lang: Lang;
  onJumpToDrivers: () => void;
  onJumpToBookings: (zoneQuery: string) => void;
}

export function AdminZonesPanel({
  drivers,
  technicians,
  bookings,
  lang,
  onJumpToDrivers,
  onJumpToBookings,
}: AdminZonesPanelProps) {
  const [zoneSearch, setZoneSearch] = useState('');

  const zoneRows = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        drivers: number;
        approvedDrivers: number;
        pendingDrivers: number;
        technicians: number;
        bookings: number;
      }
    >();
    const ensure = (raw: string | undefined) => {
      const clean = (raw || '').trim();
      const key = clean ? clean.toLowerCase() : 'unassigned';
      const existing = map.get(key);
      if (existing) return existing;
      const created = {
        name: clean || (lang === 'te' ? 'జోన్ నమోదు కాలేదు' : 'Unassigned'),
        drivers: 0,
        approvedDrivers: 0,
        pendingDrivers: 0,
        technicians: 0,
        bookings: 0,
      };
      map.set(key, created);
      return created;
    };

    for (const d of drivers) {
      const row = ensure(d.area);
      row.drivers += 1;
      if (d.status === 'approved') row.approvedDrivers += 1;
      if (d.status === 'pending') row.pendingDrivers += 1;
    }
    for (const tech of technicians) {
      const row = ensure(tech.area);
      row.technicians += 1;
    }
    for (const b of bookings) {
      const address = (b.address || '').split(',')[0]?.trim();
      const row = ensure(address || b.pickupLocality || b.pickupAddress || b.pickup || '');
      row.bookings += 1;
    }

    const q = zoneSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((z) => !q || z.name.toLowerCase().includes(q))
      .sort((a, b) => b.drivers + b.bookings - (a.drivers + a.bookings));
  }, [drivers, technicians, bookings, zoneSearch, lang]);

  return (
    <section className="rounded-2xl bg-[#1e120a] border border-amber-700/55 p-4 sm:p-5 space-y-4 shadow-lg text-white">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#FACC15] flex items-center gap-2">
            <MapPin className="w-5 h-5" />
            <span>
              {lang === 'te' ? 'జోన్లు & ఏరియాలు' : 'Zones / Areas'} ({zoneRows.length})
            </span>
          </h2>
          <p className="text-xs text-amber-200/80 mt-0.5">
            {lang === 'te'
              ? 'ఏరియాల వారీగా డ్రైవర్లు, టెక్నీషియన్లు మరియు బుకింగ్‌ల లైవ్ వివరాలు'
              : 'Live driver, technician, and booking breakdown by operating area'}
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-amber-300/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={zoneSearch}
            onChange={(e) => setZoneSearch(e.target.value)}
            placeholder={lang === 'te' ? 'జోన్ / ఏరియా వెతకండి...' : 'Search zone / area...'}
            className="w-full h-10 pl-9 pr-3 rounded-xl bg-[#2a1a10] border border-amber-800 text-xs sm:text-sm text-white placeholder:text-amber-200/50 focus:outline-none focus:ring-2 focus:ring-amber-400"
          />
        </div>
      </div>

      {zoneRows.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-800 p-8 text-center text-sm text-amber-200/70">
          {lang === 'te' ? 'ఇంకా జోన్లు / ఏరియాలు లేవు.' : 'No zones or areas found yet.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {zoneRows.map((z) => (
            <div
              key={z.name}
              className="rounded-xl bg-[#2a1a10] border border-amber-800/60 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-extrabold text-white truncate">{z.name}</h3>
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold shrink-0">
                  {z.bookings} {lang === 'te' ? 'బుకింగ్స్' : 'Orders'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-lg bg-black/30 p-2 border border-amber-900/50">
                  <p className="font-mono font-extrabold text-amber-300 text-base">{z.drivers}</p>
                  <p className="text-[10px] text-amber-100/70">
                    {lang === 'te' ? 'డ్రైవర్లు' : 'Drivers'}
                  </p>
                </div>
                <div className="rounded-lg bg-black/30 p-2 border border-emerald-900/50">
                  <p className="font-mono font-extrabold text-emerald-400 text-base">
                    {z.approvedDrivers}
                  </p>
                  <p className="text-[10px] text-emerald-200/75">
                    {lang === 'te' ? 'అప్రూవ్డ్' : 'Approved'}
                  </p>
                </div>
                <div className="rounded-lg bg-black/30 p-2 border border-orange-900/50">
                  <p className="font-mono font-extrabold text-orange-400 text-base">
                    {z.pendingDrivers}
                  </p>
                  <p className="text-[10px] text-orange-200/75">
                    {lang === 'te' ? 'పెండింగ్' : 'Pending'}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onJumpToDrivers}
                  className="flex-1 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500 hover:text-black border border-amber-500/40 text-amber-200 text-xs font-bold transition cursor-pointer"
                >
                  {lang === 'te' ? 'డ్రైవర్లు' : 'Drivers'}
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToBookings(z.name === 'Unassigned' ? '' : z.name)}
                  className="flex-1 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500 hover:text-black border border-emerald-500/40 text-emerald-300 text-xs font-bold transition cursor-pointer"
                >
                  {lang === 'te' ? 'బుకింగ్స్' : 'Bookings'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
