// RESPONSIBILITY: Regression tests for EN/HI parity, populated attendance rows, and safe danger alert on failed check-in.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { NextIntlClientProvider } from 'next-intl';

import MemberAttendanceHistoryMain from '@/app/frontend_member/member_attendance/attendance_history/components/MemberAttendanceHistoryMain';
import enMessages from '@/app/frontend_member/member_attendance/attendance_history/locales/member_attendance_history_en.json';
import hiMessages from '@/app/frontend_member/member_attendance/attendance_history/locales/member_attendance_history_hi.json';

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
        <MemberAttendanceHistoryMain />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('MemberAttendanceHistoryMain', () => {
  beforeEach(() => apiFetchMock.mockReset());

  it('maintains EN/HI key parity', () => {
    expect(flattenKeys(enMessages).sort()).toEqual(flattenKeys(hiMessages).sort());
  });

  it('renders attendance rows and shows danger alert on failed check-in', async () => {
    const user = userEvent.setup();
    apiFetchMock
      .mockResolvedValueOnce({
        success: true, message: 'ok', requestId: '11111111-1111-4111-8111-111111111111',
        data: [{ id: 'a1', date: '2027-01-02', status: 'PRESENT', checkInAt: '2027-01-02T09:00:00.000Z', checkOutAt: null, method: 'QR' }],
      })
      .mockResolvedValueOnce({
        success: false, message: 'RAW_ERROR', data: null, errorCode: 'NETWORK_ERROR', statusCode: 0,
        requestId: '22222222-2222-4222-8222-222222222222',
      });

    renderView('en');
    await waitFor(() => expect(screen.getByText('2027-01-02')).toBeInTheDocument());
    await user.click(screen.getByTestId('member-attendance-checkin-btn'));
    await waitFor(() => {
      const fb = screen.getByTestId('member-attendance-feedback');
      expect(fb).toHaveAttribute('role', 'alert');
      expect(fb).toHaveTextContent(enMessages.MEMBER_ATTENDANCE_HISTORY.ERRORS.NETWORK);
      expect(fb).not.toHaveTextContent('RAW_ERROR');
    });
  });
});
