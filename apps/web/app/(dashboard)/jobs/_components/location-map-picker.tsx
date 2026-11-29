'use client';

import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, Circle, useMapEvents } from 'react-leaflet';

import { cn } from '@gaweanid/ui';

const JAKARTA: { lat: number; lng: number } = { lat: -6.2, lng: 106.816 };

/**
 * Build the default Leaflet marker icon. Bundler PNG imports are flaky in
 * Next 15 (especially with leaflet's relative paths), so we use the pinned
 * unpkg CDN URLs — same files Leaflet ships with.
 */
const markerIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

interface MapClickHandlerProps {
  onPick: (lat: number, lng: number) => void;
}

/** Captures click events on the map and forwards them upstream. */
function MapClickHandler({ onPick }: MapClickHandlerProps) {
  useMapEvents({
    click: (event) => {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

export interface LocationMapPickerProps {
  value?: { lat: number; lng: number };
  radius?: number; // in km
  onChange: (lat: number, lng: number, addressText?: string) => void;
  className?: string;
}

/**
 * Leaflet pin-drop map picker. Click anywhere on the map to drop or move
 * the marker. Default centred on Jakarta. SSR-unsafe — must be loaded via
 * `next/dynamic` with `{ ssr: false }`.
 */
export function LocationMapPicker({ value, radius, onChange, className }: LocationMapPickerProps) {
  const [initialCenter] = useState<[number, number]>(() =>
    value ? [value.lat, value.lng] : [JAKARTA.lat, JAKARTA.lng]
  );

  const [marker, setMarker] = useState<{ lat: number; lng: number } | undefined>(value);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (value) setMarker(value);
  }, [value]);

  const handlePick = async (lat: number, lng: number) => {
    setMarker({ lat, lng });
    
    let addressText: string | undefined;
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`);
      const data = await res.json();
      addressText = data?.display_name;
    } catch (err) {
      console.warn('[MapPicker] Reverse geocoding failed', err);
    }

    onChange(lat, lng, addressText);
  };

  return (
    <div
      className={cn(
        'h-72 w-full overflow-hidden rounded-lg border border-border',
        className
      )}
      data-testid="location-map-picker"
    >
      {mounted ? (
        <MapContainer
          center={initialCenter}
          zoom={12}
          scrollWheelZoom={false}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler onPick={handlePick} />
          {marker ? (
            <>
              <Marker position={[marker.lat, marker.lng]} icon={markerIcon} />
              {radius ? (
                <Circle 
                  center={[marker.lat, marker.lng]} 
                  pathOptions={{ fillColor: '#DF664E', color: '#DF664E', fillOpacity: 0.2 }} 
                  radius={radius * 1000} 
                />
              ) : null}
            </>
          ) : null}
        </MapContainer>
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-muted/30 text-sm text-muted-foreground">
          Memuat peta…
        </div>
      )}
    </div>
  );
}

export default LocationMapPicker;
