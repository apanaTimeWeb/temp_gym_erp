import { StatusCodes } from 'http-status-codes';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { NextIntlClientProvider } from 'next-intl';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { useState, type ReactNode } from 'react';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { env } from '@/config/env';

import TrainerAccountNotificationsLocalProviders from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsLocalProviders';
import TrainerNotificationsMain from '@/app/frontend_trainer/trainer_account/account_notifications/components/TrainerAccountNotificationsNotificationsMain';
import { TRAINER_ACCOUNT_NOTIFICATIONS_API } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import enMessages from '@/app/frontend_trainer/trainer_account/account_notifications/locales/trainer_account_notifications_en.json';
import hiMessages from '@/app/frontend_trainer/trainer_account/account_notifications/locales/trainer_account_notifications_hi.json';
import {
  resetTrainerNotificationsMockState,
  TrainerNotificationsMockHandlers,
} from '@/app/frontend_trainer/trainer_account/account_notifications/mocks/handlers/TrainerAccountNotificationsNotificationsMockHandlers';

const sessionHandler = http.get('*/frontend_auth/auth/token', () =>
  HttpResponse.json({
    success: true,
    message: 'Session active',
    requestId: '550e8400-e29b-41d4-a716-446655440099',
    data: {
      authenticated: true,
      user: {
        id: '22222222-2222-4222-8222-222222222222',
        name: 'Trainer Demo',
        email: 'trainer@example.com',
        role: 'TRAINER',
        tenantId: '11111111-1111-4111-8111-111111111111',
      },
    },
  }),
);

const server = setupServer(sessionHandler, ...TrainerNotificationsMockHandlers);

function TestApp({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { retry: false, refetchOnWindowFocus: false },
          mutations: { retry: false },
        },
      }),
  );

  return (
    <QueryClientProvider client={client}>
      <NextIntlClientProvider locale="en" messages={enMessages}>
        <TrainerAccountNotificationsLocalProviders>{children}</TrainerAccountNotificationsLocalProviders>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetTrainerNotificationsMockState();
});
afterAll(() => server.close());

beforeEach(() => {
  resetTrainerNotificationsMockState();
});

