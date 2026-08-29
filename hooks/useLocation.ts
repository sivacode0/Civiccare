import { useState, useEffect, useRef, useCallback } from 'react';
import { Platform, Alert } from 'react-native';
import * as Location from 'expo-location';

export function useLocation(watch: boolean = false) {
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [gpsAvailable, setGpsAvailable] = useState<boolean>(true);
  const [isPrecise, setIsPrecise] = useState<boolean>(true);
  const subscriptionRef = useRef<Location.LocationSubscription | null>(null);

  const requestLocation = useCallback(async (retryCount = 0): Promise<Location.LocationObject | null> => {
    setLoading(true);
    try {
      // 1. Check if location services are enabled
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setErrorMsg('Location services are disabled');
        setLoading(false);
        return null;
      }

      // 2. Request foreground permissions
      const permissionResponse = await Location.requestForegroundPermissionsAsync();
      if (permissionResponse.status !== 'granted') {
        setErrorMsg('Permission to access location was denied');
        setLoading(false);
        return null;
      }

      // Check precise permission (iOS uses 'full'|'reduced', Android inferred from accuracy)
      const precise = Platform.OS === 'ios'
        ? (permissionResponse as any).ios?.accuracy === 'full'
        : true; // Android grants fine or coarse; we check actual accuracy later
      
      setIsPrecise(precise);

      if (!precise && Platform.OS !== 'web') {
        console.warn('Coarse/reduced location permission granted, precise location requested.');
        Alert.alert(
          'Precise Location Required',
          'CivicCare needs precise location to detect services near you. Please enable Precise Location in your device settings.',
          [{ text: 'OK' }]
        );
      }

      // 3. Check provider status to see if GPS is available
      let gpsActive = false;
      try {
        const providerStatus = await Location.getProviderStatusAsync();
        gpsActive = !!providerStatus.gpsAvailable;
      } catch {
        // Fallback for Web/Simulator
        gpsActive = Platform.OS !== 'web';
      }
      setGpsAvailable(gpsActive);

      // 4. Determine accuracy mode based on GPS availability
      // Use BestForNavigation for GPS, Balanced for Network fallback
      const desiredAccuracy = Location.Accuracy.Highest;

      console.log(`[useLocation] Querying location. GPS Available: ${gpsActive}. Desired Accuracy: ${desiredAccuracy}`);

      const loc = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.BestForNavigation, // Highest possible
        mayShowUserSettingsDialog: true, // Prompt if needed
      });

      const acc = loc.coords.accuracy ?? 999;
      
      const isWeb = Platform.OS === 'web';
      // Strict 10m accuracy for native, 1000m for web/simulators
      const maxAllowedAccuracy = isWeb ? 1000 : (retryCount < 3 ? 10 : 20);

      if (acc > maxAllowedAccuracy) {
        console.log(`[useLocation] Ignoring low accuracy reading (${acc.toFixed(1)}m > ${maxAllowedAccuracy}m)`);
        if (retryCount < 5) {
          console.warn(`Location accuracy is ${acc.toFixed(1)}m, retrying for a better fix...`);
          await new Promise(res => setTimeout(res, 2000));
          return await requestLocation(retryCount + 1);
        }
      }

      setLocation(loc);
      setAccuracy(acc);
      setErrorMsg(null);
      return loc;
    } catch (err: any) {
      console.error(`[useLocation] Error getting position (Attempt ${retryCount}):`, err);
      if (retryCount < 3) {
        console.warn(`Location fetch failed, retrying in 1s... (${retryCount + 1})`);
        await new Promise(res => setTimeout(res, 1000));
        return await requestLocation(retryCount + 1);
      }

      // Final fallback to network
      try {
        console.log('[useLocation] Retries exhausted. Falling back to Balanced accuracy.');
        const fallbackLoc = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.Balanced,
        });
        setLocation(fallbackLoc);
        setAccuracy(fallbackLoc.coords.accuracy ?? null);
        setErrorMsg(null);
        return fallbackLoc;
      } catch (fallbackErr) {
        setErrorMsg('Failed to detect location (GPS and network unavailable)');
        return null;
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    requestLocation();

    if (watch) {
      let isMounted = true;
      (async () => {
        try {
          const permissionResponse = await Location.requestForegroundPermissionsAsync();
          if (permissionResponse.status !== 'granted') return;

          let gpsActive = false;
          try {
            const providerStatus = await Location.getProviderStatusAsync();
            gpsActive = !!providerStatus.gpsAvailable;
          } catch {
            gpsActive = Platform.OS !== 'web';
          }
          if (isMounted) setGpsAvailable(gpsActive);

          const desiredAccuracy = Location.Accuracy.Highest;

          subscriptionRef.current = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.BestForNavigation,
              timeInterval: 2000, // Real-time continuous updates
              distanceInterval: 1, // Update every 1 meter
            },
            (newLoc) => {
              if (!isMounted) return;
              const acc = newLoc.coords.accuracy ?? 999;
              
              const isWeb = Platform.OS === 'web';
              const maxAllowedAccuracy = isWeb ? 1000 : 20; // Ignore wild jumps

              if (acc <= maxAllowedAccuracy) {
                setLocation(newLoc);
                setAccuracy(acc);
                setErrorMsg(null);
              } else {
                console.log(`[useLocation] Filtered out low-accuracy update (${acc.toFixed(1)}m > ${maxAllowedAccuracy}m)`);
              }
            }
          );
        } catch (err) {
          console.error('[useLocation] Error starting watch:', err);
        }
      })();

      return () => {
        isMounted = false;
        if (subscriptionRef.current) {
          try {
            subscriptionRef.current.remove();
          } catch (err) {
            console.warn('[useLocation] Error removing location subscription on Web:', err);
          }
        }
      };
    }
  }, [watch, requestLocation]);

  return { 
    location, 
    errorMsg, 
    loading, 
    accuracy, 
    gpsAvailable,
    isPrecise,
    refresh: () => requestLocation(0) 
  };
}
