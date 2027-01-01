import { describe, expect, it } from 'vitest';

import {
  TRAINER_ACCOUNT_NOTIFICATIONS_API,
  TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES,
} from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';

describe('account_notifications URL contract (Rule 11 strict ownership)', () => {
  it('exports canonical routes and 1:1 backend notification endpoints only', () => {
    expect(TRAINER_ACCOUNT_NOTIFICATIONS_ROUTES).toEqual({
      DASHBOARD: '/frontend_trainer/trainer_dashboard/dashboard_overview',
      LIST: '/frontend_trainer/trainer_account/account_notifications',
    });
    expect(TRAINER_ACCOUNT_NOTIFICATIONS_API.LIST).toBe('/api/v1/trainer/notifications');
    expect(TRAINER_ACCOUNT_NOTIFICATIONS_API.LIST_PAGINATED(2, 20)).toBe('/api/v1/trainer/notifications?page=2&limit=20');
    expect(
      TRAINER_ACCOUNT_NOTIFICATIONS_API.LIST_PAGINATED(1, 20, {
        filter: 'unread',
        type: 'WORKOUT',
        search: 'PT session',
      }),
    ).toBe('/api/v1/trainer/notifications?page=1&limit=20&filter=unread&type=WORKOUT&search=PT+session');
    expect(TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_READ('n / 1')).toBe('/api/v1/trainer/trainer_notifications/n%20%2F%201/read');
    expect(TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_ALL_READ).toBe('/api/v1/trainer/trainer_notifications/read-all');
    expect(TRAINER_ACCOUNT_NOTIFICATIONS_API.WS_ENDPOINT).toBe('/trainer/trainer_notifications/ws');
  });

  it('does not advertise unused or cross-submodule endpoints', () => {
    expect('PREFERENCES' in TRAINER_ACCOUNT_NOTIFICATIONS_API).toBe(false);
    expect('PROFILE' in TRAINER_ACCOUNT_NOTIFICATIONS_API).toBe(false);
  });
});
