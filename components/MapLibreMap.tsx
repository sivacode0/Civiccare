import React, { useEffect, useState, useRef, forwardRef, useImperativeHandle, memo, useMemo } from 'react';
import { StyleSheet, View, Text, Platform, ActivityIndicator, TouchableOpacity } from 'react-native';
import * as Location from 'expo-location';
import { Plus, Minus, MapPin, Building2, ShieldAlert, Siren, Compass, Landmark, Trash2, Bus, Pill, Truck, Activity, Layers, Droplet } from 'lucide-react-native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';

export type MapMarker = {
  id: string;
  coordinate: [number, number]; // [longitude, latitude]
  title: string;
  type: 'hospital' | 'police' | 'fire' | 'complaint' | 'government' | 'toilet' | 'bus' | 'pharmacy' | 'ambulance' | 'blood_bank';
  address?: string;
  distance?: string;
  open?: boolean;
};

interface MapLibreMapProps {
  theme?: 'light' | 'dark' | 'satellite';
  markers?: MapMarker[];
  centerCoordinate?: [number, number];
  draggableMarkerCoordinate?: [number, number];
  onMarkerDragEnd?: (coord: [number, number]) => void;
  onMapClick?: (coord: [number, number]) => void;
  showsUserLocation?: boolean;
  zoomLevel?: number;
  hideSatelliteToggle?: boolean;
  userLocation?: Location.LocationObject | null;
  onMarkerClick?: (marker: MapMarker) => void;
}

export interface MapRef {
  flyTo: (coordinate: [number, number], zoom?: number) => void;
  recenter: () => void;
}

// Memoized custom marker
const MemoizedMarker = memo(({ type, title, onClick }: { type: string; title: string; onClick?: () => void }) => {
  const renderMarkerIcon = () => {
    switch (type) {
      case 'hospital': return <Building2 size={16} color="#ef4444" />;
      case 'police': return <ShieldAlert size={16} color="#3b82f6" />;
      case 'fire': return <Siren size={16} color="#f97316" />;
      case 'complaint': return <Trash2 size={16} color="#eab308" />;
      case 'government': return <Landmark size={16} color="#10b981" />;
      case 'toilet': return <MapPin size={16} color="#ec4899" />;
      case 'bus': return <Bus size={16} color="#06b6d4" />;
      case 'pharmacy': return <Pill size={16} color="#a855f7" />;
      case 'ambulance': return <Truck size={16} color="#ea580c" />;
      case 'blood_bank': return <Droplet size={16} color="#dc2626" />;
      default: return <Activity size={16} color="#fff" />;
    }
  };

  const getMarkerColor = () => {
    switch (type) {
      case 'hospital': return 'rgba(239, 68, 68, 0.25)';
      case 'police': return 'rgba(59, 130, 246, 0.25)';
      case 'fire': return 'rgba(249, 115, 22, 0.25)';
      case 'complaint': return 'rgba(234, 179, 8, 0.25)';
      case 'government': return 'rgba(16, 185, 129, 0.25)';
      case 'toilet': return 'rgba(236, 72, 153, 0.25)';
      case 'bus': return 'rgba(6, 182, 212, 0.25)';
      case 'pharmacy': return 'rgba(168, 85, 247, 0.25)';
      case 'ambulance': return 'rgba(234, 88, 12, 0.25)';
      case 'blood_bank': return 'rgba(220, 38, 38, 0.25)';
      default: return 'rgba(255, 255, 255, 0.25)';
    }
  };

  const getBorderColor = () => {
    switch (type) {
      case 'hospital': return '#ef4444';
      case 'police': return '#3b82f6';
      case 'fire': return '#f97316';
      case 'complaint': return '#eab308';
      case 'government': return '#10b981';
      case 'toilet': return '#ec4899';
      case 'bus': return '#06b6d4';
      case 'pharmacy': return '#a855f7';
      case 'ambulance': return '#ea580c';
      case 'blood_bank': return '#dc2626';
      default: return '#fff';
    }
  };

  return (
    <View style={styles.markerContainer}>
      <View style={[styles.markerBadge, { backgroundColor: getMarkerColor(), borderColor: getBorderColor() }]}>
        {renderMarkerIcon()}
      </View>
      <View style={[styles.markerPointer, { backgroundColor: getBorderColor() }]} />
    </View>
  );
});

// Helper to convert zoom level to latitudeDelta/longitudeDelta
const zoomToDelta = (zoom: number) => {
  const delta = Math.exp(Math.log(360) - (zoom * Math.LN2));
  return delta;
};

