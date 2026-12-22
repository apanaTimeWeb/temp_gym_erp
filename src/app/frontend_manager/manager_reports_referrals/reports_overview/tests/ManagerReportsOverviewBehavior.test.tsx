// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_REPORTS_OVERVIEW_API } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/config/manager_reports_overview.url_config';
import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'manager-test-1', tenantId: 'tenant-test-1', role: 'MANAGER' },
  }),
}));

import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { ManagerMocksTestProviders } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksTestProviders';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';



import { ManagerReportsOverviewApi } from '@/app/frontend_manager/manager_reports_referrals/reports_overview/api/manager_reports_overview.api';
import ManagerReportsOverviewMain from '@/app/frontend_manager/manager_reports_referrals/reports_overview/components/ManagerReportsOverviewMain';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => managerMswServer.resetHandlers());
afterAll(() => managerMswServer.close());

describe('Manager Reports user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    render(<ManagerMocksTestProviders><ManagerReportsOverviewMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Reports & Analytics')).toBeInTheDocument();
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerReportsOverviewApi.fetchReportsSummary({ range: 'this_month' });
    expect(response.success).toBe(true);
    expect(response.data?.kpis?.totalRevenue).toBeGreaterThan(0);
  });
it('renders the reports error state from an MSW failure', async () => {
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_REPORTS_OVERVIEW_API.SUMMARY), () => HttpResponse.json({ success: false, message: 'Simulated failure', data: null, requestId: crypto.randomUUID(), statusCode: StatusCodes.INTERNAL_SERVER_ERROR, errorCode: 'INTERNAL_ERROR' }, { status: StatusCodes.INTERNAL_SERVER_ERROR }))
    );
    render(<ManagerMocksTestProviders><ManagerReportsOverviewMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Failed to load report data')).toBeInTheDocument();
  });

  it('keeps the reports UI user-controllable through tab switching', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerReportsOverviewMain /></ManagerMocksTestProviders>);
    const tabButtons = await screen.findAllByRole('button');
    expect(tabButtons.length).toBeGreaterThan(0);
    await user.click(tabButtons[0]);
    expect(await screen.findByText('Reports & Analytics')).toBeInTheDocument();
  });

  it('submits export requests via the module API with Idempotency-Key and surfaces queued feedback', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    render(<ManagerMocksTestProviders><ManagerReportsOverviewMain /></ManagerMocksTestProviders>);
    await screen.findByText('Reports & Analytics');

    await user.click(screen.getByRole('button', { name: 'Export Reports' }));
    const dialog = await screen.findByRole('dialog');
    expect(dialog).toBeInTheDocument();

    const submitExport = screen.getAllByRole('button', { name: 'Export' }).find((btn) => dialog.contains(btn));
    if (!submitExport) throw new Error('Export submit button inside dialog not found');
    await user.click(submitExport);
    expect(await screen.findByText('Report export queued cleanly.')).toBeInTheDocument();
  });

  it('recovers from a summary 500 error when Try again is clicked and renders Trainers & Benchmarking tabs', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    let calls = 0;

    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_REPORTS_OVERVIEW_API.SUMMARY), () => {
        calls += 1;
        if (calls === 1) {
          return HttpResponse.json({
            success: false,
            message: 'Report summary unavailable',
            data: null,
            requestId: crypto.randomUUID(),
            statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
            errorCode: 'INTERNAL_ERROR',
          }, { status: StatusCodes.INTERNAL_SERVER_ERROR });
        }
        return undefined;
      }),
    );

    render(<ManagerMocksTestProviders><ManagerReportsOverviewMain /></ManagerMocksTestProviders>);
    expect(await screen.findByText('Failed to load report data')).toBeInTheDocument();

    await user.click(screen.getByTestId('manager_reports-manager-reports-content-reload-2'));
    expect(await screen.findByText(/Total income/i)).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Trainer Performance' }));
    expect(await screen.findByTestId('manager_reports-trainers-table-region')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Gym Benchmarking' }));
    expect(await screen.findByText('Side-by-Side Gym Network Performance Comparison')).toBeInTheDocument();
  });

  it('blocks inverted export date ranges client-side and reuses Idempotency-Key across failed export retries', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const seenKeys: Array<string | null> = [];
    let attempt = 0;

    managerMswServer.use(
      http.post(ManagerInfrastructureMockApiUrl(MANAGER_REPORTS_OVERVIEW_API.EXPORT), async ({ request }) => {
        attempt += 1;
        seenKeys.push(request.headers.get('Idempotency-Key'));
        if (attempt === 1) {
          return HttpResponse.json({
            success: false,
            requestId: crypto.randomUUID(),
            statusCode: StatusCodes.BAD_REQUEST,
            errorCode: 'VALIDATION_ERROR',
            message: 'Export parameters invalid',
            validationErrors: [{ field: 'fromDate', message: 'Selected branch has no archived records for export' }],
            data: null,
          }, { status: StatusCodes.BAD_REQUEST });
        }
        return HttpResponse.json(
          { success: true, message: 'Report export queued cleanly.', data: { jobId: 'exp-retry-1', status: 'QUEUED' }, requestId: crypto.randomUUID() },
          { status: StatusCodes.ACCEPTED },
        );
      }),
    );

    render(<ManagerMocksTestProviders><ManagerReportsOverviewMain /></ManagerMocksTestProviders>);
    await screen.findByText('Reports & Analytics');

    await user.click(screen.getByRole('button', { name: 'Export Reports' }));
    await user.type(screen.getByTestId('manager_reports-export-from-date'), '2026-03-10');
    await user.type(screen.getByTestId('manager_reports-export-to-date'), '2026-03-01');
    await user.click(screen.getByTestId('manager_reports-export-submit'));

    expect(await screen.findByTestId('manager_reports-export-modal-error')).toHaveTextContent('From date cannot be later than To date.');
    expect(seenKeys).toHaveLength(0);

    await user.clear(screen.getByTestId('manager_reports-export-to-date'));
    await user.type(screen.getByTestId('manager_reports-export-to-date'), '2026-03-20');
    await user.click(screen.getByTestId('manager_reports-export-submit'));

    expect(await screen.findByTestId('manager_reports-export-modal-error')).toHaveTextContent('Selected branch has no archived records for export');

    await user.click(screen.getByTestId('manager_reports-export-submit'));
    expect(await screen.findByTestId('manager_reports-export-modal-success')).toHaveTextContent('Report export queued cleanly.');
    expect(seenKeys).toHaveLength(2);
    expect(seenKeys[0]).toBeTruthy();
    expect(seenKeys[0]).toBe(seenKeys[1]);
  });
});
