// RESPONSIBILITY: Verifies Rule 11 endpoint ownership and API envelope validation for gyms_comparison.
// DATA FLOW: Test harness -> AdminGymsComparisonApi & formatComparisonCurrency -> contract assertions.

import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatusCodes } from 'http-status-codes';
import { apiFetch } from '@/lib/api';
import { AdminGymsComparisonApi } from '@/app/frontend_admin/admin_gyms/gyms_comparison/api/admin_gyms_comparison.api';
import {
  ADMIN_GYMS_COMPARISON_API,
  ADMIN_GYMS_COMPARISON_ROUTES,
} from '@/app/frontend_admin/admin_gyms/gyms_comparison/config/admin_gyms_comparison.url_config';
import {
  calculateComparisonMarginPercent,
  computeBranchComparisonHighlights,
  formatComparisonCurrency,
} from '@/app/frontend_admin/admin_gyms/gyms_comparison/utils/AdminGymsComparisonFormatCurrency';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));

describe('gyms_comparison API & KPI derivation contracts', () => {
  beforeEach(() => vi.clearAllMocks());

  it('calls the 1:1 backend comparison endpoint and validates Zod payloads', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: true,
      requestId: 'req-1',
      message: 'Loaded',
      data: [
        {
          id: '11111111-1111-4111-8111-111111111101',
          name: 'Branch One',
          branchCode: 'BR01',
          location: 'City A',
          status: 'active',
          revenue: 100000,
          expenses: 40000,
          studentsCount: 250,
          staffCount: 10,
          equipmentCount: 40,
          currentOccupancy: 90,
          maxCapacity: 150,
        },
        {
          id: '11111111-1111-4111-8111-111111111102',
          name: 'Branch Two',
          branchCode: 'BR02',
          location: 'City B',
          status: 'active',
          revenue: 80000,
          expenses: 20000,
          studentsCount: 180,
          staffCount: 8,
          equipmentCount: 30,
          currentOccupancy: 120,
          maxCapacity: 160,
        },
      ],
    } as never);

    const result = await AdminGymsComparisonApi.fetchComparisonBranches();
    expect(apiFetch).toHaveBeenCalledWith(ADMIN_GYMS_COMPARISON_API.base, expect.objectContaining({ method: 'GET' }));
    expect(result.data).toHaveLength(2);

    const highlights = computeBranchComparisonHighlights(result.data);
    expect(highlights.topRevenue?.name).toBe('Branch One');
    expect(highlights.mostEfficient?.branch.name).toBe('Branch Two');
    expect(highlights.topMembers?.name).toBe('Branch One');
    expect(highlights.capacityLeader?.branch.name).toBe('Branch Two');
  });

  it('throws on failure envelopes instead of silently falling back to mock data', async () => {
    vi.mocked(apiFetch).mockResolvedValue({
      success: false,
      requestId: 'req-err',
      message: 'Upstream unavailable',
      data: null,
      errorCode: 'ERR_UPSTREAM',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
    } as never);

    await expect(AdminGymsComparisonApi.fetchComparisonBranches()).rejects.toMatchObject({
      name: 'AdminGymsComparisonApiResponseError',
      message: 'Upstream unavailable',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
    });
  });

  it('guards margin calculation against zero revenue and formats route queries safely', () => {
    expect(calculateComparisonMarginPercent(0, 5000)).toBe(0);
    expect(ADMIN_GYMS_COMPARISON_ROUTES.branchSearch('Andheri & Co')).toContain('search=Andheri%20%26%20Co');
  });

  it('converts minor-unit INR amounts exactly once without 100x inflation (BUG-0099)', () => {
    expect(formatComparisonCurrency(300000, 'en-IN', 'INR')).toContain('3,000.00');
    expect(formatComparisonCurrency(300000, 'en-IN', 'INR')).not.toContain('3,00,000');
    expect(formatComparisonCurrency(550050, 'en-IN', 'INR')).toContain('5,500.50');
    expect(formatComparisonCurrency(550050, 'en-IN', 'INR')).not.toContain('5,50,050');
  });
});
