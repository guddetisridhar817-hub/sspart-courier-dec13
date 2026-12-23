import {useCallback, useEffect, useState} from 'react';
import {doc, onSnapshot, serverTimestamp, setDoc} from 'firebase/firestore';
import {CARE_PHONE} from '../constants';
import {
  APP_CONFIG_DOC_ID,
  db,
  OperationType,
  RATE_CARD_DOC_ID,
  SETTINGS_COLLECTION,
} from '../firebase';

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
  const [spotBikeRideEnabled, setSpotBikeRideEnabled] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [rateCard, setRateCard] = useState<RateCardConfig>(DEFAULT_RATE_CARD);

  useEffect(() => {
    const unsubConfig = onSnapshot(
      doc(db, SETTINGS_COLLECTION, APP_CONFIG_DOC_ID),
      (snap) => {
        setSpotBikeRideEnabled(Boolean(snap.data()?.spotBikeRideEnabled));
        setConfigLoaded(true);
      },
      (err) => {
        console.warn('Firestore Error:', {
          operationType: OperationType.GET,
          path: `${SETTINGS_COLLECTION}/${APP_CONFIG_DOC_ID}`,
          error: err instanceof Error ? err.message : String(err),
        });
        setSpotBikeRideEnabled(false);
        setConfigLoaded(true);
      }
    );

    const unsubRates = onSnapshot(
      doc(db, SETTINGS_COLLECTION, RATE_CARD_DOC_ID),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Partial<RateCardConfig>;
          setRateCard({
            smallTrolley: sanitizeRateTier(data.smallTrolley, DEFAULT_RATE_CARD.smallTrolley),
            bigTruck: sanitizeRateTier(data.bigTruck, DEFAULT_RATE_CARD.bigTruck),
          });
        } else {
          setRateCard(DEFAULT_RATE_CARD);
        }
      },
      (err) => {
        console.warn('Firestore Error:', {
          operationType: OperationType.GET,
          path: `${SETTINGS_COLLECTION}/${RATE_CARD_DOC_ID}`,
          error: err instanceof Error ? err.message : String(err),
        });
      }
    );

    return () => {
      unsubConfig();
      unsubRates();
    };
  }, []);

  const setSpotBikeRide = useCallback(async (nextEnabled: boolean) => {
    await setDoc(
      doc(db, SETTINGS_COLLECTION, APP_CONFIG_DOC_ID),
      {
        spotBikeRideEnabled: Boolean(nextEnabled),
        updatedBy: CARE_PHONE,
        updatedAt: serverTimestamp(),
      },
      {merge: true}
    );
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
  }, []);

  return {
    spotBikeRideEnabled,
    configLoaded,
    rateCard,
    setSpotBikeRide,
    saveRateCard,
  };
}
