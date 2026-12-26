import {useEffect, type ReactNode} from 'react';
import {Phone} from 'lucide-react';

export const ADMIN_AND_CARE_PHONE = '9491954341';

export function normalizePhone(phone: string | null | undefined = ''): string {
  return String(phone ?? '').replace(/\D/g, '').slice(-10);
}

export function isAdminLoginPhone(phone: string | null | undefined = ''): boolean {
  return normalizePhone(phone) === ADMIN_AND_CARE_PHONE;
}

/**
 * 1) Header privacy sync: sets body[data-is-admin="true"] only for 9491954341,
 *    and "false" for everyone else.
 */
export function useHeaderPrivacy(loggedInPhone: string | null | undefined): boolean {
  const isAdmin = isAdminLoginPhone(loggedInPhone);
  useEffect(() => {
    if (typeof document === 'undefined') return;
    document.body.setAttribute('data-is-admin', isAdmin ? 'true' : 'false');
    return () => {
      document.body.removeAttribute('data-is-admin');
    };
  }, [isAdmin]);
  return isAdmin;
}

export interface BottomNavCareCallButtonProps {
  loggedInPhone: string | null | undefined;
  label?: string;
  className?: string;
}

/**
 * 2) Bottom Navigation Bar Care Call (9491954341) for regular customers only.
 *    Hidden automatically when logged in with 9491954341.
 */
export function BottomNavCareCallButton({
  loggedInPhone,
  label = 'Care',
  className = '',
}: BottomNavCareCallButtonProps) {
  if (isAdminLoginPhone(loggedInPhone)) return null;
  return (
    <a
      href={`tel:${ADMIN_AND_CARE_PHONE}`}
      aria-label="Customer Care Call"
      className={`inline-flex flex-col items-center justify-center gap-0.5 text-[length:var(--font-nav)] leading-tight font-bold text-[#0d5c2d] hover:text-[#094722] ${className}`}
    >
      <Phone className="w-4 h-4 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span className="w-full truncate text-center">{label}</span>
    </a>
  );
}

export interface AdminOnlyPanelGateProps {
  loggedInPhone: string | null | undefined;
  allowVerifiedAdmin?: boolean;
  children: ReactNode;
}

/**
 * 3) Admin Panel Gate: renders only when verified via Firebase Auth admin login
 *    or when logged in with the admin phone (9491954341).
 */
export function AdminOnlyPanelGate({
  loggedInPhone,
  allowVerifiedAdmin = false,
  children,
}: AdminOnlyPanelGateProps) {
  if (!allowVerifiedAdmin && !isAdminLoginPhone(loggedInPhone)) return null;
  return (
    <section data-admin-panel="true" className="w-full">
      {children}
    </section>
  );
}
