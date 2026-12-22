// RESPONSIBILITY: Verifies Superadmin shell EN/HI navigation keys, leaf route header mappings, and sub-page keyword sidebar search.
import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import SuperadminPlatformShellNavigationSidebar from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationSidebar';
import { getSuperadminRouteHeaderConfig } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/constants/superadmin_platform_shell_navigation_route_header_config.constants';
import superadminNavEn from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/locales/superadmin_platform_shell_navigation_en.json';
import superadminNavHi from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/locales/superadmin_platform_shell_navigation_hi.json';

function resolveNamespaceKey(nsRoot: Record<string, unknown>, key: string): string {
  const parts = key.split('.');
  let current: unknown = nsRoot;
  for (const part of parts) {
    if (current && typeof current === 'object' && part in (current as Record<string, unknown>)) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return key;
    }
  }
  return typeof current === 'string' ? current : key;
}

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) =>
    resolveNamespaceKey(superadminNavEn.SuperadminPlatformShellLayoutStyles as Record<string, unknown>, key),
}));

vi.mock('next/navigation', () => ({
  usePathname: () => '/frontend_superadmin/superadmin_system_ops/system_ops_backups',
}));

vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: { href: string; children: React.ReactNode; [key: string]: unknown }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));

describe('SuperadminPlatformShellNavigation fixes & contracts', () => {
  it('provides EN and HI translations for all secondary navigation keys', () => {
    const enItems = superadminNavEn.SuperadminPlatformShellLayoutStyles.navigation.items as Record<string, string>;
    const hiItems = superadminNavHi.SuperadminPlatformShellLayoutStyles.navigation.items as Record<string, string>;
    for (const key of ['cache_management', 'infrastructure', 'notifications', 'release_notes', 'security', 'reports_cancellations', 'reports_health', 'payout_history']) {
      expect(enItems[key]).toBeTruthy();
      expect(hiItems[key]).toBeTruthy();
    }
  });

  it('resolves page-specific header titles for secondary Superadmin leaf routes', () => {
    expect(getSuperadminRouteHeaderConfig('/frontend_superadmin/superadmin_system_ops/system_ops_backups').titleKey).toBe('navigation.items.backups');
    expect(getSuperadminRouteHeaderConfig('/frontend_superadmin/superadmin_system_ops/system_ops_cache_management').titleKey).toBe('navigation.items.cache_management');
    expect(getSuperadminRouteHeaderConfig('/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure').titleKey).toBe('navigation.items.infrastructure');
    expect(getSuperadminRouteHeaderConfig('/frontend_superadmin/superadmin_communication/communication_notifications').titleKey).toBe('navigation.items.notifications');
    expect(getSuperadminRouteHeaderConfig('/frontend_superadmin/superadmin_platform_configuration/platform_configuration_white_labeling_settings').titleKey).toBe('navigation.items.white_labeling');
    expect(getSuperadminRouteHeaderConfig('/frontend_superadmin/superadmin_account/account_security').titleKey).toBe('navigation.items.security');
  });

  it('surfaces parent domain links when sidebar search queries secondary module keywords', () => {
    render(
      <SuperadminPlatformShellNavigationSidebar
        isCollapsed={false}
        setIsCollapsed={vi.fn()}
        isMobileOpen={false}
        setIsMobileOpen={vi.fn()}
      />,
    );
    const searchInput = screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-sidebar-layout-superadmin-sidebar-text');

    fireEvent.change(searchInput, { target: { value: 'Backups' } });
    expect(screen.getByText('System Ops')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'Invoices' } });
    expect(screen.getByText('Billing & Revenue')).toBeInTheDocument();

    fireEvent.change(searchInput, { target: { value: 'Notifications' } });
    expect(screen.getByText('Communication')).toBeInTheDocument();
  });
});
