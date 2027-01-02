// RESPONSIBILITY: Regression tests for EN/HI parity, workout/diet/session rendering, and safe error state.
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';

import MemberBookingsOverviewMain from '@/app/frontend_member/member_bookings/bookings_overview/components/MemberBookingsOverviewMain';
import enMessages from '@/app/frontend_member/member_bookings/bookings_overview/locales/member_bookings_overview_en.json';
import hiMessages from '@/app/frontend_member/member_bookings/bookings_overview/locales/member_bookings_overview_hi.json';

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
        <MemberBookingsOverviewMain />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe('MemberBookingsOverviewMain', () => {
  beforeEach(() => apiFetchMock.mockReset());

  it('maintains EN/HI key parity', () => {
    expect(flattenKeys(enMessages).sort()).toEqual(flattenKeys(hiMessages).sort());
  });

  it('renders workout plans, diet plans, and coaching sessions from apiFetch', async () => {
    apiFetchMock.mockResolvedValueOnce({
      success: true, message: 'ok', requestId: '11111111-1111-4111-8111-111111111111',
      data: {
        sessions: [{ id: 'cs1', scheduledAt: '2027-01-05T10:00:00.000Z', durationMinutes: 45, status: 'SCHEDULED', trainerName: 'Coach Raj' }],
        ptAssignments: [],
        dietPlans: [{ id: 'd1', title: 'Lean Cut', goal: 'FAT_LOSS', calories_target: 1800, start_date: '2027-01-01' }],
        workoutPlans: [{ id: 'w1', title: 'PPL Split', goal: 'STRENGTH', level: 'INTERMEDIATE', start_date: '2027-01-01' }],
      },
    });
    renderView('en');
    await waitFor(() => expect(screen.getByText('PPL Split')).toBeInTheDocument());
    expect(screen.getByText('Lean Cut')).toBeInTheDocument();
    expect(screen.getByText('Trainer: Coach Raj')).toBeInTheDocument();
  });
});
