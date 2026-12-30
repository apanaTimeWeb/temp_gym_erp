import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSuperadminAuditComplianceGlobalAuditOverviewMain } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewMain';

const replaceMock = vi.fn();
let currentSearchParams = new URLSearchParams('search=abc&page=2');

vi.mock('next/navigation', () => ({
  useRouter: () => ({ replace: replaceMock }),
  usePathname: () => '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview',
  useSearchParams: () => currentSearchParams,
}));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewData', () => ({
  useSuperadminAuditComplianceGlobalAuditOverviewData: () => ({ logs: [], totalPages: 3, isPending: false, isFetching: false, error: null, refetch: vi.fn() }),
}));
vi.mock('@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewExportMutation', () => ({
  useSuperadminAuditComplianceGlobalAuditOverviewExportMutation: () => ({ requestExport: vi.fn(), isRequesting: false, error: null, reset: vi.fn() }),
}));

describe('useSuperadminAuditComplianceGlobalAuditOverviewMain', () => {
  beforeEach(() => {
    currentSearchParams = new URLSearchParams('search=abc&page=2');
    replaceMock.mockClear();
  });

  it('reads shareable search and pagination state from the URL contract', () => {
    const { result } = renderHook(() => useSuperadminAuditComplianceGlobalAuditOverviewMain());
    expect(result.current.search).toBe('abc');
    expect(result.current.currentPage).toBe(2);
    expect(result.current.totalPages).toBe(3);
  });

  it('normalizes unknown filters and malformed page numbers without passing them to the query', () => {
    currentSearchParams = new URLSearchParams('search=abc&severityFilter=P0&actorTypeFilter=ROOT&page=-8');
    const { result } = renderHook(() => useSuperadminAuditComplianceGlobalAuditOverviewMain());
    expect(result.current.severityFilter).toBe('ALL');
    expect(result.current.actorTypeFilter).toBe('ALL');
    expect(result.current.currentPage).toBe(1);
  });

  it('updates filter and resets page atomically in a single router.replace call (BUG-0048)', () => {
    const { result } = renderHook(() => useSuperadminAuditComplianceGlobalAuditOverviewMain());
    act(() => {
      result.current.setSeverityFilter('WARNING');
    });
    expect(replaceMock).toHaveBeenCalledTimes(1);
    expect(replaceMock).toHaveBeenCalledWith(
      '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview?search=abc&page=1&severityFilter=WARNING',
      { scroll: false },
    );
  });

  it('clears all filter params atomically via resetFilters (BUG-0048)', () => {
    currentSearchParams = new URLSearchParams('search=abc&severityFilter=WARNING&actorTypeFilter=SYSTEM&page=3');
    const { result } = renderHook(() => useSuperadminAuditComplianceGlobalAuditOverviewMain());
    act(() => {
      result.current.resetFilters();
    });
    expect(replaceMock).toHaveBeenCalledTimes(1);
    expect(replaceMock).toHaveBeenCalledWith(
      '/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview?page=1',
      { scroll: false },
    );
  });
});
