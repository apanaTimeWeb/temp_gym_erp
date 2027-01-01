import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AdminSecurityPermissionsManagementSectionErrorBoundary } from '@/app/frontend_admin/admin_security/security_permissions_management/components/shell/AdminSecurityPermissionsManagementSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_security/security_permissions_management/utils/AdminSecurityPermissionsManagementMonitoring';

vi.mock('@/app/frontend_admin/admin_security/security_permissions_management/utils/AdminSecurityPermissionsManagementMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

const messages = {
  permissions: {
    PermissionsError: {
      text_06340cfc2a: 'Failed to load permissions',
      text_cef2fe093b: 'Try Again',
    },
    AdminPermissionsError: {
      mutationFailed: 'The permission change failed. Please try again.',
    },
  },
};

function Boom({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated crash');
  return <div>Recovered section</div>;
}

describe('AdminSecurityPermissionsManagementSectionErrorBoundary', () => {
  it('catches subtree errors, logs safely, and recovers on retry', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSecurityPermissionsManagementSectionErrorBoundary sectionName="matrix">
          <Boom shouldThrow />
        </AdminSecurityPermissionsManagementSectionErrorBoundary>
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Failed to load permissions')).toBeInTheDocument();
    expect(screen.queryByText('Simulated crash')).not.toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(expect.any(Error), {
      module: 'security_permissions_management:matrix',
    });

    rerender(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSecurityPermissionsManagementSectionErrorBoundary sectionName="matrix">
          <Boom shouldThrow={false} />
        </AdminSecurityPermissionsManagementSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect(screen.getByText('Recovered section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
