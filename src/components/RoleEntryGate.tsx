import {useState} from 'react';
import {BrandLogo} from './BrandLogo';

const DRIVER_SARATHI_URL = '/?role=captain&view=sarathi';
const CUSTOMER_APP_URL = '/';
const TECHNICIAN_REGISTER_URL = '/technician-register';
const ROLE_CHOICE_KEY = 'mitrospot_role_choice';

export interface RoleEntryGateProps {
  onSelectCustomer?: () => void;
  onSelectDriver?: () => void;
  onSelectTechnician?: () => void;
}

function shouldBypassGate(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname;
  if (
    path.startsWith('/admin') ||
    path.startsWith('/technician-register') ||
    (params.get('role') === 'captain' && params.get('view') === 'sarathi') ||
    params.get('source') === 'homescreen' ||
    params.get('phone') === '9491954341'
  ) {
    return true;
  }
  try {
    return Boolean(window.localStorage.getItem(ROLE_CHOICE_KEY));
  } catch {
    return false;
  }
}

export default function RoleEntryGate({
  onSelectCustomer,
  onSelectDriver,
  onSelectTechnician,
}: RoleEntryGateProps) {
  const [hidden, setHidden] = useState<boolean>(() => shouldBypassGate());

  if (hidden) return null;

  const persistChoice = (role: 'customer' | 'driver' | 'technician') => {
    try {
      window.localStorage.setItem(ROLE_CHOICE_KEY, role);
    } catch {
      // ignore storage errors
    }
    setHidden(true);
  };

  const handleCustomer = () => {
    persistChoice('customer');
    if (onSelectCustomer) onSelectCustomer();
    else window.location.assign(CUSTOMER_APP_URL);
  };

  const handleDriver = () => {
    persistChoice('driver');
    if (onSelectDriver) onSelectDriver();
    else window.location.assign(DRIVER_SARATHI_URL);
  };

  const handleTechnician = () => {
    persistChoice('technician');
    if (onSelectTechnician) onSelectTechnician();
    else window.location.assign(TECHNICIAN_REGISTER_URL);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mitrospot-role-gate-title"
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center gap-3.5 bg-[#FFD600] p-5"
    >
      <BrandLogo className="w-20 h-20 ring-2 ring-[#111827]/15 shadow-md" />

      <h2
        id="mitrospot-role-gate-title"
        className="m-0 max-w-sm text-center text-xl font-extrabold leading-snug text-[#111827]"
      >
        MitroSpot.online — రిజిస్ట్రేషన్ ఎంచుకోండి
      </h2>

      <button
        type="button"
        onClick={handleCustomer}
        className="w-full max-w-[360px] rounded-[10px] bg-[#14532d] hover:bg-[#0f4223] px-[18px] py-[14px] text-base font-bold text-white cursor-pointer shadow-sm transition-colors"
      >
        కస్టమర్ రిజిస్ట్రేషన్ (మెయిన్ యాప్)
      </button>

      <button
        type="button"
        onClick={handleDriver}
        className="w-full max-w-[360px] rounded-[10px] bg-[#111827] hover:bg-slate-800 px-[18px] py-[14px] text-base font-bold text-[#FFD600] cursor-pointer shadow-sm transition-colors"
      >
        డ్రైవర్ / సారథి రిజిస్ట్రేషన్
      </button>

      <button
        type="button"
        onClick={handleTechnician}
        className="w-full max-w-[360px] rounded-[10px] border-2 border-[#111827] bg-white hover:bg-slate-50 px-[18px] py-[14px] text-base font-bold text-[#111827] cursor-pointer shadow-sm transition-colors"
      >
        టెక్నీషియన్ రిజిస్ట్రేషన్
      </button>
    </div>
  );
}
