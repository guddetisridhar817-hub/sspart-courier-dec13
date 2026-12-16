import {
  DEV_BYPASS_PHONE,
  DEV_DELIVERY_UID,
  DEV_TECH_UID,
  PARTNER_TEST_ID,
  PARTNER_TEST_PHONE,
  PARTNER_TEST_TECH_ID,
  PARTNER_TEST_UID,
} from '../constants';
import type {Booking, CourierDispatch} from '../types';

type TestCandidate = Partial<Booking & CourierDispatch> | null | undefined;

const TEST_UIDS = new Set([PARTNER_TEST_UID, DEV_DELIVERY_UID, DEV_TECH_UID]);
const TEST_PARTNER_IDS = new Set([PARTNER_TEST_ID, PARTNER_TEST_TECH_ID]);
const TEST_PHONES = new Set([DEV_BYPASS_PHONE, PARTNER_TEST_PHONE]);

function last10(phone?: string): string {
  return (phone ?? '').replace(/\D/g, '').slice(-10);
}

export function isTestBookingRecord(item: TestCandidate): boolean {
  if (!item || typeof item !== 'object') return false;

  const ownerUid = (item.ownerUid ?? '').trim();
  const acceptedUid = (item.acceptedByUid ?? '').trim();
  if (TEST_UIDS.has(ownerUid) || TEST_UIDS.has(acceptedUid)) {
    return true;
  }

  const partnerId = (item.acceptedByPartnerId ?? '').trim().toUpperCase();
  if (TEST_PARTNER_IDS.has(partnerId)) {
    return true;
  }

  const custPhone = last10(item.phone || item.customerPhone);
  const partnerPhone = last10(item.acceptedByPhone);
  if ((custPhone && TEST_PHONES.has(custPhone)) || (partnerPhone && TEST_PHONES.has(partnerPhone))) {
    return true;
  }

  const nameLower = (item.customer || item.customerName || '').trim().toLowerCase();
  if (
    nameLower === 'test' ||
    nameLower === 'test user' ||
    nameLower === 'test customer' ||
    nameLower === 's spot developer' ||
    nameLower === 'dev' ||
    nameLower === 'developer' ||
    nameLower.startsWith('test ') ||
    nameLower.endsWith(' test') ||
    nameLower.includes('[test]')
  ) {
    return true;
  }

  const notesLower = (item.notes || item.itemSummary || '').trim().toLowerCase();
  if (
    notesLower === 'test' ||
    notesLower.includes('[test]') ||
    notesLower.includes('test booking') ||
    notesLower.includes('test order')
  ) {
    return true;
  }

  return false;
}

export function getBookingMatchKeys(item: TestCandidate): string[] {
  if (!item || typeof item !== 'object') return [];
  const keys: string[] = [];
  const docId = typeof item.docId === 'string' ? item.docId.trim() : '';
  const bookingId = typeof item.bookingId === 'string' ? item.bookingId.trim() : '';
  const trackingId = typeof item.trackingId === 'string' ? item.trackingId.trim() : '';
  const orderNum =
    typeof item.orderNumber === 'number' && Number.isFinite(item.orderNumber)
      ? item.orderNumber
      : typeof item.id === 'number' && Number.isFinite(item.id)
        ? item.id
        : null;

  if (docId) keys.push(`doc:${docId}`);
  if (bookingId) keys.push(`bk:${bookingId}`);
  if (trackingId) keys.push(`trk:${trackingId}`);
  if (orderNum !== null && orderNum > 0) keys.push(`ord:${orderNum}`);
  return keys;
}

export function isBookingCleared(item: TestCandidate, clearedSet: Set<string>): boolean {
  if (!item || typeof item !== 'object' || clearedSet.size === 0) return false;
  return getBookingMatchKeys(item).some((k) => clearedSet.has(k));
}
