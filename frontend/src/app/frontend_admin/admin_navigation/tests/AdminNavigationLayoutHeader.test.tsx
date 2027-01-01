// RESPONSIBILITY: Defines regression tests for AdminNavigationLayoutHeader.test; it verifies the owning module's behavior and zero mock leakage.
// DATA FLOW: test setup and controlled fixtures → owning module under test → assertions and cleanup (admin_navigation/tests/AdminNavigationLayoutHeader.test.tsx)

import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import AdminNavigationLayoutHeader from '@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutHeader';

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({ usePathname: () => '/api/v1/admin/members' }));
vi.mock('@/components/ThemeToggle', () => ({ ThemeToggle: () => <button type="button" className="min-h-11 min-w-11">Theme</button> }));
vi.mock('@/app/frontend_admin/admin_navigation/components/AdminNavigationLayoutHeaderProfile', () => ({ default: () => <button type="button" className="min-h-11 min-w-11">Profile</button> }));

describe('AdminNavigationLayoutHeader responsive geometry and zero-mock contract', () => {
  it('uses a translucent header, localized shell badge, and hides secondary controls/context at narrow breakpoints', () => {
    render(<AdminNavigationLayoutHeader headerContextSlot={<span data-testid="header-context">Member context</span>} />);
    const header = screen.getByRole('banner');
    expect(header.className).toContain('bg-header-translucent');
    expect(header.className).toContain('backdrop-blur-md');
    expect(screen.getByTestId('header-context').parentElement?.className).toContain('hidden md:block');
    expect(screen.getByRole('button', { name: 'admin_navigation.AdminNavigationLayoutKeyboardShortcuts.showHelp' }).className).toContain('hidden sm:inline-flex');
    expect(screen.getByText('admin_navigation.AdminNavigationLayoutHeader.ownerHq')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(header.querySelector('button[aria-label="admin_navigation.AdminNavigationLayoutHeader.text_8b9b1bbd66"]')?.className).toContain('min-w-11');
  });

  it('opens the notifications popover without hardcoded mock items and links to Notifications Center', () => {
    render(<AdminNavigationLayoutHeader />);
    const bell = screen.getByTestId('admin_navigation-admin-header-notifications-link');
    expect(bell.getAttribute('href')).toBe('/frontend_admin/admin_communication/communication_notifications_center');
    fireEvent.click(bell);
    expect(screen.getByRole('region', { name: 'admin_navigation.AdminNavigationLayoutHeader.notificationsDropdownLabel' })).toBeInTheDocument();
    expect(screen.getByText('admin_navigation.AdminNavigationLayoutHeader.notificationsCaughtUp')).toBeInTheDocument();
    expect(screen.queryByText(/Andheri East/i)).not.toBeInTheDocument();
  });
});
