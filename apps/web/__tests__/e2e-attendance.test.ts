import { describe, it, expect } from 'vitest';
import {
  ClockInSchema,
  ClockOutSchema,
  AttendanceFilterSchema,
  AttendanceSummarySchema,
  GeoPointSchema,
  AttendanceStatusSchema,
} from '@gaweanid/types';
import { haversineMeters, isWithinGeofence, calculateAttendanceStatus } from '@gaweanid/db';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 7: GPS Attendance', () => {
  describe('GeoPointSchema', () => {
    it('accepts valid Surabaya coordinates', () => {
      expect(GeoPointSchema.safeParse({ lat: -7.2575, lng: 112.7521 }).success).toBe(true);
    });

    it('accepts valid Jakarta coordinates', () => {
      expect(GeoPointSchema.safeParse({ lat: -6.2088, lng: 106.8456 }).success).toBe(true);
    });

    it('rejects latitude out of Indonesia range', () => {
      expect(GeoPointSchema.safeParse({ lat: 95, lng: 106 }).success).toBe(false);
      expect(GeoPointSchema.safeParse({ lat: -95, lng: 106 }).success).toBe(false);
    });

    it('rejects longitude out of range', () => {
      expect(GeoPointSchema.safeParse({ lat: -6, lng: 181 }).success).toBe(false);
      expect(GeoPointSchema.safeParse({ lat: -6, lng: -181 }).success).toBe(false);
    });
  });

  describe('ClockInSchema', () => {
    it('accepts valid clock-in', () => {
      const r = ClockInSchema.safeParse({ org_id: VALID_ID, location: { lat: -7.2575, lng: 112.7521 } });
      expect(r.success).toBe(true);
    });

    it('accepts clock-in with optional shift_id', () => {
      const r = ClockInSchema.safeParse({
        org_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
        shift_id: VALID_ID,
      });
      expect(r.success).toBe(true);
    });

    it('accepts clock-in with notes', () => {
      const r = ClockInSchema.safeParse({
        org_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
        notes: 'Hari ini agak terlambat karena macet',
      });
      expect(r.success).toBe(true);
    });

    it('rejects missing org_id', () => {
      const r = ClockInSchema.safeParse({ location: { lat: -7.2575, lng: 112.7521 } });
      expect(r.success).toBe(false);
    });

    it('rejects notes exceeding 500 chars', () => {
      const r = ClockInSchema.safeParse({
        org_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
        notes: 'X'.repeat(501),
      });
      expect(r.success).toBe(false);
    });
  });

  describe('ClockOutSchema', () => {
    it('accepts valid clock-out', () => {
      const r = ClockOutSchema.safeParse({ location: { lat: -7.2575, lng: 112.7521 } });
      expect(r.success).toBe(true);
    });

    it('rejects missing location', () => {
      expect(ClockOutSchema.safeParse({}).success).toBe(false);
    });
  });

  describe('AttendanceFilterSchema', () => {
    it('uses defaults', () => {
      const r = AttendanceFilterSchema.safeParse({ org_id: VALID_ID });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(20);
        expect(r.data.offset).toBe(0);
      }
    });

    it('coerces string params', () => {
      const r = AttendanceFilterSchema.safeParse({ org_id: VALID_ID, limit: '50', offset: '10' });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(50);
        expect(r.data.offset).toBe(10);
      }
    });

    it('rejects limit > 100', () => {
      const r = AttendanceFilterSchema.safeParse({ org_id: VALID_ID, limit: '200' });
      expect(r.success).toBe(false);
    });
  });

  describe('AttendanceSummarySchema', () => {
    it('accepts valid month format', () => {
      const r = AttendanceSummarySchema.safeParse({ org_id: VALID_ID, month: '2026-06' });
      expect(r.success).toBe(true);
    });

    it('rejects invalid month format', () => {
      const r = AttendanceSummarySchema.safeParse({ org_id: VALID_ID, month: '06-2026' });
      expect(r.success).toBe(false);
    });
  });

  describe('AttendanceStatusSchema', () => {
    it('validates all statuses', () => {
      ['on_time', 'late', 'early_leave', 'absent'].forEach((s) => {
        expect(AttendanceStatusSchema.safeParse(s).success).toBe(true);
      });
    });
  });

  describe('Business Logic: haversineMeters', () => {
    it('calculates distance between same point as 0', () => {
      const dist = haversineMeters(
        { lat: -7.2575, lng: 112.7521 },
        { lat: -7.2575, lng: 112.7521 },
      );
      expect(dist).toBe(0);
    });

    it('calculates distance between nearby points', () => {
      const dist = haversineMeters(
        { lat: -7.2575, lng: 112.7521 },
        { lat: -7.265, lng: 112.74 },
      );
      expect(dist).toBeGreaterThan(0);
      expect(dist).toBeLessThan(5000);
    });

    it('calculates distance between distant points', () => {
      const dist = haversineMeters(
        { lat: -7.2575, lng: 112.7521 },
        { lat: -6.2088, lng: 106.8456 },
      );
      expect(dist).toBeGreaterThan(200000);
    });
  });

  describe('Business Logic: isWithinGeofence', () => {
    it('returns true for same location', () => {
      expect(isWithinGeofence(
        { lat: -7.2575, lng: 112.7521 },
        { lat: -7.2575, lng: 112.7521 },
      )).toBe(true);
    });

    it('returns true for nearby location within 500m', () => {
      expect(isWithinGeofence(
        { lat: -7.2575, lng: 112.7521 },
        { lat: -7.258, lng: 112.752 },
      )).toBe(true);
    });

    it('returns false for distant location', () => {
      expect(isWithinGeofence(
        { lat: -7.2575, lng: 112.7521 },
        { lat: -7.32, lng: 112.80 },
      )).toBe(false);
    });
  });

  describe('Business Logic: calculateAttendanceStatus', () => {
    it('returns on_time when clocking in before shift start', () => {
      const clockTime = new Date('2026-06-10T06:55:00Z');
      const shiftStart = new Date('2026-06-10T07:00:00Z');
      expect(calculateAttendanceStatus(clockTime, shiftStart)).toBe('on_time');
    });

    it('returns on_time when clocking in within tolerance', () => {
      const clockTime = new Date('2026-06-10T07:10:00Z');
      const shiftStart = new Date('2026-06-10T07:00:00Z');
      expect(calculateAttendanceStatus(clockTime, shiftStart, 15)).toBe('on_time');
    });

    it('returns late when clocking in after tolerance', () => {
      const clockTime = new Date('2026-06-10T07:20:00Z');
      const shiftStart = new Date('2026-06-10T07:00:00Z');
      expect(calculateAttendanceStatus(clockTime, shiftStart, 15)).toBe('late');
    });
  });
});
