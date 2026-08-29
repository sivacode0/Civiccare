export async function geocodeLocation(query: string): Promise<{ lat: number; lng: number }> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, {
    headers: {
      'Accept-Language': 'en',
      'User-Agent': 'CivicCareApp/1.0 (https://civiccare.example.com)'
    }
  });
  if (!res.ok) throw new Error('Geocoding request failed');
  const data = await res.json();
  if (!data[0]) throw new Error('No results for location');
  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon)
  };
}
