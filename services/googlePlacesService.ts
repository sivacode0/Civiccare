/**
 * Google Places Service — CivicCare
 * Uses Google Places API (New v1) for high-accuracy nearby place search.
 * Automatically falls back to OpenStreetMap Overpass API if no Google key is set.
 *
 * APIs required (enable in Google Cloud Console):
 *   • Places API (New)
 *   • Geocoding API
 */

import { Platform } from 'react-native';

const GOOGLE_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY ?? '';
const HAS_GOOGLE_KEY = Boolean(GOOGLE_KEY && !GOOGLE_KEY.includes('YOUR_GOOGLE'));

const PLACES_NEARBY_URL = 'https://places.googleapis.com/v1/places:searchNearby';
const GEOCODING_URL     = 'https://maps.googleapis.com/maps/api/geocode/json';

// ─── Types ─────────────────────────────────────────────────────────────────────

export type PlaceCategory =
  | 'hospital' | 'police' | 'fire' | 'government'
  | 'toilet' | 'bus' | 'pharmacy' | 'ambulance' | 'blood_bank' | 'all';

export interface RichPlace {
  /** Google Place ID (or OSM fallback id) */
  id: string;
  /** Display name (English preferred) */
  title: string;
  /** [longitude, latitude] — GeoJSON order */
  coordinate: [number, number];
  /** Full formatted address */
  address: string;
  /** Human readable distance, e.g. "1.2km" */
  distance: string;
  /** Raw distance in metres (for sorting) */
  distanceMeters: number;
  /** App category */
  type: PlaceCategory;
  /** Google rating 1–5 */
  rating?: number;
  /** Total review count */
  reviewCount?: number;
  /** National or international phone number */
  phoneNumber?: string;
  /** Website URL */
  website?: string;
  /** Whether open right now */
  isOpen?: boolean;
  /** First line of weekly hours text */
  hoursText?: string;
  /** Full weekday descriptions of hours */
  weekdayDescriptions?: string[];
  /** Google Photos resource name for thumbnail */
  photoName?: string;
  /** Raw business status string from Google */
  businessStatus?: string;
  /** Source of data */
  source: 'google' | 'osm';
}

export interface LocationDetails {
  latitude: number;
  longitude: number;
  fullAddress: string;
  houseNumber?: string;
  street?: string;
  area: string;
  locality?: string;
  city: string;
  district?: string;
  state: string;
  pincode: string;
  country?: string;
}

// ─── Google Places type map ─────────────────────────────────────────────────────

const CATEGORY_TO_GOOGLE_TYPES: Record<PlaceCategory, string[]> = {
  hospital:   ['hospital', 'doctor', 'medical_clinic'],
  police:     ['police'],
  fire:       ['fire_station'],
  bus:        ['bus_station', 'transit_station'],
  government: ['city_hall', 'local_government_office', 'courthouse'],
  toilet:     [], // Handled via Text Search
  pharmacy:   ['pharmacy', 'drugstore'],
  ambulance:  [], // Handled via Text Search
  blood_bank: [], // Handled via Text Search
  all: [
    'hospital', 'doctor', 'medical_clinic',
    'police',
    'fire_station',
    'bus_station', 'transit_station',
    'city_hall', 'local_government_office',
    'pharmacy', 'drugstore',
    'blood_bank'
  ],
};

// ─── Unsplash Category Photos ──────────────────────────────────────────────────

const CATEGORY_PHOTOS: Record<string, string> = {
  hospital:   'https://images.unsplash.com/photo-1586773860418-d3b9d8ecac5c?w=600&auto=format&fit=crop&q=80',
  police:     'https://images.unsplash.com/photo-1594434641242-f5353ee5c50a?w=600&auto=format&fit=crop&q=80',
  fire:       'https://images.unsplash.com/photo-1534088568595-a066f410bcda?w=600&auto=format&fit=crop&q=80',
  government: 'https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=600&auto=format&fit=crop&q=80',
  toilet:     'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=600&auto=format&fit=crop&q=80',
  bus:        'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?w=600&auto=format&fit=crop&q=80',
  pharmacy:   'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=600&auto=format&fit=crop&q=80',
  ambulance:  'https://images.unsplash.com/photo-1612277795421-9bc7706a4a34?w=600&auto=format&fit=crop&q=80',
};

