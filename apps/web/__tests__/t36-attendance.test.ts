import { describe, it, expect } from 'vitest';
import { ClockInSchema, ClockOutSchema, AttendanceFilterSchema, GeoPointSchema } from '@gaweanid/types';

describe('T36 — GPS Attendance Schemas', () => {
  const validOrgId = '550e8400-e29b-41d4-a716-446655440000';
  const validLocation = { lat: -6.2088, lng: 106.8456 };

  describe('GeoPointSchema', () => {
    it('accepts valid Jakarta coordinates', () => {
      const r = GeoPointSchema.safeParse(validLocation);
      expect(r.success).toBe(true);
    });

    it('rejects latitude out of range', () => {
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
      const r = ClockInSchema.safeParse({ org_id: validOrgId, location: validLocation });
      expect(r.success).toBe(true);
    });

    it('accepts clock-in with optional shift_id', () => {
      const r = ClockInSchema.safeParse({
        org_id: validOrgId,
        location: validLocation,
        shift_id: '550e8400-e29b-41d4-a716-446655440001',
      });
      expect(r.success).toBe(true);
    });

    it('rejects missing org_id', () => {
      const r = ClockInSchema.safeParse({ location: validLocation });
      expect(r.success).toBe(false);
    });

    it('rejects invalid org_id UUID', () => {
      const r = ClockInSchema.safeParse({ org_id: 'not-uuid', location: validLocation });
      expect(r.success).toBe(false);
    });

    it('rejects notes exceeding 500 chars', () => {
      const r = ClockInSchema.safeParse({
        org_id: validOrgId, location: validLocation,
        notes: 'x'.repeat(501),
      });
      expect(r.success).toBe(false);
    });
  });

  describe('ClockOutSchema', () => {
    it('accepts valid clock-out', () => {
      const r = ClockOutSchema.safeParse({ location: validLocation });
      expect(r.success).toBe(true);
    });

    it('rejects missing location', () => {
      const r = ClockOutSchema.safeParse({});
      expect(r.success).toBe(false);
    });
  });

  describe('AttendanceFilterSchema', () => {
    it('accepts valid filters with defaults', () => {
      const r = AttendanceFilterSchema.safeParse({ org_id: validOrgId });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(20);
        expect(r.data.offset).toBe(0);
      }
    });

    it('coerces string limit/offset to numbers', () => {
      const r = AttendanceFilterSchema.safeParse({ org_id: validOrgId, limit: '50', offset: '10' });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(50);
        expect(r.data.offset).toBe(10);
      }
    });

    it('rejects limit > 100', () => {
      const r = AttendanceFilterSchema.safeParse({ org_id: validOrgId, limit: '200' });
      expect(r.success).toBe(false);
    });
  });
});
