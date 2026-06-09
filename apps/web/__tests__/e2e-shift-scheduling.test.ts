import { describe, it, expect } from 'vitest';
import {
  CreateShiftSchema,
  UpdateShiftSchema,
  WorkerShiftFilterSchema,
  ShiftStatusSchema,
} from '@gaweanid/types';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 6: Shift Scheduling', () => {
  const baseShift = {
    org_id: VALID_ID,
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

    it('accepts shift with location', () => {
      const r = CreateShiftSchema.safeParse({
        ...baseShift,
        location: { lat: -7.2575, lng: 112.7521 },
        location_name: 'Kantor Pusat',
      });
      expect(r.success).toBe(true);
    });

    it('accepts recurring shift with recurrence_rule', () => {
      const r = CreateShiftSchema.safeParse({
        ...baseShift,
        is_recurring: true,
        recurrence_rule: 'FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR',
      });
      expect(r.success).toBe(true);
    });

    it('rejects empty title', () => {
      const r = CreateShiftSchema.safeParse({ ...baseShift, title: '' });
      expect(r.success).toBe(false);
    });

    it('rejects title longer than 200 chars', () => {
      const r = CreateShiftSchema.safeParse({ ...baseShift, title: 'X'.repeat(201) });
      expect(r.success).toBe(false);
    });

    it('rejects invalid datetime format', () => {
      const r = CreateShiftSchema.safeParse({ ...baseShift, start_time: '10-06-2026 07:00' });
      expect(r.success).toBe(false);
    });

    it('rejects missing org_id', () => {
      const { org_id, ...rest } = baseShift;
      const r = CreateShiftSchema.safeParse(rest);
      expect(r.success).toBe(false);
    });

    it('rejects missing worker_id', () => {
      const { worker_id, ...rest } = baseShift;
      const r = CreateShiftSchema.safeParse(rest);
      expect(r.success).toBe(false);
    });
  });

  describe('UpdateShiftSchema', () => {
    it('accepts partial updates', () => {
      expect(UpdateShiftSchema.safeParse({ title: 'Shift Sore' }).success).toBe(true);
      expect(UpdateShiftSchema.safeParse({ status: 'cancelled' }).success).toBe(true);
      expect(UpdateShiftSchema.safeParse({}).success).toBe(true);
    });

    it('rejects invalid status', () => {
      expect(UpdateShiftSchema.safeParse({ status: 'deleted' }).success).toBe(false);
    });
  });

  describe('WorkerShiftFilterSchema', () => {
    it('accepts valid week filter', () => {
      const r = WorkerShiftFilterSchema.safeParse({ week: '2026-06-10' });
      expect(r.success).toBe(true);
    });

    it('accepts empty filter', () => {
      const r = WorkerShiftFilterSchema.safeParse({});
      expect(r.success).toBe(true);
    });
  });

  describe('ShiftStatusSchema', () => {
    it('validates all statuses', () => {
      ['scheduled', 'in_progress', 'completed', 'cancelled'].forEach((s) => {
        expect(ShiftStatusSchema.safeParse(s).success).toBe(true);
      });
    });

    it('rejects invalid status', () => {
      expect(ShiftStatusSchema.safeParse('pending').success).toBe(false);
    });
  });
});
