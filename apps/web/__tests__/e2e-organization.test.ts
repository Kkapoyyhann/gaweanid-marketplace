import { describe, it, expect } from 'vitest';
import {
  CreateOrganizationSchema,
  UpdateOrganizationSchema,
  InviteMemberSchema,
  OrgRoleSchema,
  OrgBusinessTypeSchema,
} from '@gaweanid/types';

const VALID_ID = '550e8400-e29b-41d4-a716-446655440000';

describe('E2E Feature 5: Organization (B2B)', () => {
  describe('CreateOrganizationSchema', () => {
    it('accepts valid org creation', () => {
      const r = CreateOrganizationSchema.safeParse({
        name: 'PT Bersih Sejahtera',
        business_type: 'cleaning_service',
        address: 'Jl. Raya Gubeng No. 100, Surabaya',
      });
      expect(r.success).toBe(true);
    });

    it('accepts minimal org creation', () => {
      const r = CreateOrganizationSchema.safeParse({ name: 'My Org' });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.business_type).toBe('other');
    });

    it('rejects name shorter than 2 characters', () => {
      const r = CreateOrganizationSchema.safeParse({ name: 'A' });
      expect(r.success).toBe(false);
    });

    it('rejects name longer than 100 characters', () => {
      const r = CreateOrganizationSchema.safeParse({ name: 'X'.repeat(101) });
      expect(r.success).toBe(false);
    });

    it('rejects invalid business_type', () => {
      const r = CreateOrganizationSchema.safeParse({ name: 'My Org', business_type: 'invalid' });
      expect(r.success).toBe(false);
    });
  });

  describe('UpdateOrganizationSchema', () => {
    it('accepts partial updates', () => {
      expect(UpdateOrganizationSchema.safeParse({ name: 'New Name' }).success).toBe(true);
      expect(UpdateOrganizationSchema.safeParse({ business_type: 'construction' }).success).toBe(true);
      expect(UpdateOrganizationSchema.safeParse({ address: 'New Address' }).success).toBe(true);
    });

    it('accepts empty update', () => {
      expect(UpdateOrganizationSchema.safeParse({}).success).toBe(true);
    });

    it('accepts nullable address', () => {
      const r = UpdateOrganizationSchema.safeParse({ address: null });
      expect(r.success).toBe(true);
    });
  });

  describe('InviteMemberSchema', () => {
    it('accepts valid invite with user_id', () => {
      const r = InviteMemberSchema.safeParse({ user_id: VALID_ID, role: 'manager' });
      expect(r.success).toBe(true);
    });

    it('accepts valid invite with email identifier', () => {
      const r = InviteMemberSchema.safeParse({ identifier: 'worker@test.com', role: 'viewer' });
      expect(r.success).toBe(true);
    });

    it('defaults role to viewer', () => {
      const r = InviteMemberSchema.safeParse({ user_id: VALID_ID });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.role).toBe('viewer');
    });

    it('requires either user_id or identifier', () => {
      const r = InviteMemberSchema.safeParse({ role: 'viewer' });
      expect(r.success).toBe(false);
    });

    it('rejects invalid user_id UUID', () => {
      const r = InviteMemberSchema.safeParse({ user_id: 'not-uuid', role: 'viewer' });
      expect(r.success).toBe(false);
    });
  });

  describe('OrgRoleSchema', () => {
    it('validates all roles', () => {
      ['owner', 'admin', 'manager', 'viewer'].forEach((r) => {
        expect(OrgRoleSchema.safeParse(r).success).toBe(true);
      });
    });
  });

  describe('OrgBusinessTypeSchema', () => {
    it('validates all business types', () => {
      ['cleaning_service', 'construction', 'maintenance', 'catering', 'other'].forEach((t) => {
        expect(OrgBusinessTypeSchema.safeParse(t).success).toBe(true);
      });
    });
  });
});
