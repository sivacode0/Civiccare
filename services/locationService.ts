import { mapService, LocationDetails } from './mapService';
import { haversineMeters } from './googlePlacesService';

export const locationService = {
  async fetchCurrentLocation() {
    return await mapService.getCurrentLocation();
  },

  async reverseGeocodeCoords(lat: number, lon: number): Promise<LocationDetails> {
    return await mapService.reverseGeocode(lat, lon);
  },

  isWithinGeofence(userLat: number, userLon: number, targetLat: number, targetLon: number, radiusMeters = 500): boolean {
    const dist = haversineMeters(userLat, userLon, targetLat, targetLon);
    return dist <= radiusMeters;
  },

  calculateProximityText(meters: number): string {
    if (meters < 1000) {
      return `${Math.round(meters)}m away`;
    }
    return `${(meters / 1000).toFixed(1)}km away`;
  }
};
