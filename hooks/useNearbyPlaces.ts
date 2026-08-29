/**
 * useNearbyPlaces — CivicCare
 * 
 * Manages nearby place fetching with:
 *  - Debounced API calls (800ms)
 *  - GPS movement detection (auto-refresh every 50m)
 *  - In-flight request cancellation (AbortController)
 *  - Loading, error, and stale-data states
 *  - Manual refresh trigger
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform } from 'react-native';
import {
  googlePlacesService,
  RichPlace,
  PlaceCategory,
  haversineMeters,
} from '../services/googlePlacesService';

const DEBOUNCE_MS          = 800;   // wait for GPS to settle before fetching
const MOVEMENT_REFRESH_M   = 50;    // re-fetch if user moves > 50m
const MIN_ACCURACY_M       = 30;    // ignore GPS readings worse than 30m accuracy

interface UseNearbyPlacesOptions {
  lat: number | null;
  lon: number | null;
  accuracy?: number | null;          // GPS accuracy in metres
  gpsAvailable?: boolean;            // GPS availability status
  category?: PlaceCategory;
  radiusMeters?: number;
  enabled?: boolean;
}

interface UseNearbyPlacesResult {
  places: RichPlace[];
  loading: boolean;
  error: string | null;
  isGooglePowered: boolean;
  /** Call to force an immediate refresh, bypassing cache */
  refresh: () => void;
}

export function useNearbyPlaces({
  lat,
  lon,
  accuracy,
  gpsAvailable = true,
  category = 'all',
  radiusMeters = 10_000,
  enabled = true,
}: UseNearbyPlacesOptions): UseNearbyPlacesResult {
  const [places, setPlaces]   = useState<RichPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Track last fetched coordinates to detect significant movement
  const lastFetchedCoord = useRef<{ lat: number; lon: number } | null>(null);

  // Debounce timer
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // AbortController for in-flight requests
  const abortRef = useRef<AbortController | null>(null);

  const fetchPlaces = useCallback(
    async (fetchLat: number, fetchLon: number, forceRefresh = false) => {
      // Cancel any in-flight request
      abortRef.current?.abort();
      abortRef.current = new AbortController();

      setLoading(true);
      setError(null);

      try {
        const data = await googlePlacesService.getNearbyPlaces(
          fetchLat,
          fetchLon,
          category,
          radiusMeters,
          abortRef.current.signal,
        );

        // Update last fetched position
        lastFetchedCoord.current = { lat: fetchLat, lon: fetchLon };

        setPlaces(data);
      } catch (err: any) {
        if (err?.name === 'AbortError') return; // cancelled — ignore
        console.error('[useNearbyPlaces] Fetch failed:', err);
        setError(err?.message ?? 'Failed to load nearby places');
      } finally {
        setLoading(false);
      }
    },
    [category, radiusMeters],
  );

  useEffect(() => {
    if (!enabled || lat == null || lon == null) return;

    // Reject low-accuracy GPS readings (worse than 30m) when GPS is available.
    // On Web/Simulator or when GPS is unavailable, we allow a wider tolerance (e.g. 1000m).
    const isWeb = Platform.OS === 'web';
    const limit = (isWeb || !gpsAvailable) ? 1000 : MIN_ACCURACY_M;

    if (accuracy != null && accuracy > limit) {
      console.log(`[useNearbyPlaces] Skipping low-accuracy GPS (${accuracy.toFixed(0)}m > ${limit}m)`);
      return;
    }

    // Check if user has moved significantly since last fetch
    if (lastFetchedCoord.current && refreshTick === 0) {
      const moved = haversineMeters(
        lat, lon,
        lastFetchedCoord.current.lat,
        lastFetchedCoord.current.lon,
      );
      if (moved < MOVEMENT_REFRESH_M) {
        // Not enough movement — skip fetch
        return;
      }
      console.log(`[useNearbyPlaces] User moved ${moved.toFixed(0)}m — refreshing`);
    }

    // Debounce: wait for GPS to settle
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetchPlaces(lat, lon, refreshTick > 0);
    }, DEBOUNCE_MS);

    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [lat, lon, accuracy, gpsAvailable, category, radiusMeters, enabled, fetchPlaces, refreshTick]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const refresh = useCallback(() => {
    lastFetchedCoord.current = null; // clear movement gate
    setRefreshTick(t => t + 1);
  }, []);

  return {
    places,
    loading,
    error,
    isGooglePowered: googlePlacesService.isGoogleConfigured,
    refresh,
  };
}
