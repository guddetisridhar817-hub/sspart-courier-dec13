export const STORAGE_KEYS = {
  lang: 'sspart_lang_v3',
  profile: 'sspart_profile_v1',
  addresses: 'sspart_addresses_v1',
  bookings: 'sspart_bookings_v1',
  orderSeq: 'sspart_order_seq_v1',
  careAuth: 'sspart_care_admin_v1',
  partners: 'sspart_partners_v1',
  partnerSession: 'sspart_partner_session_v1',
  partnerDocId: 'sspart_partner_doc_id_v1',
  customerLogin: 'sspart_customer_login_v1',
  customerAuth: 'sspart_customer_auth_v1',
  authPhone: 'sspart_auth_phone_v1',
  customerUid: 'sspart_customer_uid_v1',
  celebrationDismissed: 'sspart_celebration_popup_dismissed_v1',
  partnerLeaves: 'sspart_partner_leaves_v1',
  partnerItemReceived: 'sspart_partner_item_received_v1',
  pendingReferralCode: 'sspot_pending_ref_code_v1',
  clearedTestBookings: 'sspart_cleared_test_bookings_v1',
  deviceId: 'sspart_device_id_v1',
  welcomePromoChecked: 'sspart_welcome_promo_checked_v1',
} as const;

export function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as unknown;
    if (parsed === null || parsed === undefined) return fallback;
    if (Array.isArray(fallback)) {
      if (!Array.isArray(parsed)) return fallback;
      return parsed.filter((item) => item !== null && item !== undefined) as unknown as T;
    }
    if (typeof fallback === 'object' && fallback !== null) {
      if (typeof parsed !== 'object' || Array.isArray(parsed)) return fallback;
    }
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function getOrCreateClientId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.customerUid);
    if (existing && /^cust_[a-zA-Z0-9_-]{6,80}$/.test(existing)) {
      return existing;
    }
    const created = `cust_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(STORAGE_KEYS.customerUid, created);
    return created;
  } catch {
    return `cust_fallback_${Date.now().toString(36)}`;
  }
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_KEYS.deviceId);
    if (existing && /^dev_[a-zA-Z0-9_-]{6,80}$/.test(existing)) {
      return existing;
    }
    const created = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(STORAGE_KEYS.deviceId, created);
    return created;
  } catch {
    return `dev_fallback_${Date.now().toString(36)}`;
  }
}

export function isCareQueryMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return params.get('portal') === 'care' || params.get('care') === '1';
}

export function isDevQueryMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  return (
    params.get('dev') === '1' ||
    params.get('admin') === '1' ||
    params.get('portal') === 'dev'
  );
}
