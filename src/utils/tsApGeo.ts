import {haversineKm, tryResolveLocalityCoord} from '../constants';
import type {Coord} from '../types';

export const TS_AP_BOUNDS = {
  minLat: 12.4,
  maxLat: 20.3,
  minLng: 76.4,
  maxLng: 85.0,
} as const;

export interface TsApCityEntry {
  name: string;
  state: 'TS' | 'AP';
  lat: number;
  lng: number;
  aliases?: string[];
}

export const TS_AP_CITIES: readonly TsApCityEntry[] = [
  // Telangana (TS)
  {name: 'Hyderabad', state: 'TS', lat: 17.385, lng: 78.4867, aliases: ['hyd', 'హైదరాబాద్']},
  {name: 'Secunderabad', state: 'TS', lat: 17.4399, lng: 78.4983, aliases: ['సికింద్రాబాద్']},
  {name: 'Warangal', state: 'TS', lat: 17.9689, lng: 79.5941, aliases: ['వరంగల్']},
  {name: 'Hanamkonda', state: 'TS', lat: 18.0072, lng: 79.5584, aliases: ['hanumakonda', 'హన్మకొండ']},
  {name: 'Kazipet', state: 'TS', lat: 17.9776, lng: 79.5122, aliases: ['కాజీపేట']},
  {name: 'Karimnagar', state: 'TS', lat: 18.4386, lng: 79.1288, aliases: ['కరీంనగర్']},
  {name: 'Nizamabad', state: 'TS', lat: 18.6725, lng: 78.0941, aliases: ['నిజామాబాద్']},
  {name: 'Khammam', state: 'TS', lat: 17.2473, lng: 80.1514, aliases: ['ఖమ్మం']},
  {name: 'Nalgonda', state: 'TS', lat: 17.0575, lng: 79.2684, aliases: ['నల్గొండ']},
  {name: 'Mahbubnagar', state: 'TS', lat: 16.7488, lng: 77.9896, aliases: ['mahabubnagar', 'మహబూబ్‌నగర్']},
  {name: 'Suryapet', state: 'TS', lat: 17.1353, lng: 79.6334, aliases: ['సూర్యాపేట']},
  {name: 'Siddipet', state: 'TS', lat: 18.1018, lng: 78.852, aliases: ['సిద్దిపేట']},
  {name: 'Adilabad', state: 'TS', lat: 19.6641, lng: 78.532, aliases: ['ఆదిలాబాద్']},
  {name: 'Mancherial', state: 'TS', lat: 18.8756, lng: 79.4449, aliases: ['మంచిర్యాల']},
  {name: 'Ramagundam', state: 'TS', lat: 18.7557, lng: 79.474, aliases: ['రామగుండం']},
  {name: 'Jagtial', state: 'TS', lat: 18.7908, lng: 78.912, aliases: ['జగిత్యాల']},
  {name: 'Kamareddy', state: 'TS', lat: 18.3204, lng: 78.342, aliases: ['కామారెడ్డి']},
  {name: 'Kothagudem', state: 'TS', lat: 17.551, lng: 80.6197, aliases: ['కొత్తగూడెం']},
  {name: 'Bhadrachalam', state: 'TS', lat: 17.6688, lng: 80.8936, aliases: ['భద్రాచలం']},
  {name: 'Miryalaguda', state: 'TS', lat: 16.8756, lng: 79.566, aliases: ['మిర్యాలగూడ']},
  {name: 'Sangareddy', state: 'TS', lat: 17.614, lng: 78.0816, aliases: ['సంగారెడ్డి']},
  {name: 'Patancheru', state: 'TS', lat: 17.5326, lng: 78.2648, aliases: ['పటాన్‌చెరు']},
  {name: 'Shamshabad', state: 'TS', lat: 17.2403, lng: 78.4294, aliases: ['శంషాబాద్']},
  {name: 'Vikarabad', state: 'TS', lat: 17.3364, lng: 77.9048, aliases: ['వికారాబాద్']},
  {name: 'Medak', state: 'TS', lat: 18.0468, lng: 78.2608, aliases: ['మెదక్']},
  {name: 'Bhongir', state: 'TS', lat: 17.5105, lng: 78.8889, aliases: ['bhuvanagiri', 'భువనగిరి']},
  {name: 'Jangaon', state: 'TS', lat: 17.7243, lng: 79.1525, aliases: ['జనగాం']},
  {name: 'Wanaparthy', state: 'TS', lat: 16.361, lng: 78.062, aliases: ['వనపర్తి']},
  {name: 'Gadwal', state: 'TS', lat: 16.2339, lng: 77.8012, aliases: ['గద్వాల']},
  {name: 'Nagarkurnool', state: 'TS', lat: 16.4828, lng: 78.3237, aliases: ['నాగర్‌కర్నూల్']},
  {name: 'Nirmal', state: 'TS', lat: 19.0964, lng: 78.343, aliases: ['నిర్మల్']},
  {name: 'Kodad', state: 'TS', lat: 16.9964, lng: 79.9616, aliases: ['కోదాడ']},
  {name: 'Zaheerabad', state: 'TS', lat: 17.6815, lng: 77.6074, aliases: ['జహీరాబాద్']},
  {name: 'Bodhan', state: 'TS', lat: 18.6612, lng: 77.892, aliases: ['బోధన్']},
  {name: 'Tandur', state: 'TS', lat: 17.2512, lng: 77.5806, aliases: ['తాండూరు']},
  {name: 'Sircilla', state: 'TS', lat: 18.3892, lng: 78.809, aliases: ['సిరిసిల్ల']},
  {name: 'Mahabubabad', state: 'TS', lat: 17.5979, lng: 80.002, aliases: ['మహబూబాబాద్']},

  // Andhra Pradesh (AP)
  {name: 'Vijayawada', state: 'AP', lat: 16.5062, lng: 80.648, aliases: ['vja', 'bezawada', 'విజయవాడ']},
  {name: 'Visakhapatnam', state: 'AP', lat: 17.6868, lng: 83.2185, aliases: ['vizag', 'వైజాగ్', 'విశాఖపట్నం']},
  {name: 'Guntur', state: 'AP', lat: 16.3067, lng: 80.4365, aliases: ['గుంటూరు']},
  {name: 'Amaravati', state: 'AP', lat: 16.5131, lng: 80.5165, aliases: ['అమరావతి']},
  {name: 'Tirupati', state: 'AP', lat: 13.6288, lng: 79.4192, aliases: ['తిరుపతి']},
  {name: 'Kurnool', state: 'AP', lat: 15.8281, lng: 78.0373, aliases: ['కర్నూలు']},
  {name: 'Nellore', state: 'AP', lat: 14.4426, lng: 79.9865, aliases: ['నెల్లూరు']},
  {name: 'Rajahmundry', state: 'AP', lat: 17.0005, lng: 81.804, aliases: ['rajamahendravaram', 'రాజమండ్రి']},
  {name: 'Kakinada', state: 'AP', lat: 16.9891, lng: 82.2475, aliases: ['కాకినాడ']},
  {name: 'Anantapur', state: 'AP', lat: 14.6819, lng: 77.6006, aliases: ['ananthapur', 'అనంతపురం']},
  {name: 'Kadapa', state: 'AP', lat: 14.4674, lng: 78.8241, aliases: ['cuddapah', 'కడప']},
  {name: 'Ongole', state: 'AP', lat: 15.5057, lng: 80.0499, aliases: ['ఒంగోలు']},
  {name: 'Eluru', state: 'AP', lat: 16.7107, lng: 81.0952, aliases: ['ఏలూరు']},
  {name: 'Srikakulam', state: 'AP', lat: 18.2949, lng: 83.8938, aliases: ['శ్రీకాకుళం']},
  {name: 'Vizianagaram', state: 'AP', lat: 18.1067, lng: 83.3956, aliases: ['విజయనగరం']},
  {name: 'Bhimavaram', state: 'AP', lat: 16.5449, lng: 81.5212, aliases: ['భీమవరం']},
  {name: 'Tenali', state: 'AP', lat: 16.2428, lng: 80.64, aliases: ['తెనాలి']},
  {name: 'Proddatur', state: 'AP', lat: 14.7502, lng: 78.5481, aliases: ['ప్రొద్దుటూరు']},
  {name: 'Chittoor', state: 'AP', lat: 13.2172, lng: 79.1003, aliases: ['చిత్తూరు']},
  {name: 'Nandyal', state: 'AP', lat: 15.4777, lng: 78.4836, aliases: ['నంద్యాల']},
  {name: 'Machilipatnam', state: 'AP', lat: 16.1875, lng: 81.1389, aliases: ['మచిలీపట్నం']},
  {name: 'Hindupur', state: 'AP', lat: 13.829, lng: 77.4914, aliases: ['హిందూపురం']},
  {name: 'Adoni', state: 'AP', lat: 15.6279, lng: 77.275, aliases: ['ఆదోని']},
  {name: 'Amalapuram', state: 'AP', lat: 16.5787, lng: 82.0061, aliases: ['అమలాపురం']},
  {name: 'Tadepalligudem', state: 'AP', lat: 16.8142, lng: 81.5271, aliases: ['తాడేపల్లిగూడెం']},
  {name: 'Gudivada', state: 'AP', lat: 16.441, lng: 80.9926, aliases: ['గుడివాడ']},
  {name: 'Narasaraopet', state: 'AP', lat: 16.2349, lng: 80.049, aliases: ['నరసరావుపేట']},
  {name: 'Madanapalle', state: 'AP', lat: 13.5503, lng: 78.5029, aliases: ['మదనపల్లె']},
  {name: 'Kavali', state: 'AP', lat: 14.9132, lng: 79.993, aliases: ['కావలి']},
  {name: 'Srikalahasti', state: 'AP', lat: 13.7498, lng: 79.6984, aliases: ['శ్రీకాళహస్తి']},
  {name: 'Anakapalle', state: 'AP', lat: 17.6913, lng: 83.0039, aliases: ['అనకాపల్లి']},
  {name: 'Dharmavaram', state: 'AP', lat: 14.4142, lng: 77.721, aliases: ['ధర్మవరం']},
  {name: 'Markapur', state: 'AP', lat: 15.7364, lng: 79.2683, aliases: ['మార్కాపురం']},
  {name: 'Tuni', state: 'AP', lat: 17.3569, lng: 82.5484, aliases: ['తుని']},
];