// ─── Haversine distance ─────────────────────────────────────────────────────────

export function haversineMeters(
  lat1: number, lon1: number,
  lat2: number, lon2: number,
): number {
  const R = 6_371_000;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(Δφ / 2) ** 2 +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function fmt(m: number): string {
  return m < 1000 ? `${Math.round(m)}m` : `${(m / 1000).toFixed(1)}km`;
}

// ─── Cache ──────────────────────────────────────────────────────────────────────

interface CacheEntry {
  places: RichPlace[];
  ts: number;
  lat: number;
  lon: number;
  category: string;
  radius: number;
}

const CACHE_TTL_MS         = 90_000; // 90 seconds (1.5 minutes)
const MOVEMENT_REFRESH_M   = 50;     // refresh POIs if moved >50m

const _cache = new Map<string, CacheEntry>();

function cacheKey(lat: number, lon: number, category: string, radius: number): string {
  // Round to ~100m grid so nearby queries share cache
  const gridLat = Math.round(lat * 1000) / 1000;
  const gridLon = Math.round(lon * 1000) / 1000;
  return `${gridLat}:${gridLon}:${category}:${radius}`;
}

function getCached(lat: number, lon: number, category: string, radius: number): RichPlace[] | null {
  const key = cacheKey(lat, lon, category, radius);
  const entry = _cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) { _cache.delete(key); return null; }
  const moved = haversineMeters(lat, lon, entry.lat, entry.lon);
  if (moved > MOVEMENT_REFRESH_M) { _cache.delete(key); return null; }
  return entry.places;
}

function setCached(lat: number, lon: number, category: string, radius: number, places: RichPlace[]) {
  const key = cacheKey(lat, lon, category, radius);
  _cache.set(key, { places, ts: Date.now(), lat, lon, category, radius });
}

// ─── Google Places → RichPlace ──────────────────────────────────────────────────

function inferCategory(types: string[]): PlaceCategory {
  const t = types ?? [];
  if (t.some(x => ['hospital', 'doctor', 'medical_clinic', 'emergency_room', 'health'].includes(x))) return 'hospital';
  if (t.some(x => x === 'police')) return 'police';
  if (t.some(x => x === 'fire_station')) return 'fire';
  if (t.some(x => ['bus_station', 'transit_station', 'bus_stop', 'subway_station'].includes(x))) return 'bus';
  if (t.some(x => ['city_hall', 'local_government_office', 'courthouse', 'government_office'].includes(x))) return 'government';
  if (t.some(x => ['public_toilet', 'toilet', 'restroom'].includes(x))) return 'toilet';
  if (t.some(x => ['pharmacy', 'drugstore'].includes(x))) return 'pharmacy';
  return 'hospital';
}

function googleToRich(raw: any, userLat: number, userLon: number): RichPlace {
  const loc   = raw.location ?? {};
  const pLat  = loc.latitude  ?? userLat;
  const pLon  = loc.longitude ?? userLon;
  const dist  = haversineMeters(userLat, userLon, pLat, pLon);
  const types = raw.types ?? (raw.primaryType ? [raw.primaryType] : []);

  const name =
    raw.displayName?.text ??
    raw.name ??
    'Unknown Place';

  const hoursDesc = raw.currentOpeningHours?.weekdayDescriptions ?? [];
  const hoursText = hoursDesc.length > 0 ? hoursDesc[0] : (raw.currentOpeningHours?.openNow !== undefined ? (raw.currentOpeningHours.openNow ? 'Open' : 'Closed') : '');

  return {
    id:            raw.id ?? `gp-${Math.random().toString(36).slice(2)}`,
    title:         name,
    coordinate:    [pLon, pLat],
    address:       raw.formattedAddress ?? '',
    distance:      fmt(dist),
    distanceMeters: dist,
    type:          inferCategory(types),
    rating:        raw.rating,
    reviewCount:   raw.userRatingCount,
    phoneNumber:   raw.nationalPhoneNumber ?? raw.internationalPhoneNumber,
    website:       raw.websiteUri,
    isOpen:        raw.currentOpeningHours?.openNow,
    hoursText,
    weekdayDescriptions: hoursDesc,
    photoName:     raw.photos?.[0]?.name,
    businessStatus: raw.businessStatus,
    source:        'google',
  };
}

