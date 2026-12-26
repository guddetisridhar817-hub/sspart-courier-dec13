import {useState, type ReactNode} from 'react';
import {Check, Copy, ExternalLink, ShieldCheck} from 'lucide-react';
import type {Lang} from '../types';
import {ADMIN_PORTAL_URL} from '../utils/routing';

export interface AdminRouteGateProps {
  lang: Lang;
  isAuthenticated: boolean;
  isFirebaseVerified: boolean;
  onNotify?: (message: string) => void;
  loginView: ReactNode;
  children: ReactNode;
}

/**
 * Guards the /admin route so direct visits open straight into Firebase Auth
 * admin login and only render the Admin Dashboard once verified.
 */
export function AdminRouteGate({
  lang,
  isAuthenticated,
  isFirebaseVerified,
  onNotify,
  loginView,
  children,
}: AdminRouteGateProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyAdminUrl = async () => {
    try {
      await navigator.clipboard.writeText(ADMIN_PORTAL_URL);
      setCopied(true);
      onNotify?.(
        lang === 'te'
          ? 'Admin లింక్ కాపీ చేయబడింది: www.sspartcourier.online/admin'
          : 'Admin URL copied: www.sspartcourier.online/admin'
      );
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify?.(ADMIN_PORTAL_URL);
    }
  };

  if (isAuthenticated && isFirebaseVerified) {
    return <div className="w-full max-w-full min-w-0 overflow-x-clip">{children}</div>;
  }

  return (
    <div className="w-full max-w-full min-w-0 overflow-x-clip space-y-3">
      <div className="max-w-lg mx-auto rounded-2xl border border-emerald-700/25 bg-white px-3.5 py-2.5 shadow-xs flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <ShieldCheck className="w-4 h-4 text-[#0d5c2d] shrink-0" aria-hidden="true" />
          <a
            href={ADMIN_PORTAL_URL}
            className="truncate text-sm font-semibold text-[#0d5c2d] hover:underline min-w-0"
          >
            sspartcourier.online/admin
          </a>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopyAdminUrl()}
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#e6f5ea] hover:bg-emerald-100 text-[#0d5c2d] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
            <span>{copied ? (lang === 'te' ? 'కాపీ అయింది' : 'Copied') : lang === 'te' ? 'కాపీ' : 'Copy'}</span>
          </button>
          <a
            href={ADMIN_PORTAL_URL}
            rel="noopener noreferrer"
            className="min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#0d5c2d] hover:bg-[#094722] text-white text-xs font-semibold inline-flex items-center gap-1"
          >
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'te' ? 'ఓపెన్' : 'Open'}</span>
          </a>
        </div>
      </div>

      {loginView}
    </div>
  );
}
