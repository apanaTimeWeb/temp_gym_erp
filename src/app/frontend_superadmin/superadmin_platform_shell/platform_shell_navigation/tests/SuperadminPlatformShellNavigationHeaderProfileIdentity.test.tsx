// SH01 compatibility regression: the profile consumes the reactive host session projection.
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SuperadminPlatformShellNavigationHeaderProfile } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/components/SuperadminPlatformShellNavigationHeaderProfile';
import { logout } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';
import { displayValue } from '@/lib/display_value';

vi.mock('@/lib/usePermissions', () => ({ usePermissions: vi.fn() }));
vi.mock('@/lib/api', () => ({ logout: vi.fn() }));
vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));

const deny = () => false;

afterEach(() => vi.clearAllMocks());

describe('SH01 Superadmin header identity compatibility', () => {
  it('updates the displayed profile when a verified session projection becomes available', async () => {
    vi.mocked(usePermissions).mockReturnValue({ user: null, can: deny });
    const { rerender } = render(<SuperadminPlatformShellNavigationHeaderProfile />);
    expect(screen.getAllByText(displayValue(undefined)).length).toBeGreaterThan(0);

    vi.mocked(usePermissions).mockReturnValue({
      user: { id: 'session-user', name: 'Verified Session Profile', email: 'profile@example.test', role: 'SUPERADMIN' },
      can: deny,
    });
    rerender(<SuperadminPlatformShellNavigationHeaderProfile />);
    await waitFor(() => expect(screen.getByText('Verified Session Profile')).toBeInTheDocument());

    vi.mocked(usePermissions).mockReturnValue({ user: null, can: deny });
    rerender(<SuperadminPlatformShellNavigationHeaderProfile />);
    expect(screen.queryByText('Verified Session Profile')).not.toBeInTheDocument();
    expect(screen.getAllByText(displayValue(undefined)).length).toBeGreaterThan(0);
  });
  it('does not present an unverified identity, role or online status', async () => {
    vi.mocked(usePermissions).mockReturnValue({ user: null, can: deny });
    const { rerender } = render(<SuperadminPlatformShellNavigationHeaderProfile />);
    fireEvent.click(screen.getByRole('button', { name: 'ui.profile_menu_36eb56ac' }));
    const menu = screen.getByRole('menu');
    expect(within(menu).queryByText('ui.superadmin_role')).not.toBeInTheDocument();
    expect(within(menu).queryByText('ui.status_online')).not.toBeInTheDocument();
    expect(within(menu).getAllByText(displayValue(undefined)).length).toBeGreaterThan(0);

    vi.mocked(usePermissions).mockReturnValue({
      user: { id: 'session-user', name: 'Verified Session Profile', email: 'profile@example.test', role: 'SUPERADMIN' },
      can: deny,
    });
    rerender(<SuperadminPlatformShellNavigationHeaderProfile />);
    await waitFor(() => expect(within(menu).getByText('SUPERADMIN')).toBeInTheDocument());
    expect(within(menu).queryByText('ui.status_online')).not.toBeInTheDocument();

    vi.mocked(usePermissions).mockReturnValue({ user: null, can: deny });
    rerender(<SuperadminPlatformShellNavigationHeaderProfile />);
    expect(within(menu).queryByText('SUPERADMIN')).not.toBeInTheDocument();
    expect(within(menu).queryByText('profile@example.test')).not.toBeInTheDocument();
  });

  it('traps focus in logout modal, locks body scroll, restores focus on Escape, and calls logout on confirm', () => {
    vi.mocked(usePermissions).mockReturnValue({
      user: { id: 'session-user', name: 'Verified Session Profile', email: 'profile@example.test', role: 'SUPERADMIN' },
      can: deny,
    });
    render(<SuperadminPlatformShellNavigationHeaderProfile />);
    const trigger = screen.getByRole('button', { name: 'ui.profile_menu_36eb56ac' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-header-profile-header-profile-log-out'));

    const dialog = screen.getByRole('dialog');
    expect(document.body.style.overflow).toBe('hidden');
    const buttons = within(dialog).getAllByRole('button');
    expect(buttons[0]).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true });
    expect(buttons[buttons.length - 1]).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    expect(trigger).toHaveFocus();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByTestId('SuperadminPlatformShellLayoutStyles-superadmin-header-profile-header-profile-log-out'));
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'ui.log_out_4394c8d8' }));
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