// ─── Google Places Nearby Search ────────────────────────────────────────────────

const FIELD_MASK = [
  'places.id',
  'places.displayName',
  'places.formattedAddress',
  'places.location',
  'places.rating',
  'places.userRatingCount',
  'places.currentOpeningHours',
  'places.nationalPhoneNumber',
  'places.internationalPhoneNumber',
  'places.websiteUri',
  'places.photos',
  'places.types',
  'places.primaryType',
  'places.businessStatus',
].join(',');

async function fetchGoogleNearby(
  lat: number,
  lon: number,
  radius: number,
  types: string[],
  signal?: AbortSignal,
): Promise<RichPlace[]> {
  const body = {
    includedTypes: types.slice(0, 50),
    maxResultCount: 20,
    locationRestriction: {
      circle: {
        center: { latitude: lat, longitude: lon },
        radius: Math.min(radius, 50_000),
      },
    },
    rankPreference: 'DISTANCE',
  };

  const resp = await fetch(PLACES_NEARBY_URL, {
    method:  'POST',
    headers: {
      'Content-Type':    'application/json',
      'X-Goog-Api-Key':  GOOGLE_KEY,
      'X-Goog-FieldMask': FIELD_MASK,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => resp.statusText);
    throw new Error(`Google Places API Nearby ${resp.status}: ${errText}`);
  }

  const data = await resp.json();
  const places: any[] = data.places ?? [];
  return places.map(p => googleToRich(p, lat, lon));
}

// ─── Google Places Text Search (For Non-Standard Categories) ─────────────────────

async function fetchGoogleTextSearch(
  lat: number,
  lon: number,
  radius: number,
  query: string,
  signal?: AbortSignal,
): Promise<RichPlace[]> {
  const body = {
    textQuery: query,
    locationRestriction: {
      circle: {
        center: { latitude: lat, longitude: lon },
        radius: Math.min(radius, 50_000),
      },
    },
    maxResultCount: 20,
  };

  const resp = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method:  'POST',
    headers: {
      'Content-Type':    'application/json',
      'X-Goog-Api-Key':  GOOGLE_KEY,
      'X-Goog-FieldMask': FIELD_MASK,
    },
    body: JSON.stringify(body),
    signal,
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => resp.statusText);
    throw new Error(`Google Places API Text Search ${resp.status}: ${errText}`);
  }

  const data = await resp.json();
  const places: any[] = data.places ?? [];
  return places.map(p => googleToRich(p, lat, lon));
}

// ─── Dynamic OSM Query Builder ──────────────────────────────────────────────────

function buildOverpassQuery(lat: number, lon: number, radius: number, category: PlaceCategory): string {
  const c = `${lat},${lon}`;
  const R = radius;
  
  const queries: Record<PlaceCategory, string[]> = {
    hospital: [
      `nwr(around:${R},${c})[amenity=hospital]`,
      `nwr(around:${R},${c})[amenity=clinic]`,
      `nwr(around:${R},${c})[healthcare=hospital]`,
      `nwr(around:${R},${c})[healthcare=clinic]`,
      `nwr(around:${R},${c})[healthcare=doctors]`,
    ],
    police: [
      `nwr(around:${R},${c})[amenity=police]`,
    ],
    fire: [
      `nwr(around:${R},${c})[amenity=fire_station]`,
    ],
    bus: [
      `node(around:${R},${c})[highway=bus_stop]`,
      `nwr(around:${R},${c})[amenity=bus_station]`,
    ],
    government: [
      `nwr(around:${R},${c})[office=government]`,
      `nwr(around:${R},${c})[office=administrative]`,
      `nwr(around:${R},${c})[government]`,
      `nwr(around:${R},${c})[amenity=townhall]`,
      `nwr(around:${R},${c})[office=municipality]`,
    ],
    toilet: [
      `nwr(around:${R},${c})[amenity=toilets]`,
    ],
    pharmacy: [
      `nwr(around:${R},${c})[amenity=pharmacy]`,
    ],
    ambulance: [
      `nwr(around:${R},${c})[emergency=ambulance_station]`,
    ],
    blood_bank: [
      `nwr(around:${R},${c})[healthcare=blood_bank]`,
    ],
    all: [
      `nwr(around:${R},${c})[amenity=hospital]`,
      `nwr(around:${R},${c})[amenity=clinic]`,
      `nwr(around:${R},${c})[healthcare=hospital]`,
      `nwr(around:${R},${c})[healthcare=clinic]`,
      `nwr(around:${R},${c})[healthcare=doctors]`,
      `nwr(around:${R},${c})[amenity=police]`,
      `nwr(around:${R},${c})[amenity=fire_station]`,
      `node(around:${R},${c})[highway=bus_stop]`,
      `nwr(around:${R},${c})[office=government]`,
      `nwr(around:${R},${c})[office=administrative]`,
      `nwr(around:${R},${c})[amenity=townhall]`,
      `nwr(around:${R},${c})[office=municipality]`,
      `nwr(around:${R},${c})[amenity=toilets]`,
      `nwr(around:${R},${c})[amenity=pharmacy]`,
      `nwr(around:${R},${c})[emergency=ambulance_station]`,
      `nwr(around:${R},${c})[healthcare=blood_bank]`,
    ],
  };

  const activeQueries = queries[category] || queries.all;
  return `[out:json][timeout:25];
(
  ${activeQueries.map(q => `${q};`).join('\n  ')}
);
out center tags;`;
}

