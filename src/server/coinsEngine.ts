import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {NextFunction, Request, Response} from 'express';

export interface CoinSettings {
  welcomeBonusCoins: number;
  referralRegCoins: number;
  firstDeliveryCoins: number;
  conversionCoins: number;
  conversionDiscountInr: number;
  referralEnabled: boolean;
  updatedAt: string;
}

export interface CoinCustomerAccount {
  id: string;
  phone: string;
  name: string;
  referralCode: string;
  referredByCustomerId: string | null;
  referredByCode: string | null;
  walletBalance: number;
  totalEarned: number;
  totalRedeemed: number;
  welcomeBonusCredited: boolean;
  firstDeliveryCompleted: boolean;
  firstDeliveryRewardCredited: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export type CoinTransactionType =
  | 'welcome_bonus'
  | 'referral_registration'
  | 'referral_first_delivery'
  | 'redemption'
  | 'redemption_refund'
  | 'admin_credit'
  | 'admin_debit';

export interface CoinTransaction {
  id: string;
  customerId: string;
  phone: string;
  type: CoinTransactionType;
  amount: number;
  balanceAfter: number;
  description: string;
  descriptionTe: string;
  referenceId?: string;
  createdBy?: string;
  createdAt: string;
}

export type ReferralProgressStatus = 'invited' | 'registered' | 'completed_first_delivery';

export interface ReferralRecord {
  id: string;
  referrerCustomerId: string;
  referrerPhone: string;
  referredCustomerId: string | null;
  referredPhone: string | null;
  referredPhoneMasked: string;
  referredName: string;
  referralCode: string;
  status: ReferralProgressStatus;
  registrationRewardCoins: number;
  registrationRewardCredited: boolean;
  deliveryRewardCoins: number;
  deliveryRewardCredited: boolean;
  createdAt: string;
  registeredAt?: string;
  firstDeliveryAt?: string;
}

export type CoinNotificationEventType =
  | 'welcome_bonus'
  | 'referral_registration'
  | 'referral_first_delivery'
  | 'redemption'
  | 'admin_adjustment';

export interface CoinNotification {
  id: string;
  customerId: string;
  eventType: CoinNotificationEventType;
  title: string;
  message: string;
  messageTe: string;
  coinsDelta: number;
  read: boolean;
  createdAt: string;
}

export interface CoinOrderRecord {
  bookingId: string;
  trackingId?: string;
  customerId: string;
  phone: string;
  orderType: 'courier' | 'service';
  originalAmount: number;
  coinsRedeemed: number;
  coinDiscountInr: number;
  finalAmount: number;
  status: string;
  firstDeliveryRewardProcessed: boolean;
  redemptionRefunded: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CoinsStoreSlice {
  coin_settings: CoinSettings;
  customer_accounts: CoinCustomerAccount[];
  coin_transactions: CoinTransaction[];
  referrals: ReferralRecord[];
  coin_notifications: CoinNotification[];
  coin_orders: CoinOrderRecord[];
  care_admin_auth?: {
    phone: string;
    salt: string;
    passwordHash: string;
    updatedAt: string;
  };
}

export interface CustomerSessionClaims {
  role: 'customer';
  customerId: string;
  phone: string;
  name: string;
  exp: number;
}

export interface OtpChallenge {
  phone: string;
  otpHash: string;
  salt: string;
  expiresAt: number;
  attempts: number;
}

export interface CoinsEngineDeps {
  sessionSecret: string;
  tokenTtlMs: number;
  carePhone: string;
  firestoreProjectId: string;
  firestoreDatabaseId: string;
  readStore: () => Record<string, unknown> & CoinsStoreSlice;
  writeStore: (data: Record<string, unknown> & CoinsStoreSlice) => void;
  withStoreLock: <T>(fn: () => Promise<T> | T) => Promise<T>;
  verifyAdminFromRequest: (req: Request) => {email: string} | null;
  requireAdminMiddleware: (req: Request, res: Response, next: NextFunction) => void;
  signAdminToken: (email: string) => string;
}

export const DEFAULT_COIN_SETTINGS: CoinSettings = {
  welcomeBonusCoins: 20,
  referralRegCoins: 20,
  firstDeliveryCoins: 40,
  conversionCoins: 60,
  conversionDiscountInr: 20,
  referralEnabled: true,
  updatedAt: new Date().toISOString(),
};

const CUSTOMER_COOKIE_NAME = 'sspot_cust_session';
const ADMIN_COOKIE_NAME = 'sspot_admin_session';

export function createInitialCoinsSlice(): CoinsStoreSlice {
  return {
    coin_settings: {...DEFAULT_COIN_SETTINGS, updatedAt: new Date().toISOString()},
    customer_accounts: [],
    coin_transactions: [],
    referrals: [],
    coin_notifications: [],
    coin_orders: [],
  };
}

export function normalizeCoinsSlice(parsed: Partial<CoinsStoreSlice>): CoinsStoreSlice {
  const rawSettings = parsed.coin_settings;
  const coin_settings: CoinSettings = {
    welcomeBonusCoins:
      typeof rawSettings?.welcomeBonusCoins === 'number' && rawSettings.welcomeBonusCoins >= 0
        ? Math.round(rawSettings.welcomeBonusCoins)
        : DEFAULT_COIN_SETTINGS.welcomeBonusCoins,
    referralRegCoins:
      typeof rawSettings?.referralRegCoins === 'number' && rawSettings.referralRegCoins >= 0
        ? Math.round(rawSettings.referralRegCoins)
        : DEFAULT_COIN_SETTINGS.referralRegCoins,
    firstDeliveryCoins:
      typeof rawSettings?.firstDeliveryCoins === 'number' && rawSettings.firstDeliveryCoins >= 0
        ? Math.round(rawSettings.firstDeliveryCoins)
        : DEFAULT_COIN_SETTINGS.firstDeliveryCoins,
    conversionCoins:
      typeof rawSettings?.conversionCoins === 'number' && rawSettings.conversionCoins >= 1
        ? Math.round(rawSettings.conversionCoins)
        : DEFAULT_COIN_SETTINGS.conversionCoins,
    conversionDiscountInr:
      typeof rawSettings?.conversionDiscountInr === 'number' && rawSettings.conversionDiscountInr >= 1
        ? Math.round(rawSettings.conversionDiscountInr)
        : DEFAULT_COIN_SETTINGS.conversionDiscountInr,
    referralEnabled:
      typeof rawSettings?.referralEnabled === 'boolean' ? rawSettings.referralEnabled : true,
    updatedAt:
      typeof rawSettings?.updatedAt === 'string' && rawSettings.updatedAt
        ? rawSettings.updatedAt
        : new Date().toISOString(),
  };

  return {
    coin_settings,
    customer_accounts: Array.isArray(parsed.customer_accounts) ? parsed.customer_accounts : [],
    coin_transactions: Array.isArray(parsed.coin_transactions) ? parsed.coin_transactions : [],
    referrals: Array.isArray(parsed.referrals) ? parsed.referrals : [],
    coin_notifications: Array.isArray(parsed.coin_notifications) ? parsed.coin_notifications : [],
    coin_orders: Array.isArray(parsed.coin_orders) ? parsed.coin_orders : [],
    ...(parsed.care_admin_auth &&
    typeof parsed.care_admin_auth.phone === 'string' &&
    typeof parsed.care_admin_auth.salt === 'string' &&
    typeof parsed.care_admin_auth.passwordHash === 'string'
      ? {care_admin_auth: parsed.care_admin_auth}
      : {}),
  };
}

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  const pairs = cookieHeader.split(';');
  for (const part of pairs) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const rawVal = part.slice(eq + 1).trim();
    try {
      out[key] = decodeURIComponent(rawVal);
    } catch {
      out[key] = rawVal;
    }
  }
  return out;
}

function sanitizeText(value: unknown, maxLen = 200): string {
  if (typeof value !== 'string') return '';
  return value.trim().replace(/\s+/g, ' ').slice(0, maxLen);
}

function normalizePhone10(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return digits;
  if (digits.length > 10) return digits.slice(-10);
  return '';
}

