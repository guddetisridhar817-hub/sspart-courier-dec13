import {useState} from 'react';
import {MessageCircle, Phone, Zap} from 'lucide-react';
import {CARE_PHONE, EV_SCOOTER_RENTAL_IMAGE_URL} from '../constants';
import type {Lang} from '../types';

interface EvScooterRentalSectionProps {
  lang: Lang;
  onNotify?: (message: string) => void;
}

const RENTAL_PLANS = [
  {
    id: 'daily',
    value: 'డైలీ (Daily)',
    labelTe: 'డైలీ',
    labelEn: 'Daily',
  },
  {
    id: 'weekly',
    value: 'వీక్లీ (Weekly)',
    labelTe: 'వీక్లీ',
    labelEn: 'Weekly',
  },
  {
    id: 'monthly',
    value: 'మంత్లీ (Monthly)',
    labelTe: 'మంత్లీ',
    labelEn: 'Monthly',
  },
] as const;

export function EvScooterRentalSection({lang, onNotify}: EvScooterRentalSectionProps) {
  const [selectedPlan, setSelectedPlan] = useState<string>(RENTAL_PLANS[0].value);
  const [imgError, setImgError] = useState(false);

  const whatsappText = `నమస్కారం! ఈ వెహికల్ రెంట్ కు కావాలి. నాకు *${selectedPlan}* ప్లాన్ వివరాల కోసం సంప్రదించండి.`;
  const whatsappUrl = `https://wa.me/91${CARE_PHONE}?text=${encodeURIComponent(whatsappText)}`;

  return (
    <div className="bento-card overflow-hidden border border-red-200/80 shadow-[0_14px_34px_-14px_rgba(220,38,38,0.16)]">
      <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-5 relative bg-white border-b md:border-b-0 md:border-r border-slate-100 flex items-center justify-center p-4 sm:p-5 min-h-[210px] sm:min-h-[235px]">
          {!imgError ? (
            <img
              src={EV_SCOOTER_RENTAL_IMAGE_URL}
              alt={
                lang === 'te'
                  ? 'ఎరుపు రంగు ఎలక్ట్రిక్ స్కూటర్ రెంటల్'
                  : 'Red Electric Scooter Rental (EV Rental)'
              }
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="w-full h-[195px] sm:h-[220px] object-contain block"
            />
          ) : (
            <div className="w-full h-full min-h-[195px] rounded-2xl bg-gradient-to-br from-red-600 via-red-700 to-slate-900 text-white flex flex-col items-center justify-center p-6 text-center gap-2.5">
              <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center">
                <Zap className="w-6 h-6 text-red-100" strokeWidth={2.2} />
              </div>
              <p className="font-extrabold text-base">
                {lang === 'te'
                  ? 'ఎలక్ట్రిక్ స్కూటర్ రెంట్ (EV Rental)'
                  : 'Electric Scooter Rent (EV Rental)'}
              </p>
              <p className="text-xs text-red-100/90">
                {lang === 'te' ? 'డైలీ · వీక్లీ · మంత్లీ' : 'Daily · Weekly · Monthly'}
              </p>
            </div>
          )}
        </div>

        <div className="md:col-span-7 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-white">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 font-extrabold text-red-700">
                <Zap className="w-4 h-4 shrink-0" strokeWidth={2.2} />
                <span>
                  {lang === 'te'
                    ? 'వెహికల్ రెంట్ అందుబాటులో ఉంది'
                    : 'Vehicle Rent Available'}
                </span>
              </span>
              <span className="text-[11px] font-bold text-slate-500">
                {lang === 'te' ? 'డైలీ · వీక్లీ · మంత్లీ' : 'Daily · Weekly · Monthly'}
              </span>
            </div>

            <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
              {lang === 'te'
                ? 'ఎలక్ట్రిక్ స్కూటర్ రెంట్ (EV Rental)'
                : 'Electric Scooter Rent (EV Rental)'}
            </h3>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed font-medium">
              {lang === 'te'
                ? 'ఇవి వెహికల్ రెంట్ కు డైలీ, వీక్లీ, మంత్లీ కావాలంటే మమ్మల్ని సంప్రదించండి.'
                : 'Looking for an EV scooter on rent? Choose a Daily, Weekly, or Monthly plan and contact us directly.'}
            </p>
          </div>

          <div className="space-y-3 pt-1">
            <div
              role="group"
              aria-label={lang === 'te' ? 'రెంటల్ ప్లాన్ ఎంచుకోండి' : 'Select rental plan'}
              className="grid grid-cols-3 gap-2"
            >
              {RENTAL_PLANS.map((plan) => {
                const isActive = selectedPlan === plan.value;
                return (
                  <button
                    key={plan.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedPlan(plan.value)}
                    className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs sm:text-sm font-extrabold transition-colors cursor-pointer tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 whitespace-nowrap ${
                      isActive
                        ? 'border-red-600 bg-red-50 text-red-700 shadow-2xs'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {lang === 'te' ? plan.labelTe : plan.labelEn}
                  </button>
                );
              })}
            </div>

            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() =>
                onNotify?.(
                  lang === 'te'
                    ? `${selectedPlan} EV రెంట్ కోసం WhatsApp ఓపెన్ అవుతోంది...`
                    : `Opening WhatsApp for ${selectedPlan} EV Rental...`
                )
              }
              className="w-full min-w-0 min-h-[52px] px-5 py-3 rounded-2xl bg-[#25D366] hover:bg-[#1ebe5d] border border-emerald-700/20 text-slate-950 font-extrabold text-sm shadow-[0_10px_24px_-8px_rgba(37,211,102,0.55)] flex items-center justify-center gap-2.5 transition-colors tap-spring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16a34a]"
            >
              <MessageCircle className="w-[18px] h-[18px] shrink-0" strokeWidth={2.4} />
              <span className="truncate">
                {lang === 'te'
                  ? 'WhatsApp లో సంప్రదించండి (94919 54341)'
                  : 'Contact on WhatsApp (94919 54341)'}
              </span>
            </a>

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-600">
              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>{lang === 'te' ? 'WhatsApp / కాల్:' : 'WhatsApp / Call:'}</span>
              <a
                href={`tel:${CARE_PHONE}`}
                className="font-mono font-bold tabular-nums text-slate-900 hover:text-red-700 underline-offset-2 hover:underline"
              >
                94919 54341
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
