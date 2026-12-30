import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminAuditComplianceGlobalAuditOverviewMain from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_main/SuperadminAuditComplianceGlobalAuditOverviewMain';
import { useSuperadminAuditComplianceGlobalAuditOverviewMain } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewMain';
import { MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/mocks/fixtures/SuperadminAuditComplianceGlobalAuditOverviewMockFixtures';
import SuperadminAuditComplianceGlobalAuditOverviewHarness from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/tests/harness/SuperadminAuditComplianceGlobalAuditOverviewHarness';
import { SuperadminAuditComplianceGlobalAuditOverviewDomainError } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/utils/SuperadminAuditComplianceGlobalAuditOverviewFeedback';

vi.mock('@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/hooks/useSuperadminAuditComplianceGlobalAuditOverviewMain', () => ({
  useSuperadminAuditComplianceGlobalAuditOverviewMain: vi.fn(),
}));

const mockedUseMain = vi.mocked(useSuperadminAuditComplianceGlobalAuditOverviewMain);

type MainVm = ReturnType<typeof useSuperadminAuditComplianceGlobalAuditOverviewMain>;

const createMockVm = (): MainVm => ({
  search: '',
  severityFilter: 'ALL',
  actorTypeFilter: 'ALL',
  currentPage: 1,
  severityOptions: [
    { value: 'ALL', label: 'All Severities' },
    { value: 'INFO', label: 'Info' },
    { value: 'WARNING', label: 'Warning' },
    { value: 'CRITICAL', label: 'Critical' },
  ],
  actorTypeOptions: [
    { value: 'ALL', label: 'All Actors' },
    { value: 'SUPERADMIN', label: 'Superadmin' },
    { value: 'SYSTEM', label: 'System' },
    { value: 'TENANT', label: 'Tenant' },
  ],
  setSearch: vi.fn<MainVm['setSearch']>(),
  setSeverityFilter: vi.fn<MainVm['setSeverityFilter']>(),
  setActorTypeFilter: vi.fn<MainVm['setActorTypeFilter']>(),
  resetFilters: vi.fn<MainVm['resetFilters']>(),
  setCurrentPage: vi.fn<MainVm['setCurrentPage']>(),
  logs: MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT.slice(0, 3),
  total: 3,
  totalPages: 1,
  isPending: false,
  isFetching: false,
  queryError: null,
  refetch: vi.fn<MainVm['refetch']>(),
  requestExport: vi.fn<MainVm['requestExport']>().mockResolvedValue({
    success: true,
    message: 'Accepted',
    data: null,
    requestId: 'req-export-1',
  }),
  isExporting: false,
  exportError: null,
  resetExportError: vi.fn<MainVm['resetExportError']>(),
});

describe('SuperadminAuditComplianceGlobalAuditOverviewMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders heading, localized pagination range, ledger rows, and export/refresh triggers', () => {
    const vm = createMockVm();
    mockedUseMain.mockReturnValue(vm);

    render(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness>
        <SuperadminAuditComplianceGlobalAuditOverviewMain />
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );

    expect(screen.getByRole('heading', { level: 1, name: 'Global Audit Logs' })).toBeInTheDocument();
    expect(screen.getByText(/Showing/i)).toHaveTextContent('Showing 1–3 of 3 records');
    expect(screen.getByRole('table')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }));
    expect(vm.refetch).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByTestId('superadmin-global-audit-export'));
    expect(vm.requestExport).toHaveBeenCalledTimes(1);
  });

  it('renders loading skeleton while pending', () => {
    const vm = createMockVm();
    vm.isPending = true;
    mockedUseMain.mockReturnValue(vm);

    render(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness>
        <SuperadminAuditComplianceGlobalAuditOverviewMain />
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );

    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
  });

  it('surfaces layered 4xx/5xx query errors and retries cleanly', () => {
    const vm = createMockVm();
    vm.queryError = new SuperadminAuditComplianceGlobalAuditOverviewDomainError(
      'Invalid audit date filter',
      StatusCodes.BAD_REQUEST,
    );
    mockedUseMain.mockReturnValue(vm);

    render(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness>
        <SuperadminAuditComplianceGlobalAuditOverviewMain />
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Invalid audit date filter');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(vm.refetch).toHaveBeenCalledTimes(1);
  });

  it('masks unsafe SQL strings in query errors', () => {
    const vm = createMockVm();
    vm.queryError = new SuperadminAuditComplianceGlobalAuditOverviewDomainError(
      'SELECT * FROM audit_logs WHERE id = 1',
      StatusCodes.BAD_REQUEST,
    );
    mockedUseMain.mockReturnValue(vm);

    render(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness>
        <SuperadminAuditComplianceGlobalAuditOverviewMain />
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Global audit logs could not be loaded.');
  });

  it('renders empty state and reset-filters trigger cleanly when search yields zero logs', () => {
    const vm = createMockVm();
    vm.logs = [];
    vm.total = 0;
    vm.search = 'DELETED_NONE';
    mockedUseMain.mockReturnValue(vm);

    render(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness>
        <SuperadminAuditComplianceGlobalAuditOverviewMain />
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );

    expect(screen.getByText('No audit logs match your search.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Reset filters' }));
    expect(vm.resetFilters).toHaveBeenCalledTimes(1);
  });

  it('omits CopyButton for placeholder em-dash IP address (BUG-0049)', () => {
    const vm = createMockVm();
    vm.logs = [{ ...MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT[0], ipAddress: '—' }];
    vm.total = 1;
    mockedUseMain.mockReturnValue(vm);

    render(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness>
        <SuperadminAuditComplianceGlobalAuditOverviewMain />
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );

    expect(screen.queryByRole('button', { name: /Copy IP/i })).not.toBeInTheDocument();
  });
});
