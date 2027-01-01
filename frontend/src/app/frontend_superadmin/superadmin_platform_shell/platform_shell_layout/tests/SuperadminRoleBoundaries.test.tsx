import React from 'react';

import { fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { logger } from '@/lib/logger';

import SuperadminRoleError from '@/app/frontend_superadmin/error';
import SuperadminRoleNotFound from '@/app/frontend_superadmin/not-found';
import enMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_layout/locales/superadmin_platform_shell_layout_hi.json';

const mockNotFound = vi.fn(() => {
  throw new Error('NEXT_HTTP_ERROR_FALLBACK;404');
});

vi.mock('next/navigation', () => ({
  notFound: () => mockNotFound(),
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

import SuperadminUnmatchedRoute from '@/app/frontend_superadmin/[...unmatched]/page';

describe('Superadmin role-level catch-all, not-found, and error boundaries', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('triggers Next.js notFound() for unmatched superadmin catch-all routes', () => {
    expect(() => SuperadminUnmatchedRoute()).toThrow('NEXT_HTTP_ERROR_FALLBACK;404');
    expect(mockNotFound).toHaveBeenCalledTimes(1);
  });

  it('renders localized EN/HI role not-found state with valid design tokens and dashboard recovery link', () => {
    const { rerender } = render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminRoleNotFound />
      </NextIntlClientProvider>,
    );

    const state = screen.getByTestId('frontend-superadmin-not-found-state');
    expect(state.tagName).toBe('SECTION');
    expect(state).toHaveAttribute('aria-labelledby', 'frontend-superadmin-not-found-title');
    expect(state.className).not.toContain('min-h-screen');

    expect(screen.getByRole('heading', { level: 1, name: enMessages.SuperadminPlatformShellLayoutStyles.ui.page_not_found_title_v3 })).toBeInTheDocument();
    const backLink = screen.getByTestId('frontend-superadmin-not-found-back');
    expect(backLink).toHaveAttribute('href', '/frontend_superadmin/superadmin_dashboard');
    expect(backLink.className).toContain('border-border');
    expect(backLink.className).toContain('focus-visible:ring-focus-ring');
    expect(backLink.className).toContain('motion-safe:transition-colors');
    expect(backLink.className).not.toContain('border-text-text-secondary');
    expect(backLink.className).not.toContain('outline-text-primary-text');

    rerender(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <SuperadminRoleNotFound />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('heading', { level: 1, name: hiMessages.SuperadminPlatformShellLayoutStyles.ui.page_not_found_title_v3 })).toBeInTheDocument();
    expect(screen.getByTestId('frontend-superadmin-not-found-back')).toHaveTextContent(
      hiMessages.SuperadminPlatformShellLayoutStyles.ui.back_to_dashboard_v3,
    );
  });

  it('delegates role-level error boundary to sanitized RouteError and prefers retry() over reset()', () => {
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const reset = vi.fn();
    const retry = vi.fn();
    const error = Object.assign(new Error('SECRET_LAYOUT_CRASH'), { digest: 'd-42' });

    render(
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <SuperadminRoleError error={error} reset={reset} retry={retry} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.queryByText('SECRET_LAYOUT_CRASH')).not.toBeInTheDocument();
    expect(JSON.stringify(loggerSpy.mock.calls)).not.toContain('SECRET_LAYOUT_CRASH');

    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-layout-route-error-SuperadminPlatformShellLayoutStyles-route-error-retry'));
    expect(retry).toHaveBeenCalledTimes(1);
    expect(reset).not.toHaveBeenCalled();

    loggerSpy.mockRestore();
  });

  it('falls back to reset() when retry() is absent', () => {
    const loggerSpy = vi.spyOn(logger, 'error').mockImplementation(() => undefined);
    const reset = vi.fn();

    render(
      <NextIntlClientProvider locale="hi" messages={hiMessages}>
        <SuperadminRoleError error={new Error('OTHER_CRASH')} reset={reset} />
      </NextIntlClientProvider>,
    );

    expect(screen.getByText(hiMessages.SuperadminPlatformShellLayoutStyles.ui.error_title)).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-layout-route-error-SuperadminPlatformShellLayoutStyles-route-error-retry'));
    expect(reset).toHaveBeenCalledTimes(1);

    loggerSpy.mockRestore();
  });
});
