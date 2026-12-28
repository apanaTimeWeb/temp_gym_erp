import React from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import { SuperadminPlatformShellLayoutErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/components/error_boundary/SuperadminPlatformShellLayoutErrorBoundary';
import SuperadminPlatformShellLayoutRouteError from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/components/SuperadminPlatformShellLayoutRouteError';
import enMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_hi.json';

function FlakySection({ shouldThrow }: { shouldThrow: boolean }) {
  if (shouldThrow) throw new Error('SENSITIVE_BOUNDARY_DETAIL');
  return <div data-testid="recovered-child">Recovered content</div>;
}

describe('SuperadminPlatformShellLayout error boundaries', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('catches child render errors, logs sanitized metadata, honors testId prop, and recovers on retry', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    let shouldThrow = true;

    function DynamicFlakyChild() {
      return <FlakySection shouldThrow={shouldThrow} />;
    }

    function Wrapper() {
      return (
        <NextIntlClientProvider locale="en" messages={enMessages}>
          <SuperadminPlatformShellLayoutErrorBoundary variant="inline" testId="custom-boundary-id">
            <DynamicFlakyChild />
          </SuperadminPlatformShellLayoutErrorBoundary>
        </NextIntlClientProvider>
      );
    }

    render(<Wrapper />);

    expect(screen.getByTestId('custom-boundary-id')).toBeInTheDocument();
    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('SENSITIVE_BOUNDARY_DETAIL')).not.toBeInTheDocument();
    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin layout error boundary caught render error',
      expect.objectContaining({ name: 'Error', componentStackDepth: expect.any(Number) }),
    );
    expect(JSON.stringify(loggerSpy.mock.calls)).not.toContain('SENSITIVE_BOUNDARY_DETAIL');

    shouldThrow = false;
    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-layout-error-boundary-SuperadminPlatformShellLayoutStyles-error-boundary-retry'));
    expect(screen.getByTestId('recovered-child')).toBeInTheDocument();

    consoleSpy.mockRestore();
  });

  it('renders RouteError fallback in EN and HI, logs sanitized metadata, and triggers reset without exposing raw errors', () => {
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const reset = vi.fn();
    const error = Object.assign(new Error('SENSITIVE_INTERNAL_TRACE'), { digest: 'digest-123' });

    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminPlatformShellLayoutRouteError error={error} reset={reset} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText(enMessages.SuperadminPlatformShellLayoutStyles.ui.error_title)).toBeInTheDocument();
    expect(screen.queryByText('SENSITIVE_INTERNAL_TRACE')).not.toBeInTheDocument();
    expect(loggerSpy).toHaveBeenCalledWith(
      'Superadmin layout route error boundary activated',
      { name: 'Error', hasDigest: true },
    );
    expect(JSON.stringify(loggerSpy.mock.calls)).not.toContain('SENSITIVE_INTERNAL_TRACE');

    rerender(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <SuperadminPlatformShellLayoutRouteError error={error} reset={reset} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText(hiMessages.SuperadminPlatformShellLayoutStyles.ui.error_title)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-layout-route-error-SuperadminPlatformShellLayoutStyles-route-error-retry'));
    expect(reset).toHaveBeenCalledTimes(1);
  });
});
