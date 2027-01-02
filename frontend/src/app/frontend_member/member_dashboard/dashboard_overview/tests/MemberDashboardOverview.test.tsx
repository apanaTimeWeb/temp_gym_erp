// RESPONSIBILITY: Regression tests for EN/HI parity, anti-100x currency formatting, 0-visit preservation, and error banner styling.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';

import MemberDashboardOverviewMain from '@/app/frontend_member/member_dashboard/dashboard_overview/components/MemberDashboardOverviewMain';
import enMessages from '@/app/frontend_member/member_dashboard/dashboard_overview/locales/member_dashboard_overview_en.json';
import hiMessages from '@/app/frontend_member/member_dashboard/dashboard_overview/locales/member_dashboard_overview_hi.json';
import { memberDashboardFormatCurrency } from '@/app/frontend_member/member_dashboard/dashboard_overview/utils/member_dashboard_overview.utils';

const apiFetchMock = vi.fn();
vi.mock('@/lib/api', () => ({
  apiFetch: (...args: unknown[]) => apiFetchMock(...args),
  getVerifiedSessionUser: vi.fn().mockResolvedValue({
    id: 'u1',
    tenantId: 't1',
    branchId: 'b1',
  }),
}));

function flattenKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const key = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === 'object' && !Array.isArray(v)
      ? flattenKeys(v as Record<string, unknown>, key)
      : [key];
  });
}

function renderDashboard(locale: 'en' | 'hi' = 'en') {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale={locale} messages={locale === 'hi' ? hiMessages : enMessages}>
        <MemberDashboardOverviewMain />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('MemberDashboardOverviewMain', () => {
  beforeEach(() => {
    apiFetchMock.mockReset();
  });

  it('maintains EN/HI key parity and converts minor units exactly once (anti-100x)', () => {
    expect(flattenKeys(enMessages).sort()).toEqual(flattenKeys(hiMessages).sort());
    expect(memberDashboardFormatCurrency(300000, 'INR', 'en-IN')).toContain('3,000.00');
  });

  it('renders 0 visits and shows danger alert when QR check-in fails', async () => {
    const user = userEvent.setup();
    apiFetchMock
      .mockResolvedValueOnce({
        success: true,
        message: 'ok',
        requestId: '11111111-1111-4111-8111-111111111111',
        data: {
          member: {
            id: 'm1',
            memberCode: 'MEM-1',
            fullName: 'Aarav',
            email: null,
            phone: '9999999999',
            status: 'ACTIVE',
            branchName: 'Main',
            photoUrl: null,
            currency: 'INR',
          },
          activeSubscription: null,
          visitsThisMonth: 0,
          totalPaidMinor: 300000,
          totalDueMinor: 0,
          unreadNotifications: 0,
        },
      })
      .mockResolvedValueOnce({
        success: false,
        message: 'RAW_DB_ERR',
        data: null,
        errorCode: 'NETWORK_ERROR',
        statusCode: 0,
        requestId: '22222222-2222-4222-8222-222222222222',
      });

    renderDashboard('en');
    await waitFor(() => expect(screen.getByText('Welcome, Aarav')).toBeInTheDocument());
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText(/3,000\.00/)).toBeInTheDocument();

    await user.click(screen.getByTestId('member-qr-checkin-btn'));
    await waitFor(() => {
      const fb = screen.getByTestId('member-checkin-feedback');
      expect(fb).toHaveAttribute('role', 'alert');
      expect(fb).toHaveTextContent(enMessages.MEMBER_DASHBOARD_OVERVIEW.ERRORS.NETWORK);
      expect(fb).not.toHaveTextContent('RAW_DB_ERR');
    });
  });
});