export function maskPhoneNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '').slice(-10);
  if (digits.length < 4) return '••••';
  if (digits.length < 10) return `${digits.slice(0, 2)}••••${digits.slice(-2)}`;
  return `${digits.slice(0, 2)}••••${digits.slice(-4)}`;
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function generateReferralCode(existingCodes: Set<string>): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  for (let attempt = 0; attempt < 30; attempt++) {
    let suffix = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) {
      suffix += alphabet[bytes[i] % alphabet.length];
    }
    const candidate = `SSP${suffix}`;
    if (!existingCodes.has(candidate)) {
      return candidate;
    }
  }
  return `SSP${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function isRequestHttps(req: Request): boolean {
  const xfProto = String(req.headers['x-forwarded-proto'] || '').toLowerCase();
  return req.secure || xfProto.includes('https') || process.env.NODE_ENV === 'production';
}

function setSessionCookie(req: Request, res: Response, name: string, token: string, ttlMs: number): void {
  const isHttps = isRequestHttps(req);
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    `Max-Age=${Math.floor(ttlMs / 1000)}`,
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure');
    parts.push('Partitioned');
  }
  const prev = res.getHeader('Set-Cookie');
  const nextVal = parts.join('; ');
  if (!prev) {
    res.setHeader('Set-Cookie', nextVal);
  } else if (Array.isArray(prev)) {
    res.setHeader('Set-Cookie', [...prev, nextVal]);
  } else {
    res.setHeader('Set-Cookie', [String(prev), nextVal]);
  }
}

function clearSessionCookie(req: Request, res: Response, name: string): void {
  const isHttps = isRequestHttps(req);
  const parts = [
    `${name}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0',
    isHttps ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (isHttps) {
    parts.push('Secure');
    parts.push('Partitioned');
  }
  const prev = res.getHeader('Set-Cookie');
  const nextVal = parts.join('; ');
  if (!prev) {
    res.setHeader('Set-Cookie', nextVal);
  } else if (Array.isArray(prev)) {
    res.setHeader('Set-Cookie', [...prev, nextVal]);
  } else {
    res.setHeader('Set-Cookie', [String(prev), nextVal]);
  }
}

function computeRedeemableValueInr(balance: number, settings: CoinSettings): number {
  if (settings.conversionCoins <= 0 || balance < settings.conversionCoins) return 0;
  const units = Math.floor(balance / settings.conversionCoins);
  return units * settings.conversionDiscountInr;
}

function loadFirestoreDatabaseConfig(defaultProject: string, defaultDb: string): {
  projectId: string;
  databaseId: string;
} {
  try {
    const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as {
      projectId?: string;
      firestoreDatabaseId?: string;
    };
    return {
      projectId: parsed.projectId || defaultProject,
      databaseId: parsed.firestoreDatabaseId || defaultDb,
    };
  } catch {
    return {projectId: defaultProject, databaseId: defaultDb};
  }
}

