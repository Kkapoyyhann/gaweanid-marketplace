'use client';

import * as React from 'react';
import { MapPin } from 'lucide-react';

import { cn } from '../lib/utils';
import { Input } from './input';

export interface LocationPickerProps {
  /** Called whenever a valid coordinate is set. */
  onSelect: (lat: number, lng: number) => void;
  value?: { lat: number; lng: number };
  className?: string;
}

/**
 * Lightweight coordinate picker (lat/lng inputs).
 *
 * NOTE: The full Leaflet pin-drop map is wired up in the frontend tasks
 * (T17/T18) where react-leaflet is added to apps/web. Keeping the shared
 * UI package free of heavy map deps; this provides the same onSelect
 * contract so pages can swap in the map without changing call sites.
 */
export function LocationPicker({ onSelect, value, className }: LocationPickerProps) {
  const [lat, setLat] = React.useState(value?.lat?.toString() ?? '');
  const [lng, setLng] = React.useState(value?.lng?.toString() ?? '');

  function emit(nextLat: string, nextLng: string) {
    const parsedLat = Number.parseFloat(nextLat);
    const parsedLng = Number.parseFloat(nextLng);
    if (!Number.isNaN(parsedLat) && !Number.isNaN(parsedLng)) {
      onSelect(parsedLat, parsedLng);
    }
  }

  return (
    <div className={cn('space-y-2', className)} data-testid="location-picker">
      <div className="flex items-center gap-1 text-sm text-muted-foreground">
        <MapPin className="h-4 w-4" aria-hidden="true" />
        <span>Pilih lokasi</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Input
          type="number"
          step="any"
          inputMode="decimal"
          placeholder="Lintang (lat)"
          aria-label="Lintang"
          value={lat}
          onChange={(e) => {
            setLat(e.target.value);
            emit(e.target.value, lng);
          }}
        />
        <Input
          type="number"
          step="any"
          inputMode="decimal"
          placeholder="Bujur (lng)"
          aria-label="Bujur"
          value={lng}
          onChange={(e) => {
            setLng(e.target.value);
            emit(lat, e.target.value);
          }}
        />
      </div>
    </div>
  );
}
