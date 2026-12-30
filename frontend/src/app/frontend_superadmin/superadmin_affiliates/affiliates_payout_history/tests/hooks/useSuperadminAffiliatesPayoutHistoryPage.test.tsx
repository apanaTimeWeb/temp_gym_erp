import { createElement, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { affiliatesPayoutHistoryApi } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.api';
import { SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.query_keys';
import { SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';
import { useSuperadminAffiliatesPayoutHistoryPage } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/hooks/useSuperadminAffiliatesPayoutHistoryPage';
import { SuperadminAffiliatesFormatCurrency } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/utils/SuperadminAffiliatesPayoutHistoryFormatCurrency';

let params: Record<string, string> = {};
const replaceMock = vi.fn();

vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history',
  useRouter: () => ({
    replace: (url: string, opts?: unknown) => {
      replaceMock(url, opts);
      const qIdx = url.indexOf('?');
      params = {};
      if (qIdx >= 0) {
        const sp = new URLSearchParams(url.slice(qIdx + 1));
        sp.forEach((v, k) => {
          params[k] = v;
        });
      }
    },
  }),
  useSearchParams: () => new URLSearchParams(params),
}));
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: (val: string) => val }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u-1', name: 'SA', email: 'sa@example.test', role: 'SUPERADMIN', tenantId: 't-1' },
  }),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.api',
  () => ({
    affiliatesPayoutHistoryApi: {
      fetchPayoutHistory: vi.fn(),
    },
  }),
);

function createWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: ReactNode }) {
    return createElement(QueryClientProvider, { client }, children);
  };
}

describe('useSuperadminAffiliatesPayoutHistoryPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    params = {};
    vi.mocked(affiliatesPayoutHistoryApi.fetchPayoutHistory).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [
        {
          id: 'p-1',
          affiliateId: 'a-1',
          affiliateName: 'Fit Partner',
          amount: 150000,
          currency: 'INR',
          method: 'BANK_TRANSFER',
          referenceId: 'REF-1001',
          status: 'COMPLETED',
          paidAt: '2026-01-15T10:00:00.000Z',
        },
      ],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-1',
    });
  });

  it('passes URL search, status, and pagination params to fetchPayoutHistory and key factory', async () => {
    params = {
      search: 'Fit Partner',
      status: SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES.COMPLETED,
      page: '2',
      limit: '25',
    };
    const { result, rerender } = renderHook(() => useSuperadminAffiliatesPayoutHistoryPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isPending).toBe(false));

    const expectedParams = {
      page: '2',
      limit: '25',
      search: 'Fit Partner',
      status: 'COMPLETED',
    };
    expect(affiliatesPayoutHistoryApi.fetchPayoutHistory).toHaveBeenCalledWith(expectedParams);
    expect(
      SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.scopedList(
        { tenantId: 't-1', userId: 'u-1' },
        expectedParams,
      ),
    ).toEqual([
      'superadmin_affiliates_payout_history',
      'payout_history',
      { tenantId: 't-1', userId: 'u-1' },
      'list',
      expectedParams,
    ]);

    act(() => {
      result.current.clearFilters();
    });
    expect(replaceMock).toHaveBeenLastCalledWith(
      '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history?status=ALL&page=1&limit=25',
      { scroll: false },
    );

    rerender();
    act(() => {
      result.current.setStatusFilter(SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES.PENDING);
    });
    expect(replaceMock).toHaveBeenLastCalledWith(
      '/frontend_superadmin/superadmin_affiliates/affiliates_payout_history?status=PENDING&page=1&limit=25',
      { scroll: false },
    );
  });

  it('surfaces masked error state on 5xx !response.success without returning fake records or leaking SQL details', async () => {
    vi.mocked(affiliatesPayoutHistoryApi.fetchPayoutHistory).mockResolvedValueOnce({
      success: false,
      data: null,
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'PrismaClientKnownRequestError: SQL failure',
      requestId: 'req-err',
    });
    const { result, rerender } = renderHook(() => useSuperadminAffiliatesPayoutHistoryPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.payouts).toEqual([]);
    expect(result.current.error?.message).toBe('The request could not be completed.');
  });

  it('guards non-finite currency amounts with en-dash and normalizes lowercase ISO currency', () => {
    expect(SuperadminAffiliatesFormatCurrency(Number.NaN, 'INR', 'en-IN')).toBe('—');
    expect(SuperadminAffiliatesFormatCurrency(1250, ' inr ', 'en-IN')).toContain('12.50');
  });

  it('clamps oversized URL limit query parameter to backend ceiling of 100', async () => {
    params = { page: '1', limit: '500' };
    const { result, rerender } = renderHook(() => useSuperadminAffiliatesPayoutHistoryPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(affiliatesPayoutHistoryApi.fetchPayoutHistory).toHaveBeenCalledWith({ page: '1', limit: '100' });
    expect(result.current.pageSize).toBe(100);
  });
});
