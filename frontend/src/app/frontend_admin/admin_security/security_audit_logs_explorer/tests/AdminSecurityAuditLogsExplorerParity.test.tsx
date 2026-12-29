// RESPONSIBILITY: Regression tests for Unit 43 BE schema parity, sticky z-index layering, and CSV formula escaping.
// DATA FLOW: Live BE-shaped payloads + rendered table -> assertions.

import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import AdminSecurityAuditLogsExplorerTable from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/table/AdminSecurityAuditLogsExplorerTable';
import {
  auditActorsSchema,
  auditKpiDataSchema,
  auditLogDetailSchema,
  auditLogSchema,
} from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/schemas/AdminSecurityAuditLogsExplorerSchemas';
import { adminAuditLogsCsvCell } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/utils/AdminSecurityAuditLogsExplorerCsvCell';
import { useAdminAuditLogsLogic } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/hooks/useAdminSecurityAuditLogsExplorerLogic';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en-US',
}));

vi.mock('@/app/frontend_admin/admin_security/security_audit_logs_explorer/hooks/useAdminSecurityAuditLogsExplorerLogic', () => ({
  useAdminAuditLogsLogic: vi.fn(),
}));

describe('security_audit_logs_explorer Unit 43 parity, layering & CSV safety', () => {
  it('normalizes uppercase BE severities and accepts redacted detail without userAgent', () => {
    const parsed = auditLogSchema.parse({
      id: '96000000-0000-4000-8000-000000004301',
      timestamp: '2026-12-29T02:00:00.000Z',
      action: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED',
      actor: 'actor-alpha',
      entityType: 'staff',
      entityId: '44444444-4444-4444-8444-444444444301',
      branchId: '11111111-1111-4111-8111-111111111143',
      details: 'PERMISSIONS.STAFF.OVERRIDE_UPDATED on staff',
      severity: 'HIGH',
    });
    expect(parsed.severity).toBe('high');

    const detail = auditLogDetailSchema.parse({
      ...parsed,
      severity: 'MEDIUM',
      ipAddress: '127.0.0.1',
      before: { password: '[REDACTED]' },
      after: { token: '[REDACTED]' },
    });
    expect(detail.severity).toBe('medium');
    expect(detail.userAgent).toBeUndefined();
    expect(auditKpiDataSchema.parse({ totalLogs: 2, actionsToday: 1, uniqueActors: 2, criticalEvents: 1 }).criticalEvents).toBe(1);
    expect(auditActorsSchema.parse({ actors: ['actor-alpha'] }).actors).toEqual(['actor-alpha']);
  });

  it('keeps sticky header at z-10 without z-20 conflict and omits z-10 on tbody td', () => {
    vi.mocked(useAdminAuditLogsLogic).mockReturnValue({
      logs: [
        {
          id: '96000000-0000-4000-8000-000000004301',
          timestamp: '2026-12-29T02:00:00.000Z',
          action: 'BRANCH.UPDATED',
          actor: 'actor-alpha',
          entityType: 'branch',
          entityId: '11111111-1111-4111-8111-111111111143',
          branchId: 'ALL',
          details: 'BRANCH.UPDATED on branch',
          severity: 'medium',
        },
      ],
      actors: ['actor-alpha'],
      kpis: null,
      status: 'success',
      listError: null,
      retryList: vi.fn(),
      kpiStatus: 'success',
      kpiError: null,
      retryKpis: vi.fn(),
      actorsStatus: 'success',
      actorsError: null,
      retryActors: vi.fn(),
      detailStatus: 'pending',
      detail: null,
      detailError: null,
      retryDetail: vi.fn(),
      selectedLogId: null,
      openDetail: vi.fn(),
      closeDetail: vi.fn(),
      actorFilter: 'all',
      setActorFilter: vi.fn(),
      actionFilter: 'all',
      setActionFilter: vi.fn(),
      entityFilter: 'all',
      setEntityFilter: vi.fn(),
      dateFrom: '',
      setDateFrom: vi.fn(),
      dateTo: '',
      setDateTo: vi.fn(),
      currentPage: 1,
      setCurrentPage: vi.fn(),
      totalItems: 1,
      totalPages: 1,
      isExporting: false,
      exportAuditLogs: vi.fn(),
      invalidateLogs: vi.fn(),
    });

    render(<AdminSecurityAuditLogsExplorerTable />);
    const headers = screen.getAllByRole('columnheader');
    expect(headers[0]?.className).toContain('z-10');
    expect(headers[0]?.className).not.toContain('z-20');
    const firstCell = document.querySelector('tbody tr td');
    expect(firstCell?.className).not.toContain('z-10');
  });

  it('neutralizes leading tab and carriage return in CSV cells', () => {
    expect(adminAuditLogsCsvCell('\tcmd')).toBe('"\'\tcmd"');
    expect(adminAuditLogsCsvCell('\r=1+1')).toBe('"\' =1+1"'.replace(' ', '\r'));
    expect(adminAuditLogsCsvCell('=SUM(A1:A2)')).toBe('"\'=SUM(A1:A2)"');
  });
});
