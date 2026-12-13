import type {ViewMode} from '../types';

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.trim().toLowerCase().replace(/\/+$/, '');
  return trimmed || '/';
}

export function isDeliveryPortalPathname(pathname: string, search = ''): boolean {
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
  return portal === 'delivery' || portal === 'partner';
}

export function resolveViewFromLocation(
  pathname = typeof window !== 'undefined' ? window.location.pathname : '/',
  search = typeof window !== 'undefined' ? window.location.search : ''
): ViewMode {
  if (isDeliveryPortalPathname(pathname, search)) {
    return 'partner';
  }
  const params = new URLSearchParams(search);
  const portal = params.get('portal')?.trim().toLowerCase();
  if (portal === 'care' || params.get('care') === '1') {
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
    case 'partner':
      return normalized === '/partner' || normalized.startsWith('/partner/')
        ? '/partner'
        : '/delivery';
    case 'admin':
      return '/care';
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
