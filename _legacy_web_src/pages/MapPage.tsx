import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, CircleMarker, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { geocodeLocation } from '../utils/geocode';

// NOTE: The dummyLatLng function was replaced by real geocoding via OpenStreetMap Nominatim.

const priorityColor = (p: string) => {
  switch (p) {
    case 'Critical':
    case 'High':
      return 'red';
    case 'Medium':
      return 'orange';
    case 'Low':
      return 'green';
    default:
      return 'gray';
  }
};
const fallbackLatLng = (loc: string): [number, number] => {
  const lat = 12.9 + Math.random() * 0.2;
  const lng = 77.5 + Math.random() * 0.2;
  return [lat, lng];
};

export function MapPage() {
  const { token } = useAuth();
  const [complaints, setComplaints] = useState<any[]>([]);
  const [coords, setCoords] = useState<Record<string, [number, number]>>({});

  useEffect(() => {
    fetch('/api/complaints', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(setComplaints)
      .catch(() => toast.error('Failed to load complaints for map'));
  }, [token]);

  // Resolve coordinates for each complaint using the geocode utility
  useEffect(() => {
    if (!complaints.length) return;
    const fetchCoords = async () => {
      const entries = await Promise.allSettled(
        complaints.map((c) =>
          geocodeLocation(c.location)
            .then((pos) => ({ id: c.id, lat: pos.lat, lng: pos.lng }))
        )
      );
      const newMap: Record<string, [number, number]> = {};
      entries.forEach((res) => {
        if (res.status === 'fulfilled') {
          const { id, lat, lng } = res.value;
          newMap[id] = [lat, lng];
        }
      });
      setCoords(newMap);
    };
    fetchCoords();
  }, [complaints]);

  return (
    <div className="h-screen glass-morph rounded-xl overflow-hidden">
      <MapContainer
        center={[12.97, 77.59]}
        zoom={12}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url='https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
        />
        {complaints.map((c) => {
          const [lat, lng] = coords[c.id] ?? fallbackLatLng(c.location);
          return (
            <CircleMarker
              key={c.id}
              center={[lat, lng]}
              radius={8}
              pathOptions={{ color: priorityColor(c.priority), fillOpacity: 0.6 }}
            >
              <Tooltip direction='top' offset={[0, -8]} opacity={0.9}>
                <div className='text-sm'>
                  <strong>{c.id}</strong><br />
                  {c.category}<br />
                  {c.status}
                </div>
              </Tooltip>
            </CircleMarker>
          );
        })}
      </MapContainer>
    </div>
  );
}
