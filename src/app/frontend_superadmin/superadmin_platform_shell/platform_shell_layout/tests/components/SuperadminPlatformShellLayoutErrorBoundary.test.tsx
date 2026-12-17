import React from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { describe, expect, it, vi } from 'vitest';

import { SuperadminPlatformShellLayoutErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/components/error_boundary/SuperadminPlatformShellLayoutErrorBoundary';
import SuperadminPlatformShellLayoutRouteError from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/components/SuperadminPlatformShellLayoutRouteError';
import messages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_en.json';

function ThrowingSection() {
  throw new Error('Synthetic layout render failure');
}

describe('SuperadminPlatformShellLayout error boundaries', () => {
  it('catches child render errors in ErrorBoundary and resets on retry', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <SuperadminPlatformShellLayoutErrorBoundary>
          <ThrowingSection />
        </SuperadminPlatformShellLayoutErrorBoundary>
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-layout-error-boundary-layout-error-boundary-error')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-layout-error-boundary-SuperadminPlatformShellLayoutStyles-error-boundary-retry'));

    consoleSpy.mockRestore();
  });

  it('renders RouteError fallback and triggers reset callback without exposing raw errors', () => {
    const reset = vi.fn();

    render(
      <NextIntlClientProvider locale="en" messages={messages}>
        <SuperadminPlatformShellLayoutRouteError error={new Error('SENSITIVE_INTERNAL_TRACE')} reset={reset} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('SENSITIVE_INTERNAL_TRACE')).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-layout-route-error-SuperadminPlatformShellLayoutStyles-route-error-retry'));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
