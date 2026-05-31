'use client';

import 'leaflet/dist/leaflet.css';

import L from 'leaflet';
import { Circle, MapContainer, Marker, TileLayer } from 'react-leaflet';

import { cn } from '@gaweanid/ui';

/**
 * Default Leaflet marker icon. Bundler PNG imports are flaky in Next 15, so we
 * pin the unpkg CDN URLs — the same files Leaflet ships with. Mirrors the setup
 * in apps/web/app/(dashboard)/jobs/_components/location-map-picker.tsx.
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

/** Radius of the service-area circle drawn around the job pin (5 km). */
const RADIUS_M = 5000;

export interface JobLocationMapInnerProps {
  lat: number;
  lng: number;
  className?: string;
}

/**
 * Read-only Leaflet map: a marker at the job's coordinate plus a 5 km radius
 * circle. Interaction is intentionally muted (no scroll-wheel zoom). SSR-unsafe
 * — loaded via `next/dynamic` with `{ ssr: false }` from JobLocationMap.tsx.
 */
export function JobLocationMapInner({ lat, lng, className }: JobLocationMapInnerProps) {
  const center: [number, number] = [lat, lng];

  return (
    <div
      className={cn(
        'h-64 w-full overflow-hidden rounded-lg border border-border',
        className
      )}
      data-testid="job-location-map"
    >
      <MapContainer
        center={center}
        zoom={13}
        scrollWheelZoom={false}
        dragging
        doubleClickZoom={false}
        style={{ height: '100%', width: '100%' }}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Marker position={center} icon={markerIcon} />
        <Circle
          center={center}
          radius={RADIUS_M}
          pathOptions={{ color: '#F97316', fillColor: '#F97316', fillOpacity: 0.1 }}
        />
      </MapContainer>
    </div>
  );
}

export default JobLocationMapInner;
