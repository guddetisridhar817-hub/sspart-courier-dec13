export const ADMIN_STATS_COLLECTION = 'adminStats';
export const DRIVERS_SUMMARY_DOC_ID = 'driversSummary';
export const PENDING_SYNC_QUEUE_KEY = 'sspart_pending_sync_v1';
const LEGACY_PENDING_SYNC_QUEUE_KEY = 'sspart_pending_sync_queue_v1';
export const SUPPORT_WHATSAPP_NUMBER = '919491954341';

export interface DriversSummaryCounts {
  totalRegistered: number;
  pendingApproval: number;
  approved: number;
  rejected: number;
  onlineDuty: number;
  updatedAtMs?: number;
}

export type PendingSubmissionKind = 'driver_registration' | 'customer_booking';

export interface PendingSubmissionItem {
  id: string;
  kind: PendingSubmissionKind;
  phone: string;
  summary: string;
  payload: Record<string, unknown>;
  createdAtMs: number;
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  const code =
    typeof err === 'object' && 'code' in err
      ? String((err as {code?: unknown}).code ?? '').toLowerCase()
      : '';
  const msg = (
    err instanceof Error ? err.message : typeof err === 'string' ? err : String(err)
  ).toLowerCase();
  return (
    code.includes('resource-exhausted') ||
    msg.includes('resource-exhausted') ||
    msg.includes('quota exceeded') ||
    msg.includes('free daily read units') ||
    msg.includes('free daily write units') ||
    msg.includes('free daily') ||
    msg.includes('quota limit')
  );
}

function stripLargeValues(val: unknown): unknown {
  if (typeof val === 'string') {
    if (val.startsWith('data:') && val.length > 512) return '[omitted_media]';
    return val.length > 1000 ? val.slice(0, 1000) : val;
  }
  if (Array.isArray(val)) return val.slice(0, 20).map(stripLargeValues);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(val)) {
      if (k.toLowerCase().includes('password')) continue;
      out[k] = stripLargeValues(v);
    }
    return out;
  }
  return val;
}

export function getPendingSubmissions(): PendingSubmissionItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const rawPrimary = window.localStorage.getItem(PENDING_SYNC_QUEUE_KEY);
    const rawLegacy = window.localStorage.getItem(LEGACY_PENDING_SYNC_QUEUE_KEY);
    const parsedPrimary = rawPrimary ? (JSON.parse(rawPrimary) as unknown) : [];
    const parsedLegacy = rawLegacy ? (JSON.parse(rawLegacy) as unknown) : [];
    const listPrimary = Array.isArray(parsedPrimary) ? (parsedPrimary as PendingSubmissionItem[]) : [];
    const listLegacy = Array.isArray(parsedLegacy) ? (parsedLegacy as PendingSubmissionItem[]) : [];
    if (listLegacy.length === 0) return listPrimary;
    const seen = new Set(listPrimary.map((i) => i.id));
    return [...listPrimary, ...listLegacy.filter((i) => i && !seen.has(i.id))];
  } catch {
    return [];
  }
}

export function enqueuePendingSubmission(input: {
  kind: PendingSubmissionKind;
  phone: string;
  summary: string;
  payload: Record<string, unknown>;
}): PendingSubmissionItem {
  const item: PendingSubmissionItem = {
    id: `pq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    kind: input.kind,
    phone: (input.phone || '').replace(/\D/g, '').slice(-10),
    summary: input.summary.slice(0, 220),
    payload: stripLargeValues(input.payload) as Record<string, unknown>,
    createdAtMs: Date.now(),
  };
  if (typeof window !== 'undefined') {
    try {
      const existing = getPendingSubmissions();
      const next = [item, ...existing].slice(0, 25);
      window.localStorage.setItem(PENDING_SYNC_QUEUE_KEY, JSON.stringify(next));
    } catch {
      // Ignore browser storage quota issues
    }
  }
  return item;
}

export function removePendingSubmission(id: string): void {
  if (typeof window === 'undefined') return;
  try {
    const next = getPendingSubmissions().filter((item) => item.id !== id);
    window.localStorage.setItem(PENDING_SYNC_QUEUE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function buildQuotaWhatsAppFallbackUrl(summaryText: string): string {
  return `https://wa.me/${SUPPORT_WHATSAPP_NUMBER}?text=${encodeURIComponent(summaryText)}`;
}

export function normalizeDriverStatusKey(
  raw?: string | null
): 'pending' | 'approved' | 'rejected' {
  const s = String(raw ?? '').trim().toLowerCase();
  if (s === 'approved' || s === 'active') return 'approved';
  if (s === 'rejected') return 'rejected';
  return 'pending';
}

export function computeNextDriversSummary(
  current: DriversSummaryCounts,
  prevStatus: 'pending' | 'approved' | 'rejected' | null,
  nextStatus: 'pending' | 'approved' | 'rejected',
  wasOnline = false,
  willBeOnline = false
): DriversSummaryCounts {
  const next: DriversSummaryCounts = {
    totalRegistered: Math.max(0, Number(current.totalRegistered) || 0),
    pendingApproval: Math.max(0, Number(current.pendingApproval) || 0),
    approved: Math.max(0, Number(current.approved) || 0),
    rejected: Math.max(0, Number(current.rejected) || 0),
    onlineDuty: Math.max(0, Number(current.onlineDuty) || 0),
    updatedAtMs: Date.now(),
  };

  if (prevStatus === null) {
    next.totalRegistered += 1;
  } else if (prevStatus !== nextStatus) {
    if (prevStatus === 'pending') next.pendingApproval = Math.max(0, next.pendingApproval - 1);
    if (prevStatus === 'approved') next.approved = Math.max(0, next.approved - 1);
    if (prevStatus === 'rejected') next.rejected = Math.max(0, next.rejected - 1);
  }

  if (prevStatus !== nextStatus) {
    if (nextStatus === 'pending') next.pendingApproval += 1;
    if (nextStatus === 'approved') next.approved += 1;
    if (nextStatus === 'rejected') next.rejected += 1;
  }

  if (wasOnline && !willBeOnline) {
    next.onlineDuty = Math.max(0, next.onlineDuty - 1);
  } else if (!wasOnline && willBeOnline) {
    next.onlineDuty += 1;
  }

  return next;
}
