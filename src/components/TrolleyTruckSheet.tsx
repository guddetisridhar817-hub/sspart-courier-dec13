import {useEffect, useState} from 'react';
import type {Lang} from '../types';

export type TrolleyTruckChoice = 'trolley' | 'truck';

interface TrolleyTruckSheetProps {
  open: boolean;
  onClose: () => void;
  onSelectVehicle: (vehicle: TrolleyTruckChoice) => void;
  lang?: Lang;
  initialVehicle?: TrolleyTruckChoice;
}

export default function TrolleyTruckSheet({
  open,
  onClose,
  onSelectVehicle,
  initialVehicle = 'trolley',
}: TrolleyTruckSheetProps) {
  const [selected, setSelected] = useState<TrolleyTruckChoice>(initialVehicle);

  useEffect(() => {
    if (!open) return;
    setSelected(initialVehicle);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, initialVehicle, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/40 flex items-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trolley-truck-sheet-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg mx-auto bg-white rounded-t-3xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-3">
          <h3
            id="trolley-truck-sheet-title"
            className="text-lg font-bold text-slate-900"
          >
            Select Vehicle / వాహనాన్ని ఎంచుకోండి
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="text-xl font-bold px-2 py-1 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Trolley / ట్రాలీ */}
        <button
          type="button"
          onClick={() => setSelected('trolley')}
          className={`w-full text-left p-3 rounded-2xl border mb-3 flex items-center gap-3 cursor-pointer transition-colors ${
            selected === 'trolley'
              ? 'border-emerald-700 bg-amber-50/60 ring-1 ring-emerald-700/20'
              : 'border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="w-24 shrink-0 text-center">
            <img
              src="/images/default-trolley.svg"
              alt="Trolley"
              className="w-full h-16 object-contain"
            />
            <span className="inline-block mt-1 text-[11px] font-semibold bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
              Trolley / ట్రాలీ
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-slate-900">Trolley / ట్రాలీ</div>
            <div className="text-xs text-slate-600">
              Tata Ace / 3-Wheeler · Starting ₹199
            </div>
          </div>
        </button>

        {/* Truck / ట్రక్ */}
        <button
          type="button"
          onClick={() => setSelected('truck')}
          className={`w-full text-left p-3 rounded-2xl border mb-4 flex items-center gap-3 cursor-pointer transition-colors ${
            selected === 'truck'
              ? 'border-emerald-700 bg-slate-50 ring-1 ring-emerald-700/20'
              : 'border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="w-24 shrink-0 text-center">
            <img
              src="/images/default-truck.svg"
              alt="Truck"
              className="w-full h-16 object-contain"
            />
            <span className="inline-block mt-1 text-[11px] font-semibold bg-emerald-100 text-emerald-900 px-2 py-0.5 rounded-full">
              Truck / ట్రక్
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-bold text-slate-900">Truck / ట్రక్</div>
            <div className="text-xs text-slate-600">
              Eicher / Goods Truck · Starting ₹499
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onSelectVehicle(selected)}
          className="w-full py-3.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white font-bold cursor-pointer tap-spring"
        >
          Confirm Booking / నిర్ధారించండి
        </button>
      </div>
    </div>
  );
}
