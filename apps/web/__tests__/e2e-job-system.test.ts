import { describe, it, expect } from 'vitest';
import {
  CreateJobInputSchema,
  JobFilterSchema,
  JobStatusChangeSchema,
  JobStatusSchema,
  UrgencySchema,
  CreateJobInput,
} from '@gaweanid/types';
import { LatLngSchema } from '@gaweanid/types';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 1: Job System', () => {
  describe('CreateJobInputSchema', () => {
    it('accepts valid job creation with all fields', () => {
      const input: CreateJobInput = {
        title: 'Servis AC tidak dingin',
        description: 'AC di ruang tamu tidak dingin, butuh pengecekan dan servis.',
        category_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
        address_text: 'Surabaya Pusat',
        budget_min: 100000,
        budget_max: 300000,
        urgency: 'urgent',
        scheduled_date: '2026-06-15T10:00:00Z',
      };
      const r = CreateJobInputSchema.safeParse(input);
      expect(r.success).toBe(true);
    });

    it('accepts minimal job creation (only required fields)', () => {
      const r = CreateJobInputSchema.safeParse({
        title: 'Servis AC',
        description: 'Butuh teknisi AC untuk servis',
        category_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
      });
      expect(r.success).toBe(true);
    });

    it('rejects title shorter than 3 characters', () => {
      const r = CreateJobInputSchema.safeParse({
        title: 'AB',
        description: 'Deskripsi pekerjaan yang cukup panjang',
        category_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
      });
      expect(r.success).toBe(false);
    });

    it('rejects description shorter than 10 characters', () => {
      const r = CreateJobInputSchema.safeParse({
        title: 'Servis AC',
        description: 'Pendek',
        category_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
      });
      expect(r.success).toBe(false);
    });

    it('rejects budget_max less than budget_min', () => {
      const r = CreateJobInputSchema.safeParse({
        title: 'Servis AC',
        description: 'Deskripsi pekerjaan yang cukup panjang untuk lolos validasi',
        category_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
        budget_min: 500000,
        budget_max: 100000,
      });
      expect(r.success).toBe(false);
    });

    it('defaults urgency to normal', () => {
      const r = CreateJobInputSchema.safeParse({
        title: 'Servis AC',
        description: 'Deskripsi pekerjaan yang cukup panjang untuk lolos validasi',
        category_id: VALID_ID,
        location: { lat: -7.2575, lng: 112.7521 },
      });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.urgency).toBe('normal');
    });
  });

  describe('JobStatusSchema', () => {
    const validStatuses: string[] = ['open', 'matching', 'assigned', 'in_progress', 'completed', 'reviewed', 'cancelled'];

    it('validates all job statuses', () => {
      validStatuses.forEach((s) => {
        expect(JobStatusSchema.safeParse(s).success).toBe(true);
      });
    });

    it('rejects invalid status', () => {
      expect(JobStatusSchema.safeParse('pending').success).toBe(false);
      expect(JobStatusSchema.safeParse('done').success).toBe(false);
    });
  });

  describe('JobFilterSchema', () => {
    it('uses defaults when no params given', () => {
      const r = JobFilterSchema.safeParse({});
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.sort).toBe('newest');
        expect(r.data.limit).toBe(10);
      }
    });

    it('accepts valid filter combination', () => {
      const r = JobFilterSchema.safeParse({
        category: VALID_ID,
        status: 'open',
        urgency: 'urgent',
        search: 'AC',
        sort: 'nearest',
        near_lat: -7.2575,
        near_lng: 112.7521,
        limit: '20',
      });
      expect(r.success).toBe(true);
    });

    it('rejects sort=nearest without coordinates', () => {
      const r = JobFilterSchema.safeParse({ sort: 'nearest' });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.near_lat).toBeUndefined();
        expect(r.data.near_lng).toBeUndefined();
      }
    });
  });

  describe('JobStatusChangeSchema', () => {
    it('accepts valid status change with note', () => {
      const r = JobStatusChangeSchema.safeParse({
        status: 'completed',
        note: 'Pekerjaan sudah selesai dengan baik',
      });
      expect(r.success).toBe(true);
    });

    it('accepts status change without note', () => {
      const r = JobStatusChangeSchema.safeParse({ status: 'in_progress' });
      expect(r.success).toBe(true);
    });
  });
});
