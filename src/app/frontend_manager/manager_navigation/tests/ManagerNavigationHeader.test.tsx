import { fireEvent, render, screen } from '@testing-library/react';
import type { AnchorHTMLAttributes } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import ManagerNavigationHeader from '@/app/frontend_manager/manager_navigation/components/ManagerNavigationHeader';

const push = vi.fn();
const logout = vi.fn();

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('next/link', () => ({
  default: ({ href, children, ...props }: AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>{children}</a>
  ),
}));
vi.mock('@/components/ui/theme_toggle/ThemeToggle', () => ({
  ThemeToggle: () => <button type="button" data-testid="mock-theme-toggle">Theme</button>,
}));
vi.mock('@/lib/api', () => ({ logout: () => logout() }));
vi.mock('@/lib/usePermissions', () => ({
  usePermissions: () => ({ user: { name: 'Rohan Sharma', email: 'rohan@gymsmart.test', role: 'MANAGER' }, can: () => true }),
}));
vi.mock('@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureMounted', () => ({
  useManagerInfrastructureMounted: () => true,
}));

describe('ManagerNavigationHeader', () => {
  beforeEach(() => {
    push.mockReset();
    logout.mockReset();
  });

  it('renders without mock notifications and shows empty state when notifications dropdown is opened', () => {
    render(<ManagerNavigationHeader />);
    const trigger = screen.getByTestId('manager_navigation-header-link-notifications');
    fireEvent.click(trigger);

    expect(screen.getByText('TEXT_ALL_CAUGHT_UP')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('TEXT_NO_NOTIFICATIONS');
    expect(screen.getByText('TEXT_VIEW_ALL_NOTIFICATIONS')).toBeInTheDocument();
  });

  it('renders supplied live notifications and marks them read via callbacks', () => {
    const onMarkRead = vi.fn();
    const onMarkAllRead = vi.fn();
    render(
      <ManagerNavigationHeader
        notifications={[
          { id: 'n-1', title: 'Live Alert', description: 'Live payload item', time: 'Just now', category: 'System', priority: 'high', read: false },
        ]}
        onMarkNotificationRead={onMarkRead}
        onMarkAllNotificationsRead={onMarkAllRead}
      />,
    );

    fireEvent.click(screen.getByTestId('manager_navigation-header-link-notifications'));
    expect(screen.getByText('Live Alert')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Live Alert'));
    expect(onMarkRead).toHaveBeenCalledWith('n-1');
  });

  it('opens profile menu, navigates to logout confirmation modal, and confirms logout', () => {
    render(<ManagerNavigationHeader />);
    expect(screen.getByText('Rohan Sharma')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('manager_navigation-header-button-profile'));
    const logoutMenuItem = screen.getByTestId('manager_navigation-header-button-logout');
    fireEvent.click(logoutMenuItem);

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    const confirmButtons = screen.getAllByRole('button', { name: 'COPY_LOG_OUT' });
    fireEvent.click(confirmButtons[confirmButtons.length - 1]);
    expect(logout).toHaveBeenCalledTimes(1);
  });
});
