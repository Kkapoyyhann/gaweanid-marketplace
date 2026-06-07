/**
 * Attendance helpers (T36).
 *
 * The authoritative geofence + late/early checks run in PostGIS inside the
 * attendance_clock_in/out SQL functions (so they can't be bypassed). These
 * TS helpers mirror that logic for UI previews, tests, and non-DB callers.
 */
import type { AttendanceStatus } from './database.types';

export interface LatLng {
  lat: number;
  lng: number;
}

const EARTH_RADIUS_M = 6_371_000;

/** Great-circle distance in meters between two points (Haversine). */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h =
    Math.sin(dLat / 2) ** 2 + Math.sin(dLng / 2) ** 2 * Math.cos(lat1) * Math.cos(lat2);
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h));
}

/** Whether a worker location is within `radiusMeters` of a shift location. */
export function isWithinGeofence(
  workerLocation: LatLng,
  shiftLocation: LatLng,
  radiusMeters = 500,
): boolean {
  return haversineMeters(workerLocation, shiftLocation) <= radiusMeters;
}

/**
 * Determine clock-in status vs a shift's start time.
 * Late when clocking in more than `toleranceMinutes` after start.
 */
export function calculateAttendanceStatus(
  clockTime: Date,
  shiftStartTime: Date,
  toleranceMinutes = 15,
): Extract<AttendanceStatus, 'on_time' | 'late'> {
  const graceMs = toleranceMinutes * 60 * 1000;
  return clockTime.getTime() > shiftStartTime.getTime() + graceMs ? 'late' : 'on_time';
}
