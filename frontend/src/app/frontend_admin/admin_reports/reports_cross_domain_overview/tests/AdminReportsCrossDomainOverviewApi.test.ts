import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api';
import { fetchCrossDomainOverview } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/api/admin_reports_cross_domain_overview.api';
import { ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/config/admin_reports_cross_domain_overview.url_config';
import { ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE } from '@/app/frontend_admin/admin_reports/reports_cross_domain_overview/mocks/fixtures/AdminReportsCrossDomainOverviewMockFixtures';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

describe('admin_reports_cross_domain_overview API client', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches live overview data and strips dataSchema from apiFetch options', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'req-reports-1',
      message: 'Overview loaded',
      data: ADMIN_REPORTS_OVERVIEW_ACTIVE_DATA_FIXTURE,
    } as never);

    const response = await fetchCrossDomainOverview();
    expect(response.data.summary.totalMonthlyCollectionsMinor).toBe(48500000);
    expect(apiFetch).toHaveBeenCalledWith(ADMIN_REPORTS_CROSS_DOMAIN_OVERVIEW_API.overview, { method: 'GET' });
  });

  it('throws Schema error when backend payload violates Zod contract', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'req-reports-2',
      message: 'Invalid',
      data: { summary: null },
    } as never);

    await expect(fetchCrossDomainOverview()).rejects.toThrow(
      'The server response data does not satisfy the expected schema.',
    );
  });

  it('surfaces backend failure envelope errors without returning mock data', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: false,
      requestId: 'req-reports-3',
      message: 'Service temporarily unavailable',
      errorCode: 'REPORTS_UNAVAILABLE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      data: null,
    } as never);

    await expect(fetchCrossDomainOverview()).rejects.toThrow('Service temporarily unavailable');
  });
});
