import React, { forwardRef, useImperativeHandle } from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { MapPin } from 'lucide-react-native';

export type MapMarker = {
  id: string;
  coordinate: [number, number];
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
  userLocation?: any;
  onMarkerClick?: (marker: MapMarker) => void;
}

export interface MapRef {
  flyTo: (coordinate: [number, number], zoom?: number) => void;
  recenter: () => void;
}

const MapLibreMap = forwardRef<MapRef, MapLibreMapProps>(({
  theme = 'dark',
  markers = [],
  centerCoordinate,
  draggableMarkerCoordinate,
}, ref) => {

  useImperativeHandle(ref, () => ({
    flyTo: (coord: [number, number], newZoom = 15) => {
      console.log('Web map flyTo:', coord, newZoom);
    },
    recenter: () => {
      console.log('Web map recenter');
    }
  }));

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <MapPin size={48} color="#3b82f6" />
        <Text style={styles.title}>Interactive Map Preview</Text>
        <Text style={styles.subtitle}>
          The interactive map view requires native GPS engines and is optimized for the CivicCare mobile app.
        </Text>
        <Text style={styles.hint}>
          Please run on a physical Android/iOS device or emulator to use map services.
        </Text>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#070a13',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  card: {
    alignItems: 'center',
    padding: 32,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.03)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.05)',
    maxWidth: 400,
  },
  title: {
    color: '#ffffff',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 16,
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    color: '#94a3b8',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 16,
  },
  hint: {
    color: '#3b82f6',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default MapLibreMap;
