import { describe, expect, it } from 'vitest';

import {
  dashboardDestinationForRole,
  getSafeRedirectTarget,
  isExternalUrl,
} from '@/lib/auth/role-redirect';
import {
  buildCategoryJobHref,
  jobDetailHref,
  jobPostingSuccessHref,
} from '@/lib/routes';
import { resolvePaymentHandoff } from '@/lib/payments/handoff';

describe('MVP stabilization routing helpers', () => {
  it('uses the pekerjaan detail route after job creation', () => {
    const id = '11111111-1111-4111-8111-111111111111';

    expect(jobDetailHref(id)).toBe(`/pekerjaan/${id}`);
    expect(jobPostingSuccessHref({ id })).toBe(`/pekerjaan/${id}`);
  });

  it('builds client job creation links with optional category defaults', () => {
    expect(buildCategoryJobHref()).toBe('/jobs/new');
    expect(buildCategoryJobHref('servis-ac')).toBe('/jobs/new?category=servis-ac');
  });

  it('rejects unsafe post-auth redirect targets', () => {
    expect(getSafeRedirectTarget('/jobs/new')).toBe('/jobs/new');
    expect(getSafeRedirectTarget('https://evil.example/phish')).toBeNull();
    expect(getSafeRedirectTarget('//evil.example/phish')).toBeNull();
    expect(getSafeRedirectTarget('/masuk')).toBeNull();
  });

  it('can resolve admin users to a separate admin origin', () => {
    expect(
      dashboardDestinationForRole('ADMIN', { adminOrigin: 'http://localhost:3001/' })
    ).toBe('http://localhost:3001');
    expect(isExternalUrl('http://localhost:3001')).toBe(true);
  });
});

describe('payment handoff helper', () => {
  it('prefers provider payment URLs over internal status pages', () => {
    expect(
      resolvePaymentHandoff({
        transactionId: 'tx_123',
        paymentUrl: 'https://checkout.xendit.co/web/abc',
      })
    ).toEqual({ kind: 'external', href: 'https://checkout.xendit.co/web/abc' });
  });

  it('falls back to the internal status page when no provider URL exists', () => {
    expect(resolvePaymentHandoff({ transactionId: 'tx_123', paymentUrl: null })).toEqual({
      kind: 'internal',
      href: '/pembayaran/status/tx_123',
    });
  });
});
