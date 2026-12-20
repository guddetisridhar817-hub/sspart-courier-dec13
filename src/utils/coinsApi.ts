import type {
  AdminCoinsOverview,
  CoinPopupPayload,
  CoinSettings,
  CustomerCoinsDashboard,
  ReferralItem,
} from '../types';

const DEFAULT_HEADERS = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'SSpotApp',
};

async function apiJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    ...init,
    headers: {
      ...DEFAULT_HEADERS,
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  const trimmed = text.trim();
  if (trimmed.startsWith('<')) {
    throw new Error(`Unexpected HTML response (${res.status})`);
  }
  let data: Record<string, unknown> = {};
  try {
    data = trimmed ? (JSON.parse(trimmed) as Record<string, unknown>) : {};
  } catch {
    data = {};
  }
  if (!res.ok) {
    const detail =
      typeof data.detail === 'string' && data.detail
        ? data.detail
        : `Request failed (${res.status})`;
    throw new Error(detail);
  }
  return data as unknown as T;
}

export function fetchPublicCoinSettings(): Promise<CoinSettings> {
  return apiJson<CoinSettings>('/api/coins/settings/public', {method: 'GET'});
}

export function previewReferralCode(code: string): Promise<{
  valid: boolean;
  referrerFirstName?: string;
  referralCode?: string;
  welcomeBonusCoins?: number;
}> {
  return apiJson(`/api/customer/referral-preview/${encodeURIComponent(code.trim().toUpperCase())}`, {
    method: 'GET',
  });
}

export function sendCustomerOtp(phone: string): Promise<{
  ok: boolean;
  phone: string;
  isExistingCustomer: boolean;
  expiresInSec: number;
  devOtpPreview?: string;
}> {
  return apiJson('/api/customer/otp/send', {
    method: 'POST',
    body: JSON.stringify({phone}),
  });
}

export interface VerifyCustomerOtpResponse extends CustomerCoinsDashboard {
  ok: boolean;
  isNewAccount: boolean;
  sessionToken: string;
  newlyAwardedPopups: CoinPopupPayload[];
  referralRejectedReason?: string;
}

export function directCustomerLogin(payload: {
  phone: string;
  name: string;
  referralCode?: string;
  isDeveloperBypass?: boolean;
}): Promise<VerifyCustomerOtpResponse> {
  return apiJson<VerifyCustomerOtpResponse>('/api/customer/direct-login', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function verifyCustomerOtp(payload: {
  phone: string;
  otp: string;
  name: string;
  referralCode?: string;
  isDeveloperBypass?: boolean;
}): Promise<VerifyCustomerOtpResponse> {
  return apiJson<VerifyCustomerOtpResponse>('/api/customer/otp/verify', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function restoreCustomerSession(): Promise<CustomerCoinsDashboard & {ok: boolean}> {
  return apiJson('/api/customer/session', {method: 'GET'});
}

export function logoutCustomerSession(): Promise<{ok: boolean}> {
  return apiJson('/api/customer/logout', {method: 'POST'});
}

export function fetchMyCoinsDashboard(): Promise<CustomerCoinsDashboard> {
  return apiJson('/api/coins/me', {method: 'GET'});
}

export function createCustomerInvite(payload: {
  friendName: string;
  friendPhone?: string;
}): Promise<ReferralItem> {
  return apiJson('/api/customer/invites', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function markCoinNotificationsRead(notificationId?: string): Promise<{ok: boolean}> {
  return apiJson('/api/coins/notifications/read', {
    method: 'POST',
    body: JSON.stringify({notificationId}),
  });
}

export function prepareBookingWithCoins(payload: {
  bookingId: string;
  trackingId?: string;
  orderType: 'courier' | 'service';
  originalAmount: number;
  redeemCoins: number;
}): Promise<{
  ok: boolean;
  order: {
    bookingId: string;
    originalAmount: number;
    coinsRedeemed: number;
    coinDiscountInr: number;
    finalAmount: number;
  };
  summary: CustomerCoinsDashboard;
}> {
  return apiJson('/api/coins/orders/prepare', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function rollbackBookingRedemption(bookingId: string): Promise<{
  ok: boolean;
  refunded: number;
  summary?: CustomerCoinsDashboard;
}> {
  return apiJson(`/api/coins/orders/${encodeURIComponent(bookingId)}/rollback-redemption`, {
    method: 'POST',
  });
}

export function settleOrderLifecycleCoins(
  bookingId: string,
  payload: {
    status: string;
    orderType?: 'courier' | 'service';
    phone?: string;
    trackingId?: string;
    originalAmount?: number;
  }
): Promise<{
  ok: boolean;
  status: string;
  refundedCoins: number;
  creditedReferrerCoins: number;
}> {
  return apiJson(`/api/coins/orders/${encodeURIComponent(bookingId)}/status`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchCareAdminStatus(): Promise<{hasPassword: boolean}> {
  return apiJson('/api/admin/care-status', {method: 'GET'});
}

export function careAdminServerSetup(
  phone: string,
  password: string
): Promise<{ok: boolean; adminToken: string}> {
  return apiJson('/api/admin/care-setup', {
    method: 'POST',
    body: JSON.stringify({phone, password}),
  });
}

export function careAdminServerLogin(
  phone: string,
  password: string
): Promise<{ok: boolean; adminToken: string}> {
  return apiJson('/api/admin/care-login', {
    method: 'POST',
    body: JSON.stringify({phone, password}),
  });
}

export function careAdminServerLogout(): Promise<{ok: boolean}> {
  return apiJson('/api/admin/care-logout', {method: 'POST'});
}

export function fetchAdminCoinsOverview(phoneFilter = ''): Promise<AdminCoinsOverview> {
  const qs = phoneFilter.trim() ? `?phone=${encodeURIComponent(phoneFilter.trim())}` : '';
  return apiJson(`/api/admin/coins/overview${qs}`, {method: 'GET'});
}

export function adjustCustomerCoinsByAdmin(payload: {
  customerId?: string;
  phone?: string;
  action: 'add' | 'deduct';
  amount: number;
  reason: string;
}): Promise<{ok: boolean}> {
  return apiJson('/api/admin/coins/adjust', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAdminCoinSettings(
  payload: Partial<Omit<CoinSettings, 'updatedAt'>>
): Promise<{ok: boolean; settings: CoinSettings}> {
  return apiJson('/api/admin/coins/settings', {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
}
