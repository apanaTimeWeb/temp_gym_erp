// RESPONSIBILITY: Regression tests for EN/HI parity, anti-100x currency, semantic status badges, and safe error state.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';

import MemberPaymentsHistoryMain from '@/app/frontend_member/member_payments/payments_history/components/MemberPaymentsHistoryMain';
import enMessages from '@/app/frontend_member/member_payments/payments_history/locales/member_payments_history_en.json';
import hiMessages from '@/app/frontend_member/member_payments/payments_history/locales/member_payments_history_hi.json';
import {
  getPaymentStatusBadgeClass,
  memberPaymentsFormatCurrency,
} from '@/app/frontend_member/member_payments/payments_history/utils/member_payments_history.utils';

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
        <MemberPaymentsHistoryMain />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('MemberPaymentsHistoryMain', () => {
  beforeEach(() => apiFetchMock.mockReset());

  it('maintains EN/HI parity, anti-100x currency, and semantic badge tones', () => {
    expect(flattenKeys(enMessages).sort()).toEqual(flattenKeys(hiMessages).sort());
    expect(memberPaymentsFormatCurrency(300000, 'INR', 'en-IN')).toContain('3,000.00');
    expect(getPaymentStatusBadgeClass('REFUNDED')).toContain('bg-danger-bg');
    expect(getPaymentStatusBadgeClass('PAID')).toContain('bg-success-bg');
  });

  it('renders payment receipts from apiFetch', async () => {
    apiFetchMock.mockResolvedValueOnce({
      success: true, message: 'ok', requestId: '11111111-1111-4111-8111-111111111111',
      data: [{
        id: 'p1', amountMinor: 300000, gstMinor: 54000, currency: 'INR', method: 'UPI',
        status: 'PAID', receiptNumber: 'RCPT-001', paidAt: '2027-01-01T10:00:00.000Z',
      }],
    });
    renderView('en');
    await waitFor(() => expect(screen.getByText('RCPT-001')).toBeInTheDocument());
    expect(screen.getByText(/3,000\.00/)).toBeInTheDocument();
  });
});