const MapLibreMap = forwardRef<MapRef, MapLibreMapProps>(({ 
  theme = 'dark', 
  markers = [], 
  centerCoordinate,
  draggableMarkerCoordinate,
  onMarkerDragEnd,
  onMapClick,
  showsUserLocation = true,
  zoomLevel = 14,
  hideSatelliteToggle = false,
  userLocation,
  onMarkerClick,
}, ref) => {
  const [location, setLocation] = useState<Location.LocationObject | null>(userLocation || null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [zoom, setZoom] = useState(zoomLevel);
  const [gpsAccuracy, setGpsAccuracy] = useState<number | null>(userLocation?.coords.accuracy ?? null);
  const [mapTheme, setMapTheme] = useState<'light' | 'dark' | 'satellite'>(theme);
  const isSatellite = mapTheme === 'satellite';
  
  const mapRef = useRef<MapView>(null);
  const hasCenteredRef = useRef(false);

  const defaultCoordinate: [number, number] = useMemo(() => {
    if (centerCoordinate) return centerCoordinate;
    if (location) return [location.coords.longitude, location.coords.latitude];
    return [80.2707, 13.0827]; // Chennai fallback
  }, [centerCoordinate, location]);

  useEffect(() => {
    if (userLocation !== undefined) {
      if (userLocation) {
        setLocation(userLocation);
        setGpsAccuracy(userLocation.coords.accuracy ?? null);
        setLoading(false);
      } else {
        if (!showsUserLocation) setLoading(false);
      }
    }
  }, [userLocation, showsUserLocation]);

  useEffect(() => {
    if (!mapRef.current) return;
    const delta = zoomToDelta(zoom);
    if (centerCoordinate) {
      mapRef.current.animateToRegion({
        latitude: centerCoordinate[1],
        longitude: centerCoordinate[0],
        latitudeDelta: delta,
        longitudeDelta: delta,
      }, 1200);
      hasCenteredRef.current = true;
    } else if (!hasCenteredRef.current && location) {
      mapRef.current.animateToRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: zoomToDelta(15),
        longitudeDelta: zoomToDelta(15),
      }, 1400);
      hasCenteredRef.current = true;
    }
  }, [defaultCoordinate, location]);

  const recenterMap = () => {
    if (location && mapRef.current) {
      const delta = zoomToDelta(15);
      mapRef.current.animateToRegion({
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
        latitudeDelta: delta,
        longitudeDelta: delta,
      }, 1500);
    }
  };

  useImperativeHandle(ref, () => ({
    flyTo: (coord: [number, number], newZoom = 15) => {
      setZoom(newZoom);
      const delta = zoomToDelta(newZoom);
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: coord[1],
          longitude: coord[0],
          latitudeDelta: delta,
          longitudeDelta: delta,
        }, 1500);
      }
    },
    recenter: recenterMap
  }));

  useEffect(() => {
    if (userLocation !== undefined) return;
    let subscription: Location.LocationSubscription | null = null;
    (async () => {
      if (!showsUserLocation) {
        setLoading(false);
        return;
      }
      try {
        let { status } = await Location.requestForegroundPermissionsAsync();
        if (status !== 'granted') {
          setErrorMsg('Permission to access location was denied.');
          setLoading(false);
          return;
        }
        let initialLoc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
        setLocation(initialLoc);
        setGpsAccuracy(initialLoc.coords.accuracy ?? null);
        setLoading(false);

        subscription = await Location.watchPositionAsync(
          { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 5000, distanceInterval: 8 },
          (newLoc) => {
            const acc = newLoc.coords.accuracy ?? 999;
            if (acc < 60) {
              setLocation(newLoc);
              setGpsAccuracy(acc);
            }
          }
        );
      } catch (error) {
        setErrorMsg('Error retrieving location.');
        setLoading(false);
      }
    })();
    return () => { if (subscription) subscription.remove(); };
  }, [showsUserLocation, userLocation]);

  const handleZoomIn = () => {
    const newZoom = Math.min(zoom + 1, 20);
    setZoom(newZoom);
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: defaultCoordinate[1],
        longitude: defaultCoordinate[0],
        latitudeDelta: zoomToDelta(newZoom),
        longitudeDelta: zoomToDelta(newZoom),
      });
    }
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(zoom - 1, 2);
    setZoom(newZoom);
    if (mapRef.current) {
      mapRef.current.animateToRegion({
        latitude: defaultCoordinate[1],
        longitude: defaultCoordinate[0],
        latitudeDelta: zoomToDelta(newZoom),
        longitudeDelta: zoomToDelta(newZoom),
      });
    }
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <View style={styles.shimmerBox}>
          <ActivityIndicator size="large" color="#3b82f6" />
          <Text style={styles.loadingText}>Initializing Map Engines...</Text>
        </View>
      </View>
    );
  }

  // Very basic dark theme JSON for react-native-maps
  const customMapStyle = mapTheme === 'dark' ? [
    { "elementType": "geometry", "stylers": [{"color": "#242f3e"}] },
    { "elementType": "labels.text.fill", "stylers": [{"color": "#746855"}] },
    { "elementType": "labels.text.stroke", "stylers": [{"color": "#242f3e"}] },
    { "featureType": "administrative.locality", "elementType": "labels.text.fill", "stylers": [{"color": "#d59563"}] },
    { "featureType": "poi", "elementType": "labels.text.fill", "stylers": [{"color": "#d59563"}] },
    { "featureType": "poi.park", "elementType": "geometry", "stylers": [{"color": "#263c3f"}] },
    { "featureType": "poi.park", "elementType": "labels.text.fill", "stylers": [{"color": "#6b9a76"}] },
    { "featureType": "road", "elementType": "geometry", "stylers": [{"color": "#38414e"}] },
    { "featureType": "road", "elementType": "geometry.stroke", "stylers": [{"color": "#212a37"}] },
    { "featureType": "road", "elementType": "labels.text.fill", "stylers": [{"color": "#9ca5b3"}] },
    { "featureType": "road.highway", "elementType": "geometry", "stylers": [{"color": "#746855"}] },
    { "featureType": "road.highway", "elementType": "geometry.stroke", "stylers": [{"color": "#1f2835"}] },
    { "featureType": "road.highway", "elementType": "labels.text.fill", "stylers": [{"color": "#f3d19c"}] },
    { "featureType": "water", "elementType": "geometry", "stylers": [{"color": "#17263c"}] },
    { "featureType": "water", "elementType": "labels.text.fill", "stylers": [{"color": "#515c6d"}] },
    { "featureType": "water", "elementType": "labels.text.stroke", "stylers": [{"color": "#17263c"}] }
  ] : [];

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        provider={PROVIDER_DEFAULT}
        mapType={isSatellite ? 'satellite' : 'standard'}
        customMapStyle={customMapStyle}
        showsUserLocation={showsUserLocation}
        showsMyLocationButton={false}
        initialRegion={{
          latitude: defaultCoordinate[1],
          longitude: defaultCoordinate[0],
          latitudeDelta: zoomToDelta(zoom),
          longitudeDelta: zoomToDelta(zoom),
        }}
        onPress={(e) => onMapClick && onMapClick([e.nativeEvent.coordinate.longitude, e.nativeEvent.coordinate.latitude])}
      >
        {draggableMarkerCoordinate && (
          <Marker
            coordinate={{ latitude: draggableMarkerCoordinate[1], longitude: draggableMarkerCoordinate[0] }}
            draggable
            onDragEnd={(e) => onMarkerDragEnd && onMarkerDragEnd([e.nativeEvent.coordinate.longitude, e.nativeEvent.coordinate.latitude])}
          >
            <MapPin size={40} color="#ef4444" fill="#ef4444" style={{ marginTop: -20 }} />
          </Marker>
        )}

        {markers.map((marker) => (
          <Marker
            key={marker.id}
            coordinate={{ latitude: marker.coordinate[1], longitude: marker.coordinate[0] }}
            onPress={() => onMarkerClick && onMarkerClick(marker)}
            title={marker.title}
          >
            <MemoizedMarker
              type={marker.type}
              title={marker.title}
            />
          </Marker>
        ))}
      </MapView>

      <View style={styles.floatingUI}>
        {gpsAccuracy !== null && (
          <View style={styles.accuracyPill}>
            <Text style={styles.accuracyText}>GPS Accuracy: {gpsAccuracy.toFixed(0)}m</Text>
          </View>
        )}

        <View style={styles.rightControls}>
          {!hideSatelliteToggle && (
            <TouchableOpacity
              style={[styles.glassBtn, isSatellite && styles.glassBtnActive]}
              onPress={() => setMapTheme(prev => prev === 'satellite' ? 'dark' : 'satellite')}
            >
              <Layers color={isSatellite ? '#facc15' : '#fff'} size={20} />
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.glassBtn} onPress={recenterMap}>
            <Compass color="#fff" size={20} />
          </TouchableOpacity>

          <View style={styles.zoomGroup}>
            <TouchableOpacity style={styles.zoomBtn} onPress={handleZoomIn}>
              <Plus color="#fff" size={18} />
            </TouchableOpacity>
            <View style={styles.divider} />
            <TouchableOpacity style={styles.zoomBtn} onPress={handleZoomOut}>
              <Minus color="#fff" size={18} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
});