describe('account_notifications live MSW behavioral contract', () => {
  it('loads notifications from MSW and recovers cleanly from HTTP 500 via Retry', async () => {
    let shouldFail = true;
    server.use(
      http.get(`*${TRAINER_ACCOUNT_NOTIFICATIONS_API.LIST}`, () => {
        if (shouldFail) {
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              error: 'INTERNAL_SERVER_ERROR',
              errorCode: 'NOTIFICATIONS_FETCH_FAILED',
              statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
              message: 'Notifications unavailable',
              data: null,
            },
            { status: StatusCodes.INTERNAL_SERVER_ERROR },
          );
        }
        return undefined;
      }),
    );

    render(<TrainerNotificationsMain />, { wrapper: TestApp });

    const retryBtn = await screen.findByTestId('trainer_notifications-retry-button');
    expect(screen.getByTestId('trainer_notifications-notifications-content_error')).toBeInTheDocument();

    shouldFail = false;
    fireEvent.click(retryBtn);

    await waitFor(() => {
      expect(screen.getAllByText('You have a PT session at 2:00 PM.').length).toBeGreaterThan(0);
    });
  });

  it('supports search filtering, empty filter recovery, and category toggles', async () => {
    render(<TrainerNotificationsMain />, { wrapper: TestApp });
    await waitFor(() => {
      expect(screen.getAllByText('You have a PT session at 2:00 PM.').length).toBeGreaterThan(0);
    });

    const searchInput = screen.getByTestId('trainer_notifications-search-input');
    fireEvent.change(searchInput, { target: { value: 'nonexistent-query-xyz' } });

    const clearBtn = await screen.findByTestId('trainer_notifications-empty-clear-filters');
    fireEvent.click(clearBtn);

    await waitFor(() => {
      expect(screen.getAllByText('You have a PT session at 2:00 PM.').length).toBeGreaterThan(0);
    });

    fireEvent.click(screen.getByTestId('trainer_notifications-category-card-member'));
    await waitFor(() => {
      expect(screen.queryByText('You have a PT session at 2:00 PM.')).not.toBeInTheDocument();
    });
  });

  it('forwards server-side filter/type/search params and returns totalPages: 0 on empty matches', async () => {
    const requestedUrls: string[] = [];
    let lastMeta: { total: number; totalPages: number; hasNextPage: boolean; hasPrevPage: boolean } | undefined;

    server.use(
      http.get(`*${TRAINER_ACCOUNT_NOTIFICATIONS_API.LIST}`, async ({ request }) => {
        requestedUrls.push(request.url);
        const url = new URL(request.url);
        if (url.searchParams.get('search') === 'definitely-no-match') {
          lastMeta = { total: 0, totalPages: 0, hasNextPage: false, hasPrevPage: false };
          return HttpResponse.json({
            success: true,
            message: 'Notifications loaded.',
            data: { notifications: [], total: 0 },
            meta: { page: 1, limit: 20, ...lastMeta },
            requestId: crypto.randomUUID(),
          });
        }
        return undefined;
      }),
    );

    render(<TrainerNotificationsMain />, { wrapper: TestApp });
    await waitFor(() => {
      expect(screen.getAllByText('You have a PT session at 2:00 PM.').length).toBeGreaterThan(0);
    });

    fireEvent.change(screen.getByTestId('trainer_notifications-search-input'), {
      target: { value: 'definitely-no-match' },
    });

    expect(await screen.findByTestId('trainer_notifications-filtered-empty-state')).toBeInTheDocument();
    expect(screen.getByTestId('trainer_notifications-empty-clear-filters')).toBeInTheDocument();
    expect(requestedUrls.some((url) => url.includes('/api/v1/trainer/notifications') && url.includes('search=definitely-no-match'))).toBe(true);
    expect(lastMeta?.totalPages).toBe(0);
  });

  it('sends Idempotency-Key when marking individual and all notifications as read', async () => {
    const readKeys: string[] = [];
    const readAllKeys: string[] = [];
    let failFirstReadAll = true;

    server.use(
      http.patch(`*${TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_READ(':id').replace('%3Aid', ':id')}`, ({ request }) => {
        readKeys.push(request.headers.get('Idempotency-Key') ?? '');
        return undefined;
      }),
      http.patch(`*${TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_ALL_READ}`, ({ request }) => {
        readAllKeys.push(request.headers.get('Idempotency-Key') ?? '');
        if (failFirstReadAll) {
          failFirstReadAll = false;
          return HttpResponse.json(
            {
              success: false,
              requestId: crypto.randomUUID(),
              error: 'SERVICE_UNAVAILABLE',
              errorCode: 'MARK_ALL_FAILED',
              statusCode: StatusCodes.SERVICE_UNAVAILABLE,
              message: 'Temporary error marking read',
              data: null,
            },
            { status: StatusCodes.SERVICE_UNAVAILABLE },
          );
        }
        return undefined;
      }),
    );

    render(<TrainerNotificationsMain />, { wrapper: TestApp });
    await screen.findByTestId('trainer_notifications-notifications_list-mark_notification_as_read_n1');

    fireEvent.click(screen.getByTestId('trainer_notifications-notifications_list-mark_notification_as_read_n1'));
    await waitFor(() => {
      expect(readKeys).toHaveLength(1);
      expect(readKeys[0]).toBeTruthy();
      expect(
        screen.queryByTestId('trainer_notifications-notifications_list-mark_notification_as_read_n1'),
      ).not.toBeInTheDocument();
    });

    const markAllBtn = screen.getByTestId('trainer_notifications-notifications-content_mark_all_as_read');
    fireEvent.click(markAllBtn);
    await waitFor(() => {
      expect(readAllKeys).toHaveLength(1);
    });

    fireEvent.click(markAllBtn);
    await waitFor(() => {
      expect(readAllKeys).toHaveLength(2);
    });
    expect(readAllKeys[0]).toBe(readAllKeys[1]);
  });

  it('renders Hindi locale labels and notifications cleanly with EN/HI parity', async () => {
    function HindiTestApp({ children }: { children: ReactNode }) {
      const [client] = useState(
        () =>
          new QueryClient({
            defaultOptions: {
              queries: { retry: false, refetchOnWindowFocus: false },
              mutations: { retry: false },
            },
          }),
      );
      return (
        <QueryClientProvider client={client}>
          <NextIntlClientProvider locale="hi" messages={hiMessages}>
            <TrainerAccountNotificationsLocalProviders>{children}</TrainerAccountNotificationsLocalProviders>
          </NextIntlClientProvider>
        </QueryClientProvider>
      );
    }

    render(<TrainerNotificationsMain />, { wrapper: HindiTestApp });
    expect(await screen.findByText('हाल की गतिविधि')).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getAllByText('You have a PT session at 2:00 PM.').length).toBeGreaterThan(0);
    });
    expect(screen.getByRole('button', { name: 'सभी को पढ़ा हुआ चिह्नित करें' })).toBeInTheDocument();
  });

  it('replays matching Idempotency-Key with X-Cache: IDEMPOTENCY_HIT and rejects payload mismatch with 409', async () => {
    const idemKey = '550e8400-e29b-41d4-a716-446655440123';
    const base = env.NEXT_PUBLIC_API_URL.replace(/\/$/, '') || 'http://localhost';
    const targetUrl = `${base}${TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_ALL_READ}`;

    const first = await fetch(targetUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify({ scope: 'all' }),
    });
    expect(first.status).toBe(StatusCodes.OK);
    expect(first.headers.get('X-Cache')).toBeNull();

    const replay = await fetch(targetUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify({ scope: 'all' }),
    });
    expect(replay.status).toBe(StatusCodes.OK);
    expect(replay.headers.get('X-Cache')).toBe('IDEMPOTENCY_HIT');

    const mismatch = await fetch(targetUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idemKey },
      body: JSON.stringify({ scope: 'different-payload' }),
    });
    expect(mismatch.status).toBe(StatusCodes.CONFLICT);
    const mismatchBody = (await mismatch.json()) as { errorCode?: string; statusCode?: number };
    expect(mismatchBody.errorCode).toBe('IDEMPOTENCY.KEY.PAYLOAD_MISMATCH');
    expect(mismatchBody.statusCode).toBe(StatusCodes.CONFLICT);
  });
});