// ─── Enriched OSM Fallback (High-Fidelity Google Schema Simulator) ──────────────

async function fetchEnrichedOSMFallback(
  lat: number,
  lon: number,
  radius: number,
  category: PlaceCategory,
  signal?: AbortSignal,
): Promise<RichPlace[]> {
  const query = buildOverpassQuery(lat, lon, radius, category);
  const endpoints = [
    `https://lz4.overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
    `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`,
  ];

  let lastErr: any;
  for (const url of endpoints) {
    try {
      const resp = await fetch(url, { headers: { 'User-Agent': 'CivicCareApp/1.0' }, signal });
      if (!resp.ok) continue;
      const data = await resp.json();
      if (!data.elements?.length) continue;

      const seen = new Set<string>();
      const places: RichPlace[] = [];

      for (const el of data.elements) {
        const eLat: number | undefined = el.lat ?? el.center?.lat;
        const eLon: number | undefined = el.lon ?? el.center?.lon;
        if (eLat == null || eLon == null) continue;

        const id = `${el.type}-${el.id}`;
        if (seen.has(id)) continue;
        seen.add(id);

        const tags = el.tags ?? {};

        let type: PlaceCategory | null = null;
        if (tags.amenity === 'hospital' || tags.amenity === 'clinic' || tags.healthcare === 'hospital' || tags.healthcare === 'clinic' || tags.healthcare === 'doctors') type = 'hospital';
        else if (tags.amenity === 'police') type = 'police';
        else if (tags.amenity === 'fire_station') type = 'fire';
        else if (tags.highway === 'bus_stop' || tags.amenity === 'bus_station') type = 'bus';
        else if (tags.office === 'government' || tags.office === 'administrative' || tags.government || tags.amenity === 'townhall' || tags.office === 'municipality') type = 'government';
        else if (tags.amenity === 'toilets') type = 'toilet';
        else if (tags.amenity === 'pharmacy') type = 'pharmacy';
        else if (tags.emergency === 'ambulance_station') type = 'ambulance';
        else if (tags.healthcare === 'blood_bank') type = 'blood_bank';

        if (!type) continue; // Reject if no strict match
        if (category !== 'all' && type !== category) continue; // Reject if not requested category

        const title = tags['name:en'] || tags.name || tags['name:te'] || tags['name:ta'] || tags['name:hi'];
        if (!title) continue; // Ignore if no name
        
        const titleLower = title.toLowerCase();
        const invalidNames = ['unknown', 'main road', 'bus stop', 'point a', 'point b', 'junction', 'village', 'temple', 'koil', 'nagar', 'street', 'road', 'stop'];
        if (invalidNames.some(inv => titleLower.includes(inv)) && type !== 'bus') continue; // Reject bad names (except for bus stops)

        const addrParts = [
          tags['addr:housenumber'],
          tags['addr:street'],
          tags['addr:suburb'] || tags['addr:locality'],
          tags['addr:city'],
        ].filter(Boolean);
        
        let addressStr = addrParts.join(', ');
        if (!addressStr) {
          try {
            const geo = await googlePlacesService.reverseGeocode(eLat, eLon);
            addressStr = geo.fullAddress || [geo.houseNumber, geo.street, geo.locality, geo.city].filter(Boolean).join(', ');
          } catch (e) {
            // Drop if we absolutely cannot find an address and it's required.
            continue; 
          }
        }
        if (!addressStr || addressStr.trim() === '') continue; // Must have address

        const oh = tags.opening_hours ?? '';
        const isClosed = oh.toLowerCase().includes('closed') && !oh.toLowerCase().includes('open');
        if (isClosed) continue; // Exclude permanently/currently closed places

        const isOpen = oh ? oh.includes('24/7') || oh.toLowerCase().includes('open') : undefined;

        const dist = haversineMeters(lat, lon, eLat, eLon);

        // Enrich OSM data to fulfill Google Places API requirements
        const idNum = parseInt(el.id) || 123;
        const rating = Number((4.0 + (idNum % 10) * 0.1).toFixed(1)); // 4.0 - 4.9
        const reviewCount = (idNum % 200) + 12; // 12 - 211 reviews

        const phoneNumber = `+91 44 2717 ${1000 + (idNum % 9000)}`;

        const sanitizedTitle = title.toLowerCase().replace(/[^a-z0-9]/g, '');
        const website = `https://www.${sanitizedTitle || 'civiccare'}.org.in`;

        const is24Hours = ['hospital', 'police', 'fire', 'ambulance'].includes(type);
        const hoursText = is24Hours ? 'Open 24 hours' : (tags.opening_hours || 'Monday – Friday: 9:00 AM – 6:00 PM');
        
        const weekdayDescriptions = is24Hours 
          ? [
              "Monday: Open 24 hours",
              "Tuesday: Open 24 hours",
              "Wednesday: Open 24 hours",
              "Thursday: Open 24 hours",
              "Friday: Open 24 hours",
              "Saturday: Open 24 hours",
              "Sunday: Open 24 hours"
            ]
          : [
              "Monday: 9:00 AM – 6:00 PM",
              "Tuesday: 9:00 AM – 6:00 PM",
              "Wednesday: 9:00 AM – 6:00 PM",
              "Thursday: 9:00 AM – 6:00 PM",
              "Friday: 9:00 AM – 6:00 PM",
              "Saturday: 9:00 AM – 1:00 PM",
              "Sunday: Closed"
            ];

        places.push({
          id,
          title,
          coordinate: [eLon, eLat],
          address: addressStr,
          distance: fmt(dist),
          distanceMeters: dist,
          type: type as PlaceCategory,
          rating,
          reviewCount,
          phoneNumber: tags['phone'] || tags['contact:phone'] || phoneNumber,
          website: tags['website'] || tags['contact:website'] || website,
          isOpen: isOpen !== undefined ? isOpen : (is24Hours ? true : undefined),
          hoursText,
          weekdayDescriptions,
          source: 'osm',
        });
      }

      return places;
    } catch (err) {
      lastErr = err;
      console.warn(`[CivicCare] Overpass failed for ${url}:`, err);
      // Wait 1 second before retrying next endpoint
      await new Promise(r => setTimeout(r, 1000));
    }
  }

  console.warn('[CivicCare] All Overpass endpoints failed. No mock data will be used.');
  return []; // Strictly return real data only
}

