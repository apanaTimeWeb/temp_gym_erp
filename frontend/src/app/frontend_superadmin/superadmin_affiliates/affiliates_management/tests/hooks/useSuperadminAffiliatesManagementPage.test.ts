import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { affiliatesApi } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.api';
import { SUPERADMIN_AFFILIATES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.query_keys';
import { SUPERADMIN_AFFILIATE_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';
import { useSuperadminAffiliatesManagementPage } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementPage';

let params: Record<string, string> = {};
const setParamMock = vi.fn();
const setParamsMock = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: vi.fn(() => (key: string) => key) }));
vi.mock('next/navigation', () => ({
  useRouter: vi.fn(() => ({ replace: vi.fn(), push: vi.fn() })),
  usePathname: vi.fn(() => '/frontend_superadmin/superadmin_affiliates/affiliates_management'),
  useSearchParams: vi.fn(() => new URLSearchParams()),
}));
vi.mock('@/hooks/useUrlState', () => ({
  useUrlState: vi.fn(() => ({
    getParam: (key: string, fallback: string) => params[key] ?? fallback,
    setParam: (key: string, value: string) => {
      params[key] = value;
      setParamMock(key, value);
    },
    setParams: (updates: Record<string, string>) => {
      Object.assign(params, updates);
      setParamsMock(updates);
    },
  })),
}));
vi.mock('@/hooks/useDebouncedValue', () => ({ useDebouncedValue: vi.fn((value: string) => value) }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => false,
    user: { id: 'u-1', name: 'SA', email: 'sa@example.test', role: 'SUPERADMIN', tenantId: 't-1' },
  }),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementUnsavedChangesGuard',
  () => ({ useSuperadminAffiliatesManagementUnsavedChangesGuard: vi.fn() }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementMutations',
  () => ({
    useSuperadminAffiliatesManagementMutations: vi.fn(() => ({
      isMutating: false,
      handleAddAffiliate: vi.fn(),
      handleEditAffiliate: vi.fn(),
      handleToggleAffiliateStatus: vi.fn(),
      handleDeleteAffiliate: vi.fn(),
      handlePayCommission: vi.fn(),
    })),
  }),
);
vi.mock(
  '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.api',
  () => ({
    affiliatesApi: {
      fetchAffiliates: vi.fn(),
    },
  }),
);

function createWrapper() {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

describe('useSuperadminAffiliatesManagementPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    params = {};
    vi.mocked(affiliatesApi.fetchAffiliates).mockResolvedValue({
      success: true,
      message: 'Affiliates loaded',
      data: [
        {
          id: 'AFF-001',
          name: 'Fitness Partner Co',
          status: SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE,
          commissionEarned: 1000,
          email: 'a@example.com',
          referralCode: 'FIT100',
          totalReferred: 4,
          currency: 'INR',
          joinedAt: '2026-01-01T00:00:00.000Z',
        },
      ],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-1',
    });
  });

  it('loads strict 1:1 affiliate list data without sibling payout history queries', async () => {
    const { result } = renderHook(() => useSuperadminAffiliatesManagementPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(result.current.affiliates).toHaveLength(1);
    expect(result.current).not.toHaveProperty('payoutHistory');
    expect(affiliatesApi).not.toHaveProperty('fetchPayoutHistory');
    expect(result.current.totalCommission).toBe(1000);
  });

  it('builds the documented query key from active URL filters and resets page on limit change', async () => {
    params = { search: 'fitness', status: SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE, page: '2', limit: '10' };
    const { result } = renderHook(() => useSuperadminAffiliatesManagementPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(vi.mocked(affiliatesApi.fetchAffiliates)).toHaveBeenCalledWith({
      search: 'fitness',
      status: SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE,
      page: '2',
      limit: '10',
    });
    expect(
      SUPERADMIN_AFFILIATES_QUERY_KEYS.scopedList(
        { tenantId: 't-1', userId: 'u-1' },
        {
          search: 'fitness',
          status: SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE,
          page: '2',
          limit: '10',
        },
      ),
    ).toEqual([
      'superadmin_affiliates',
      'affiliates',
      { tenantId: 't-1', userId: 'u-1' },
      'list',
      { search: 'fitness', status: SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE, page: '2', limit: '10' },
    ]);

    act(() => {
      result.current.setPageLimit(25);
    });
    expect(setParamsMock).toHaveBeenCalledWith({ limit: '25', page: '1' });
  });

  it('surfaces API errors as query error state', async () => {
    vi.mocked(affiliatesApi.fetchAffiliates).mockRejectedValueOnce(new Error('affiliate-api-failed'));
    const { result } = renderHook(() => useSuperadminAffiliatesManagementPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.affiliates).toEqual([]);
  });

  it('keeps payoutDetails blank when opening edit modal for masked bankDetails', async () => {
    const { result } = renderHook(() => useSuperadminAffiliatesManagementPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.status).toBe('success'));
    act(() => {
      result.current.openEditModal({
        id: 'AFF-001',
        name: 'Fitness Partner Co',
        status: SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE,
        commissionEarned: 1000,
        email: 'a@example.com',
        referralCode: 'FIT100',
        totalReferred: 4,
        currency: 'INR',
        commissionRate: 12.5,
        bankDetails: '****7890',
        joinedAt: '2026-01-01T00:00:00.000Z',
      });
    });
    expect(result.current.isModalOpen).toBe(true);
    expect(result.current.form.getValues('payoutDetails')).toBe('');
  });

  it('returns NaN totalCommission instead of summing mixed currencies', async () => {
    vi.mocked(affiliatesApi.fetchAffiliates).mockResolvedValueOnce({
      success: true,
      message: 'Affiliates loaded',
      data: [
        {
          id: 'AFF-INR',
          name: 'India Partner',
          status: SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE,
          commissionEarned: 10000,
          email: 'in@example.com',
          referralCode: 'IN100',
          totalReferred: 2,
          currency: 'INR',
          joinedAt: '2026-01-01T00:00:00.000Z',
        },
        {
          id: 'AFF-USD',
          name: 'US Partner',
          status: SUPERADMIN_AFFILIATE_STATUS_CODES.ACTIVE,
          commissionEarned: 500,
          email: 'us@example.com',
          referralCode: 'US100',
          totalReferred: 1,
          currency: 'USD',
          joinedAt: '2026-01-02T00:00:00.000Z',
        },
      ],
      meta: { total: 2, page: 1, limit: 10, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-mixed',
    });
    const { result } = renderHook(() => useSuperadminAffiliatesManagementPage(), { wrapper: createWrapper() });
    await waitFor(() => expect(result.current.status).toBe('success'));
    expect(Number.isNaN(result.current.totalCommission)).toBe(true);
  });
});
