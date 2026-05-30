import * as React from 'react';
import { MapPin } from 'lucide-react';
import { cn } from '../lib/cn';

export interface LocationPickerProps {
  value?: { lat: number; lng: number } | null;
  onSelect: (coords: { lat: number; lng: number }) => void;
  className?: string;
}

/**
 * Phase 1 placeholder for the map-based pin picker. The full Leaflet-backed
 * implementation lives in T17 / T18 (frontend). Until those tasks land, this
 * component lets users paste lat/lng manually so the rest of the form flow
 * still compiles and tests.
 *
 * Replace the body with a real <MapContainer/> + <Marker/> in T17.
 */
export function LocationPicker({
  value,
  onSelect,
  className,
}: LocationPickerProps): React.ReactElement {
  const [lat, setLat] = React.useState(value?.lat?.toString() ?? '');
  const [lng, setLng] = React.useState(value?.lng?.toString() ?? '');

  const apply = (): void => {
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (Number.isFinite(latNum) && Number.isFinite(lngNum)) {
      onSelect({ lat: latNum, lng: lngNum });
    }
  };

  return (
    <div
      className={cn('rounded-md border border-dashed border-input p-4 text-sm', className)}
      data-testid="location-picker"
    >
      <p className="mb-3 flex items-center gap-2 font-medium text-foreground">
        <MapPin size={16} className="text-primary" aria-hidden />
        Pilih lokasi (Phase 1 placeholder)
      </p>
      <p className="mb-3 text-muted-foreground">
        Map pin-drop akan ditambahkan di T17. Untuk sementara, masukkan koordinat manual.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-muted-foreground">
          Latitude
          <input
            inputMode="decimal"
            value={lat}
            onChange={(e) => setLat(e.target.value)}
            onBlur={apply}
            className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2"
          />
        </label>
        <label className="text-xs text-muted-foreground">
          Longitude
          <input
            inputMode="decimal"
            value={lng}
            onChange={(e) => setLng(e.target.value)}
            onBlur={apply}
            className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2"
          />
        </label>
      </div>
    </div>
  );
}
