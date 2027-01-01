import React from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/components/SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary';
import messages from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/locales/superadmin_platform_configuration_features_management_en.json';

function ThrowingChild({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) {
    throw new Error('Synthetic section failure');
  }
  return <div data-testid="recovered-child">Recovered content</div>;
}

describe('SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary', () => {
  it('catches panel errors and invokes retry handler', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onRetry = vi.fn();

    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary onRetry={onRetry}>
          <ThrowingChild shouldThrow={true} />
        </SuperadminPlatformConfigurationFeaturesManagementSectionErrorBoundary>
      </NextIntlClientProvider>
    );

    expect(screen.getByRole('alert')).toBeTruthy();
    const retryBtn = screen.getByRole('button', { name: /try again/i });
    fireEvent.click(retryBtn);
    expect(onRetry).toHaveBeenCalledTimes(1);

    consoleSpy.mockRestore();
  });
});