async function fetchFirestoreBookingStatus(
  bookingId: string,
  projectId: string,
  databaseId: string
): Promise<{exists: boolean; status?: string; orderType?: 'courier' | 'service'; phone?: string}> {
  if (!/^[a-zA-Z0-9_-]{1,128}$/.test(bookingId)) {
    return {exists: false};
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
      projectId
    )}/databases/${encodeURIComponent(databaseId)}/documents/sspart_bookings/${encodeURIComponent(
      bookingId
    )}`;
    const resp = await fetch(url, {signal: controller.signal});
    if (resp.status === 404) return {exists: false};
    if (!resp.ok) return {exists: false};
    const json = (await resp.json()) as {
      fields?: Record<string, {stringValue?: string}>;
    };
    const fields = json.fields ?? {};
    const status = fields.status?.stringValue?.trim().toLowerCase();
    const typeRaw = fields.type?.stringValue?.trim().toLowerCase();
    const phone = fields.phone?.stringValue?.trim() || fields.customerPhone?.stringValue?.trim();
    return {
      exists: true,
      status,
      orderType: typeRaw === 'service' ? 'service' : 'courier',
      phone,
    };
  } catch {
    return {exists: false};
  } finally {
    clearTimeout(timer);
  }
}

export function registerCoinsRoutes(
  app: import('express').Express,
  deps: CoinsEngineDeps
): void {
  const otpChallenges = new Map<string, OtpChallenge>();
  const sseClients = new Map<string, Set<Response>>();
  const {projectId: fsProjectId, databaseId: fsDatabaseId} = loadFirestoreDatabaseConfig(
    deps.firestoreProjectId,
    deps.firestoreDatabaseId
  );

  const signCustomerToken = (acc: CoinCustomerAccount): string => {
    const payload = Buffer.from(
      JSON.stringify({
        role: 'customer',
        customerId: acc.id,
        phone: acc.phone,
        name: acc.name,
        exp: Date.now() + deps.tokenTtlMs,
      })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', deps.sessionSecret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  };

  const verifyCustomerToken = (token: string): CustomerSessionClaims | null => {
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [payload, sig] = parts;
    const expectedSig = crypto
      .createHmac('sha256', deps.sessionSecret)
      .update(payload)
      .digest('base64url');
    if (!safeEqualStrings(sig, expectedSig)) return null;
    try {
      const decoded = JSON.parse(
        Buffer.from(payload, 'base64url').toString('utf-8')
      ) as Partial<CustomerSessionClaims>;
      if (
        decoded.role !== 'customer' ||
        !decoded.customerId ||
        !decoded.phone ||
        typeof decoded.exp !== 'number' ||
        decoded.exp < Date.now()
      ) {
        return null;
      }
      return decoded as CustomerSessionClaims;
    } catch {
      return null;
    }
  };

  const extractCustomerClaims = (req: Request): CustomerSessionClaims | null => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const bearer = authHeader.slice('Bearer '.length).trim();
      const verified = verifyCustomerToken(bearer);
      if (verified) return verified;
    }
    const cookies = parseCookieHeader(req.headers.cookie);
    const cookieToken = cookies[CUSTOMER_COOKIE_NAME];
    if (cookieToken) {
      return verifyCustomerToken(cookieToken);
    }
    return null;
  };

  const assertCsrfSafe = (req: Request, res: Response): boolean => {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      return true;
    }
    const csrfHeader = String(req.headers['x-requested-with'] || '');
    if (csrfHeader === 'SSpotApp') {
      return true;
    }
    res.status(403).json({detail: 'Missing required security header (X-Requested-With).'});
    return false;
  };

  const emitCustomerEvent = (
    customerId: string,
    eventName: string,
    payload: Record<string, unknown>
  ) => {
    const set = sseClients.get(customerId);
    if (!set || set.size === 0) return;
    const dataStr = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of set) {
      try {
        res.write(dataStr);
      } catch {
        // Ignore broken stream
      }
    }
  };

  const buildCustomerSummary = (
    store: CoinsStoreSlice,
    account: CoinCustomerAccount
  ) => {
    const settings = store.coin_settings;
    const transactions = store.coin_transactions
      .filter((tx) => tx.customerId === account.id)
      .slice(0, 100);
    const referrals = store.referrals
      .filter((r) => r.referrerCustomerId === account.id)
      .map((r) => ({
        id: r.id,
        referredName: r.referredName || 'Friend',
        referredPhoneMasked: r.referredPhoneMasked,
        referralCode: r.referralCode,
        status: r.status,
        registrationRewardCoins: r.registrationRewardCoins,
        registrationRewardCredited: r.registrationRewardCredited,
        deliveryRewardCoins: r.deliveryRewardCoins,
        deliveryRewardCredited: r.deliveryRewardCredited,
        createdAt: r.createdAt,
        registeredAt: r.registeredAt,
        firstDeliveryAt: r.firstDeliveryAt,
      }));
    const notifications = store.coin_notifications
      .filter((n) => n.customerId === account.id)
      .slice(0, 50);
    const unreadCount = notifications.filter((n) => !n.read).length;
    const pendingRewardsCount = referrals.filter((r) => !r.deliveryRewardCredited).length;

    return {
      customer: {
        id: account.id,
        phone: account.phone,
        name: account.name,
        referralCode: account.referralCode,
        referredByCode: account.referredByCode,
        welcomeBonusCredited: account.welcomeBonusCredited,
        firstDeliveryCompleted: account.firstDeliveryCompleted,
        createdAt: account.createdAt,
      },
      settings,
      wallet: {
        balance: account.walletBalance,
        totalEarned: account.totalEarned,
        totalRedeemed: account.totalRedeemed,
        redeemableDiscountInr: computeRedeemableValueInr(account.walletBalance, settings),
        conversionCoins: settings.conversionCoins,
        conversionDiscountInr: settings.conversionDiscountInr,
      },
      transactions,
      referrals,
      pendingRewardsCount,
      notifications,
      unreadCount,
    };
  };

  // Public Coin Settings (never awards coins)
  app.get('/api/coins/settings/public', (_req: Request, res: Response) => {
    const store = deps.readStore();
    res.json(store.coin_settings);
  });

  // Validate Referral Code Preview (read-only)
  app.get('/api/customer/referral-preview/:code', (req: Request, res: Response) => {
    const code = sanitizeText(req.params.code, 24).toUpperCase();
    if (!code) {
      res.status(400).json({valid: false});
      return;
    }
    const store = deps.readStore();
    const referrer = store.customer_accounts.find((a) => a.referralCode.toUpperCase() === code);
    if (!referrer || !store.coin_settings.referralEnabled) {
      res.json({valid: false});
      return;
    }
    const firstName = referrer.name.split(' ')[0] || 'Friend';
    res.json({
      valid: true,
      referrerFirstName: firstName,
      referralCode: referrer.referralCode,
      welcomeBonusCoins: store.coin_settings.welcomeBonusCoins,
    });
  });

  const completeCustomerLogin = async (
    req: Request,
    res: Response,
    params: {
      phone: string;
      name: string;
      referralCode: string;
      isDevBypass: boolean;
    }
  ) => {
    const {phone, name, referralCode: rawRefCode, isDevBypass} = params;
    const result = await deps.withStoreLock(() => {
      const store = deps.readStore();
      const settings = store.coin_settings;
      const nowIso = new Date().toISOString();

      let account = store.customer_accounts.find((a) => a.phone === phone);
      let isNewAccount = false;
      const newlyAwardedPopups: Array<{
        eventType: CoinNotificationEventType;
        title: string;
        message: string;
        messageTe: string;
        coinsDelta: number;
      }> = [];

      let referrerPopupPayload: {
        referrerId: string;
        notification: CoinNotification;
      } | null = null;

      if (!account) {
        isNewAccount = true;
        const existingCodes = new Set(
          store.customer_accounts.map((a) => a.referralCode.toUpperCase())
        );
        account = {
          id: `custacc_${crypto.randomUUID().slice(0, 12)}`,
          phone,
          name: name || (isDevBypass ? 'S Spot Developer' : 'S Spot Customer'),
          referralCode: generateReferralCode(existingCodes),
          referredByCustomerId: null,
          referredByCode: null,
          walletBalance: 0,
          totalEarned: 0,
          totalRedeemed: 0,
          welcomeBonusCredited: false,
          firstDeliveryCompleted: false,
          firstDeliveryRewardCredited: false,
          createdAt: nowIso,
          updatedAt: nowIso,
          lastLoginAt: nowIso,
        };
        store.customer_accounts.unshift(account);
      } else {
        if (name) account.name = name;
        account.lastLoginAt = nowIso;
        account.updatedAt = nowIso;
      }

      // Welcome Coins strictly once per customer account
      if (!account.welcomeBonusCredited && settings.welcomeBonusCoins > 0) {
        const welcomeCoins = settings.welcomeBonusCoins;
        account.walletBalance += welcomeCoins;
        account.totalEarned += welcomeCoins;
        account.welcomeBonusCredited = true;
        account.updatedAt = nowIso;

        const tx: CoinTransaction = {
          id: `ctx_${crypto.randomUUID().slice(0, 10)}`,
          customerId: account.id,
          phone: account.phone,
          type: 'welcome_bonus',
          amount: welcomeCoins,
          balanceAfter: account.walletBalance,
          description: `Welcome Bonus — ${welcomeCoins} Welcome Coins Added`,
          descriptionTe: `వెల్‌కమ్ బోనస్ — ${welcomeCoins} కాయిన్స్ జమ అయ్యాయి`,
          createdBy: 'system',
          createdAt: nowIso,
        };
        store.coin_transactions.unshift(tx);

        const notif: CoinNotification = {
          id: `cn_${crypto.randomUUID().slice(0, 10)}`,
          customerId: account.id,
          eventType: 'welcome_bonus',
          title: 'Welcome Coins Added!',
          message: `Congratulations! ${welcomeCoins} Welcome Coins Added to Your Wallet!`,
          messageTe: `అభినందనలు! మీ వాలెట్‌లో ${welcomeCoins} వెల్‌కమ్ కాయిన్స్ జమ అయ్యాయి!`,
          coinsDelta: welcomeCoins,
          read: false,
          createdAt: nowIso,
        };
        store.coin_notifications.unshift(notif);

        newlyAwardedPopups.push({
          eventType: 'welcome_bonus',
          title: notif.title,
          message: notif.message,
          messageTe: notif.messageTe,
          coinsDelta: welcomeCoins,
        });
      }

      // Referral credit ONLY for new registration, non-self-referral, referralEnabled
      let referralRejectedReason: string | undefined;
      if (rawRefCode && isNewAccount && !account.referredByCustomerId) {
        if (!settings.referralEnabled) {
          referralRejectedReason = 'Referral program is currently paused.';
        } else {
          const referrer = store.customer_accounts.find(
            (a) => a.referralCode.toUpperCase() === rawRefCode
          );
          if (!referrer) {
            referralRejectedReason = 'Referral code not found.';
          } else if (referrer.id === account.id || referrer.phone === account.phone) {
            referralRejectedReason = 'Self-referral is not allowed.';
          } else {
            account.referredByCustomerId = referrer.id;
            account.referredByCode = referrer.referralCode;
            account.updatedAt = nowIso;

            const regCoins = settings.referralRegCoins;
            if (regCoins > 0) {
              referrer.walletBalance += regCoins;
              referrer.totalEarned += regCoins;
              referrer.updatedAt = nowIso;

              const refTx: CoinTransaction = {
                id: `ctx_${crypto.randomUUID().slice(0, 10)}`,
                customerId: referrer.id,
                phone: referrer.phone,
                type: 'referral_registration',
                amount: regCoins,
                balanceAfter: referrer.walletBalance,
                description: `Referral Joined (${maskPhoneNumber(account.phone)}) — ${regCoins} Coins Added`,
                descriptionTe: `మీ మిత్రుడు జాయిన్ అయ్యారు (${maskPhoneNumber(account.phone)}) — ${regCoins} కాయిన్స్ జమ`,
                referenceId: account.id,
                createdBy: 'system',
                createdAt: nowIso,
              };
              store.coin_transactions.unshift(refTx);

              const refNotif: CoinNotification = {
                id: `cn_${crypto.randomUUID().slice(0, 10)}`,
                customerId: referrer.id,
                eventType: 'referral_registration',
                title: 'Referral Reward Credited!',
                message: `Your friend joined S Spot Courier! ${regCoins} Coins Added!`,
                messageTe: `మీ మిత్రుడు S Spot Courier లో చేరారు! ${regCoins} కాయిన్స్ జమ అయ్యాయి!`,
                coinsDelta: regCoins,
                read: false,
                createdAt: nowIso,
              };
              store.coin_notifications.unshift(refNotif);
              referrerPopupPayload = {referrerId: referrer.id, notification: refNotif};
            }

            const maskedPhone = maskPhoneNumber(account.phone);
            const existingInviteIdx = store.referrals.findIndex(
              (r) =>
                r.referrerCustomerId === referrer.id &&
                r.status === 'invited' &&
                ((r.referredPhone && r.referredPhone === account!.phone) ||
                  r.referredPhoneMasked === maskedPhone)
            );

            if (existingInviteIdx !== -1) {
              const prev = store.referrals[existingInviteIdx];
              store.referrals[existingInviteIdx] = {
                ...prev,
                referredCustomerId: account.id,
                referredPhone: account.phone,
                referredPhoneMasked: maskedPhone,
                referredName: account.name || prev.referredName || 'Friend',
                status: 'registered',
                registrationRewardCoins: regCoins,
                registrationRewardCredited: regCoins > 0,
                registeredAt: nowIso,
              };
            } else {
              const referralRecord: ReferralRecord = {
                id: `ref_${crypto.randomUUID().slice(0, 10)}`,
                referrerCustomerId: referrer.id,
                referrerPhone: referrer.phone,
                referredCustomerId: account.id,
                referredPhone: account.phone,
                referredPhoneMasked: maskedPhone,
                referredName: account.name || 'Friend',
                referralCode: referrer.referralCode,
                status: 'registered',
                registrationRewardCoins: regCoins,
                registrationRewardCredited: regCoins > 0,
                deliveryRewardCoins: settings.firstDeliveryCoins,
                deliveryRewardCredited: false,
                createdAt: nowIso,
                registeredAt: nowIso,
              };
              store.referrals.unshift(referralRecord);
            }
          }
        }
      } else if (rawRefCode && !isNewAccount && account.referralCode.toUpperCase() === rawRefCode) {
        referralRejectedReason = 'Self-referral is not allowed.';
      }

      deps.writeStore(store);
      return {
        account,
        summary: buildCustomerSummary(store, account),
        isNewAccount,
        newlyAwardedPopups,
        referrerPopupPayload,
        referralRejectedReason,
      };
    });

    const sessionToken = signCustomerToken(result.account);
    setSessionCookie(req, res, CUSTOMER_COOKIE_NAME, sessionToken, deps.tokenTtlMs);

    if (result.referrerPopupPayload) {
      const {referrerId, notification} = result.referrerPopupPayload;
      emitCustomerEvent(referrerId, 'coin_event', {
        type: 'referral_registration',
        notification,
      });
    }

    res.json({
      ok: true,
      isNewAccount: result.isNewAccount,
      sessionToken,
      newlyAwardedPopups: result.newlyAwardedPopups,
      referralRejectedReason: result.referralRejectedReason,
      ...result.summary,
    });
  };

  // Direct Name + Phone Customer Login (No SMS OTP required)
  app.post('/api/customer/direct-login', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phone = normalizePhone10(body.phone);
    const name = sanitizeText(body.name, 100);
    const referralCode = sanitizeText(body.referralCode, 24).toUpperCase();
    const isDevBypass =
      phone === deps.carePhone &&
      (body.isDeveloperBypass === true || body.isDeveloperBypass === undefined);

    if (phone.length !== 10) {
      res.status(400).json({detail: 'Enter a valid 10-digit mobile number.'});
      return;
    }
    if (!isDevBypass && !name) {
      res.status(400).json({detail: 'Please enter your name.'});
      return;
    }

    try {
      await completeCustomerLogin(req, res, {
        phone,
        name: name || (isDevBypass ? 'S Spot Developer' : 'S Spot Customer'),
        referralCode,
        isDevBypass,
      });
    } catch (err) {
      console.error('Direct customer login error:', err);
      res.status(500).json({detail: 'Could not complete customer sign-in.'});
    }
  });

  // Step 1: Send Customer Mobile OTP (retained for API compatibility)
  app.post('/api/customer/otp/send', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phone = normalizePhone10(body.phone);
    if (phone.length !== 10) {
      res.status(400).json({detail: 'Enter a valid 10-digit mobile number.'});
      return;
    }
    const store = deps.readStore();
    const existing = store.customer_accounts.find((c) => c.phone === phone);
    const otp = String(crypto.randomInt(100000, 1000000));
    const salt = crypto.randomBytes(16).toString('hex');
    const otpHash = crypto.createHmac('sha256', salt).update(otp).digest('hex');

    otpChallenges.set(phone, {
      phone,
      otpHash,
      salt,
      expiresAt: Date.now() + 5 * 60 * 1000,
      attempts: 0,
    });

    const hasRealSmsProvider = Boolean(process.env.SMS_PROVIDER_KEY);
    res.json({
      ok: true,
      phone,
      isExistingCustomer: Boolean(existing),
      expiresInSec: 300,
      ...(hasRealSmsProvider ? {} : {devOtpPreview: otp}),
    });
  });

  // Step 2: Verify Customer OTP (retained for API compatibility)
  app.post('/api/customer/otp/verify', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phone = normalizePhone10(body.phone);
    const name = sanitizeText(body.name, 100);
    const otp = sanitizeText(body.otp, 10);
    const referralCode = sanitizeText(body.referralCode, 24).toUpperCase();
    const isDevBypass = body.isDeveloperBypass === true && phone === deps.carePhone;

    if (phone.length !== 10) {
      res.status(400).json({detail: 'Enter a valid 10-digit mobile number.'});
      return;
    }

    if (!isDevBypass) {
      const challenge = otpChallenges.get(phone);
      if (!challenge || challenge.expiresAt < Date.now()) {
        otpChallenges.delete(phone);
        res.status(400).json({detail: 'OTP expired or not requested. Please request a new OTP.'});
        return;
      }
      if (challenge.attempts >= 5) {
        otpChallenges.delete(phone);
        res.status(429).json({detail: 'Too many invalid OTP attempts. Request a fresh OTP.'});
        return;
      }
      const candidateHash = crypto.createHmac('sha256', challenge.salt).update(otp).digest('hex');
      if (!safeEqualStrings(candidateHash, challenge.otpHash)) {
        challenge.attempts += 1;
        res.status(401).json({detail: 'Invalid OTP code. Please check and try again.'});
        return;
      }
      otpChallenges.delete(phone);
    }

    try {
      await completeCustomerLogin(req, res, {
        phone,
        name,
        referralCode,
        isDevBypass,
      });
    } catch (err) {
      console.error('OTP verify error:', err);
      res.status(500).json({detail: 'Could not verify OTP session.'});
    }
  });

  // Restore Active Customer Session
  app.get('/api/customer/session', (req: Request, res: Response) => {
    const claims = extractCustomerClaims(req);
    if (!claims) {
      res.status(401).json({detail: 'Not signed in'});
      return;
    }
    const store = deps.readStore();
    const account = store.customer_accounts.find((a) => a.id === claims.customerId);
    if (!account) {
      res.status(401).json({detail: 'Account not found'});
      return;
    }
    res.json({
      ok: true,
      ...buildCustomerSummary(store, account),
    });
  });

  // Customer Logout (clears cookie only — coins, referrals & history remain intact!)
  app.post('/api/customer/logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res, CUSTOMER_COOKIE_NAME);
    res.json({ok: true});
  });

  // Customer Wallet, Transactions, Referrals & Notifications Summary
  app.get('/api/coins/me', (req: Request, res: Response) => {
    const claims = extractCustomerClaims(req);
    if (!claims) {
      res.status(401).json({detail: 'Authentication required'});
      return;
    }
    const store = deps.readStore();
    const account = store.customer_accounts.find((a) => a.id === claims.customerId);
    if (!account) {
      res.status(404).json({detail: 'Customer wallet not found.'});
      return;
    }
    res.json(buildCustomerSummary(store, account));
  });

  // Real-time Server-Sent Events Stream for Wallet & Popup Notifications
  app.get('/api/coins/stream', (req: Request, res: Response) => {
    const claims = extractCustomerClaims(req);
    if (!claims) {
      res.status(401).json({detail: 'Authentication required'});
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    const customerId = claims.customerId;
    let clientSet = sseClients.get(customerId);
    if (!clientSet) {
      clientSet = new Set();
      sseClients.set(customerId, clientSet);
    }
    clientSet.add(res);
    res.write(`event: connected\ndata: ${JSON.stringify({ok: true})}\n\n`);

    const keepalive = setInterval(() => {
      try {
        res.write(': ping\n\n');
      } catch {
        // Ignore
      }
    }, 20000);

    req.on('close', () => {
      clearInterval(keepalive);
      const current = sseClients.get(customerId);
      if (current) {
        current.delete(res);
        if (current.size === 0) {
          sseClients.delete(customerId);
        }
      }
    });
  });

  // Record an optional Invitation Sent (Stage 1 on Referral Tracking Page)
  app.post('/api/customer/invites', async (req: Request, res: Response) => {
    if (!assertCsrfSafe(req, res)) return;
    const claims = extractCustomerClaims(req);
    if (!claims) {
      res.status(401).json({detail: 'Authentication required'});
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const friendName = sanitizeText(body.friendName, 80) || 'Invited Friend';
    const rawPhone = normalizePhone10(body.friendPhone);
    const masked = rawPhone ? maskPhoneNumber(rawPhone) : 'Pending Join';

    const referral = await deps.withStoreLock(() => {
      const store = deps.readStore();
      const referrer = store.customer_accounts.find((a) => a.id === claims.customerId);
      if (!referrer) return null;
      if (rawPhone && rawPhone === referrer.phone) {
        return {error: 'Self-referral is not allowed.'};
      }
      if (rawPhone) {
        const dup = store.referrals.find(
          (r) =>
            r.referrerCustomerId === referrer.id &&
            (r.referredPhone === rawPhone || r.referredPhoneMasked === masked)
        );
        if (dup) return {referral: dup};
      }
      const created: ReferralRecord = {
        id: `ref_${crypto.randomUUID().slice(0, 10)}`,
        referrerCustomerId: referrer.id,
        referrerPhone: referrer.phone,
        referredCustomerId: null,
        referredPhone: rawPhone || null,
        referredPhoneMasked: masked,
        referredName: friendName,
        referralCode: referrer.referralCode,
        status: 'invited',
        registrationRewardCoins: store.coin_settings.referralRegCoins,
        registrationRewardCredited: false,
        deliveryRewardCoins: store.coin_settings.firstDeliveryCoins,
        deliveryRewardCredited: false,
        createdAt: new Date().toISOString(),
      };
      store.referrals.unshift(created);
      deps.writeStore(store);
      return {referral: created};
    });

    if (!referral) {
      res.status(404).json({detail: 'Customer account not found.'});
      return;
    }
    if ('error' in referral) {
      res.status(400).json({detail: referral.error});
      return;
    }
    res.status(201).json(referral.referral);
  });

  // Mark Coin Notifications as Read
  app.post('/api/coins/notifications/read', async (req: Request, res: Response) => {
    if (!assertCsrfSafe(req, res)) return;
    const claims = extractCustomerClaims(req);
    if (!claims) {
      res.status(401).json({detail: 'Authentication required'});
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const notificationId = sanitizeText(body.notificationId, 64);

    await deps.withStoreLock(() => {
      const store = deps.readStore();
      for (const n of store.coin_notifications) {
        if (n.customerId !== claims.customerId) continue;
        if (!notificationId || n.id === notificationId) {
          n.read = true;
        }
      }
      deps.writeStore(store);
    });
    res.json({ok: true});
  });

  // Prepare Booking Order & Atomically Redeem Coins (called BEFORE Firestore booking commit)
  app.post('/api/coins/orders/prepare', async (req: Request, res: Response) => {
    if (!assertCsrfSafe(req, res)) return;
    const claims = extractCustomerClaims(req);
    if (!claims) {
      res.status(401).json({detail: 'Authentication required'});
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const bookingId = sanitizeText(body.bookingId, 128);
    const trackingId = sanitizeText(body.trackingId, 64);
    const orderType = body.orderType === 'service' ? 'service' : 'courier';
    const originalAmount = Number(body.originalAmount);
    const redeemCoinsRaw = Number(body.redeemCoins ?? 0);

    if (!bookingId || !/^[a-zA-Z0-9_-]{1,128}$/.test(bookingId)) {
      res.status(400).json({detail: 'Invalid booking identifier.'});
      return;
    }
    if (!Number.isFinite(originalAmount) || originalAmount <= 0 || originalAmount > 100000) {
      res.status(400).json({detail: 'Invalid order amount.'});
      return;
    }
    if (!Number.isFinite(redeemCoinsRaw) || redeemCoinsRaw < 0 || !Number.isInteger(redeemCoinsRaw)) {
      res.status(400).json({detail: 'Coins to redeem must be a non-negative integer.'});
      return;
    }

    const outcome = await deps.withStoreLock(() => {
      const store = deps.readStore();
      const settings = store.coin_settings;
      const account = store.customer_accounts.find((a) => a.id === claims.customerId);
      if (!account) {
        return {errorStatus: 404, detail: 'Customer wallet not found.'};
      }
      const existingOrder = store.coin_orders.find((o) => o.bookingId === bookingId);
      if (existingOrder) {
        return {
          ok: true,
          order: existingOrder,
          summary: buildCustomerSummary(store, account),
        };
      }

      if (redeemCoinsRaw > 0 && orderType !== 'courier') {
        return {errorStatus: 400, detail: 'Coins can only be redeemed on Courier Delivery bookings.'};
      }
      if (redeemCoinsRaw > 0) {
        if (redeemCoinsRaw % settings.conversionCoins !== 0) {
          return {
            errorStatus: 400,
            detail: `Coins must be redeemed in multiples of ${settings.conversionCoins} (${settings.conversionCoins} Coins = ₹${settings.conversionDiscountInr}).`,
          };
        }
        if (account.walletBalance < redeemCoinsRaw) {
          return {errorStatus: 400, detail: 'Insufficient Coins balance for redemption.'};
        }
      }

      const units = redeemCoinsRaw > 0 ? Math.floor(redeemCoinsRaw / settings.conversionCoins) : 0;
      const rawDiscount = units * settings.conversionDiscountInr;
      if (rawDiscount > originalAmount) {
        return {
          errorStatus: 400,
          detail: 'Coin discount exceeds eligible delivery charge.',
        };
      }

      const coinDiscountInr = rawDiscount;
      const finalAmount = Math.max(0, Math.round(originalAmount - coinDiscountInr));
      const nowIso = new Date().toISOString();

      let redemptionNotification: CoinNotification | null = null;
      if (redeemCoinsRaw > 0) {
        account.walletBalance -= redeemCoinsRaw;
        account.totalRedeemed += redeemCoinsRaw;
        account.updatedAt = nowIso;

        const tx: CoinTransaction = {
          id: `ctx_${crypto.randomUUID().slice(0, 10)}`,
          customerId: account.id,
          phone: account.phone,
          type: 'redemption',
          amount: -redeemCoinsRaw,
          balanceAfter: account.walletBalance,
          description: `Redeemed ${redeemCoinsRaw} Coins for ₹${coinDiscountInr} discount (${trackingId || bookingId})`,
          descriptionTe: `${trackingId || bookingId} ఆర్డర్‌పై ${redeemCoinsRaw} కాయిన్స్ = ₹${coinDiscountInr} తగ్గింపు`,
          referenceId: bookingId,
          createdBy: 'system',
          createdAt: nowIso,
        };
        store.coin_transactions.unshift(tx);

        redemptionNotification = {
          id: `cn_${crypto.randomUUID().slice(0, 10)}`,
          customerId: account.id,
          eventType: 'redemption',
          title: 'Coins Redeemed!',
          message: `You redeemed ${redeemCoinsRaw} Coins for ₹${coinDiscountInr} discount!`,
          messageTe: `మీరు ${redeemCoinsRaw} కాయిన్స్ వాడి ₹${coinDiscountInr} తగ్గింపు పొందారు!`,
          coinsDelta: -redeemCoinsRaw,
          read: false,
          createdAt: nowIso,
        };
        store.coin_notifications.unshift(redemptionNotification);
      }

      const orderRecord: CoinOrderRecord = {
        bookingId,
        trackingId: trackingId || undefined,
        customerId: account.id,
        phone: account.phone,
        orderType,
        originalAmount: Math.round(originalAmount),
        coinsRedeemed: redeemCoinsRaw,
        coinDiscountInr,
        finalAmount,
        status: 'pending',
        firstDeliveryRewardProcessed: false,
        redemptionRefunded: false,
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      store.coin_orders.unshift(orderRecord);
      deps.writeStore(store);

      return {
        ok: true,
        order: orderRecord,
        redemptionNotification,
        customerId: account.id,
        summary: buildCustomerSummary(store, account),
      };
    });

    if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
      res.status(outcome.errorStatus).json({detail: outcome.detail});
      return;
    }

    if (outcome.redemptionNotification && outcome.customerId) {
      emitCustomerEvent(outcome.customerId, 'coin_event', {
        type: 'redemption',
        notification: outcome.redemptionNotification,
      });
    }

    res.status(201).json(outcome);
  });

  // Rollback Coin Redemption if Firestore Batch Commit Fails
  app.post('/api/coins/orders/:bookingId/rollback-redemption', async (req: Request, res: Response) => {
    if (!assertCsrfSafe(req, res)) return;
    const claims = extractCustomerClaims(req);
    if (!claims) {
      res.status(401).json({detail: 'Authentication required'});
      return;
    }
    const bookingId = sanitizeText(req.params.bookingId, 128);
    if (!bookingId) {
      res.status(400).json({detail: 'Invalid bookingId'});
      return;
    }

    const result = await deps.withStoreLock(() => {
      const store = deps.readStore();
      const order = store.coin_orders.find(
        (o) => o.bookingId === bookingId && o.customerId === claims.customerId
      );
      if (!order || order.coinsRedeemed <= 0 || order.redemptionRefunded) {
        return {ok: true, refunded: 0};
      }
      const account = store.customer_accounts.find((a) => a.id === claims.customerId);
      if (!account) return {ok: true, refunded: 0};

      const nowIso = new Date().toISOString();
      const refundAmount = order.coinsRedeemed;
      account.walletBalance += refundAmount;
      account.totalRedeemed = Math.max(0, account.totalRedeemed - refundAmount);
      account.updatedAt = nowIso;
      order.redemptionRefunded = true;
      order.status = 'failed';
      order.updatedAt = nowIso;

      store.coin_transactions.unshift({
        id: `ctx_${crypto.randomUUID().slice(0, 10)}`,
        customerId: account.id,
        phone: account.phone,
        type: 'redemption_refund',
        amount: refundAmount,
        balanceAfter: account.walletBalance,
        description: `Refunded ${refundAmount} Coins (booking failed before confirmation)`,
        descriptionTe: `బుకింగ్ విఫలమైనందున ${refundAmount} కాయిన్స్ వాపసు చేయబడ్డాయి`,
        referenceId: bookingId,
        createdBy: 'system',
        createdAt: nowIso,
      });

      deps.writeStore(store);
      return {ok: true, refunded: refundAmount, summary: buildCustomerSummary(store, account)};
    });

    res.json(result);
  });

  // Order Lifecycle Settlement: Verified Delivery (40 Coins to Referrer) + Cancellation Refund
  app.post('/api/coins/orders/:bookingId/status', async (req: Request, res: Response) => {
    const bookingId = sanitizeText(req.params.bookingId, 128);
    const body = (req.body ?? {}) as Record<string, unknown>;
    const requestedStatus = sanitizeText(body.status, 32).toLowerCase();
    const customerPhoneInput = normalizePhone10(body.phone);
    const bodyOrderType = body.orderType === 'service' ? 'service' : 'courier';

    if (!bookingId || !requestedStatus) {
      res.status(400).json({detail: 'bookingId and status are required.'});
      return;
    }

    const adminClaims = deps.verifyAdminFromRequest(req);
    const customerClaims = extractCustomerClaims(req);
    const firestoreInfo = await fetchFirestoreBookingStatus(bookingId, fsProjectId, fsDatabaseId);

    // Authority check:
    // - If Firestore doc exists, MUST confirm matching status on Firestore server!
    // - If Firestore doc does not exist (e.g. API-only order or test order), require Admin auth
    //   for delivery completion, or Customer/Admin auth for cancellation.
    let authoritativeStatus = requestedStatus;
    let authoritativeOrderType: 'courier' | 'service' = bodyOrderType;
    let authoritativePhone = customerPhoneInput;

    if (firestoreInfo.exists) {
      if (firestoreInfo.status && firestoreInfo.status !== requestedStatus) {
        // Still allow equivalent terminal completed/delivered check only if Firestore itself is terminal
        const bothDelivered =
          (firestoreInfo.status === 'delivered' || firestoreInfo.status === 'completed') &&
          (requestedStatus === 'delivered' || requestedStatus === 'completed');
        if (!bothDelivered) {
          res.status(409).json({
            detail: `Firestore booking status mismatch (expected ${requestedStatus}, got ${firestoreInfo.status}).`,
          });
          return;
        }
      }
      authoritativeStatus = firestoreInfo.status || requestedStatus;
      if (firestoreInfo.orderType) authoritativeOrderType = firestoreInfo.orderType;
      if (firestoreInfo.phone) authoritativePhone = normalizePhone10(firestoreInfo.phone) || authoritativePhone;
    } else if (!adminClaims) {
      const isCustomerCancelling = requestedStatus === 'cancelled' && Boolean(customerClaims);
      if (!isCustomerCancelling) {
        res.status(403).json({
          detail: 'Booking could not be verified on Firestore and no staff authorization was provided.',
        });
        return;
      }
    }

    const settlement = await deps.withStoreLock(() => {
      const store = deps.readStore();
      const settings = store.coin_settings;
      const nowIso = new Date().toISOString();

      let order = store.coin_orders.find((o) => o.bookingId === bookingId);
      let customerAccount = order
        ? store.customer_accounts.find((a) => a.id === order!.customerId)
        : undefined;
      if (!customerAccount && authoritativePhone) {
        customerAccount = store.customer_accounts.find((a) => a.phone === authoritativePhone);
      }

      if (!order && customerAccount) {
        order = {
          bookingId,
          trackingId: sanitizeText(body.trackingId, 64) || undefined,
          customerId: customerAccount.id,
          phone: customerAccount.phone,
          orderType: authoritativeOrderType,
          originalAmount: Number(body.originalAmount) > 0 ? Math.round(Number(body.originalAmount)) : 30,
          coinsRedeemed: 0,
          coinDiscountInr: 0,
          finalAmount: Number(body.originalAmount) > 0 ? Math.round(Number(body.originalAmount)) : 30,
          status: authoritativeStatus,
          firstDeliveryRewardProcessed: false,
          redemptionRefunded: false,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        store.coin_orders.unshift(order);
      } else if (order) {
        order.status = authoritativeStatus;
        order.updatedAt = nowIso;
      }

      let refundedCoins = 0;
      let creditedReferrerCoins = 0;
      let referrerEvent: {referrerId: string; notification: CoinNotification} | null = null;
      let customerEvent: {customerId: string; notification: CoinNotification} | null = null;

      // Handle Cancellation Refund
      if (
        authoritativeStatus === 'cancelled' &&
        order &&
        order.coinsRedeemed > 0 &&
        !order.redemptionRefunded &&
        !order.firstDeliveryRewardProcessed &&
        customerAccount
      ) {
        refundedCoins = order.coinsRedeemed;
        customerAccount.walletBalance += refundedCoins;
        customerAccount.totalRedeemed = Math.max(0, customerAccount.totalRedeemed - refundedCoins);
        customerAccount.updatedAt = nowIso;
        order.redemptionRefunded = true;

        store.coin_transactions.unshift({
          id: `ctx_${crypto.randomUUID().slice(0, 10)}`,
          customerId: customerAccount.id,
          phone: customerAccount.phone,
          type: 'redemption_refund',
          amount: refundedCoins,
          balanceAfter: customerAccount.walletBalance,
          description: `Order cancelled — ${refundedCoins} Redeemed Coins refunded`,
          descriptionTe: `ఆర్డర్ రద్దు చేయబడింది — ${refundedCoins} కాయిన్స్ వాపసు చేయబడ్డాయి`,
          referenceId: bookingId,
          createdBy: 'system',
          createdAt: nowIso,
        });

        const refundNotif: CoinNotification = {
          id: `cn_${crypto.randomUUID().slice(0, 10)}`,
          customerId: customerAccount.id,
          eventType: 'redemption',
          title: 'Coins Refunded',
          message: `Order cancelled. ${refundedCoins} Coins returned to your wallet.`,
          messageTe: `ఆర్డర్ రద్దు కావడంతో ${refundedCoins} కాయిన్స్ మీ వాలెట్‌కు తిరిగి జమ అయ్యాయి.`,
          coinsDelta: refundedCoins,
          read: false,
          createdAt: nowIso,
        };
        store.coin_notifications.unshift(refundNotif);
        customerEvent = {customerId: customerAccount.id, notification: refundNotif};
      }

      // Handle Confirmed First Delivery Referral Reward (ONLY delivered/completed courier order)
      const isTerminalDelivered =
        authoritativeStatus === 'delivered' || authoritativeStatus === 'completed';

      if (
        isTerminalDelivered &&
        authoritativeOrderType === 'courier' &&
        customerAccount &&
        customerAccount.referredByCustomerId &&
        !customerAccount.firstDeliveryRewardCredited &&
        (!order || !order.firstDeliveryRewardProcessed) &&
        settings.referralEnabled
      ) {
        const referrer = store.customer_accounts.find(
          (a) => a.id === customerAccount!.referredByCustomerId
        );
        if (referrer && referrer.id !== customerAccount.id) {
          const deliveryCoins = settings.firstDeliveryCoins;
          customerAccount.firstDeliveryCompleted = true;
          customerAccount.firstDeliveryRewardCredited = true;
          customerAccount.updatedAt = nowIso;
          if (order) {
            order.firstDeliveryRewardProcessed = true;
          }

          if (deliveryCoins > 0) {
            referrer.walletBalance += deliveryCoins;
            referrer.totalEarned += deliveryCoins;
            referrer.updatedAt = nowIso;
            creditedReferrerCoins = deliveryCoins;

            store.coin_transactions.unshift({
              id: `ctx_${crypto.randomUUID().slice(0, 10)}`,
              customerId: referrer.id,
              phone: referrer.phone,
              type: 'referral_first_delivery',
              amount: deliveryCoins,
              balanceAfter: referrer.walletBalance,
              description: `Friend's 1st Delivery Completed (${maskPhoneNumber(
                customerAccount.phone
              )}) — ${deliveryCoins} Coins Added`,
              descriptionTe: `మీ మిత్రుడు మొదటి డెలివరీ పూర్తి చేశారు (${maskPhoneNumber(
                customerAccount.phone
              )}) — ${deliveryCoins} కాయిన్స్ జమ`,
              referenceId: bookingId,
              createdBy: 'system',
              createdAt: nowIso,
            });

            const deliveryNotif: CoinNotification = {
              id: `cn_${crypto.randomUUID().slice(0, 10)}`,
              customerId: referrer.id,
              eventType: 'referral_first_delivery',
              title: 'First Delivery Referral Reward!',
              message: `Congratulations! Your friend completed their first delivery. ${deliveryCoins} Referral Coins Added!`,
              messageTe: `అభినందనలు! మీ మిత్రుడు తన మొదటి డెలివరీని పూర్తి చేశారు. ${deliveryCoins} రెఫరల్ కాయిన్స్ జమ అయ్యాయి!`,
              coinsDelta: deliveryCoins,
              read: false,
              createdAt: nowIso,
            };
            store.coin_notifications.unshift(deliveryNotif);
            referrerEvent = {referrerId: referrer.id, notification: deliveryNotif};
          }

          const refRec = store.referrals.find(
            (r) =>
              r.referrerCustomerId === referrer.id &&
              (r.referredCustomerId === customerAccount!.id ||
                r.referredPhone === customerAccount!.phone)
          );
          if (refRec) {
            refRec.status = 'completed_first_delivery';
            refRec.deliveryRewardCoins = deliveryCoins;
            refRec.deliveryRewardCredited = deliveryCoins > 0;
            refRec.firstDeliveryAt = nowIso;
          }
        }
      }

      deps.writeStore(store);
      return {
        ok: true,
        status: authoritativeStatus,
        refundedCoins,
        creditedReferrerCoins,
        referrerEvent,
        customerEvent,
      };
    });

    if (settlement.referrerEvent) {
      emitCustomerEvent(settlement.referrerEvent.referrerId, 'coin_event', {
        type: 'referral_first_delivery',
        notification: settlement.referrerEvent.notification,
      });
    }
    if (settlement.customerEvent) {
      emitCustomerEvent(settlement.customerEvent.customerId, 'coin_event', {
        type: 'redemption',
        notification: settlement.customerEvent.notification,
      });
    }

    res.json({
      ok: true,
      status: settlement.status,
      refundedCoins: settlement.refundedCoins,
      creditedReferrerCoins: settlement.creditedReferrerCoins,
    });
  });

  // Care Admin Session Bridge (Phone + Password required, salted scrypt hash)
  const hashCareAdminPassword = (password: string, salt: string): string =>
    crypto.scryptSync(password, salt, 64).toString('hex');

  const getCareEnvPassword = (): string =>
    sanitizeText(process.env.CARE_ADMIN_PASSWORD || process.env.ADMIN_PASSWORD, 200);

  app.get('/api/admin/care-status', (_req: Request, res: Response) => {
    const envPass = getCareEnvPassword();
    if (envPass) {
      res.json({hasPassword: true});
      return;
    }
    const store = deps.readStore();
    res.json({hasPassword: Boolean(store.care_admin_auth?.passwordHash && store.care_admin_auth?.salt)});
  });

  app.post('/api/admin/care-setup', (req: Request, res: Response) => {
    if (getCareEnvPassword()) {
      res.status(403).json({detail: 'Admin password is already configured via environment.'});
      return;
    }
    const store = deps.readStore();
    if (store.care_admin_auth?.passwordHash) {
      res.status(403).json({detail: 'Admin password is already set. Please sign in.'});
      return;
    }
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phone = normalizePhone10(body.phone);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!phone || phone !== deps.carePhone) {
      res.status(401).json({detail: 'Only the authorized Admin phone number can set the password.'});
      return;
    }
    if (password.length < 6) {
      res.status(400).json({detail: 'Password must be at least 6 characters.'});
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const passwordHash = hashCareAdminPassword(password, salt);
    store.care_admin_auth = {
      phone,
      salt,
      passwordHash,
      updatedAt: new Date().toISOString(),
    };
    deps.writeStore(store);

    const adminToken = deps.signAdminToken(`care_${phone}@sspotcourier.in`);
    setSessionCookie(req, res, ADMIN_COOKIE_NAME, adminToken, deps.tokenTtlMs);
    res.status(201).json({ok: true, adminToken});
  });

  app.post('/api/admin/care-login', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const phone = normalizePhone10(body.phone);
    const password = typeof body.password === 'string' ? body.password : '';

    if (!phone || phone !== deps.carePhone) {
      res.status(401).json({detail: 'Invalid admin phone number or password.'});
      return;
    }
    if (!password) {
      res.status(400).json({detail: 'Phone number and password are required.'});
      return;
    }

    const envPass = getCareEnvPassword();
    if (envPass) {
      if (!safeEqualStrings(password, envPass)) {
        res.status(401).json({detail: 'Invalid admin phone number or password.'});
        return;
      }
      const adminToken = deps.signAdminToken(`care_${phone}@sspotcourier.in`);
      setSessionCookie(req, res, ADMIN_COOKIE_NAME, adminToken, deps.tokenTtlMs);
      res.json({ok: true, adminToken});
      return;
    }

    const store = deps.readStore();
    if (!store.care_admin_auth?.passwordHash || !store.care_admin_auth?.salt) {
      res.status(409).json({detail: 'Admin password is not set yet. Please create one first.'});
      return;
    }

    const candidateHash = hashCareAdminPassword(password, store.care_admin_auth.salt);
    if (!safeEqualStrings(candidateHash, store.care_admin_auth.passwordHash)) {
      res.status(401).json({detail: 'Invalid admin phone number or password.'});
      return;
    }

    const adminToken = deps.signAdminToken(`care_${phone}@sspotcourier.in`);
    setSessionCookie(req, res, ADMIN_COOKIE_NAME, adminToken, deps.tokenTtlMs);
    res.json({ok: true, adminToken});
  });

  app.post('/api/admin/care-logout', (req: Request, res: Response) => {
    clearSessionCookie(req, res, ADMIN_COOKIE_NAME);
    res.json({ok: true});
  });

  // Protected Admin: Coins & Referrals Overview
  app.get('/api/admin/coins/overview', deps.requireAdminMiddleware, (req: Request, res: Response) => {
    const phoneQuery = sanitizeText(req.query.phone, 24).replace(/\D/g, '');
    const store = deps.readStore();

    const accounts = phoneQuery
      ? store.customer_accounts.filter(
          (a) => a.phone.includes(phoneQuery) || a.name.toLowerCase().includes(phoneQuery.toLowerCase())
        )
      : store.customer_accounts;

    const totalCoinsIssued = store.customer_accounts.reduce((s, a) => s + a.totalEarned, 0);
    const totalCoinsRedeemed = store.customer_accounts.reduce((s, a) => s + a.totalRedeemed, 0);
    const totalActiveBalance = store.customer_accounts.reduce((s, a) => s + a.walletBalance, 0);

    const accountNameById = new Map(store.customer_accounts.map((a) => [a.id, a]));
    const referrals = store.referrals.map((r) => {
      const refAcc = accountNameById.get(r.referrerCustomerId);
      return {
        ...r,
        referrerName: refAcc?.name || 'Customer',
      };
    });

    res.json({
      settings: store.coin_settings,
      totals: {
        totalCustomers: store.customer_accounts.length,
        totalCoinsIssued,
        totalCoinsRedeemed,
        totalActiveBalance,
        pendingReferrals: referrals.filter((r) => !r.deliveryRewardCredited).length,
        completedReferrals: referrals.filter((r) => r.deliveryRewardCredited).length,
      },
      customers: accounts,
      referrals: referrals.slice(0, 150),
      recentTransactions: store.coin_transactions.slice(0, 120),
    });
  });

  // Protected Admin: Manually Add or Deduct Customer Coins
  app.post(
    '/api/admin/coins/adjust',
    deps.requireAdminMiddleware,
    async (req: Request, res: Response) => {
      if (!assertCsrfSafe(req, res)) return;
      const body = (req.body ?? {}) as Record<string, unknown>;
      const customerId = sanitizeText(body.customerId, 64);
      const phone = normalizePhone10(body.phone);
      const action = body.action === 'deduct' ? 'deduct' : 'add';
      const amount = Number(body.amount);
      const reason = sanitizeText(body.reason, 200);
      const adminEmail =
        (req as Request & {adminEmail?: string}).adminEmail || 'care@sspotcourier.in';

      if (!customerId && phone.length !== 10) {
        res.status(400).json({detail: 'Customer ID or 10-digit mobile number is required.'});
        return;
      }
      if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0 || amount > 100000) {
        res.status(400).json({detail: 'Amount must be a positive whole number.'});
        return;
      }
      if (!reason || reason.length < 2) {
        res.status(400).json({detail: 'Please provide a reason for this coin adjustment.'});
        return;
      }

      const outcome = await deps.withStoreLock(() => {
        const store = deps.readStore();
        const account = customerId
          ? store.customer_accounts.find((a) => a.id === customerId)
          : store.customer_accounts.find((a) => a.phone === phone);

        if (!account) {
          return {errorStatus: 404, detail: 'Customer account not found.'};
        }
        if (action === 'deduct' && account.walletBalance < amount) {
          return {
            errorStatus: 400,
            detail: `Cannot deduct ${amount} Coins. Customer balance is only ${account.walletBalance} Coins.`,
          };
        }

        const nowIso = new Date().toISOString();
        const signedDelta = action === 'add' ? amount : -amount;
        account.walletBalance += signedDelta;
        if (action === 'add') {
          account.totalEarned += amount;
        } else {
          account.totalRedeemed += amount;
        }
        account.updatedAt = nowIso;

        store.coin_transactions.unshift({
          id: `ctx_${crypto.randomUUID().slice(0, 10)}`,
          customerId: account.id,
          phone: account.phone,
          type: action === 'add' ? 'admin_credit' : 'admin_debit',
          amount: signedDelta,
          balanceAfter: account.walletBalance,
          description: `Care Admin ${action === 'add' ? 'Credit' : 'Deduction'}: ${reason}`,
          descriptionTe: `కేర్ అడ్మిన్ ${action === 'add' ? 'క్రెడిట్' : 'కట్'}: ${reason}`,
          createdBy: adminEmail,
          createdAt: nowIso,
        });

        const notif: CoinNotification = {
          id: `cn_${crypto.randomUUID().slice(0, 10)}`,
          customerId: account.id,
          eventType: 'admin_adjustment',
          title: action === 'add' ? 'Bonus Coins Added!' : 'Coins Updated',
          message:
            action === 'add'
              ? `${amount} Coins added by S Spot Customer Care (${reason}).`
              : `${amount} Coins deducted by S Spot Customer Care (${reason}).`,
          messageTe:
            action === 'add'
              ? `కస్టమర్ కేర్ ద్వారా ${amount} కాయిన్స్ జమ అయ్యాయి (${reason}).`
              : `కస్టమర్ కేర్ ద్వారా ${amount} కాయిన్స్ తగ్గించబడ్డాయి (${reason}).`,
          coinsDelta: signedDelta,
          read: false,
          createdAt: nowIso,
        };
        store.coin_notifications.unshift(notif);
        deps.writeStore(store);

        return {ok: true, customer: account, notification: notif};
      });

      if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
        res.status(outcome.errorStatus).json({detail: outcome.detail});
        return;
      }

      emitCustomerEvent(outcome.customer.id, 'coin_event', {
        type: 'admin_adjustment',
        notification: outcome.notification,
      });

      res.json(outcome);
    }
  );

  // Protected Admin: Update Coins & Referral Configuration
  app.patch(
    '/api/admin/coins/settings',
    deps.requireAdminMiddleware,
    async (req: Request, res: Response) => {
      if (!assertCsrfSafe(req, res)) return;
      const body = (req.body ?? {}) as Record<string, unknown>;

      const outcome = await deps.withStoreLock(() => {
        const store = deps.readStore();
        const next: CoinSettings = {...store.coin_settings};

        const checkInt = (val: unknown, min = 0, max = 50000): number | null => {
          if (val === undefined) return null;
          const n = Number(val);
          if (!Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max) {
            throw new Error('INVALID_SETTING_VALUE');
          }
          return n;
        };

        try {
          const wb = checkInt(body.welcomeBonusCoins, 0);
          if (wb !== null) next.welcomeBonusCoins = wb;
          const rr = checkInt(body.referralRegCoins, 0);
          if (rr !== null) next.referralRegCoins = rr;
          const fd = checkInt(body.firstDeliveryCoins, 0);
          if (fd !== null) next.firstDeliveryCoins = fd;
          const cc = checkInt(body.conversionCoins, 1);
          if (cc !== null) next.conversionCoins = cc;
          const cd = checkInt(body.conversionDiscountInr, 1);
          if (cd !== null) next.conversionDiscountInr = cd;
          if (typeof body.referralEnabled === 'boolean') {
            next.referralEnabled = body.referralEnabled;
          }
        } catch {
          return {errorStatus: 400, detail: 'All coin values must be valid whole numbers.'};
        }

        next.updatedAt = new Date().toISOString();
        store.coin_settings = next;
        deps.writeStore(store);
        return {ok: true, settings: next};
      });

      if ('errorStatus' in outcome && typeof outcome.errorStatus === 'number') {
        res.status(outcome.errorStatus).json({detail: outcome.detail});
        return;
      }
      res.json(outcome);
    }
  );
}
