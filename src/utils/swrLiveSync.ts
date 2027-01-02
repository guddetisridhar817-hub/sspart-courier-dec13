export interface SwrSyncMessage<T = unknown> {
  type: 'UPDATE' | 'CLEAR' | 'CLEAR_PREFIX';
  key: string;
  data?: T;
  t: number;
}

export interface SwrFreshMeta {
  fromCache: boolean;
}

const memoryStore = new Map<string, unknown>();
const channel =
  typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel('mitrospot_live_sync')
    : null;
const LS_PREFIX = 'mitro_swr_v2_';

function stripLargeDataUrls(value: unknown): unknown {
  if (typeof value === 'string') {
    if (value.startsWith('data:') && value.length > 2048) {
      return '';
    }
    return value;
  }
  if (Array.isArray(value)) {
    return value.map(stripLargeDataUrls);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = stripLargeDataUrls(v);
    }
    return out;
  }
  return value;
}

export function getCachedData<T = unknown>(key: string): T | null {
  if (memoryStore.has(key)) {
    return memoryStore.get(key) as T;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LS_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {t?: number; data?: T} | null;
    if (!parsed || typeof parsed !== 'object' || !('data' in parsed)) {
      return null;
    }
    memoryStore.set(key, parsed.data);
    return (parsed.data ?? null) as T | null;
  } catch {
    return null;
  }
}

export function setCachedData<T = unknown>(
  key: string,
  data: T,
  broadcast = true,
  timestamp: number = Date.now()
): void {
  memoryStore.set(key, data);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        LS_PREFIX + key,
        JSON.stringify({t: timestamp, data})
      );
    } catch {
      try {
        window.localStorage.setItem(
          LS_PREFIX + key,
          JSON.stringify({t: timestamp, data: stripLargeDataUrls(data)})
        );
      } catch {
        // Ignore storage errors if browser storage is full or disabled
      }
    }
  }
  if (broadcast && channel) {
    try {
      channel.postMessage({
        type: 'UPDATE',
        key,
        data,
        t: timestamp,
      } satisfies SwrSyncMessage<T>);
    } catch {
      // Ignore postMessage failures for non-cloneable payloads
    }
  }
}

export function clearCachedData(key: string, broadcast = true): void {
  memoryStore.delete(key);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LS_PREFIX + key);
    } catch {
      // Ignore storage errors
    }
  }
  if (broadcast && channel) {
    try {
      channel.postMessage({
        type: 'CLEAR',
        key,
        t: Date.now(),
      } satisfies SwrSyncMessage);
    } catch {
      // Ignore postMessage failures
    }
  }
}

export function clearCachedPrefix(prefix: string, broadcast = true): void {
  for (const k of Array.from(memoryStore.keys())) {
    if (k.startsWith(prefix)) memoryStore.delete(k);
  }
  if (typeof window !== 'undefined') {
    try {
      const fullPrefix = LS_PREFIX + prefix;
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(fullPrefix)) toRemove.push(k);
      }
      toRemove.forEach((k) => window.localStorage.removeItem(k));
    } catch {
      // Ignore storage errors
    }
  }
  if (broadcast && channel) {
    try {
      channel.postMessage({
        type: 'CLEAR_PREFIX',
        key: prefix,
        t: Date.now(),
      } satisfies SwrSyncMessage);
    } catch {
      // Ignore postMessage failures
    }
  }
}

export function onAppDataSync(
  callback: (payload: SwrSyncMessage) => void
): () => void {
  if (!channel) return () => {};
  const handler = (event: MessageEvent<SwrSyncMessage>) => {
    const msg = event?.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'UPDATE') {
      memoryStore.set(msg.key, msg.data);
      callback(msg);
    } else if (msg.type === 'CLEAR') {
      memoryStore.delete(msg.key);
      callback(msg);
    } else if (msg.type === 'CLEAR_PREFIX') {
      for (const k of Array.from(memoryStore.keys())) {
        if (k.startsWith(msg.key)) memoryStore.delete(k);
      }
      callback(msg);
    }
  };
  channel.addEventListener('message', handler);
  return () => channel.removeEventListener('message', handler);
}

// ఏ పేజీలోనైనా Cache-First + Background Refresh
export async function swrFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  onFresh?: (data: T, meta: SwrFreshMeta) => void
): Promise<T> {
  const cached = getCachedData<T>(key);
  if (cached !== null && cached !== undefined) {
    onFresh?.(cached, {fromCache: true});
  }
  const fresh = await fetcher();
  setCachedData(key, fresh, false);
  onFresh?.(fresh, {fromCache: false});
  return fresh;
}
