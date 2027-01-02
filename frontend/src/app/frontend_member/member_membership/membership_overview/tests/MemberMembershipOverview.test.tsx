// RESPONSIBILITY: Regression tests for EN/HI parity, anti-100x currency, populated rows, and safe error state.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';

import MemberMembershipOverviewMain from '@/app/frontend_member/member_membership/membership_overview/components/MemberMembershipOverviewMain';
import enMessages from '@/app/frontend_member/member_membership/membership_overview/locales/member_membership_overview_en.json';
import hiMessages from '@/app/frontend_member/member_membership/membership_overview/locales/member_membership_overview_hi.json';
import { memberMembershipFormatCurrency } from '@/app/frontend_member/member_membership/membership_overview/utils/member_membership_overview.utils';

const apiFetchMock = vi.fn();
vi.mock('@/lib/api', () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
  getVerifiedSessionUser: vi.fn().mockResolvedValue({ id: 'u1', tenantId: 't1', branchId: 'b1' }),
}));

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' && !Array.isArray(v)
      ? flattenKeys(v as Record<string, unknown>, key)
      : [key];
  });
}

function renderView(locale: 'en' | 'hi' = 'en') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
        <MemberMembershipOverviewMain />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('MemberMembershipOverviewMain', () => {
  beforeEach(() => apiFetchMock.mockReset());

  it('maintains EN/HI parity and formats minor units once', () => {
    expect(flattenKeys(enMessages).sort()).toEqual(flattenKeys(hiMessages).sort());
    expect(memberMembershipFormatCurrency(300000, 'INR', 'en-IN')).toContain('3,000.00');
  });

  it('renders rows using apiFetch and hides raw errors on failure', async () => {
    apiFetchMock.mockResolvedValueOnce({
      success: true,
      message: 'ok',
      requestId: '11111111-1111-4111-8111-111111111111',
      data: [{
        id: 's1', planName: 'Gold Annual', startDate: '2026-01-01', endDate: '2026-12-31',
        status: 'ACTIVE', totalMinor: 300000, paidMinor: 200000, dueMinor: 100000, currency: 'INR',
      }],
    });
    renderView('en');
    await waitFor(() => expect(screen.getByText('Gold Annual')).toBeInTheDocument());
    expect(screen.getByText(/3,000\.00/)).toBeInTheDocument();
    expect(apiFetchMock).toHaveBeenCalledTimes(1);

    apiFetchMock.mockResolvedValueOnce({
      success: false, message: 'INTERNAL_SECRET', data: null, errorCode: 'NETWORK_ERROR', statusCode: 0,
      requestId: '22222222-2222-4222-8222-222222222222',
    });
    renderView('hi');
    await waitFor(() => {
      const alert = screen.getByTestId('member-membership-error');
      expect(alert).toHaveTextContent(hiMessages.MEMBER_MEMBERSHIP_OVERVIEW.ERRORS.NETWORK);
      expect(alert).not.toHaveTextContent('INTERNAL_SECRET');
    });
  });
});
