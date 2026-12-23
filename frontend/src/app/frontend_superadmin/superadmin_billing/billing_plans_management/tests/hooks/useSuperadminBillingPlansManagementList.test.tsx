import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { useUrlState } from '@/hooks/useUrlState';
import { plansApi } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management.api';
import { useSuperadminBillingPlansManagementList } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/hooks/useSuperadminBillingPlansManagementList';
import { useSuperadminBillingPlansManagementStore } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/state/useSuperadminBillingPlansManagementStore';

import type { ApiFailure, ApiSuccess } from '@/lib/api';
import type { SubscriptionPlan } from '@/app/frontend_superadmin/superadmin_billing/billing_plans_management/types/superadmin_billing_plans_management.types';
import type { ReactNode } from 'react';

const TEST_REQUEST_ID = '00000000-0000-4000-8000-000000000001';

vi.mock('@/app/frontend_superadmin/superadmin_billing/billing_plans_management/api/superadmin_billing_plans_management.api', () => ({
  plansApi: { fetchPlans: vi.fn(), deletePlan: vi.fn(), archivePlan: vi.fn() },
}));
vi.mock('@/hooks/useUrlState', () => ({
  useUrlState: vi.fn(() => ({
    getParam: (_key: string, fallback: string) => fallback,
    setParam: vi.fn(),
  })),
}));
vi.mock('@/components/ui/Feedback/ConfirmProvider', () => ({ useConfirm: () => ({ confirm: vi.fn().mockResolvedValue(true) }) }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({
    can: () => true,
    user: { id: 'sa-1', name: 'Super Admin', email: 'sa@example.com', role: 'SUPERADMIN', tenantId: 'tenant-1' },
  }),
}));

const okPlansResponse: ApiSuccess<SubscriptionPlan[]> = {
  success: true,
  message: 'ok',
  data: [],
  requestId: TEST_REQUEST_ID,
};

const deniedPlansResponse: ApiFailure = {
  success: false,
  message: 'denied',
  data: null,
  errorCode: 'FORBIDDEN',
  statusCode: StatusCodes.FORBIDDEN,
  requestId: TEST_REQUEST_ID,
};

describe('useSuperadminBillingPlansManagementList', () => {
  it('loads plans through the owning API and uses tenant/user scoped query keys', async () => {
    vi.mocked(plansApi.fetchPlans).mockResolvedValue(okPlansResponse);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingPlansManagementList(), { wrapper });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.plans).toEqual([]);
    expect(result.current.isError).toBe(false);
    const cachedKeys = client.getQueryCache().getAll().map((q) => q.queryKey);
    expect(cachedKeys[0]?.[1]).toEqual({ tenantId: 'tenant-1', userId: 'sa-1' });
  });
  it('treats a resolved ApiFailure envelope as a query error', async () => {
    vi.mocked(plansApi.fetchPlans).mockResolvedValue(deniedPlansResponse);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingPlansManagementList(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.plans).toEqual([]);
    expect(result.current.domainError).toBe('denied');
  });
  it('masks raw 500 backend errors in domainError', async () => {
    const serverFailure: ApiFailure = {
      success: false,
      message: 'prisma sql error at db.ts:42',
      data: null,
      errorCode: 'INTERNAL_SERVER_ERROR',
      statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
      requestId: TEST_REQUEST_ID,
    };
    vi.mocked(plansApi.fetchPlans).mockResolvedValue(serverFailure);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingPlansManagementList(), { wrapper });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.domainError).toBe('The request could not be completed. Please try again.');
    expect(result.current.domainError).not.toContain('prisma');
  });
  it('exposes the owning-store create action so the empty state can actually open the form', async () => {
    vi.mocked(plansApi.fetchPlans).mockResolvedValue(okPlansResponse);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingPlansManagementList(), { wrapper });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(typeof result.current.openCreateModal).toBe('function');
    result.current.openCreateModal();
    expect(useSuperadminBillingPlansManagementStore.getState().isCreateModalOpen).toBe(true);
    useSuperadminBillingPlansManagementStore.getState().closeCreateModal();
  });

  it('sanitizes unsupported URL status and sortBy values back to safe defaults', async () => {
    vi.mocked(useUrlState).mockReturnValueOnce({
      getParam: (key: string, fallback: string) =>
        key === 'status' ? 'BOGUS' : key === 'sortBy' ? 'drop_table' : fallback,
      setParam: vi.fn(),
    } as unknown as ReturnType<typeof useUrlState>);
    vi.mocked(plansApi.fetchPlans).mockResolvedValue(okPlansResponse);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
    const { result } = renderHook(() => useSuperadminBillingPlansManagementList(), { wrapper });
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(plansApi.fetchPlans).toHaveBeenCalledWith({ search: '', status: 'ALL', sortBy: 'name', order: 'asc' });
  });
});