export default MapLibreMap;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#070a13', overflow: 'hidden' },
  map: { flex: 1 },
  centerContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#070a13' },
  shimmerBox: { alignItems: 'center', padding: 24, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  loadingText: { color: '#64748b', marginTop: 16, fontSize: 14, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 1 },
  floatingUI: { position: 'absolute', top: 130, left: 16, right: 16, flexDirection: 'row', justifyContent: 'space-between', pointerEvents: 'box-none', zIndex: 100 },
  accuracyPill: { backgroundColor: 'rgba(15, 23, 42, 0.85)', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 12, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', height: 32 },
  accuracyText: { color: '#3b82f6', fontSize: 11, fontWeight: '700' },
  rightControls: { position: 'absolute', right: 0, gap: 12, alignItems: 'center' },
  glassBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(15, 23, 42, 0.85)', justifyContent: 'center', alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  glassBtnActive: { backgroundColor: 'rgba(250, 204, 21, 0.18)', borderColor: '#facc15' },
  zoomGroup: { backgroundColor: 'rgba(15, 23, 42, 0.85)', borderRadius: 22, borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  zoomBtn: { width: 44, height: 40, justifyContent: 'center', alignItems: 'center' },
  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.1)' },
  markerContainer: { alignItems: 'center', justifyContent: 'center', width: 36, height: 36 },
  markerBadge: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center', borderWidth: 1.5, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4, elevation: 3 },
  markerPointer: { width: 3, height: 5, marginTop: -1, borderRadius: 1 },
});