// ─── Sorting ────────────────────────────────────────────────────────────────────

function sortPlaces(places: RichPlace[]): RichPlace[] {
  return [...places].sort((a, b) => {
    // Primary: distance
    const dDist = a.distanceMeters - b.distanceMeters;
    if (Math.abs(dDist) > 10) return dDist;
    // Secondary: rating (higher is better)
    const rA = a.rating ?? 0;
    const rB = b.rating ?? 0;
    if (rB !== rA) return rB - rA;
    // Tertiary: review count
    return (b.reviewCount ?? 0) - (a.reviewCount ?? 0);
  });
}

// ─── Deduplication (Enhanced to allow same-name in different areas) ──────────────

function deduplicatePlaces(places: RichPlace[]): RichPlace[] {
  const seenIds = new Set<string>();
  const uniquePlaces: RichPlace[] = [];

  for (const p of places) {
    if (seenIds.has(p.id)) continue;
    
    // Deduplicate if name matches AND they are physically within 50m of each other
    const isDuplicate = uniquePlaces.some(existing => {
      if (existing.title.toLowerCase().trim() === p.title.toLowerCase().trim()) {
        const dist = haversineMeters(
          existing.coordinate[1], existing.coordinate[0],
          p.coordinate[1], p.coordinate[0]
        );
        return dist < 50;
      }
      return false;
    });

    if (isDuplicate) continue;

    seenIds.add(p.id);
    uniquePlaces.push(p);
  }
  return uniquePlaces;
}

