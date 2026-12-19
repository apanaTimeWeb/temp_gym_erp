import { fireEvent, render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminAuditComplianceMain from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_main/SuperadminAuditComplianceDashboardMain';
import { useSuperadminAuditComplianceDashboardPage } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/hooks/useSuperadminAuditComplianceDashboardPage';
import { SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/mocks/fixtures/SuperadminAuditComplianceDashboardMockFixtures';
import { SuperadminAuditComplianceDashboardDomainError } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFeedback';

vi.mock('@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/hooks/useSuperadminAuditComplianceDashboardPage', () => ({
  useSuperadminAuditComplianceDashboardPage: vi.fn(),
}));

const mockedUsePage = vi.mocked(useSuperadminAuditComplianceDashboardPage);
type PageResult = ReturnType<typeof useSuperadminAuditComplianceDashboardPage>;

const makeResult = (overrides: Partial<PageResult>): PageResult => ({
  data: null,
  isPending: false,
  isError: false,
  error: null,
  refetch: vi.fn() as PageResult['refetch'],
  ...overrides,
});

describe('Superadmin Tax & Compliance', () => {
  beforeEach(() => {
    mockedUsePage.mockReset();
  });

  it('renders loading, fixture-backed data, and interactive expandable document details', () => {
    mockedUsePage.mockReturnValue(makeResult({ isPending: true }));
    const { unmount } = render(<SuperadminAuditComplianceMain />);
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    unmount();

    mockedUsePage.mockReturnValue(makeResult({ data: SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE }));
    render(<SuperadminAuditComplianceMain />);
    expect(screen.getByRole('heading', { level: 1, name: 'Tax & Compliance' })).toBeInTheDocument();
    expect(screen.getAllByText('FitLife Andheri')[0]).toBeInTheDocument();
    expect(screen.getAllByText('—')[0]).toBeInTheDocument();

    const toggleButtons = screen.getAllByRole('button', { name: 'Show document details for FitLife Andheri' });
    fireEvent.click(toggleButtons[toggleButtons.length - 1]!);
    expect(
      screen.getAllByRole('button', { name: 'Hide document details for FitLife Andheri' }).length,
    ).toBeGreaterThan(0);
  });

  it('surfaces layered 5xx generic fallback and safe 4xx domain errors with Retry action', () => {
    const refetch = vi.fn() as PageResult['refetch'];
    mockedUsePage.mockReturnValue(
      makeResult({ isError: true, error: new Error('Internal stack trace'), refetch }),
    );
    const { rerender } = render(<SuperadminAuditComplianceMain />);
    expect(screen.getByRole('alert')).toHaveTextContent('Compliance data could not be loaded.');
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(refetch).toHaveBeenCalledTimes(1);

    mockedUsePage.mockReturnValue(
      makeResult({
        isError: true,
        error: new SuperadminAuditComplianceDashboardDomainError('Tenant region filter invalid', StatusCodes.BAD_REQUEST),
        refetch,
      }),
    );
    rerender(<SuperadminAuditComplianceMain />);
    expect(screen.getByRole('alert')).toHaveTextContent('Tenant region filter invalid');

    mockedUsePage.mockReturnValue(
      makeResult({
        isError: true,
        error: new SuperadminAuditComplianceDashboardDomainError('SELECT * FROM prisma', StatusCodes.BAD_REQUEST),
        refetch,
      }),
    );
    rerender(<SuperadminAuditComplianceMain />);
    expect(screen.getByRole('alert')).toHaveTextContent('Compliance data could not be loaded.');
  });

  it('renders dedicated empty states when regional and document lists are empty', () => {
    mockedUsePage.mockReturnValue(
      makeResult({
        data: { ...SUPERADMIN_AUDIT_COMPLIANCE_MOCK_FIXTURE, regions: [], documents: [] },
      }),
    );
    render(<SuperadminAuditComplianceMain />);
    expect(screen.getByText('Regional coverage')).toBeInTheDocument();
    expect(screen.getByText('Compliance documents')).toBeInTheDocument();
  });
});
