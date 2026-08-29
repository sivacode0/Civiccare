import * as Location from 'expo-location';
import { googlePlacesService, LocationDetails } from './googlePlacesService';

export type { LocationDetails };

export interface MapMarker {
  id: string;
  coordinate: [number, number]; // [longitude, latitude]
  title: string;
  type: 'hospital' | 'police' | 'fire' | 'complaint' | 'government' | 'toilet' | 'bus' | 'pharmacy' | 'ambulance';
  address?: string;
  distance?: string;
  open?: boolean;
}

export const mapService = {
  /**
   * Request permissions and get current location with highest accuracy.
   */
  async getCurrentLocation(): Promise<Location.LocationObject> {
    let { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permission to access location was denied');
    }
    return await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation
    });
  },

  /**
   * Reverse geocode using Google Geocoding API (with MapTiler fallback).
   */
  async reverseGeocode(latitude: number, longitude: number): Promise<LocationDetails> {
    return googlePlacesService.reverseGeocode(latitude, longitude);
  },

  /**
   * Sort places by physical distance using Haversine formula
   */
  sortByDistance(userLon: number, userLat: number, services: MapMarker[]): MapMarker[] {
    const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
      const R = 6371e3; // Earth radius in meters
      const phi1 = lat1 * Math.PI/180;
      const phi2 = lat2 * Math.PI/180;
      const deltaPhi = (lat2-lat1) * Math.PI/180;
      const deltaLambda = (lon2-lon1) * Math.PI/180;

      const a = Math.sin(deltaPhi/2) * Math.sin(deltaPhi/2) +
                Math.cos(phi1) * Math.cos(phi2) *
                Math.sin(deltaLambda/2) * Math.sin(deltaLambda/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

      return R * c; // In meters
    };

    return services
      .map(s => {
        const distMeters = getDistance(userLat, userLon, s.coordinate[1], s.coordinate[0]);
        const distKm = (distMeters / 1000).toFixed(2);
        return {
          ...s,
          distanceVal: distMeters,
          distance: `${distKm} km`
        } as any;
      })
      .sort((a, b) => a.distanceVal - b.distanceVal);
  },

  /**
   * Fetch real-world Points of Interest (POIs) using OpenStreetMap Overpass API.
   * Uses nwr (node/way/relation) so large mapped buildings (hospitals, stations)
   * are included, and `out center` provides centroid coordinates for ways/relations.
   */
  async getNearbyServices(latitude: number, longitude: number, radiusMeters = 5000): Promise<MapMarker[]> {
    const R = radiusMeters;
    const c = `${latitude},${longitude}`;
    // Query nodes+ways+relations; 'out center' gives lat/lon for ways/relations
    const query = `[out:json][timeout:25];
(
  nwr(around:${R},${c})[amenity=hospital];
  nwr(around:${R},${c})[amenity=clinic];
  nwr(around:${R},${c})[amenity=police];
  nwr(around:${R},${c})[amenity=fire_station];
  node(around:${R},${c})[highway=bus_stop];
  nwr(around:${R},${c})[office=government];
  nwr(around:${R},${c})[amenity=townhall];
  nwr(around:${R},${c})[amenity=toilets];
  nwr(around:${R},${c})[amenity=pharmacy];
  nwr(around:${R},${c})[emergency=ambulance_station];
);
out center tags;`;

    const endpoints = [
      `https://lz4.overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
      `https://z.overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
      `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`
    ];

    let lastError: any = null;

    for (const url of endpoints) {
      try {
        const response = await fetch(url, {
          headers: { 'User-Agent': 'CivicCareApp/1.0' }
        });
        if (!response.ok) continue;

        const data = await response.json();
        if (!data.elements || data.elements.length === 0) continue;

        const seenIds = new Set<string>();
        const markers: MapMarker[] = [];

        for (const el of data.elements) {
          // For nodes: el.lat / el.lon directly
          // For ways/relations: el.center.lat / el.center.lon from 'out center'
          const lat: number | undefined = el.lat ?? el.center?.lat;
          const lon: number | undefined = el.lon ?? el.center?.lon;

          if (lat == null || lon == null) continue;

          const id = `${el.type}-${el.id}`;
          if (seenIds.has(id)) continue;
          seenIds.add(id);

          const tags = el.tags || {};
          let type: MapMarker['type'] = 'hospital';

          if (tags.amenity === 'police') type = 'police';
          else if (tags.amenity === 'fire_station') type = 'fire';
          else if (tags.highway === 'bus_stop') type = 'bus';
          else if (tags.office === 'government' || tags.amenity === 'townhall') type = 'government';
          else if (tags.amenity === 'toilets') type = 'toilet';
          else if (tags.amenity === 'pharmacy') type = 'pharmacy';
          else if (tags.emergency === 'ambulance_station') type = 'ambulance';
          // clinic → treat as hospital
          else if (tags.amenity === 'clinic') type = 'hospital';

          // Prefer English name, then local name, then type-based label
          const typeLabel = type.charAt(0).toUpperCase() + type.slice(1);
          const title =
            tags['name:en'] ||
            tags.name ||
            tags['name:te'] ||
            tags['name:ta'] ||
            tags['name:hi'] ||
            `Unknown ${typeLabel}`;

          // Only skip truly unnamed uninteresting entries (bus stops without names are fine)
          if (title.startsWith('Unknown') && type !== 'bus') {
            // still include but keep label clean
          }

          // Construct readable address
          let address = tags['addr:full'] || '';
          if (!address) {
            const parts = [
              tags['addr:housenumber'],
              tags['addr:street'],
              tags['addr:suburb'] || tags['addr:locality'],
              tags['addr:city'],
            ].filter(Boolean);
            address = parts.join(', ') || '';
          }

          // Open/Closed detection
          const oh = tags.opening_hours || '';
          const isOpen = oh ? oh.includes('24/7') || oh.toLowerCase().includes('open') : true;

          markers.push({
            id,
            coordinate: [lon, lat],
            title,
            type,
            address: address || 'Address not available',
            open: isOpen,
          });
        }

        if (markers.length === 0) continue; // try next endpoint if empty

        return this.sortByDistance(longitude, latitude, markers);
      } catch (err) {
        lastError = err;
        console.warn('Overpass endpoint failed:', url, err);
      }
    }

    console.warn('All Overpass endpoints failed. Using local mock data.', lastError);
    return this.sortByDistance(longitude, latitude, this.getMockFallbackServices(latitude, longitude));
  },

  /**
   * Generates mock coordinates strictly bounded to a 5km radius when all live API mirrors are down
   */
  getMockFallbackServices(latitude: number, longitude: number): MapMarker[] {
    const randomOffset = () => (Math.random() - 0.5) * 0.025; // Strict ~2km limit
    
    return [
      { id: 'f-h1', type: 'hospital', title: 'District General Hospital (Fallback)', coordinate: [longitude + randomOffset(), latitude + randomOffset()], address: 'Main Hospital Road', open: true },
      { id: 'f-p1', type: 'police', title: 'Town Police Station (Fallback)', coordinate: [longitude + randomOffset(), latitude + randomOffset()], address: 'Market Road Cross', open: true },
      { id: 'f-f1', type: 'fire', title: 'Central Fire Rescue (Fallback)', coordinate: [longitude + randomOffset(), latitude + randomOffset()], address: 'Station Avenue', open: true },
      { id: 'f-b1', type: 'bus', title: 'Main Terminal Bus Stop (Fallback)', coordinate: [longitude + randomOffset(), latitude + randomOffset()], address: 'Junction Area', open: true },
      { id: 'f-g1', type: 'government', title: 'Revenue Office (Fallback)', coordinate: [longitude + randomOffset(), latitude + randomOffset()], address: 'Administrative Block', open: false },
      { id: 'f-t1', type: 'toilet', title: 'Sanitation Point (Fallback)', coordinate: [longitude + randomOffset(), latitude + randomOffset()], address: 'Public Square', open: true },
    ];
  }
};
