import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { auditLogsApi } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview.api';
import { SUPERADMIN_AUDIT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview.query_keys';
import { SUPERADMIN_AUDIT_FILTER_ALL } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/constants/superadmin_audit_compliance_global_audit_overview.constants';
import { useSuperadminAuditComplianceGlobalAuditOverviewData } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewData';
import { MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/mocks/fixtures/SuperadminAuditComplianceGlobalAuditOverviewMockFixtures';

import type { ReactNode } from 'react';

vi.mock('@/lib/usePermissions', () => ({
  usePermissions: vi.fn(),
}));
vi.mock('@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview.api', () => ({ auditLogsApi: { fetchGlobalLogs: vi.fn() } }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

describe('useSuperadminAuditComplianceGlobalAuditOverviewData', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(usePermissions).mockReturnValue({
      can: () => false,
      user: {
        id: 'sa-1',
        name: 'Superadmin One',
        email: 'sa1@example.com',
        role: 'SUPERADMIN',
        tenantId: 'tenant-1',
      },
    });
  });

  it('uses scoped query keys and schema-complete log data', async () => {
    vi.mocked(auditLogsApi.fetchGlobalLogs).mockResolvedValue({
      success: true,
      message: 'Loaded',
      data: [MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT[0]!],
      meta: { total: 41, page: 2, limit: 20, totalPages: 3, hasNextPage: true, hasPrevPage: true },
      requestId: 'test-request-id',
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(
      () => useSuperadminAuditComplianceGlobalAuditOverviewData('search', SUPERADMIN_AUDIT_FILTER_ALL, SUPERADMIN_AUDIT_FILTER_ALL, 2, 20),
      { wrapper },
    );
    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(auditLogsApi.fetchGlobalLogs).toHaveBeenCalledWith({ page: '2', limit: '20', search: 'search' });
    expect(result.current.totalPages).toBe(3);
    expect(result.current.logs).toEqual([MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT[0]]);
    expect(
      SUPERADMIN_AUDIT_QUERY_KEYS.scopedList(
        { tenantId: 'tenant-1', userId: 'sa-1', role: 'SUPERADMIN' },
        { page: '2' },
      ),
    ).toEqual(['superadmin_audit_compliance_global_audit', 'tenant-1:sa-1:SUPERADMIN', 'list', { page: '2' }]);
  });

  it('does not leak previous scope placeholderData when session scope changes', async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    vi.mocked(auditLogsApi.fetchGlobalLogs).mockResolvedValueOnce({
      success: true,
      message: 'Loaded',
      data: [MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT[0]!],
      meta: { total: 1, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-scope-1',
    });

    const { result, rerender } = renderHook(
      () => useSuperadminAuditComplianceGlobalAuditOverviewData('', SUPERADMIN_AUDIT_FILTER_ALL, SUPERADMIN_AUDIT_FILTER_ALL, 1, 20),
      { wrapper },
    );
    await waitFor(() => expect(result.current.logs).toHaveLength(1));

    let resolveNext!: (value: Awaited<ReturnType<typeof auditLogsApi.fetchGlobalLogs>>) => void;
    vi.mocked(auditLogsApi.fetchGlobalLogs).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveNext = resolve;
        }),
    );
    vi.mocked(usePermissions).mockReturnValue({
      can: () => false,
      user: {
        id: 'sa-2',
        name: 'Superadmin Two',
        email: 'sa2@example.com',
        role: 'SUPERADMIN',
        tenantId: 'tenant-2',
      },
    });
    rerender();
    await waitFor(() => expect(result.current.isPending).toBe(true));
    expect(result.current.logs).toEqual([]);

    resolveNext({
      success: true,
      message: 'Loaded',
      data: [],
      meta: { total: 0, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
      requestId: 'req-scope-2',
    });
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('masks unsafe SQL strings in 4xx domain errors', async () => {
    vi.mocked(auditLogsApi.fetchGlobalLogs).mockResolvedValue({
      success: false,
      message: 'SELECT * FROM audit_logs WHERE id = 1',
      data: null,
      errorCode: 'BAD_REQUEST',
      statusCode: StatusCodes.BAD_REQUEST,
      requestId: 'req-sql-leak',
      meta: { total: 0, page: 1, limit: 20, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(QueryClientProvider, { client }, children);
    const { result } = renderHook(
      () => useSuperadminAuditComplianceGlobalAuditOverviewData('', SUPERADMIN_AUDIT_FILTER_ALL, SUPERADMIN_AUDIT_FILTER_ALL, 1, 20),
      { wrapper },
    );
    await waitFor(() => expect(result.current.error).toBeTruthy());
    expect(result.current.error?.message).toBe('ui.global_audit_logs_unavailable_repair');
  });
});
