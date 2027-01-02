import {useEffect, useMemo, useState} from 'react';
import {ArrowRight, Info, Search, ShieldCheck, User, Wrench, X} from 'lucide-react';
import {MENU_DELIVERY_ITEMS, MENU_TECH_SERVICES, type MenuDeliveryItem} from '../constants';
import type {Lang, ServiceItem} from '../types';
import {BrandLogo} from './BrandLogo';
import FoodKitchenBookingCard from './FoodKitchenBookingCard';
import SecurityGuardCard from './SecurityGuardCard';
import {ServiceIcon} from './ServiceIcon';

interface MenuModalProps {
  isOpen: boolean;
  lang: Lang;
  onClose: () => void;
  onSelectDeliveryItem: (item: MenuDeliveryItem) => void;
  onSelectTechnicianService: (service: ServiceItem) => void;
  onOpenAppInfoRates: () => void;
}

export function MenuModal({
  isOpen,
  lang,
  onClose,
  onSelectDeliveryItem,
  onSelectTechnicianService,
  onOpenAppInfoRates,
}: MenuModalProps) {
  const [activeTab, setActiveTab] = useState<'all' | 'delivery' | 'technicians'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  const queryNorm = searchQuery.trim().toLowerCase();
  const filteredDelivery = useMemo(
    () =>
      queryNorm
        ? MENU_DELIVERY_ITEMS.filter(
            (item) =>
              item.en.toLowerCase().includes(queryNorm) || item.te.toLowerCase().includes(queryNorm)
          )
        : MENU_DELIVERY_ITEMS,
    [queryNorm]
  );

  const filteredTech = useMemo(
    () =>
      queryNorm
        ? MENU_TECH_SERVICES.filter(
            (svc) =>
              svc.en.toLowerCase().includes(queryNorm) || svc.te.toLowerCase().includes(queryNorm)
          )
        : MENU_TECH_SERVICES,
    [queryNorm]
  );

  if (!isOpen) return null;

  const showDelivery = activeTab === 'all' || activeTab === 'delivery';
  const showTech = activeTab === 'all' || activeTab === 'technicians';
  const showSecurityGuard =
    activeTab === 'all' &&
    (!queryNorm ||
      'security guard watchman సెక్యూరిటీ గార్డ్'.includes(queryNorm) ||
      queryNorm.includes('security') ||
      queryNorm.includes('guard') ||
      queryNorm.includes('సెక్యూరిటీ') ||
      queryNorm.includes('గార్డ్'));
  const showFoodKitchen =
    (activeTab === 'all' || activeTab === 'delivery') &&
    (!queryNorm ||
      'food kitchen four seasons cloud veg non-veg sweets tiffins bulk biryani ఫుడ్ కిచెన్ టిఫిన్స్ స్వీట్స్ బల్క్'.includes(
        queryNorm
      ) ||
      queryNorm.includes('food') ||
      queryNorm.includes('kitchen') ||
      queryNorm.includes('four seasons') ||
      queryNorm.includes('tiffin') ||
      queryNorm.includes('sweet') ||
      queryNorm.includes('bulk') ||
      queryNorm.includes('biryani') ||
      queryNorm.includes('ఫుడ్') ||
      queryNorm.includes('కిచెన్'));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'te' ? 'మెనూ & అన్ని సేవలు' : 'Menu & All Services'}
      onClick={onClose}
      className="fixed inset-0 z-[70] bg-slate-950/65 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-4xl bg-[#F8FAFC] rounded-t-3xl sm:rounded-3xl shadow-[0_30px_80px_-15px_rgba(15,23,42,0.55)] border border-slate-200/80 max-h-[92vh] sm:max-h-[88vh] flex flex-col overflow-hidden animate-[slideUpModal_0.22s_cubic-bezier(0.16,1,0.3,1)]"
      >
        <div className="bg-gradient-to-br from-[#0B1120] via-[#0F172A] to-[#172554] text-white px-4 sm:px-6 pt-3 pb-4 sm:py-5 shrink-0">
          <div aria-hidden="true" className="sm:hidden w-11 h-1.5 rounded-full bg-white/25 mx-auto mb-3" />

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <BrandLogo className="w-11 h-11 p-0.5 shadow-[0_8px_20px_-4px_rgba(37,99,235,0.6)]" />
              <div className="min-w-0">
                <h2 className="text-base sm:text-xl font-extrabold tracking-tight text-white leading-tight truncate">
                  {lang === 'te'
                    ? 'MitroSpot · అన్ని సేవలు & డెలివరీలు'
                    : 'MitroSpot - mitrospot.online'}
                </h2>
                <p className="text-[11px] sm:text-xs text-slate-300 mt-0.5 truncate">
                  {lang === 'te'
                    ? 'mitrospot.online · ప్రతీ వస్తువు & టెక్నీషియన్ సేవ ఒకే చోట'
                    : 'All Services & Instant Shop Delivery across Hyderabad'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close all services menu"
              className="min-w-[44px] min-h-[44px] rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer tap-spring"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-4 flex flex-col sm:flex-row gap-2.5 sm:items-center justify-between">
            <div className="relative flex-1 min-w-0">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  lang === 'te'
                    ? 'కూరగాయలు, మెడిసిన్స్, ఎలక్ట్రిషన్, ఏసీ... వెతకండి'
                    : 'Search vegetables, medicines, electrician, AC...'
                }
                className="w-full h-11 pl-10 pr-9 rounded-2xl bg-white/10 border border-white/15 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:bg-white/15 focus:border-sky-400/70 transition-colors"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-xl text-slate-300 hover:text-white hover:bg-white/10 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 sm:flex items-center gap-1.5 bg-white/10 p-1 rounded-2xl border border-white/10 shrink-0">
              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer tap-spring ${
                  activeTab === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {lang === 'te' ? 'అన్నీ (38)' : 'All (38)'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('delivery')}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer tap-spring ${
                  activeTab === 'delivery'
                    ? 'bg-emerald-500 text-white shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {lang === 'te' ? 'డెలివరీ (19)' : 'Delivery (19)'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('technicians')}
                className={`min-h-[38px] px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all cursor-pointer tap-spring ${
                  activeTab === 'technicians'
                    ? 'bg-[#2563EB] text-white shadow-sm'
                    : 'text-slate-200 hover:text-white'
                }`}
              >
                {lang === 'te' ? 'టెక్నీషియన్లు (18)' : 'Technicians (18)'}
              </button>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-7">
          {showFoodKitchen && (
            <section aria-label="Food Kitchen (Four Seasons Cloud Kitchen)">
              <FoodKitchenBookingCard />
            </section>
          )}

          {showSecurityGuard && (
            <section aria-label="Security Guard Service">
              <SecurityGuardCard />
            </section>
          )}

          {showDelivery && (
            <section aria-labelledby="menu-section-delivery" className="space-y-4">
              <div className="rounded-2xl bg-gradient-to-r from-emerald-600 via-emerald-700 to-teal-700 text-white p-4 sm:p-5 shadow-[0_14px_30px_-12px_rgba(5,150,105,0.55)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5 text-white" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="menu-section-delivery"
                      className="text-sm sm:text-base font-extrabold tracking-tight text-white"
                    >
                      {lang === 'te'
                        ? 'మీకు నచ్చిన షాపు నుండి డెలివరీ ఇవ్వబడును'
                        : 'Delivered from any shop of your choice!'}
                    </h3>
                    <p className="text-xs text-emerald-100 mt-0.5 font-medium">
                      {lang === 'te'
                        ? 'Instant Delivery Items · Delivered from any shop of your choice!'
                        : 'Instant Delivery Items · మీకు నచ్చిన షాపు నుండి డెలివరీ ఇవ్వబడును'}
                    </p>
                  </div>
                </div>
                <span className="self-start sm:self-center inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 border border-white/25 text-xs font-bold text-white whitespace-nowrap shrink-0">
                  ₹30 up to 3 km + ₹8/extra km
                </span>
              </div>

              {filteredDelivery.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs sm:text-sm text-slate-500">
                  {lang === 'te'
                    ? 'ఈ పేరుతో డెలివరీ ఐటమ్ కనుగొనబడలేదు.'
                    : 'No instant delivery items matched your search.'}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3.5">
                  {filteredDelivery.map((item) => {
                    const ItemIcon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectDeliveryItem(item)}
                        className="group text-left bg-white hover:bg-emerald-50/50 border border-slate-200/90 hover:border-emerald-300 rounded-2xl p-3 sm:p-4 shadow-[0_4px_14px_-6px_rgba(15,23,42,0.08)] hover:shadow-[0_12px_26px_-10px_rgba(5,150,105,0.25)] transition-all flex flex-col justify-between gap-2.5 cursor-pointer tap-spring min-h-[104px]"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105 ${item.toneClass}`}
                          >
                            <ItemIcon className="w-5 h-5" aria-hidden="true" />
                          </div>
                          <ArrowRight
                            className="w-4 h-4 text-slate-300 group-hover:text-emerald-600 group-hover:translate-x-0.5 transition-all shrink-0 mt-1"
                            aria-hidden="true"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-emerald-800 leading-snug">
                            {lang === 'te' ? item.te : item.en}
                          </div>
                          <div className="text-[11px] font-medium text-slate-500 mt-0.5 leading-snug">
                            {lang === 'te' ? item.en : item.te}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {showTech && (
            <section aria-labelledby="menu-section-technicians" className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-white border border-slate-200/90 rounded-2xl p-4 shadow-[0_4px_14px_-6px_rgba(15,23,42,0.06)]">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#2563EB] border border-blue-200/80 flex items-center justify-center shrink-0">
                    <Wrench className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      id="menu-section-technicians"
                      className="text-sm sm:text-base font-extrabold text-slate-900"
                    >
                      {lang === 'te'
                        ? 'ఆన్-డిమాండ్ టెక్నీషియన్ & హోమ్ సేవలు'
                        : 'On-Demand Technician & Home Services'}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {lang === 'te'
                        ? 'వెరిఫైడ్ నిపుణులు · కేవలం ₹199 విజిటింగ్ ఛార్జ్'
                        : 'Verified doorstep professionals · ₹199 Visiting Charge'}
                    </p>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-3 py-1.5 rounded-xl self-start sm:self-center shrink-0">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>₹199 Visit</span>
                </div>
              </div>

              {filteredTech.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200 p-6 text-center text-xs sm:text-sm text-slate-500">
                  {lang === 'te'
                    ? 'ఈ పేరుతో టెక్నీషియన్ సేవ కనుగొనబడలేదు.'
                    : 'No technician services matched your search.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {filteredTech.map((svc) => (
                    <div
                      key={svc.id}
                      onClick={() => onSelectTechnicianService(svc)}
                      className="group bg-white hover:bg-blue-50/40 border border-slate-200/90 hover:border-blue-300 rounded-2xl p-3.5 sm:p-4 shadow-[0_4px_14px_-6px_rgba(15,23,42,0.08)] hover:shadow-[0_12px_26px_-10px_rgba(37,99,235,0.22)] transition-all flex items-center justify-between gap-3 cursor-pointer tap-spring"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-11 h-11 rounded-xl bg-orange-50 text-[#EA580C] border border-orange-200/80 flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105">
                          <ServiceIcon serviceId={svc.id} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#2563EB] transition-colors leading-snug">
                            {lang === 'te' ? svc.te : svc.en}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                            {lang === 'te' ? svc.en : svc.te}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectTechnicianService(svc);
                        }}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-xs font-bold whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer tap-spring"
                      >
                        {lang === 'te' ? 'బుక్' : 'Book'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>

        <div className="shrink-0 px-4 sm:px-6 py-3 bg-white border-t border-slate-200/90 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-bold text-slate-900 truncate">
              {lang === 'te' ? 'రేట్లు, నిబంధనలు & సేఫ్టీ పాలసీ' : 'Rates, Terms & Safety Policy'}
            </p>
            <p className="text-[11px] text-slate-500 truncate">
              {lang === 'te'
                ? '₹30 కొరియర్ · ₹199 టెక్నీషియన్ విజిట్'
                : '₹30 Courier · ₹199 Technician Registration'}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAppInfoRates}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-[#2563EB] text-white text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-xs transition-colors cursor-pointer tap-spring"
          >
            <Info className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>App Info &amp; Rates</span>
            <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
