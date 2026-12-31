import {useCallback, useEffect, useRef, useState} from 'react';
import {doc, getDoc, serverTimestamp, setDoc} from 'firebase/firestore';
import {CARE_PHONE} from '../constants';
import {
  APP_CONFIG_DOC_ID,
  db,
  OperationType,
  RATE_CARD_DOC_ID,
  SETTINGS_COLLECTION,
} from '../firebase';
import {
  CACHE_KEYS,
  readPersistentCache,
  STATIC_CACHE_TTL_MS,
  writePersistentCache,
} from '../utils/firestoreCache';

export interface RateTier {
  baseFare: number;
  baseKm: number;
  perKm: number;
  extraCharge: number;
  extraPerHour: number;
}

export interface RateCardConfig {
  smallTrolley: RateTier;
  bigTruck: RateTier;
}

export const DEFAULT_RATE_CARD: RateCardConfig = {
  smallTrolley: {baseFare: 150, baseKm: 3, perKm: 18, extraCharge: 100, extraPerHour: 80},
  bigTruck: {baseFare: 600, baseKm: 5, perKm: 35, extraCharge: 300, extraPerHour: 150},
};

export function calculateCargoFare(
  distanceKm: number,
  extraHours: number,
  config: Pick<RateTier, 'baseKm' | 'baseFare' | 'perKm' | 'extraPerHour'>
) {
  const safeKm = Math.max(0, Number(distanceKm) || 0);
  const safeHours = Math.max(0, Number(extraHours) || 0);
  const extraKm = Math.max(0, safeKm - config.baseKm);
  const extraKmAmount = Math.round(extraKm * config.perKm);
  const extraHourAmount = Math.round(safeHours * config.extraPerHour);
  return {
    extraKm,
    extraKmAmount,
    extraHourAmount,
    totalFare: Math.round(config.baseFare + extraKmAmount + extraHourAmount),
  };
}

function sanitizeNumber(value: unknown, fallback: number, min: number, max: number): number {
  const num = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(min, Math.min(max, Math.round(num)));
}

function sanitizeRateTier(tier: Partial<RateTier> | undefined, fallback: RateTier): RateTier {
  return {
    baseFare: sanitizeNumber(tier?.baseFare, fallback.baseFare, 0, 100000),
    baseKm: sanitizeNumber(tier?.baseKm, fallback.baseKm, 0, 200),
    perKm: sanitizeNumber(tier?.perKm, fallback.perKm, 0, 5000),
    extraCharge: sanitizeNumber(tier?.extraCharge, fallback.extraCharge, 0, 50000),
    extraPerHour: sanitizeNumber(tier?.extraPerHour, fallback.extraPerHour, 0, 50000),
  };
}

