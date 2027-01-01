import React from 'react';

import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SuperadminPlatformShellNavigationNotFound from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationNotFound';
import enMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/locales/superadmin_platform_shell_navigation_en.json';
import hiMessages from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/locales/superadmin_platform_shell_navigation_hi.json';
import SuperadminPlatformShellNavigationHarness from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/tests/harness/SuperadminPlatformShellNavigationHarness';

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe('SuperadminPlatformShellNavigationNotFound', () => {
  it('renders localized EN and HI fallback copy when optional props are omitted', () => {
    const { rerender } = render(
      <SuperadminPlatformShellNavigationHarness locale="en">
        <SuperadminPlatformShellNavigationNotFound />
      </SuperadminPlatformShellNavigationHarness>,
    );

    expect(screen.getByRole('heading', { level: 1, name: enMessages.SuperadminPlatformShellLayoutStyles.ui.page_not_found_title })).toBeInTheDocument();
    expect(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-not-found-superadmin-not-found-link')).toHaveAttribute(
      'href',
      '/frontend_superadmin/superadmin_dashboard',
    );

    rerender(
      <SuperadminPlatformShellNavigationHarness locale="hi">
        <SuperadminPlatformShellNavigationNotFound />
      </SuperadminPlatformShellNavigationHarness>,
    );

    expect(screen.getByRole('heading', { level: 1, name: hiMessages.SuperadminPlatformShellLayoutStyles.ui.page_not_found_title })).toBeInTheDocument();
    expect(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-not-found-superadmin-not-found-link')).toHaveTextContent(
      hiMessages.SuperadminPlatformShellLayoutStyles.ui.back_to_dashboard_v3,
    );
  });
});
