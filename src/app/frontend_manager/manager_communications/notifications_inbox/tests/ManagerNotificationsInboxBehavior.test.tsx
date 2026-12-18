// RESPONSIBILITY: Renders or orchestrates the owning Manager feature UI; API transport and business rules remain in module-owned hooks/services.
import { MANAGER_NOTIFICATIONS_INBOX_API } from '@/app/frontend_manager/manager_communications/notifications_inbox/config/manager_notifications_inbox.url_config';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { renderManagerNotificationsInbox } from '@/app/frontend_manager/manager_communications/notifications_inbox/tests/harness/bootstrap';
import { http, HttpResponse } from 'msw';
import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';

import { MANAGER_HTTP_STATUS } from '@/app/frontend_manager/manager_infrastructure/constants/ManagerInfrastructureHttpStatus';
import { ManagerInfrastructureMockApiUrl } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureMockApiUrl';
import { managerMswServer } from '@/app/frontend_manager/manager_infrastructure/mocks/ManagerMocksMswTestServer';
import { resetManagerNotificationsInboxMockState } from '@/app/frontend_manager/manager_communications/notifications_inbox/mocks/handlers/ManagerNotificationsInboxMockHandlers';



import { ManagerNotificationsInboxApi } from '@/app/frontend_manager/manager_communications/notifications_inbox/api/manager_notifications_inbox.api';
import ManagerNotificationsInboxMain from '@/app/frontend_manager/manager_communications/notifications_inbox/components/ManagerNotificationsInboxMain';

beforeAll(() => managerMswServer.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  managerMswServer.resetHandlers();
  resetManagerNotificationsInboxMockState();
});
afterAll(() => managerMswServer.close());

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
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.BASE), () => HttpResponse.json({ success: true, requestId: crypto.randomUUID(), message: 'Empty result', data: { notifications: [], total: 0 } }))
    );
    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    expect(await screen.findByText('No notifications found')).toBeInTheDocument();
  });

  it('renders the notifications error state from an MSW failure and recovers on Try Again', async () => {
    let shouldFail = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.BASE), () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'INTERNAL_ERROR',
              message: 'Simulated failure',
              data: null,
            },
            { status: MANAGER_HTTP_STATUS.SERVER_ERROR },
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

  it('marks an individual notification read via PATCH with Idempotency-Key', async () => {
    let capturedKey: string | null = null;
    managerMswServer.use(
      http.patch(ManagerInfrastructureMockApiUrl(`${MANAGER_NOTIFICATIONS_INBOX_API.BASE}/:id/read`), ({ request }) => {
        capturedKey = request.headers.get('Idempotency-Key');
        return undefined;
      }),
    );

    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    await screen.findAllByText('Membership Expiring Soon');

    const markReadButton = screen.getByTestId(
      'manager_notifications-notifications-managernotificationstable-button-mark-as-read-0',
    );
    fireEvent.click(markReadButton);

    await waitFor(() => {
      expect(capturedKey).toBeTruthy();
    });
  });

  it('confirms deletion in modal and dismisses via DELETE with Idempotency-Key', async () => {
    let capturedDeleteKey: string | null = null;
    managerMswServer.use(
      http.delete(ManagerInfrastructureMockApiUrl(`${MANAGER_NOTIFICATIONS_INBOX_API.BASE}/:id`), ({ request }) => {
        capturedDeleteKey = request.headers.get('Idempotency-Key');
        return undefined;
      }),
    );

    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    await screen.findAllByText('Membership Expiring Soon');

    fireEvent.click(
      screen.getByTestId('manager_notifications-notifications-managernotificationstable-button-dismiss-0'),
    );
    expect(await screen.findByText('Delete Notification')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    await waitFor(() => {
      expect(capturedDeleteKey).toBeTruthy();
    });
  });

  it('proves notification search changes the rendered dataset', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    renderManagerNotificationsInbox(<ManagerNotificationsInboxMain />);
    expect((await screen.findAllByText('Membership Expiring Soon')).length).toBeGreaterThan(0);
    const search = await screen.findByPlaceholderText('Search notifications...');
    await user.clear(search);
    await user.type(search, 'ZZZ-No-Such-Notification');
    expect(await screen.findByText('No notifications found')).toBeInTheDocument();
  });

  it('surfaces real KPI backend errors instead of fallback zeros and recovers on retry', async () => {
    let shouldFailKpi = true;
    managerMswServer.use(
      http.get(ManagerInfrastructureMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.KPIS), () => {
        if (shouldFailKpi) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'KPI_ERROR',
              message: 'KPI service unavailable',
              data: null,
            },
            { status: MANAGER_HTTP_STATUS.SERVER_ERROR },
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

  it('reuses the same Idempotency-Key when retrying a failed Mark All Read mutation', async () => {
    const capturedKeys: Array<string | null> = [];
    let failFirst = true;
    managerMswServer.use(
      http.patch(ManagerInfrastructureMockApiUrl(MANAGER_NOTIFICATIONS_INBOX_API.MARK_ALL_READ), ({ request }) => {
        capturedKeys.push(request.headers.get('Idempotency-Key'));
        if (failFirst) {
          failFirst = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              statusCode: MANAGER_HTTP_STATUS.SERVER_ERROR,
              errorCode: 'MARK_ALL_FAILED',
              message: 'Batch update timed out',
              data: null,
            },
            { status: MANAGER_HTTP_STATUS.SERVER_ERROR },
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

    expect(capturedKeys[0]).toBeTruthy();
    expect(capturedKeys[1]).toBe(capturedKeys[0]);
  });

});