export const TS_AP_CITY_SUGGESTIONS: string[] = TS_AP_CITIES.map((c) => `${c.name}, ${c.state}`);

export function isWithinTsApBounds(coord: Coord): boolean {
  return (
    Number.isFinite(coord.lat) &&
    Number.isFinite(coord.lng) &&
    coord.lat >= TS_AP_BOUNDS.minLat &&
    coord.lat <= TS_AP_BOUNDS.maxLat &&
    coord.lng >= TS_AP_BOUNDS.minLng &&
    coord.lng <= TS_AP_BOUNDS.maxLng
  );
}

export function formatCoordLabel(lat: number, lng: number): string {
  return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
}

export function tryResolveTsApCoordSync(input?: string): Coord | null {
  if (!input) return null;
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Support explicit lat, lng coordinates anywhere in TS/AP (or valid decimal coords)
  const coordMatch = trimmed.match(/(-?\d{1,2}\.\d{3,8})\s*,\s*(-?\d{1,3}\.\d{3,8})/);
  if (coordMatch) {
    const lat = Number(coordMatch[1]);
    const lng = Number(coordMatch[2]);
    if (Number.isFinite(lat) && Number.isFinite(lng) && lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180) {
      return {lat, lng};
    }
  }

  // First check curated TS & AP cities & aliases (so e.g. "Vijayawada" resolves directly)
  const lower = trimmed.toLowerCase();
  let bestMatch: {len: number; coord: Coord} | null = null;
  for (const city of TS_AP_CITIES) {
    const candidates = [city.name.toLowerCase(), ...(city.aliases?.map((a) => a.toLowerCase()) ?? [])];
    for (const cand of candidates) {
      if (lower === cand) {
        return {lat: city.lat, lng: city.lng};
      }
      if (lower.includes(cand) && (!bestMatch || cand.length > bestMatch.len)) {
        bestMatch = {len: cand.length, coord: {lat: city.lat, lng: city.lng}};
      }
    }
  }

  // Check existing Hyderabad locality coordinates (more granular inside Hyderabad)
  const hydCoord = tryResolveLocalityCoord(trimmed);
  if (hydCoord) {
    return hydCoord;
  }

  return bestMatch?.coord ?? null;
}

