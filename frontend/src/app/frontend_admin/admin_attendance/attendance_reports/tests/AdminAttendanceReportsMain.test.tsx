// RESPONSIBILITY: Verifies AdminAttendanceReportsMain renders in Hindi with live MSW data, unique sort aria-labels, and branch error recovery.
// DATA FLOW: MSW handlers + NextIntlClientProvider(hi) → AdminAttendanceReportsMain → DOM assertions.

import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import AdminAttendanceReportsMain from '@/app/frontend_admin/admin_attendance/attendance_reports/components/main_view/AdminAttendanceReportsMain';
import hiMessages from '@/app/frontend_admin/admin_attendance/attendance_reports/locales/admin_attendance_reports_hi.json';
import { createAdminAttendanceReportsAnalyticsScenarioHandler } from '@/app/frontend_admin/admin_attendance/attendance_reports/mocks/scenarios/admin_attendance_reports.scenarios';
import {
  adminFeatureMockServer,
  resetAdminFeatureMockServer,
  startAdminFeatureMockServer,
  stopAdminFeatureMockServer,
} from '@/app/frontend_admin/admin_attendance/attendance_reports/tests/harness/bootstrap';

vi.mock('next/navigation', () => ({
  useSearchParams: () => new URLSearchParams('range=this_month'),
  usePathname: () => '/frontend_admin/admin_attendance/attendance_reports',
  useRouter: () => ({ replace: vi.fn() }),
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => true, user: { id: 'admin-1', tenantId: 'tenant-1', role: 'ADMIN' } }),
}));

function renderMainHindi() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 }, mutations: { retry: false } },
  });
  return render(
    <NextIntlClientProvider locale="hi" messages={hiMessages}>
      <QueryClientProvider client={queryClient}>
        <AdminAttendanceReportsMain />
      </QueryClientProvider>
    </NextIntlClientProvider>,
  );
}

describe('AdminAttendanceReportsMain standalone Hindi & recovery', () => {
  beforeAll(() => startAdminFeatureMockServer());
  afterEach(() => resetAdminFeatureMockServer());
  afterAll(() => stopAdminFeatureMockServer());

  it('renders Hindi report headings, live heatmap cells, sort aria-labels with header names, and zero missing shared keys', async () => {
    renderMainHindi();
    expect(await screen.findByText('जिम के अनुसार उपस्थिति सारांश')).toBeInTheDocument();
    expect(screen.getByText('उपस्थिति हीटमैप (दिन के अनुसार)')).toBeInTheDocument();
    expect(screen.queryByText(/सिमुलेटेड/)).toBeNull();
    expect(screen.getAllByText('Downtown Main').length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/^\d+(\.\d+)?%$/).length).toBeGreaterThanOrEqual(21);
    expect(screen.getByRole('button', { name: 'जिम के अनुसार क्रमबद्ध करें' })).toBeInTheDocument();
    expect(screen.queryByText(/admin_attendance_reports\.shared\./)).toBeNull();
    expect(screen.queryByText(/admin_layout\./)).toBeNull();
  });

  it('surfaces branch reference load failures with Retry recovery', async () => {
    adminFeatureMockServer.use(
      createAdminAttendanceReportsAnalyticsScenarioHandler('SERVER_500', '*/api/v1/admin/reports/attendance/branch-references'),
    );
    renderMainHindi();
    expect(await screen.findByText('शाखा विकल्प लोड नहीं हो सके।')).toBeInTheDocument();

    adminFeatureMockServer.resetHandlers();
    fireEvent.click(screen.getByRole('button', { name: 'रिपोर्ट दोबारा लोड करें' }));
    expect(await screen.findByTestId('admin-reports-scope-branch')).toBeInTheDocument();
  });
});
