import { describe, it, expect } from 'vitest';
import { VerificationStatusSchema } from '@gaweanid/types';
import { CreateReviewInputSchema, ReviewListQuerySchema } from '@gaweanid/types';
import {
  WorkerOnboardingSchema,
  ProfileUpdateSchema,
  UserRoleSchema,
} from '@gaweanid/types';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 10: Worker Verification', () => {
  describe('VerificationStatusSchema', () => {
    it('validates all statuses', () => {
      ['pending', 'approved', 'rejected'].forEach((s) => {
        expect(VerificationStatusSchema.safeParse(s).success).toBe(true);
      });
    });

    it('rejects invalid status', () => {
      expect(VerificationStatusSchema.safeParse('reviewing').success).toBe(false);
    });
  });
});

describe('E2E Feature 11: Reviews', () => {
  describe('CreateReviewInputSchema', () => {
    it('accepts valid review', () => {
      const r = CreateReviewInputSchema.safeParse({
        job_id: VALID_ID,
        rating: 5,
        comment: 'Pekerjaan sangat memuaskan dan hasilnya rapi!',
      });
      expect(r.success).toBe(true);
    });

    it('accepts review without comment', () => {
      const r = CreateReviewInputSchema.safeParse({
        job_id: VALID_ID,
        rating: 4,
      });
      expect(r.success).toBe(true);
    });

    it('rejects rating below 1', () => {
      const r = CreateReviewInputSchema.safeParse({
        job_id: VALID_ID,
        rating: 0,
      });
      expect(r.success).toBe(false);
    });

    it('rejects rating above 5', () => {
      const r = CreateReviewInputSchema.safeParse({
        job_id: VALID_ID,
        rating: 6,
      });
      expect(r.success).toBe(false);
    });

    it('rejects comment shorter than 10 chars when provided', () => {
      const r = CreateReviewInputSchema.safeParse({
        job_id: VALID_ID,
        rating: 5,
        comment: 'Pendek',
      });
      expect(r.success).toBe(false);
    });

    it('rejects comment longer than 500 chars', () => {
      const r = CreateReviewInputSchema.safeParse({
        job_id: VALID_ID,
        rating: 5,
        comment: 'X'.repeat(501),
      });
      expect(r.success).toBe(false);
    });
  });

  describe('ReviewListQuerySchema', () => {
    it('uses defaults', () => {
      const r = ReviewListQuerySchema.safeParse({});
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.limit).toBe(20);
      }
    });

    it('accepts cursor for pagination', () => {
      const r = ReviewListQuerySchema.safeParse({ cursor: 'abc123', limit: '10' });
      expect(r.success).toBe(true);
    });
  });
});

describe('E2E Feature 12: Worker Profile & User', () => {
  describe('WorkerOnboardingSchema', () => {
    it('accepts valid onboarding', () => {
      const r = WorkerOnboardingSchema.safeParse({
        bio: 'Teknisi AC berpengalaman',
        skills: ['AC Repair', 'Installation'],
        category_ids: [VALID_ID],
        service_radius_km: 15,
        hourly_rate: 80000,
        location: { lat: -7.2575, lng: 112.7521 },
      });
      expect(r.success).toBe(true);
    });

    it('rejects empty category_ids', () => {
      const r = WorkerOnboardingSchema.safeParse({
        category_ids: [],
        service_radius_km: 5,
        location: { lat: -7.2575, lng: 112.7521 },
      });
      expect(r.success).toBe(false);
    });
  });

  describe('ProfileUpdateSchema', () => {
    it('accepts valid profile update', () => {
      const r = ProfileUpdateSchema.safeParse({
        full_name: 'Andi Wijaya',
        phone: '+6281234567890',
      });
      expect(r.success).toBe(true);
    });

    it('rejects invalid phone format', () => {
      const r = ProfileUpdateSchema.safeParse({
        phone: '123456',
      });
      expect(r.success).toBe(false);
    });
  });

  describe('UserRoleSchema', () => {
    it('validates all roles', () => {
      ['CLIENT', 'WORKER', 'ADMIN'].forEach((r) => {
        expect(UserRoleSchema.safeParse(r).success).toBe(true);
      });
    });
  });
});
