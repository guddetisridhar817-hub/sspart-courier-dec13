import type {ViewMode} from '../types';

export const ADMIN_PORTAL_URL = 'https://www.sspartcourier.online/admin';

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.trim().toLowerCase().replace(/\/+$/, '');
  return trimmed || '/';
}

export function isAdminDirectPathname(
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
  search = typeof window !== 'undefined' ? window.location.search : ''
): boolean {
  const normalized = normalizePathname(pathname);
  if (
    normalized === '/admin' ||
    normalized.startsWith('/admin/') ||
    normalized === '/care' ||
    normalized.startsWith('/care/')
  ) {
    return true;
  }
  const params = new URLSearchParams(search);
  const portal = params.get('portal')?.trim().toLowerCase();
  const role = params.get('role')?.trim().toLowerCase();
  const view = params.get('view')?.trim().toLowerCase();
  return (
    portal === 'care' ||
    portal === 'admin' ||
    params.get('care') === '1' ||
    (role === 'admin' && view === 'admin')
  );
}

export function isCaptainDirectLink(pathname: string, search = ''): boolean {
  const normalized = normalizePathname(pathname);
  if (normalized === '/captain' || normalized.startsWith('/captain/')) {
    return true;
  }
  const params = new URLSearchParams(search);
  const tab = params.get('tab')?.trim().toLowerCase();
  return tab === 'captain';
}

export function isDeliveryPortalPathname(pathname: string, search = ''): boolean {
  if (isCaptainDirectLink(pathname, search)) {
    return true;
  }
  const normalized = normalizePathname(pathname);
  if (
    normalized === '/delivery' ||
    normalized.startsWith('/delivery/') ||
    normalized === '/partner' ||
    normalized.startsWith('/partner/')
  ) {
    return true;
  }
  const params = new URLSearchParams(search);
  const portal = params.get('portal')?.trim().toLowerCase();
  const role = params.get('role')?.trim().toLowerCase();
  const view = params.get('view')?.trim().toLowerCase();
  return (
    portal === 'delivery' ||
    portal === 'partner' ||
    role === 'captain' ||
    view === 'sarathi'
  );
}

export function isTechnicianRegisterPathname(pathname: string, search = ''): boolean {
  const normalized = normalizePathname(pathname);
  if (
    normalized === '/technician-register' ||
    normalized === '/tech-register' ||
    normalized === '/technician/register' ||
    normalized === '/technicians/register'
  ) {
    return true;
  }
  const params = new URLSearchParams(search);
  const portal = params.get('portal')?.trim().toLowerCase();
  const reg = params.get('register')?.trim().toLowerCase();
  return portal === 'tech-register' || portal === 'technician-register' || reg === 'technician';
}

export function resolveViewFromLocation(
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
  search = typeof window !== 'undefined' ? window.location.search : ''
): ViewMode {
  if (isTechnicianRegisterPathname(pathname, search)) {
    return 'tech-register';
  }
  if (isDeliveryPortalPathname(pathname, search)) {
    return 'partner';
  }
  const params = new URLSearchParams(search);
  const portal = params.get('portal')?.trim().toLowerCase();
  const role = params.get('role')?.trim().toLowerCase();
  const view = params.get('view')?.trim().toLowerCase();
  if (
    portal === 'care' ||
    portal === 'admin' ||
    params.get('care') === '1' ||
    (role === 'admin' && view === 'admin')
  ) {
    return 'admin';
  }

  switch (normalizePathname(pathname)) {
    case '/care':
    case '/admin':
      return 'admin';
    case '/technicians':
      return 'technicians';
    case '/my-bookings':
      return 'my-bookings';
    case '/coins':
    case '/wallet':
    case '/referrals':
    case '/refer':
    case '/invite':
      return 'customer';
    case '/profile':
      return 'profile';
    case '/login':
      return 'login';
    case '/customer':
    case '/':
    default:
      return 'customer';
  }
}

export function getCanonicalPathForView(view: ViewMode, currentPathname = '/'): string {
  const normalized = normalizePathname(currentPathname);
  switch (view) {
    case 'tech-register':
      return '/technician-register';
    case 'partner':
      if (normalized === '/captain' || normalized.startsWith('/captain/')) {
        return '/captain';
      }
      return normalized === '/partner' || normalized.startsWith('/partner/')
        ? '/partner'
        : '/delivery';
    case 'admin':
      return normalized === '/care' || normalized.startsWith('/care/') ? '/care' : '/admin';
    case 'technicians':
      return '/technicians';
    case 'my-bookings':
      return '/my-bookings';
    case 'profile':
      return '/profile';
    case 'login':
      return '/login';
    case 'customer':
    default:
      return normalized === '/customer' ? '/customer' : '/';
  }
}

export function getTechnicianRegistrationShareUrl(): string {
  if (typeof window === 'undefined') return 'https://sspartcourier.online/technician-register';
  return `${window.location.origin}/technician-register`;
}

export function getPartnerPortalShareUrl(role?: 'partner' | 'technician', partnerId?: string): string {
  const origin = typeof window === 'undefined' ? 'https://sspartcourier.online' : window.location.origin;
  const params = new URLSearchParams();
  if (role === 'technician') params.set('role', 'technician');
  if (partnerId) params.set('id', partnerId);
  const qs = params.toString();
  return `${origin}/delivery${qs ? `?${qs}` : ''}`;
}

export function getDriverRegistrationDirectUrl(): string {
  const origin =
    typeof window === 'undefined' ? 'https://www.sspartcourier.online' : window.location.origin;
  return `${origin}/?tab=captain`;
}

export function getCaptainLiveLinkUrl(bookingId?: string): string {
  const origin =
    typeof window === 'undefined' ? 'https://www.sspartcourier.online' : window.location.origin;
  const params = new URLSearchParams({
    role: 'captain',
    view: 'sarathi',
  });
  if (bookingId) {
    params.set('bookingId', bookingId);
  }
  return `${origin}/?${params.toString()}`;
}

export function getIncomingBookingIdFromSearch(
  search = typeof window !== 'undefined' ? window.location.search : ''
): string | null {
  try {
    const params = new URLSearchParams(search);
    const id = params.get('bookingId')?.trim();
    return id || null;
  } catch {
    return null;
  }
}

export function getCustomerReferralShareUrl(referralCode: string): string {
  const origin = typeof window === 'undefined' ? 'https://sspartcourier.online' : window.location.origin;
  const clean = referralCode.trim().toUpperCase();
  if (!clean) return origin;
  return `${origin}/?ref=${encodeURIComponent(clean)}`;
}

const REF_CODE_STORAGE_KEY = 'sspot_pending_ref_code_v1';

export function captureIncomingReferralCode(): string {
  if (typeof window === 'undefined') return '';
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = (params.get('ref') || params.get('referral') || '').trim().toUpperCase();
    if (raw && /^[A-Z0-9-]{4,24}$/.test(raw)) {
      localStorage.setItem(REF_CODE_STORAGE_KEY, raw);
      return raw;
    }
    return localStorage.getItem(REF_CODE_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function clearCapturedReferralCode(): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(REF_CODE_STORAGE_KEY);
  } catch {
    // Ignore storage error
  }
}
