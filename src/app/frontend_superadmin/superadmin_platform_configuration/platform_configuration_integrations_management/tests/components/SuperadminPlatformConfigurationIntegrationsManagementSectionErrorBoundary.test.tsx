import React from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/components/SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary';
import messages from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_integrations_management/locales/superadmin_platform_configuration_integrations_management_en.json';

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Synthetic integrations section crash');
  }
  return <div data-testid="recovered-integrations">Recovered</div>;
}

describe('SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary', () => {
  it('renders fallback alert on section error and calls onRetry', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onRetry = vi.fn();

    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary onRetry={onRetry}>
          <ThrowingChild shouldThrow={true} />
        </SuperadminPlatformConfigurationIntegrationsManagementSectionErrorBoundary>
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    const retryBtn = screen.getByTestId('superadmin_platform_configuration_integrations-section-retry');
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);

    consoleSpy.mockRestore();
  });
});
