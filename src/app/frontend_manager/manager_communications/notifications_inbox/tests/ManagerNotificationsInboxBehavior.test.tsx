// RESPONSIBILITY: End-to-end integration tests for notifications_inbox using module-local MSW, EN/HI locales, KPI isolation, Clear Filters, and idempotency reuse.
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { StatusCodes } from 'http-status-codes';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { ManagerNotificationsInboxApi } from '@/app/frontend_manager/manager_communications/notifications_inbox/api/manager_notifications_inbox.api';
import ManagerNotificationsInboxMain from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxMain';
import { MANAGER_NOTIFICATIONS_INBOX_API } from '@/app/frontend_manager/manager_communications/notifications_inbox/config/manager_notifications_inbox.url_config';
import hiMessages from '@/app/frontend_manager/manager_communications/notifications_inbox/locales/manager_notifications_inbox_hi.json';
import {
  buildNotificationsMockApiUrl,
  managerNotificationsHandlers,
  resetManagerNotificationsInboxMockState,
} from '@/app/frontend_manager/manager_communications/notifications_inbox/mocks/handlers/ManagerNotificationsInboxMockHandlers';
import { renderManagerNotificationsInbox } from '@/app/frontend_manager/manager_communications/notifications_inbox/tests/harness/bootstrap';

const inboxServer = setupServer(
  http.get('/frontend_auth/auth/token', () =>
    HttpResponse.json({
      success: true,
      message: 'Session active',
      requestId: '00000000-0000-4000-8000-000000000099',
      data: {
        authenticated: true,
        user: { id: 'mgr-1', name: 'Manager One', email: 'mgr@example.com', role: 'MANAGER', tenantId: 'tenant-1' },
      },
    }),
  ),
  ...managerNotificationsHandlers,
);

beforeAll(() => inboxServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  inboxServer.resetHandlers();
  resetManagerNotificationsInboxMockState();
});
afterAll(() => inboxServer.close());

describe('Manager Notifications user-visible behavior', () => {
  it('renders the real feature UI against module MSW handlers', async () => {
    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    expect(await screen.findByText('Notifications')).toBeInTheDocument();
    expect((await screen.findAllByText('Membership Expiring Soon')).length).toBeGreaterThan(0);
  });

  it('proves module MSW supplies non-placeholder API data', async () => {
    const response = await ManagerNotificationsInboxApi.fetchManagerNotificationsInbox({ page: '1', limit: '10' });
    expect(response.success).toBe(true);
    expect(response.data?.notifications?.length ?? 0).toBeGreaterThan(0);
  });

  it('renders the notifications empty state from an MSW response', async () => {
    inboxServer.use(
      http.get(buildNotificationsMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.BASE), () =>
        HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { notifications: [], total: 0 } }),
      ),
    );
    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    expect(await screen.findByText('No notifications found')).toBeInTheDocument();
  });

  it('renders the notifications error state from an MSW failure and recovers on Try Again', async () => {
    let shouldFail = true;
    inboxServer.use(
      http.get(buildNotificationsMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'INTERNAL_ERROR',
              message: 'Simulated failure',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );
    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    expect(await screen.findByText('Simulated failure')).toBeInTheDocument();

    shouldFail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try Again' }));
    expect((await screen.findAllByText('Membership Expiring Soon')).length).toBeGreaterThan(0);
  });

  it('marks an individual notification read via PATCH with UUIDv4 Idempotency-Key', async () => {
    let capturedKey = '';
    inboxServer.use(
      http.patch(buildNotificationsMockApiUrl(`${MANAGER_NOTIFICATIONS_INBOX_API.BASE}/:id/read`), ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key') ?? '';
        return undefined;
      }),
    );

    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    await screen.findAllByText('Membership Expiring Soon');

    fireEvent.click(screen.getByTestId('manager_notifications-notifications-managernotificationstable-button-mark-as-read-0'));
    await waitFor(() => expect(capturedKey).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i));
  });

  it('confirms deletion in modal and dismisses via DELETE with UUIDv4 Idempotency-Key', async () => {
    let capturedDeleteKey = '';
    inboxServer.use(
      http.delete(buildNotificationsMockApiUrl(`${MANAGER_NOTIFICATIONS_INBOX_API.BASE}/:id`), ({ request }) => {
        capturedDeleteKey = request.headers.get('Idempotency-Key') ?? '';
        return undefined;
      }),
    );

    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    await screen.findAllByText('Membership Expiring Soon');

    fireEvent.click(screen.getByTestId('manager_notifications-notifications-managernotificationstable-button-dismiss-0'));
    expect(await screen.findByText('Delete Notification')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(capturedDeleteKey).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i));
  });

  it('distinguishes filtered-empty state from zero-notifications state and supports Clear Filters', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    expect((await screen.findAllByText('Membership Expiring Soon')).length).toBeGreaterThan(0);

    const search = await screen.findByPlaceholderText('Search notifications...');
    await user.type(search, 'ZZZ-No-Such-Notification');
    expect(await screen.findByText('No matching notifications')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('manager-notifications-inbox-clear-filters'));
    expect((await screen.findAllByText('Membership Expiring Soon')).length).toBeGreaterThan(0);
  });

  it('surfaces real KPI backend errors instead of fallback zeros and recovers on retry', async () => {
    let shouldFailKpi = true;
    inboxServer.use(
      http.get(buildNotificationsMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.KPIS), () => {
        if (shouldFailKpi) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'KPI_ERROR',
              message: 'KPI service unavailable',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );

    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    expect(await screen.findByTestId('manager_notifications-kpis-error')).toHaveTextContent('KPI service unavailable');

    shouldFailKpi = false;
    fireEvent.click(screen.getByTestId('manager_notifications-kpis-retry'));
    expect(await screen.findByText('Total')).toBeInTheDocument();
  });

  it('reuses the same UUIDv4 Idempotency-Key when retrying a failed Mark All Read mutation', async () => {
    const capturedKeys: string[] = [];
    let failFirst = true;
    inboxServer.use(
      http.patch(buildNotificationsMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.MARK_ALL_READ), ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (failFirst) {
          failFirst = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              errorCode: 'MARK_ALL_FAILED',
              message: 'Batch update timed out',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );

    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    await screen.findAllByText('Membership Expiring Soon');

    const markAllButton = screen.getByTestId('manager_notifications-manager-notifications-table-mark-all-read');
    fireEvent.click(markAllButton);
    await waitFor(() => expect(capturedKeys.length).toBe(1));

    fireEvent.click(markAllButton);
    await waitFor(() => expect(capturedKeys.length).toBe(2));

    expect(capturedKeys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });

  it('renders Hindi locale cleanly including corrected read-status label', async () => {
    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />, { locale: 'hi', messages: hiMessages } as never);
    expect(await screen.findByText('सूचनाएँ')).toBeInTheDocument();
    expect(await screen.findByText('सभी को पठित चिह्नित करें')).toBeInTheDocument();
  });
});
