import {useEffect} from 'react';
import type {Lang} from '../types';

interface RegistrationChoiceModalProps {
  isOpen: boolean;
  lang?: Lang;
  onDismiss: () => void;
  onSelectCustomer: () => void;
  onSelectCaptain: () => void;
}

export function RegistrationChoiceModal({
  isOpen,
  onDismiss,
  onSelectCustomer,
  onSelectCaptain,
}: RegistrationChoiceModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="registration-choice-title"
      onClick={onDismiss}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/75 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-3xl bg-slate-950 border border-slate-700 p-5 text-white shadow-2xl space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-amber-300">S Spot Courier</p>
            <h2 id="registration-choice-title" className="text-lg font-bold">
              Registration / లాగిన్ ఎంచుకోండి
            </h2>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close"
            className="rounded-full bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-xs text-slate-300 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <button
          type="button"
          onClick={onSelectCustomer}
          className="w-full rounded-2xl bg-blue-600 hover:bg-blue-500 p-4 text-left transition cursor-pointer"
        >
          <p className="text-base font-bold">1) Customer (కస్టమర్)</p>
          <p className="text-xs text-blue-100 mt-0.5">
            పైన Profile Registration ఓపెన్ అవుతుంది
          </p>
        </button>

        <button
          type="button"
          onClick={onSelectCaptain}
          className="w-full rounded-2xl bg-amber-400 hover:bg-amber-300 p-4 text-left text-slate-950 transition cursor-pointer"
        >
          <p className="text-base font-bold">2) Sspart Captain (Sspart కెప్టెన్)</p>
          <p className="text-xs font-medium mt-0.5">
            Service Captain ఆప్షన్ &amp; Quick Sign In లింక్ ఓపెన్ అవుతుంది
          </p>
        </button>
      </div>
    </div>
  );
}

export const PostVideoRoleModal = RegistrationChoiceModal;