export async function resolveTsApCoord(
  input: string
): Promise<{coord: Coord; source: 'city' | 'nominatim'} | null> {
  const trimmed = input.trim();
  if (trimmed.length < 3) return null;

  const syncCoord = tryResolveTsApCoordSync(trimmed);
  if (syncCoord) {
    return {coord: syncCoord, source: 'city'};
  }

  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const params = new URLSearchParams({
      format: 'jsonv2',
      limit: '3',
      countrycodes: 'in',
      viewbox: `${TS_AP_BOUNDS.minLng},${TS_AP_BOUNDS.maxLat},${TS_AP_BOUNDS.maxLng},${TS_AP_BOUNDS.minLat}`,
      q: `${trimmed}, India`,
    });
    const res = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      signal: controller.signal,
      headers: {Accept: 'application/json'},
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{lat?: string; lon?: string}>;
    if (!Array.isArray(rows) || rows.length === 0) return null;

    const parsed = rows
      .map((r) => ({lat: Number(r.lat), lng: Number(r.lon)}))
      .filter((c) => Number.isFinite(c.lat) && Number.isFinite(c.lng));
    if (parsed.length === 0) return null;

    const inTsAp = parsed.find((c) => isWithinTsApBounds(c));
    return {coord: inTsAp ?? parsed[0], source: 'nominatim'};
  } catch {
    return null;
  }
}

