import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AdminSecurityAuditLogsExplorerSectionErrorBoundary } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/shell/AdminSecurityAuditLogsExplorerSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/utils/AdminSecurityAuditLogsExplorerMonitoring';

vi.mock('@/app/frontend_admin/admin_security/security_audit_logs_explorer/utils/AdminSecurityAuditLogsExplorerMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

const messages = {
  audit_logs: {
    AdminAuditLogsError: {
      text_e0e192081e: 'Failed to load Audit Logs',
      text_cef2fe093b: 'Try Again',
    },
    admin_audit_logs_table: {
      text_8631a11f58: 'Failed to load audit logs. Retry the route request to recover.',
    },
  },
};

function Boom({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated crash');
  return <div>Recovered section</div>;
}

describe('AdminSecurityAuditLogsExplorerSectionErrorBoundary', () => {
  it('catches subtree errors, logs safely, and recovers on retry', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSecurityAuditLogsExplorerSectionErrorBoundary sectionName="table">
          <Boom shouldThrow />
        </AdminSecurityAuditLogsExplorerSectionErrorBoundary>
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Failed to load Audit Logs')).toBeInTheDocument();
    expect(screen.queryByText('Simulated crash')).not.toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(expect.any(Error), {
      module: 'security_audit_logs_explorer:table',
    });

    rerender(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSecurityAuditLogsExplorerSectionErrorBoundary sectionName="table">
          <Boom shouldThrow={false} />
        </AdminSecurityAuditLogsExplorerSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(screen.getByText('Recovered section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
