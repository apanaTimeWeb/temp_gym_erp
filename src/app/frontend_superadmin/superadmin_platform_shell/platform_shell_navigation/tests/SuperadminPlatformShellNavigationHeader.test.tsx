// RESPONSIBILITY: Verifies SuperadminPlatformShellNavigationHeader sidebar toggle, Escape-closable notification popover without mock notifications, and route config linkage.
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import SuperadminPlatformShellNavigationHeader from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationHeader';
import { SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/config/superadmin_platform_shell_navigation.url_config';
import SuperadminPlatformShellNavigationHarness from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/tests/harness/SuperadminPlatformShellNavigationHarness';

vi.mock('@/components/ThemeToggle', () => ({
  ThemeToggle: () => <button type="button">Theme Toggle</button>,
}));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: null, can: () => false }),
}));
vi.mock('@/lib/api', () => ({ logout: vi.fn() }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

afterEach(() => vi.clearAllMocks());

describe('SuperadminPlatformShellNavigationHeader', () => {
  it('renders shell branding, forwards sidebar toggle action, and toggles notification popover without mock data', () => {
    const onToggleSidebar = vi.fn();
    render(
      <SuperadminPlatformShellNavigationHarness>
        <SuperadminPlatformShellNavigationHeader
          isSidebarCollapsed={false}
          onToggleSidebar={onToggleSidebar}
        />
      </SuperadminPlatformShellNavigationHarness>,
    );

    expect(screen.getByText('GymSmart')).toBeInTheDocument();
    expect(screen.getByText('Platform HQ')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-header-superadmin-header-toggle-sidebar'));
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);

    const bellTrigger = screen.getByRole('link', { name: 'Open notifications' });
    fireEvent.click(bellTrigger);

    const region = screen.getByRole('region', { name: 'Notifications Dropdown' });
    expect(region).toBeInTheDocument();
    expect(screen.getByText('All caught up')).toBeInTheDocument();
    expect(screen.queryByText(/Apex Iron Club/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Overdue Invoice Alert/i)).not.toBeInTheDocument();

    const viewAllLink = screen.getByRole('link', { name: 'View All Notifications' });
    expect(viewAllLink).toHaveAttribute(
      'href',
      SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.SUPERADMIN_PLATFORM_SHELL_NAVIGATION_DESTINATION_ROUTES.COMMUNICATION_NOTIFICATIONS,
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('region', { name: 'Notifications Dropdown' })).not.toBeInTheDocument();
  });

  it('renders Hindi header labels without missing translation keys', () => {
    render(
      <SuperadminPlatformShellNavigationHarness locale="hi">
        <SuperadminPlatformShellNavigationHeader isSidebarCollapsed={false} onToggleSidebar={vi.fn()} />
      </SuperadminPlatformShellNavigationHarness>,
    );

    expect(screen.getByText('प्लेटफ़ॉर्म मुख्यालय')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'सूचनाएँ खोलें' })).toBeInTheDocument();
  });
});
