import { describe, it, expect } from 'vitest';
import { CreateShiftSchema, UpdateShiftSchema, ShiftStatusSchema } from '@gaweanid/types';

describe('T37 — Shift Scheduling Schemas', () => {
  const baseShift = {
    org_id: '550e8400-e29b-41d4-a716-446655440000',
    worker_id: '550e8400-e29b-41d4-a716-446655440001',
    title: 'Shift Pagi',
    start_time: '2026-06-10T07:00:00.000Z',
    end_time: '2026-06-10T15:00:00.000Z',
  };

  describe('CreateShiftSchema', () => {
    it('accepts valid shift creation', () => {
      const r = CreateShiftSchema.safeParse(baseShift);
      expect(r.success).toBe(true);
    });

    it('defaults is_recurring to false', () => {
      const r = CreateShiftSchema.safeParse(baseShift);
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.is_recurring).toBe(false);
    });

    it('accepts optional location', () => {
      const r = CreateShiftSchema.safeParse({
        ...baseShift,
        location: { lat: -6.2088, lng: 106.8456 },
        location_name: 'Kantor Pusat',
      });
      expect(r.success).toBe(true);
    });

    it('rejects empty title', () => {
      const r = CreateShiftSchema.safeParse({ ...baseShift, title: '' });
      expect(r.success).toBe(false);
    });

    it('rejects title longer than 200 chars', () => {
      const r = CreateShiftSchema.safeParse({ ...baseShift, title: 'x'.repeat(201) });
      expect(r.success).toBe(false);
    });

    it('rejects invalid datetime format', () => {
      const r = CreateShiftSchema.safeParse({ ...baseShift, start_time: '10-06-2026 07:00' });
      expect(r.success).toBe(false);
    });

    it('accepts recurring shift with recurrence_rule', () => {
      const r = CreateShiftSchema.safeParse({
        ...baseShift,
        is_recurring: true,
        recurrence_rule: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
      });
      expect(r.success).toBe(true);
    });
  });

  describe('UpdateShiftSchema', () => {
    it('accepts partial updates', () => {
      expect(UpdateShiftSchema.safeParse({ title: 'Shift Sore' }).success).toBe(true);
      expect(UpdateShiftSchema.safeParse({ status: 'cancelled' }).success).toBe(true);
      expect(UpdateShiftSchema.safeParse({}).success).toBe(true);
    });

    it('rejects invalid status', () => {
      const r = UpdateShiftSchema.safeParse({ status: 'deleted' });
      expect(r.success).toBe(false);
    });
  });

  describe('ShiftStatusSchema', () => {
    it('validates all valid statuses', () => {
      const validStatuses = ['scheduled', 'in_progress', 'completed', 'cancelled'];
      validStatuses.forEach((s) => {
        expect(ShiftStatusSchema.safeParse(s).success).toBe(true);
      });
    });

    it('rejects invalid status', () => {
      expect(ShiftStatusSchema.safeParse('pending').success).toBe(false);
    });
  });
});
