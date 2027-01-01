import {useEffect, useRef, useState} from 'react';
import {
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';

export interface DriverGpsCoords {
  lat: number;
  lng: number;
  heading: number;
  speed: number;
  accuracy: number | null;
}

export type DriverLocationCollection =
  | 'drivers'
  | 'sspart_partners'
  | 'service_captains'
  | 'sspart_technicians';

export interface UseAutoDriverLocationOptions {
  /** Target Firestore collection. Defaults to 'drivers'. */
  collectionName?: DriverLocationCollection;
  /** Minimum interval between Firestore writes to protect daily write quota. Defaults to 10s. */
  minWriteIntervalMs?: number;
  /** Optional callback fired whenever fresh GPS coordinates arrive. */
  onCoords?: (coords: DriverGpsCoords) => void;
  /** Optional callback fired on geolocation errors. */
  onError?: (error: GeolocationPositionError) => void;
  /** Optional guard evaluated before performing a Firestore write. */
  canWrite?: () => boolean;
}

export function useAutoDriverLocation(
  db: Firestore | null | undefined,
  driverId: string | null | undefined,
  enabled = true,
  options: UseAutoDriverLocationOptions = {}
) {
  const {
    collectionName = 'drivers',
    minWriteIntervalMs = 10000,
    onCoords,
    onError,
    canWrite,
  } = options;

  const [coords, setCoords] = useState<DriverGpsCoords | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const lastWriteRef = useRef(0);
  const onCoordsRef = useRef(onCoords);
  const onErrorRef = useRef(onError);
  const canWriteRef = useRef(canWrite);

  onCoordsRef.current = onCoords;
  onErrorRef.current = onError;
  canWriteRef.current = canWrite;

  useEffect(() => {
    if (!enabled || !driverId || !db) return;
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Geolocation is not supported on this device.');
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const nextCoords: DriverGpsCoords = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          heading: pos.coords.heading ?? 0,
          speed: pos.coords.speed ?? 0,
          accuracy: pos.coords.accuracy ?? null,
        };
        setCoords(nextCoords);
        setGpsError(null);
        onCoordsRef.current?.(nextCoords);

        if (canWriteRef.current && !canWriteRef.current()) return;

        const now = Date.now();
        if (now - lastWriteRef.current < minWriteIntervalMs) return;
        lastWriteRef.current = now;

        try {
          if (collectionName === 'drivers') {
            await setDoc(
              doc(db, 'drivers', driverId),
              {
                location: nextCoords,
                locationUpdatedAt: serverTimestamp(),
                locationMode: 'auto_gps',
              },
              {merge: true}
            );
          } else {
            await updateDoc(doc(db, collectionName, driverId), {
              lat: nextCoords.lat,
              lng: nextCoords.lng,
              isOnline: true,
              lastLocationAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          console.error('Location sync failed:', err);
        }
      },
      (err) => {
        setGpsError(err.message);
        onErrorRef.current?.(err);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 3000,
        timeout: 10000,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [db, driverId, enabled, collectionName, minWriteIntervalMs]);

  return {coords, gpsError};
}
