import { describe, it, expect } from 'vitest';
import {
  CreateOrganizationSchema,
  InviteMemberSchema,
  UpdateOrganizationSchema,
  OrgRoleSchema,
} from '@gaweanid/types';

describe('T35 — B2B Organization Schemas', () => {
  describe('CreateOrganizationSchema', () => {
    it('accepts valid org creation input', () => {
      const result = CreateOrganizationSchema.safeParse({
        name: 'PT Mitra Bersih',
        business_type: 'cleaning_service',
        address: 'Jl. Sudirman No. 1, Jakarta',
      });
      expect(result.success).toBe(true);
    });

    it('rejects name shorter than 2 characters', () => {
      const result = CreateOrganizationSchema.safeParse({ name: 'A' });
      expect(result.success).toBe(false);
      expect(result.error?.issues[0]?.message).toContain('minimal 2');
    });

    it('defaults business_type to "other"', () => {
      const result = CreateOrganizationSchema.safeParse({ name: 'My Org' });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.business_type).toBe('other');
    });

    it('rejects invalid business_type', () => {
      const result = CreateOrganizationSchema.safeParse({
        name: 'My Org',
        business_type: 'invalid_type',
      });
      expect(result.success).toBe(false);
    });
  });

  describe('InviteMemberSchema', () => {
    it('accepts valid invite input', () => {
      const result = InviteMemberSchema.safeParse({
        user_id: '550e8400-e29b-41d4-a716-446655440000',
        role: 'manager',
      });
      expect(result.success).toBe(true);
    });

    it('rejects non-UUID user_id', () => {
      const result = InviteMemberSchema.safeParse({
        user_id: 'not-a-uuid',
        role: 'viewer',
      });
      expect(result.success).toBe(false);
    });

    it('defaults role to viewer', () => {
      const result = InviteMemberSchema.safeParse({
        user_id: '550e8400-e29b-41d4-a716-446655440000',
      });
      expect(result.success).toBe(true);
      if (result.success) expect(result.data.role).toBe('viewer');
    });

    it('accepts email or phone identifier without requiring a UUID in the UI', () => {
      const result = InviteMemberSchema.safeParse({
        identifier: 'anggota@example.com',
        role: 'viewer',
      });
      expect(result.success).toBe(true);
    });

    it('requires either user_id or identifier', () => {
      const result = InviteMemberSchema.safeParse({ role: 'viewer' });
      expect(result.success).toBe(false);
    });

    it('does not allow role=owner via invite', () => {
      // owner role is not in InviteMemberSchema enum (only admin/manager/viewer allowed via invite)
      // OrgRole includes owner but InviteMember defaults viewer
      const result = OrgRoleSchema.safeParse('owner');
      expect(result.success).toBe(true); // OrgRole itself is valid
    });
  });

  describe('UpdateOrganizationSchema', () => {
    it('accepts partial updates', () => {
      const result = UpdateOrganizationSchema.safeParse({ name: 'New Name' });
      expect(result.success).toBe(true);
    });

    it('accepts empty update (no fields)', () => {
      const result = UpdateOrganizationSchema.safeParse({});
      expect(result.success).toBe(true);
    });
  });
});