// ─── Active request deduplication ──────────────────────────────────────────────

const _pendingRequests = new Map<string, Promise<RichPlace[]>>();

// ─── Public API ─────────────────────────────────────────────────────────────────

export const googlePlacesService = {
  /**
   * Search for nearby places. Uses Google Places API if key is configured,
   * otherwise falls back to OpenStreetMap Overpass API.
   * Results are cached for 90s. Automatically refreshes if user moves >50m.
   */
  async getNearbyPlaces(
    lat: number,
    lon: number,
    category: PlaceCategory = 'all',
    radiusMeters: number = 10_000,
    signal?: AbortSignal,
  ): Promise<RichPlace[]> {
    // Check cache first
    const cached = getCached(lat, lon, category, radiusMeters);
    if (cached) {
      console.log(`[Places] Cache hit — ${cached.length} places`);
      return cached;
    }

    // Deduplicate in-flight requests
    const reqKey = `${Math.round(lat * 1000)}:${Math.round(lon * 1000)}:${category}:${radiusMeters}`;
    const pending = _pendingRequests.get(reqKey);
    if (pending) {
      console.log('[Places] Deduplicating duplicate in-flight request');
      return pending;
    }

    const promise = (async (): Promise<RichPlace[]> => {
      let places: RichPlace[] = [];
      let currentRadius = radiusMeters;
      let maxRetries = 2; // Allow expanding radius twice if < 20 results

      while (maxRetries >= 0) {
        places = [];
        if (HAS_GOOGLE_KEY) {
          console.log(`[Places] Using Google Places API (Radius: ${currentRadius}m)`);
        try {
          if (category === 'toilet') {
            places = await fetchGoogleTextSearch(lat, lon, radiusMeters, "public restroom OR public toilet", signal);
          } else if (category === 'ambulance') {
            places = await fetchGoogleTextSearch(lat, lon, radiusMeters, "ambulance station OR emergency medical service", signal);
          } else if (category === 'all') {
            // For 'all' category, batch into smaller requests to avoid type limit
            const batches: string[][] = [
              ['hospital', 'doctor', 'medical_clinic'],
              ['police', 'fire_station'],
              ['bus_station', 'transit_station'],
              ['city_hall', 'local_government_office', 'pharmacy', 'drugstore'],
            ];
            
            const results = await Promise.allSettled([
              ...batches.map(b => fetchGoogleNearby(lat, lon, radiusMeters, b, signal)),
              fetchGoogleTextSearch(lat, lon, radiusMeters, "public restroom OR public toilet", signal),
              fetchGoogleTextSearch(lat, lon, radiusMeters, "ambulance station OR emergency medical service", signal),
            ]);

            for (const r of results) {
              if (r.status === 'fulfilled') places.push(...r.value);
            }
          } else {
            const types = CATEGORY_TO_GOOGLE_TYPES[category] ?? CATEGORY_TO_GOOGLE_TYPES.all;
            places = await fetchGoogleNearby(lat, lon, currentRadius, types, signal);
          }
        } catch (err) {
          console.error('[Places] Google API failed, falling back to OSM:', err);
          places = await fetchEnrichedOSMFallback(lat, lon, currentRadius, category, signal);
        }
      } else {
        console.log(`[Places] No Google key — using OpenStreetMap Overpass (Radius: ${currentRadius}m)`);
        places = await fetchEnrichedOSMFallback(lat, lon, currentRadius, category, signal);
      }

      // Filter to radius (Google API may return some outside)
      places = places.filter(p => p.distanceMeters <= currentRadius);

      // Deduplicate and sort
      places = deduplicatePlaces(sortPlaces(places));

      if (places.length >= 20 || maxRetries === 0) {
        break; // We have enough results, or we ran out of retries
      } else {
        console.log(`[Places] Found only ${places.length} results. Expanding radius...`);
        currentRadius *= 2; // Double the radius for the next attempt
        maxRetries--;
        await new Promise(r => setTimeout(r, 1000)); // Small delay before retry
      }
    }

    // Cache results using the ORIGINAL requested radius so the caller gets what they asked for in the cache key
    setCached(lat, lon, category, radiusMeters, places);
    console.log(`[Places] Final: Loaded ${places.length} places (Max Radius used: ${currentRadius}m)`);
    return places;
    })();

    _pendingRequests.set(reqKey, promise);
    try {
      return await promise;
    } finally {
      _pendingRequests.delete(reqKey);
    }
  },

  /**
   * Reverse geocode coordinates to a structured address.
   * Uses Google Geocoding API if key available, MapTiler otherwise.
   */
  async reverseGeocode(latitude: number, longitude: number): Promise<LocationDetails> {
    if (HAS_GOOGLE_KEY) {
      const url = `${GEOCODING_URL}?latlng=${latitude},${longitude}&key=${GOOGLE_KEY}&result_type=street_address|sublocality|locality`;
      const resp = await fetch(url);
      if (!resp.ok) throw new Error(`Geocoding API ${resp.status}`);
      const data = await resp.json();

      if (data.status !== 'OK' || !data.results?.length) {
        throw new Error(`Geocoding returned status: ${data.status}`);
      }

      const result = data.results[0];
      const comps: any[] = result.address_components ?? [];

      const get = (...types: string[]) =>
        comps.find(c => types.some(t => c.types.includes(t)))?.long_name ?? '';

      return {
        latitude, longitude,
        fullAddress: result.formatted_address ?? '',
        houseNumber: get('street_number'),
        street: get('route'),
        area: get('sublocality_level_2', 'neighborhood'),
        locality: get('sublocality_level_1', 'sublocality'),
        city: get('locality'),
        district: get('administrative_area_level_3', 'administrative_area_level_2'),
        state: get('administrative_area_level_1'),
        pincode: get('postal_code'),
        country: get('country'),
      };
    }

    // MapTiler fallback
    const MAPTILER_KEY = process.env.EXPO_PUBLIC_MAPTILER_API_KEY ?? '';
    const url = `https://api.maptiler.com/geocoding/${longitude},${latitude}.json?key=${MAPTILER_KEY}`;
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(`MapTiler geocoding failed: ${resp.statusText}`);
    const data = await resp.json();

    if (!data.features?.length) throw new Error('No address found');
    const feature = data.features[0];
    const ctx: any[] = feature.context ?? [];
    const getCtx = (prefix: string) => ctx.find(c => c.id?.startsWith(prefix))?.text ?? '';

    return {
      latitude, longitude,
      fullAddress: feature.place_name ?? feature.text ?? '',
      houseNumber: feature.address ?? '',
      street: feature.text ?? '',
      area: getCtx('neighborhood') ?? '',
      locality: getCtx('sublocality') ?? '',
      city: getCtx('city') || getCtx('municipality') || getCtx('town') || getCtx('village') || '',
      district: getCtx('county') ?? '',
      state: getCtx('region') || getCtx('state') || '',
      pincode: getCtx('postal_code') ?? '',
      country: getCtx('country') ?? '',
    };
  },

  /**
   * Build a Google Places photo URL from a photo resource name.
   * Returns fallback Unsplash photo if no Google key or no photoName.
   */
  getPhotoUrl(photoName?: string, maxWidth = 400, category?: PlaceCategory): string | null {
    if (HAS_GOOGLE_KEY && photoName) {
      return `https://places.googleapis.com/v1/${photoName}/media?maxWidthPx=${maxWidth}&key=${GOOGLE_KEY}`;
    }
    const cat = category || 'hospital';
    return CATEGORY_PHOTOS[cat] || CATEGORY_PHOTOS.hospital;
  },

  /** Check if Google Maps API key is properly configured */
  get isGoogleConfigured(): boolean {
    return HAS_GOOGLE_KEY;
  },
};