export function useCourierAppConfig() {
  const cachedAppConfig = readPersistentCache<{spotBikeRideEnabled: boolean}>(
    CACHE_KEYS.appConfig(),
    STATIC_CACHE_TTL_MS
  );
  const cachedRates = readPersistentCache<RateCardConfig>(
    CACHE_KEYS.rateCard(),
    STATIC_CACHE_TTL_MS
  );

  const [spotBikeRideEnabled, setSpotBikeRideEnabled] = useState<boolean>(
    Boolean(cachedAppConfig?.data?.spotBikeRideEnabled)
  );
  const [configLoaded, setConfigLoaded] = useState<boolean>(Boolean(cachedAppConfig));
  const [rateCard, setRateCard] = useState<RateCardConfig>(
    cachedRates?.data
      ? {
          smallTrolley: sanitizeRateTier(
            cachedRates.data.smallTrolley,
            DEFAULT_RATE_CARD.smallTrolley
          ),
          bigTruck: sanitizeRateTier(cachedRates.data.bigTruck, DEFAULT_RATE_CARD.bigTruck),
        }
      : DEFAULT_RATE_CARD
  );

  const fetchedRef = useRef(false);
  const isLoadingRef = useRef(false);

  const fetchConfig = useCallback(async (forceRefresh = false) => {
    if (isLoadingRef.current) return;

    const appCache = !forceRefresh
      ? readPersistentCache<{spotBikeRideEnabled: boolean}>(
          CACHE_KEYS.appConfig(),
          STATIC_CACHE_TTL_MS
        )
      : null;
    const rateCache = !forceRefresh
      ? readPersistentCache<RateCardConfig>(CACHE_KEYS.rateCard(), STATIC_CACHE_TTL_MS)
      : null;

    if (!forceRefresh && appCache && rateCache) {
      setSpotBikeRideEnabled(Boolean(appCache.data?.spotBikeRideEnabled));
      setRateCard({
        smallTrolley: sanitizeRateTier(
          rateCache.data.smallTrolley,
          DEFAULT_RATE_CARD.smallTrolley
        ),
        bigTruck: sanitizeRateTier(rateCache.data.bigTruck, DEFAULT_RATE_CARD.bigTruck),
      });
      setConfigLoaded(true);
      fetchedRef.current = true;
      return;
    }

    isLoadingRef.current = true;
    try {
      const [configSnap, rateSnap] = await Promise.all([
        appCache ? Promise.resolve(null) : getDoc(doc(db, SETTINGS_COLLECTION, APP_CONFIG_DOC_ID)),
        rateCache ? Promise.resolve(null) : getDoc(doc(db, SETTINGS_COLLECTION, RATE_CARD_DOC_ID)),
      ]);

      if (configSnap) {
        const nextEnabled = Boolean(configSnap.data()?.spotBikeRideEnabled);
        setSpotBikeRideEnabled(nextEnabled);
        writePersistentCache(CACHE_KEYS.appConfig(), {spotBikeRideEnabled: nextEnabled});
      }

      if (rateSnap) {
        const nextRates: RateCardConfig = rateSnap.exists()
          ? {
              smallTrolley: sanitizeRateTier(
                (rateSnap.data() as Partial<RateCardConfig>).smallTrolley,
                DEFAULT_RATE_CARD.smallTrolley
              ),
              bigTruck: sanitizeRateTier(
                (rateSnap.data() as Partial<RateCardConfig>).bigTruck,
                DEFAULT_RATE_CARD.bigTruck
              ),
            }
          : DEFAULT_RATE_CARD;
        setRateCard(nextRates);
        writePersistentCache(CACHE_KEYS.rateCard(), nextRates);
      }

      fetchedRef.current = true;
    } catch (err) {
      console.warn('Firestore Error:', {
        operationType: OperationType.GET,
        path: `${SETTINGS_COLLECTION}/${APP_CONFIG_DOC_ID}`,
        error: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setConfigLoaded(true);
      isLoadingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (fetchedRef.current) return;
    void fetchConfig(false);
  }, [fetchConfig]);

  const setSpotBikeRide = useCallback(async (nextEnabled: boolean) => {
    const val = Boolean(nextEnabled);
    await setDoc(
      doc(db, SETTINGS_COLLECTION, APP_CONFIG_DOC_ID),
      {
        spotBikeRideEnabled: val,
        updatedBy: CARE_PHONE,
        updatedAt: serverTimestamp(),
      },
      {merge: true}
    );
    setSpotBikeRideEnabled(val);
    writePersistentCache(CACHE_KEYS.appConfig(), {spotBikeRideEnabled: val});
  }, []);

  const saveRateCard = useCallback(async (nextRates: RateCardConfig) => {
    const sanitized: RateCardConfig = {
      smallTrolley: sanitizeRateTier(nextRates.smallTrolley, DEFAULT_RATE_CARD.smallTrolley),
      bigTruck: sanitizeRateTier(nextRates.bigTruck, DEFAULT_RATE_CARD.bigTruck),
    };
    await setDoc(
      doc(db, SETTINGS_COLLECTION, RATE_CARD_DOC_ID),
      {
        smallTrolley: sanitized.smallTrolley,
        bigTruck: sanitized.bigTruck,
        updatedBy: CARE_PHONE,
        updatedAt: serverTimestamp(),
      },
      {merge: true}
    );
    setRateCard(sanitized);
    writePersistentCache(CACHE_KEYS.rateCard(), sanitized);
  }, []);

  return {
    spotBikeRideEnabled,
    configLoaded,
    rateCard,
    refreshConfig: fetchConfig,
    setSpotBikeRide,
    saveRateCard,
  };
}
