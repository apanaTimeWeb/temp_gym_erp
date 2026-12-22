import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { fetchComplianceOverview } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/api/superadmin_audit_compliance_dashboard.api';
import { SUPERADMIN_AUDIT_COMPLIANCE_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/api/superadmin_audit_compliance_dashboard.query_keys';
import { useSuperadminAuditComplianceDashboardPage } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/hooks/useSuperadminAuditComplianceDashboardPage';
import { SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/mocks/fixtures/SuperadminAuditComplianceDashboardMockFixtures';
import { SuperadminAuditComplianceDashboardDomainError } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFeedback';

import type { ReactNode } from 'react';

let mockUser: { id: string; name: string; email: string; role: string; tenantId?: string } | null = {
  id: 'sa-1',
  name: 'Root Admin',
  email: 'root@gymsmart.test',
  role: 'SUPERADMIN',
  tenantId: 'platform',
};

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ can: () => false, user: mockUser }),
}));
vi.mock(
  '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/api/superadmin_audit_compliance_dashboard.api',
  () => ({ fetchComplianceOverview: vi.fn() }),
);
const mockedFetch = vi.mocked(fetchComplianceOverview);

describe('useSuperadminAuditComplianceDashboardPage integration', () => {
  let queryClient: QueryClient;
  function TestQueryProvider({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    mockUser = { id: 'sa-1', name: 'Root Admin', email: 'root@gymsmart.test', role: 'SUPERADMIN', tenantId: 'platform' };
    mockedFetch.mockReset();
  });

  it('delivers API response data under a scoped query key', async () => {
    mockedFetch.mockResolvedValue({
      success: true,
      message: 'Loaded successfully.',
      data: SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE,
    });
    const { result } = renderHook(() => useSuperadminAuditComplianceDashboardPage(), { wrapper: TestQueryProvider });
    await waitFor(() => expect(result.current.data).toEqual(SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE));
    expect(mockedFetch).toHaveBeenCalledTimes(1);
    expect(result.current.isError).toBe(false);
    expect(
      queryClient.getQueryState(
        SUPERADMIN_AUDIT_COMPLIANCE_QUERY_KEYS.scopedOverview({
          tenantId: 'platform',
          userId: 'sa-1',
          role: 'SUPERADMIN',
        }),
      )?.status,
    ).toBe('success');
  });

  it('does not leak cached overview across different actor/tenant scopes via placeholderData', async () => {
    mockedFetch.mockResolvedValueOnce({
      success: true,
      message: 'Loaded',
      data: SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE,
    });
    const { result, rerender } = renderHook(() => useSuperadminAuditComplianceDashboardPage(), {
      wrapper: TestQueryProvider,
    });
    await waitFor(() => expect(result.current.data).not.toBeNull());

    let resolveNext: ((val: Awaited<ReturnType<typeof fetchComplianceOverview>>) => void) | undefined;
    mockedFetch.mockImplementationOnce(
      () => new Promise((resolve) => { resolveNext = resolve; }),
    );
    mockUser = { id: 'sa-2', name: 'Other', email: 'other@gymsmart.test', role: 'SUPERADMIN', tenantId: 'tenant-b' };
    rerender();

    expect(result.current.data).toBeNull();
    expect(result.current.isPending).toBe(true);

    act(() => {
      resolveNext?.({
        success: true,
        message: 'Loaded',
        data: SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE,
      });
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('exposes request failures through the query state', async () => {
    mockedFetch.mockRejectedValue(new Error('network failure'));
    const { result } = renderHook(() => useSuperadminAuditComplianceDashboardPage(), { wrapper: TestQueryProvider });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it('treats 4xx failures as DomainError and masks 5xx/SQL failures as generic Error', async () => {
    mockedFetch.mockResolvedValueOnce({
      success: false,
      message: 'SELECT * FROM compliance failed',
      data: null,
      errorCode: 'TEST_FAILURE',
      statusCode: StatusCodes.SERVICE_UNAVAILABLE,
      requestId: 'test-compliance',
    });
    const { result } = renderHook(() => useSuperadminAuditComplianceDashboardPage(), { wrapper: TestQueryProvider });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.data).toBeNull();
    expect(result.current.error).not.toBeInstanceOf(SuperadminAuditComplianceDashboardDomainError);
    expect((result.current.error as Error)?.message).toBe('Failed to load compliance overview');

    mockedFetch.mockResolvedValueOnce({
      success: false,
      message: 'Region filter denied',
      data: null,
      errorCode: 'BAD_REQUEST',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: 'test-compliance-400',
    });
    await result.current.refetch();
    await waitFor(() => expect(result.current.error).toBeInstanceOf(SuperadminAuditComplianceDashboardDomainError));
  });
});
