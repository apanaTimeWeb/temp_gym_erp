import { createElement } from 'react';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { toast } from '@/lib/toast';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { usePermissions } from '@/lib/usePermissions';

import { superadminGlobalAuditExportApi } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview_export.api';
import { SUPERADMIN_AUDIT_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview.query_keys';
import { SUPERADMIN_GLOBAL_AUDIT_TOAST_IDS } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/constants/superadmin_audit_compliance_global_audit_overview.constants';
import { useSuperadminAuditComplianceGlobalAuditOverviewExportMutation } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewExportMutation';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key, useLocale: () => 'en-IN' }));
vi.mock('@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/api/superadmin_audit_compliance_global_audit_overview_export.api', () => ({
  superadminGlobalAuditExportApi: { requestExport: vi.fn() },
}));
vi.mock('@/lib/toast', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

describe('useSuperadminAuditComplianceGlobalAuditOverviewExportMutation', () => {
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

  it('reuses idempotency key on retry, applies layered feedback, and clears key after success', async () => {
    vi.mocked(superadminGlobalAuditExportApi.requestExport)
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({
        success: false,
        message: 'Too many active exports',
        data: null,
        errorCode: 'RATE_LIMITED',
        statusCode: StatusCodes.TOO_MANY_REQUESTS,
        requestId: 'req-429',
      })
      .mockResolvedValue({ success: true, message: 'started', data: null, requestId: 'test-request-id' });

    const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
    const invalidateSpy = vi.spyOn(client, 'invalidateQueries');
    const wrapper = ({ children }: { children: React.ReactNode }) =>
      createElement(QueryClientProvider, { client }, children);

    const { result } = renderHook(() => useSuperadminAuditComplianceGlobalAuditOverviewExportMutation(), {
      wrapper,
    });

    await act(async () => {
      await expect(result.current.requestExport()).rejects.toThrow('offline');
    });
    expect(toast.error).toHaveBeenLastCalledWith('ui.export_failed_retry', {
      id: SUPERADMIN_GLOBAL_AUDIT_TOAST_IDS.EXPORT,
    });
    const firstKey = vi.mocked(superadminGlobalAuditExportApi.requestExport).mock.calls[0]?.[0];

    await act(async () => {
      await expect(result.current.requestExport()).rejects.toThrow('Too many active exports');
    });
    expect(toast.error).toHaveBeenLastCalledWith('Too many active exports', {
      id: SUPERADMIN_GLOBAL_AUDIT_TOAST_IDS.EXPORT,
    });

    await act(async () => {
      await result.current.requestExport();
    });
    const thirdKey = vi.mocked(superadminGlobalAuditExportApi.requestExport).mock.calls[2]?.[0];
    expect(firstKey).toBeTruthy();
    expect(thirdKey).toBe(firstKey);
    expect(toast.success).toHaveBeenCalledWith('started', {
      id: SUPERADMIN_GLOBAL_AUDIT_TOAST_IDS.EXPORT,
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: SUPERADMIN_AUDIT_QUERY_KEYS.scopedAll({
        tenantId: 'tenant-1',
        userId: 'sa-1',
        role: 'SUPERADMIN',
      }),
    });

    await act(async () => {
      await result.current.requestExport();
    });
    expect(vi.mocked(superadminGlobalAuditExportApi.requestExport).mock.calls[3]?.[0]).not.toBe(firstKey);
  });
});
