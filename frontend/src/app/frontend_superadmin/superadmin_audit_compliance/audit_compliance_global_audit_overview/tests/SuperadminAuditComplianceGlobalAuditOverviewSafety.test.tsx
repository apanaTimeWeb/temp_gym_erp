import { render, screen } from '@testing-library/react';
import { StatusCodes } from 'http-status-codes';
import { describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_states_and_feedback/SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary';
import { SuperadminAuditComplianceGlobalAuditOverviewMobileCard } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_tables_and_lists/SuperadminAuditComplianceGlobalAuditOverviewMobileCard';
import { MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/mocks/fixtures/SuperadminAuditComplianceGlobalAuditOverviewMockFixtures';
import SuperadminAuditComplianceGlobalAuditOverviewHarness from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/tests/harness/SuperadminAuditComplianceGlobalAuditOverviewHarness';
import { sanitizeSuperadminAuditComplianceGlobalAuditMessage } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/utils/SuperadminAuditComplianceGlobalAuditOverviewFeedback';

vi.mock('@/lib/logger', () => ({
  logger: {
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));

function ThrowingChild(): never {
  throw new Error('sensitive stack detail');
}

describe('SuperadminAuditComplianceGlobalAuditOverviewSafety', () => {
  it('labels mobile card IP address as Origin IP instead of Timestamp in EN and HI', () => {
    const log = MOCK_SUPERADMIN_AUDIT_COMPLIANCE_GLOBAL_AUDIT[0]!;
    const { rerender } = render(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness locale="en">
        <SuperadminAuditComplianceGlobalAuditOverviewMobileCard log={log} locale="en" />
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );
    expect(screen.getByText('Origin IP')).toBeInTheDocument();
    expect(screen.queryByText('Timestamp')).not.toBeInTheDocument();

    rerender(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness locale="hi">
        <SuperadminAuditComplianceGlobalAuditOverviewMobileCard log={log} locale="hi" />
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );
    expect(screen.getByText('स्रोत IP')).toBeInTheDocument();
    expect(screen.queryByText('समय-मुद्रा')).not.toBeInTheDocument();
  });

  it('links SectionErrorBoundary alert with aria-labelledby and logs sanitized error metadata', () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <SuperadminAuditComplianceGlobalAuditOverviewHarness locale="hi">
        <SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary>
          <ThrowingChild />
        </SuperadminAuditComplianceGlobalAuditOverviewSectionErrorBoundary>
      </SuperadminAuditComplianceGlobalAuditOverviewHarness>,
    );

    const alert = screen.getByRole('alert');
    const labelledBy = alert.getAttribute('aria-labelledby');
    expect(labelledBy).toBeTruthy();
    expect(document.getElementById(labelledBy!)).toHaveTextContent('वैश्विक ऑडिट लॉग लोड नहीं हो सके।');
    expect(logger.error).toHaveBeenCalledWith('Global Audit Overview section render failure', {
      name: 'Error',
    });
    consoleErrorSpy.mockRestore();
  });

  it('masks 5xx, empty, and SQL/ORM leaks while preserving safe 4xx messages', () => {
    expect(
      sanitizeSuperadminAuditComplianceGlobalAuditMessage('Invalid date range', StatusCodes.BAD_REQUEST, 'fallback'),
    ).toBe('Invalid date range');
    expect(
      sanitizeSuperadminAuditComplianceGlobalAuditMessage('Invalid date range', StatusCodes.INTERNAL_SERVER_ERROR, 'fallback'),
    ).toBe('fallback');
    expect(
      sanitizeSuperadminAuditComplianceGlobalAuditMessage('SELECT * FROM audit_logs', StatusCodes.BAD_REQUEST, 'fallback'),
    ).toBe('fallback');
    expect(sanitizeSuperadminAuditComplianceGlobalAuditMessage('   ', StatusCodes.BAD_REQUEST, 'fallback')).toBe('fallback');
  });
});
