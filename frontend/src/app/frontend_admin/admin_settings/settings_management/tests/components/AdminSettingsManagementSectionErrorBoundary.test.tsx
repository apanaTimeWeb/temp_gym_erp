import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';
import { AdminSettingsManagementSectionErrorBoundary } from '@/app/frontend_admin/admin_settings/settings_management/components/shell/AdminSettingsManagementSectionErrorBoundary';
import { logErrorToMonitoring } from '@/app/frontend_admin/admin_settings/settings_management/utils/AdminSettingsManagementMonitoring';

vi.mock('@/app/frontend_admin/admin_settings/settings_management/utils/AdminSettingsManagementMonitoring', () => ({
  logErrorToMonitoring: vi.fn(),
}));

const messages = {
  settings: {
    SettingsError: {
      text_2dc9d37464: 'Something went wrong!',
      text_22b2c820bf: 'Please retry. If the problem continues, contact support with the current request time.',
      text_042c862e44: 'Try again',
    },
  },
};

function Boom({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('Simulated crash');
  return <div>Recovered section</div>;
}

describe('AdminSettingsManagementSectionErrorBoundary', () => {
  it('catches subtree errors, logs safely, and recovers on retry', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSettingsManagementSectionErrorBoundary sectionName="content">
          <Boom shouldThrow />
        </AdminSettingsManagementSectionErrorBoundary>
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Something went wrong!')).toBeInTheDocument();
    expect(screen.queryByText('Simulated crash')).not.toBeInTheDocument();
    expect(logErrorToMonitoring).toHaveBeenCalledWith(expect.any(Error), {
      module: 'settings_management:content',
    });

    rerender(
      <NextIntlClientProvider locale="en" messages={messages}>
        <AdminSettingsManagementSectionErrorBoundary sectionName="content">
          <Boom shouldThrow={false} />
        </AdminSettingsManagementSectionErrorBoundary>
      </NextIntlClientProvider>,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(screen.getByText('Recovered section')).toBeInTheDocument();
    consoleSpy.mockRestore();
  });
});
