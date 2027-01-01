import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ComponentProps, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const hostApi = vi.hoisted(() => ({
  getUser: vi.fn(() => ({ name: 'Asha Trainer', email: 'asha@example.test', role: 'trainer' })),
  logout: vi.fn(),
}));

vi.mock('next-intl', () => ({ useTranslations: () => (key: string) => key }));
vi.mock('next/link', () => ({ default: ({ href, children, ...props }: { href: string; children: ReactNode } & Omit<ComponentProps<'a'>, 'href' | 'children'>) => <a {...props} href={href}>{children}</a> }));
vi.mock('@/lib/api', () => hostApi);
vi.mock('@/components/ThemeToggle', () => ({ ThemeToggle: () => <button type="button">Theme</button> }));
vi.mock('@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationTooltip', () => ({ default: ({ children }: { children: React.ReactNode }) => <>{children}</> }));

import TrainerNavigationHeader from '@/app/frontend_trainer/trainer_navigation/components/TrainerNavigationHeader';
import { TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import { TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES } from '@/app/frontend_trainer/trainer_account/account_personal_profile/config/trainer_account_personal_profile.url_config';
import { TRAINER_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_trainer/trainer_account/account_security/config/trainer_account_security.url_config';

beforeEach(() => vi.clearAllMocks());

describe('TrainerNavigationHeader', () => {
  it('exposes accessible shell navigation controls and invokes the typed sidebar callback', () => {
    const onToggleSidebar = vi.fn();
    render(<TrainerNavigationHeader title="Dashboard" subtitle="Your overview" isSidebarCollapsed={false} isMobileSidebarOpen={false} isMobileViewport={false} onToggleSidebar={onToggleSidebar} />);

    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'TEXT_OPEN_NOTIFICATIONS' })).toHaveAttribute('href', TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST);
    const toggle = screen.getByRole('button', { name: 'TEXT_TOGGLE_NAVIGATION_SIDEBAR' });
    expect(toggle).toHaveAttribute('aria-controls', 'trainer-sidebar');
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(toggle);
    expect(onToggleSidebar).toHaveBeenCalledTimes(1);
  });

  it('reports mobile drawer state through aria-expanded', () => {
    render(<TrainerNavigationHeader title="Profile" isSidebarCollapsed={false} isMobileSidebarOpen={true} isMobileViewport={true} onToggleSidebar={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'TEXT_TOGGLE_NAVIGATION_SIDEBAR' })).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens the profile menu, supports arrow-key movement, and restores focus on Escape', async () => {
    render(<TrainerNavigationHeader title="Dashboard" isSidebarCollapsed={false} isMobileSidebarOpen={false} isMobileViewport={false} onToggleSidebar={vi.fn()} />);
    const trigger = screen.getByRole('button', { name: 'TEXT_OPEN_PROFILE_MENU' });
    fireEvent.click(trigger);

    const menu = screen.getByRole('menu', { name: 'TEXT_PROFILE_MENU' });
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: 'TEXT_MY_PROFILE' })).toHaveAttribute('href', TRAINER_ACCOUNT_PERSONAL_PROFILE_ROUTES.LIST);

    await waitFor(() => expect(screen.getByRole('menuitem', { name: 'TEXT_MY_PROFILE' })).toHaveFocus());
    expect(screen.getByRole('menuitem', { name: 'NAV_ACCOUNT_SECURITY' })).toHaveAttribute('href', TRAINER_ACCOUNT_SECURITY_ROUTES.LIST);
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'NAV_ACCOUNT_SECURITY' })).toHaveFocus();
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: 'TEXT_LOG_OUT' })).toHaveFocus();
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveFocus();
  });

  it('closes the profile menu when Tab is pressed and opens centered logout confirmation modal before invoking logout', () => {
    render(<TrainerNavigationHeader title="Dashboard" isSidebarCollapsed={false} isMobileSidebarOpen={false} isMobileViewport={false} onToggleSidebar={vi.fn()} />);
    const trigger = screen.getByRole('button', { name: 'TEXT_OPEN_PROFILE_MENU' });
    fireEvent.click(trigger);
    fireEvent.keyDown(screen.getByRole('menu', { name: 'TEXT_PROFILE_MENU' }), { key: 'Tab' });
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'TEXT_LOG_OUT' }));
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(hostApi.logout).not.toHaveBeenCalled();

    const modal = screen.getByTestId('trainer-logout-modal');
    expect(modal).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('trainer-logout-cancel'));
    expect(screen.queryByTestId('trainer-logout-modal')).not.toBeInTheDocument();
    expect(hostApi.logout).not.toHaveBeenCalled();

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'TEXT_LOG_OUT' }));
    fireEvent.click(screen.getByTestId('trainer-logout-confirm'));
    expect(hostApi.logout).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId('trainer-logout-modal')).not.toBeInTheDocument();
  });

  it('renders an empty notifications state by default without fake mock data', () => {
    render(<TrainerNavigationHeader title="Central Gym" branchName="Main Branch" isSidebarCollapsed={false} isMobileSidebarOpen={false} isMobileViewport={false} onToggleSidebar={vi.fn()} />);

    const bell = screen.getByTestId('trainer_navigation-infrastructure-header_open_notifications');
    fireEvent.mouseEnter(bell);
    expect(screen.getByTestId('trainer-notifications-dropdown')).toBeInTheDocument();
    expect(screen.getByText('TEXT_ALL_CAUGHT_UP')).toBeInTheDocument();
    expect(screen.getByText('TEXT_NO_NOTIFICATIONS')).toBeInTheDocument();
    expect(screen.getByTestId('trainer-notifications-view-all')).toHaveAttribute('href', TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST);
  });

  it('opens notifications dropdown on hover and click and marks injected items read', () => {
    render(
      <TrainerNavigationHeader
        title="Central Gym"
        branchName="Main Branch"
        initialNotifications={[
          {
            id: 'notif-1',
            title: 'Upcoming PT Session',
            description: 'Strength progression scheduled.',
            time: '10m ago',
            category: 'Sessions',
            priority: 'high',
            read: false,
            branch: 'Main Branch',
          },
        ]}
        isSidebarCollapsed={false}
        isMobileSidebarOpen={false}
        isMobileViewport={false}
        onToggleSidebar={vi.fn()}
      />,
    );

    const bell = screen.getByTestId('trainer_navigation-infrastructure-header_open_notifications');
    fireEvent.mouseEnter(bell);
    expect(screen.getByTestId('trainer-notifications-dropdown')).toBeInTheDocument();
    expect(screen.getByTestId('trainer-notifications-view-all')).toHaveAttribute('href', TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES.LIST);

    fireEvent.click(screen.getByRole('button', { name: 'TEXT_MARK_ALL_READ' }));
    expect(screen.getByText('TEXT_ALL_CAUGHT_UP')).toBeInTheDocument();

    const profileMenuBtn = screen.getByTestId('trainer_navigation-infrastructure-header_menu');
    fireEvent.mouseEnter(profileMenuBtn);
    expect(profileMenuBtn).toHaveAttribute('aria-expanded', 'true');
  });

  it('renders a static assigned branch badge without a branch switcher and omits search and shortcuts header buttons', () => {
    render(<TrainerNavigationHeader title="Central Gym" branchName="Main Branch" isSidebarCollapsed={false} isMobileSidebarOpen={false} isMobileViewport={false} onToggleSidebar={vi.fn()} />);

    const branchBadge = screen.getByTestId('trainer-header-branch-badge');
    expect(branchBadge).toHaveTextContent('Main Branch');
    expect(screen.queryByTestId('trainer-header-branch-trigger')).not.toBeInTheDocument();
    expect(screen.queryByTestId('trainer-header-branch-dropdown')).not.toBeInTheDocument();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();

    expect(screen.queryByTestId('trainer_navigation-header-command_palette_trigger')).not.toBeInTheDocument();
    expect(screen.queryByTestId('trainer_navigation-header-shortcuts_trigger')).not.toBeInTheDocument();
  });
});
