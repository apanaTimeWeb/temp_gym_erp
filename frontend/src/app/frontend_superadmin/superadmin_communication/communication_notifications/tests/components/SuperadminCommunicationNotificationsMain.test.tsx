import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SuperadminCommunicationNotificationsMain from '@/app/frontend_superadmin/superadmin_communication/communication_notifications/components/SuperadminCommunicationNotificationsMain';

const mockUseNotifications = vi.fn();

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'en-IN',
}));

vi.mock('@/lib/toast', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

vi.mock(
  '@/app/frontend_superadmin/superadmin_communication/communication_notifications/hooks/useSuperadminCommunicationNotifications',
  () => ({
    useSuperadminCommunicationNotifications: () => mockUseNotifications(),
  })
);

function buildHookState(overrides: Record<string, unknown> = {}) {
  return {
    notifications: [],
    unreadCount: 0,
    isPending: false,
    isError: false,
    error: null,
    isFetching: false,
    markRead: vi.fn().mockResolvedValue({ success: true }),
    isMarkingRead: false,
    markAllRead: vi.fn().mockResolvedValue({ success: true }),
    isMarkingAllRead: false,
    refetch: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

describe('SuperadminCommunicationNotificationsMain', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading status while notifications are pending', () => {
    mockUseNotifications.mockReturnValue(buildHookState({ isPending: true }));
    render(<SuperadminCommunicationNotificationsMain />);
    expect(screen.getByRole('status')).toHaveTextContent('ui.loading_notifications');
  });

  it('renders error alert and calls refetch on retry click', () => {
    const refetch = vi.fn().mockResolvedValue(undefined);
    mockUseNotifications.mockReturnValue(buildHookState({ isError: true, refetch }));
    render(<SuperadminCommunicationNotificationsMain />);
    expect(screen.getByRole('alert')).toHaveTextContent('ui.notifications_could_not_be_loaded');
    fireEvent.click(screen.getByRole('button', { name: 'ui.retry_88c6aec' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('renders empty state when notifications array is empty', () => {
    mockUseNotifications.mockReturnValue(buildHookState({ notifications: [], unreadCount: 0 }));
    render(<SuperadminCommunicationNotificationsMain />);
    expect(screen.getByTestId('communication_notifications-empty-state')).toBeInTheDocument();
  });

  it('renders unread notifications and triggers mark-one and mark-all actions', async () => {
    const markRead = vi.fn().mockResolvedValue({ success: true });
    const markAllRead = vi.fn().mockResolvedValue({ success: true });
    mockUseNotifications.mockReturnValue(
      buildHookState({
        unreadCount: 1,
        markRead,
        markAllRead,
        notifications: [
          {
            id: 'notif-1',
            title: 'High CPU load',
            body: 'Database CPU reached 90%.',
            type: 'WARNING',
            read: false,
            createdAt: '2026-09-15T08:00:00Z',
          },
        ],
      })
    );

    render(<SuperadminCommunicationNotificationsMain />);
    expect(screen.getByText('High CPU load')).toBeInTheDocument();
    expect(screen.getByText('ui.unread_6df89c2')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'ui.a11y_mark_notification_read' }));
    await waitFor(() => expect(markRead).toHaveBeenCalledWith('notif-1'));

    fireEvent.click(screen.getByRole('button', { name: 'ui.mark_all_read_fcd6b91' }));
    await waitFor(() => expect(markAllRead).toHaveBeenCalledTimes(1));
  });
});
