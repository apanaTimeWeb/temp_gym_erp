import { createElement, type ReactNode } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { affiliatesPayoutHistoryApi } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.api';
import { SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/api/superadmin_affiliates_payout_history.query_keys';
import { SUPERADMIN_AFFILIATE_PAYOUT_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/constants/superadmin_affiliates_payout_history.constants';
import { useSuperadminAffiliatesPayoutHistoryPage } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/hooks/useSuperadminAffiliatesPayoutHistoryPage';

let params: Record<string, string> = {};
const setParamMock = vi.fn();

vi.mock('@/hooks/useUrlState', () => ({
  useUrlState: () => ({
    getParam: (key: string, fallback = '') => params[key] ?? fallback,
    setParam: (key: string, value: string) => {
      params[key] = value;
      setParamMock(key, value);
    },
  }),
}));
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: (val: string) => val }));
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
    const { result } = renderHook(() => useSuperadminAffiliatesPayoutHistoryPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isPending).toBe(false));

    const expectedParams = {
      page: '2',
      limit: '25',
      search: 'Fit Partner',
      status: 'COMPLETED',
    };
    expect(affiliatesPayoutHistoryApi.fetchPayoutHistory).toHaveBeenCalledWith(expectedParams);
    expect(SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_QUERY_KEYS.list(expectedParams)).toEqual([
      'superadmin_affiliates_payout_history',
      'payout_history',
      'list',
      expectedParams,
    ]);

    act(() => {
      result.current.clearFilters();
    });
    expect(setParamMock).toHaveBeenCalledWith('search', '');
    expect(setParamMock).toHaveBeenCalledWith('status', 'ALL');
    expect(setParamMock).toHaveBeenCalledWith('page', '1');
  });

  it('surfaces backend error state when !response.success without returning fake records', async () => {
    vi.mocked(affiliatesPayoutHistoryApi.fetchPayoutHistory).mockResolvedValueOnce({
      success: false,
      data: null,
      statusCode: 500,
      errorCode: 'INTERNAL_SERVER_ERROR',
      message: 'Failed to load payouts',
      requestId: 'req-err',
    });
    const { result } = renderHook(() => useSuperadminAffiliatesPayoutHistoryPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.payouts).toEqual([]);
  });
});
