export interface LiveLocationResult {
  lat: number;
  lng: number;
  accuracy: number;
  address: string;
  source: 'gps' | 'cached' | 'fallback';
}

interface CachedLiveLocation extends LiveLocationResult {
  ts?: number;
}

const CACHE_KEY = 'sspart_last_gps_v1';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours
const MAX_ACCEPTABLE_ACCURACY_M = 150;

const HYDERABAD_FALLBACK: LiveLocationResult = {
  lat: 17.3457,
  lng: 78.5522, // LB Nagar, Hyderabad
  accuracy: 0,
  address: 'LB Nagar, Hyderabad, Telangana',
  source: 'fallback',
};

export async function reverseGeocodeOSM(lat: number, lng: number): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 3500);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      {
        signal: controller.signal,
        headers: {'Accept-Language': 'te,en'},
      }
    );
    if (!res.ok) return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    const data = (await res.json()) as {display_name?: string};
    return data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } finally {
    window.clearTimeout(timer);
  }
}

export function getCustomerLiveLocation(
  onUpdate: (loc: LiveLocationResult) => void,
  onError?: (reason: string) => void
): () => void {
  let cancelled = false;

  // 1. Show cached location immediately so UI never blocks (fast first paint)
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (raw) {
      const cached = JSON.parse(raw) as CachedLiveLocation;
      const isFresh =
        typeof cached.ts === 'number' &&
        Number.isFinite(cached.ts) &&
        Date.now() - cached.ts < CACHE_TTL_MS;
      const hasValidCoords =
        typeof cached.lat === 'number' &&
        Number.isFinite(cached.lat) &&
        typeof cached.lng === 'number' &&
        Number.isFinite(cached.lng);
      if (isFresh && hasValidCoords) {
        onUpdate({...cached, source: 'cached'});
      }
    }
  } catch {
    // ignore storage errors
  }

  if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
    onUpdate(HYDERABAD_FALLBACK);
    onError?.('ఈ డివైజ్‌లో GPS అందుబాటులో లేదు.');
    return () => {
      cancelled = true;
    };
  }

  const watchId = navigator.geolocation.watchPosition(
    async (pos) => {
      if (cancelled) return;
      const {latitude, longitude, accuracy} = pos.coords;
      // Filter out inaccurate jumps (> 150m)
      if (!Number.isFinite(accuracy) || accuracy > MAX_ACCEPTABLE_ACCURACY_M) return;

      const address = await reverseGeocodeOSM(latitude, longitude);
      if (cancelled) return;

      const result: LiveLocationResult = {
        lat: latitude,
        lng: longitude,
        accuracy,
        address,
        source: 'gps',
      };
      try {
        window.localStorage.setItem(CACHE_KEY, JSON.stringify({...result, ts: Date.now()}));
      } catch {
        // ignore storage errors
      }
      onUpdate(result);
    },
    (err) => {
      if (cancelled) return;
      if (err.code === err.PERMISSION_DENIED) {
        onError?.('లొకేషన్ పర్మిషన్ ఆఫ్‌లో ఉంది. Chrome Settings లో Location Allow చేయండి.');
      } else {
        onError?.('GPS సిగ్నల్ బలహీనంగా ఉంది. బయట లేదా ఓపెన్ ఏరియాలో ప్రయత్నించండి.');
      }
    },
    {
      enableHighAccuracy: true,
      timeout: 12000,
      maximumAge: 5000,
    }
  );

  return () => {
    cancelled = true;
    navigator.geolocation.clearWatch(watchId);
  };
}