export async function reverseGeocodeLiveGps(lat: number, lng: number): Promise<string> {
  const coordFallback = `Live GPS (${formatCoordLabel(lat, lng)})`;
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      String(lat)
    )}&lon=${encodeURIComponent(String(lng))}&zoom=16&addressdetails=1`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {Accept: 'application/json'},
    });
    window.clearTimeout(timer);
    if (!res.ok) return coordFallback;
    const json = (await res.json()) as {
      display_name?: string;
      address?: Record<string, string | undefined>;
    };
    const addr = json.address;
    if (addr) {
      const parts = [
        addr.neighbourhood || addr.suburb || addr.road || addr.residential,
        addr.city || addr.town || addr.village || addr.county || addr.state_district,
        addr.state,
      ].filter((p): p is string => Boolean(p && p.trim()));
      const uniqueParts = Array.from(new Set(parts));
      if (uniqueParts.length > 0) {
        return uniqueParts.slice(0, 3).join(', ');
      }
    }
    if (json.display_name) {
      return json.display_name.split(',').slice(0, 3).join(',').trim();
    }
  } catch {
    // Graceful fallback to coordinates when network/Nominatim is unavailable
  }
  return coordFallback;
}

export async function calculateTsApRoadDistance(
  pickup: Coord,
  drop: Coord
): Promise<{distanceKm: number; durationMin: number | null; source: 'osrm' | 'haversine'}> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    const url = `https://router.project-osrm.org/route/v1/driving/${pickup.lng},${pickup.lat};${drop.lng},${drop.lat}?overview=false`;
    const res = await fetch(url, {signal: controller.signal});
    window.clearTimeout(timer);
    if (res.ok) {
      const json = (await res.json()) as {
        code?: string;
        routes?: Array<{distance?: number; duration?: number}>;
      };
      const route = json.routes?.[0];
      if (
        json.code === 'Ok' &&
        route &&
        typeof route.distance === 'number' &&
        Number.isFinite(route.distance) &&
        route.distance > 0
      ) {
        const distanceKm = Math.max(1, Math.min(1500, Math.round((route.distance / 1000) * 10) / 10));
        const durationMin =
          typeof route.duration === 'number' && Number.isFinite(route.duration)
            ? Math.max(1, Math.round(route.duration / 60))
            : null;
        return {distanceKm, durationMin, source: 'osrm'};
      }
    }
  } catch {
    // Fall back to Haversine x 1.25 road estimate below
  }

  const straightKm = haversineKm(pickup.lat, pickup.lng, drop.lat, drop.lng);
  const estRoadKm = Math.max(1, Math.min(1500, Math.round(straightKm * 1.25 * 10) / 10));
  return {distanceKm: estRoadKm, durationMin: null, source: 'haversine'};
}

export const NEARBY_CARGO_RADIUS_KM = 12;

export function inferTsApStateFromCoord(coord?: Coord | null): 'TS' | 'AP' | null {
  if (!coord || !isWithinTsApBounds(coord)) return null;
  let bestState: 'TS' | 'AP' | null = null;
  let bestDist = Infinity;
  for (const city of TS_AP_CITIES) {
    const d = haversineKm(coord.lat, coord.lng, city.lat, city.lng);
    if (d < bestDist) {
      bestDist = d;
      bestState = city.state;
    }
  }
  return bestState;
}
