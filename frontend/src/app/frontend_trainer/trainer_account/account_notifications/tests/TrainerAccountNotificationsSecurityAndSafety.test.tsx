import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import TrainerNotificationsList from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsNotificationsList';
import TrainerAccountNotificationsSectionErrorBoundary from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsSectionErrorBoundary';
import {
  deriveTrainerNotificationCategoryCounts,
  filterTrainerNotifications,
} from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsDerivations';
import { TRAINER_NOTIFICATIONS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsQueryKeys';
import {
  TrainerInfrastructureUserSafeError,
  TrainerNotificationsDomainError,
} from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsTrainerInfrastructureUserSafeError';
import { isSafeInternalActionUrl } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsUrlSafety';

describe('account_notifications security, error safety, and regression guards', () => {
  it('allows only same-origin relative actionUrl paths and blocks XSS/open redirects', () => {
    expect(isSafeInternalActionUrl('/frontend_trainer/trainer_members/members_directory_and_profile')).toBe(true);
    expect(isSafeInternalActionUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeInternalActionUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeInternalActionUrl('//evil.example/phish')).toBe(false);
    expect(isSafeInternalActionUrl('https://evil.example/phish')).toBe(false);
    expect(isSafeInternalActionUrl('/\\evil.example')).toBe(false);
    expect(isSafeInternalActionUrl('')).toBe(false);
  });

  it('never leaks raw JS/network error.message while preserving verified domain error messages', () => {
    expect(TrainerInfrastructureUserSafeError(new TypeError('Failed to fetch'), 'Safe fallback')).toBe('Safe fallback');
    expect(TrainerInfrastructureUserSafeError(new Error('NetworkError when attempting to fetch resource'), 'Safe fallback')).toBe('Safe fallback');
    expect(TrainerInfrastructureUserSafeError(new Error('Request aborted by user'), 'Safe fallback')).toBe('Safe fallback');
    expect(
      TrainerInfrastructureUserSafeError(
        new TrainerNotificationsDomainError('Notification is already archived.', 'NOTIFICATION_ARCHIVED', 409),
        'Safe fallback',
      ),
    ).toBe('Notification is already archived.');
    expect(
      TrainerInfrastructureUserSafeError(
        new TrainerNotificationsDomainError('<script>alert(1)</script>', 'BAD_MSG', 400),
        'Safe fallback',
      ),
    ).toBe('Safe fallback');
  });

  it('includes tenant, branch, and user slots in every query key', () => {
    expect(
      TRAINER_NOTIFICATIONS_QUERY_KEYS.lists({ tenantId: 't-1', branchId: 'b-2', userId: 'u-3' }),
    ).toEqual(['trainer_notifications', 't-1', 'b-2', 'u-3', 'list']);
    expect(TRAINER_NOTIFICATIONS_QUERY_KEYS.lists()).toEqual([
      'trainer_notifications',
      'no-tenant',
      'all',
      'anon',
      'list',
    ]);
    expect(
      TRAINER_NOTIFICATIONS_QUERY_KEYS.filteredList(
        { tenantId: 't-1', branchId: 'b-2', userId: 'u-3' },
        { filter: 'unread', type: 'WORKOUT', search: ' PT ' },
      ),
    ).toEqual([
      'trainer_notifications',
      't-1',
      'b-2',
      'u-3',
      'list',
      { filter: 'unread', type: 'WORKOUT', search: 'PT' },
    ]);
  });

  it('derives category counts and filtered lists deterministically', () => {
    const items = [
      { id: '1', text: 'PT booking', time: '2h ago', unread: true, type: 'MEMBER' as const },
      { id: '2', text: 'System maintenance', time: '1d ago', unread: false },
    ];
    expect(deriveTrainerNotificationCategoryCounts(items)).toEqual({
      MEMBER: { total: 1, unread: 1 },
      WORKOUT: { total: 0, unread: 0 },
      ATTENDANCE: { total: 0, unread: 0 },
      SYSTEM: { total: 1, unread: 0 },
    });
    expect(filterTrainerNotifications(items, 'unread', 'ALL', 'booking')).toHaveLength(1);
    expect(filterTrainerNotifications(items, 'all', 'SYSTEM', '')).toHaveLength(1);
  });

  it('renders safe action links, blocks unsafe javascript links, and shows en-dash for empty text', () => {
    render(
      <TrainerNotificationsList
        notifications={[
          { id: 'safe', text: 'Safe link item', time: '1m ago', unread: true, type: 'MEMBER', actionUrl: '/frontend_trainer/trainer_dashboard/dashboard_overview' },
          { id: 'unsafe', text: '', time: '2m ago', unread: false, type: 'SYSTEM', actionUrl: 'javascript:alert(1)' },
        ]}
        onMarkAsRead={vi.fn()}
      />,
    );
    expect(screen.getByRole('list')).toBeInTheDocument();
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getAllByRole('link')).toHaveLength(1);
    expect(screen.getByRole('link')).toHaveAttribute('href', '/frontend_trainer/trainer_dashboard/dashboard_overview');
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('switches to virtualized list container when notifications exceed 50 items', () => {
    const many = Array.from({ length: 55 }, (_, idx) => ({
      id: `n-${idx}`,
      text: `Alert ${idx}`,
      time: '1m ago',
      unread: idx % 2 === 0,
      type: 'SYSTEM' as const,
    }));
    render(<TrainerNotificationsList notifications={many} onMarkAsRead={vi.fn()} />);
    expect(screen.getByTestId('trainer_notifications-virtualized-list')).toBeInTheDocument();
  });

  it('isolates section render crashes and recovers via Retry without exposing raw error text', () => {
    let shouldThrow = true;
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    function CrashChild() {
      if (shouldThrow) throw new Error('SECRET_INTERNAL_CRASH');
      return <div>Recovered section</div>;
    }

    render(
      <TrainerAccountNotificationsSectionErrorBoundary
        sectionName="feed"
        route="/frontend_trainer/trainer_account/account_notifications"
      >
        <CrashChild />
      </TrainerAccountNotificationsSectionErrorBoundary>,
    );

    expect(screen.getByTestId('trainer_notifications-section-error-feed')).toBeInTheDocument();
    expect(screen.queryByText(/SECRET_INTERNAL_CRASH/)).not.toBeInTheDocument();

    shouldThrow = false;
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(screen.getByText('Recovered section')).toBeInTheDocument();
    spy.mockRestore();
  });
});
