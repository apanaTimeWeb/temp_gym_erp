import { StatusCodes } from 'http-status-codes';
import { delay, http, HttpResponse } from 'msw';

import { env } from '@/config/env';

import { TRAINER_ACCOUNT_NOTIFICATIONS_API } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import { TRAINER_NOTIFICATIONS_MOCK_TRAINER_NOTIFICATIONS } from '@/app/frontend_trainer/trainer_account/account_notifications/mocks/fixtures/TrainerAccountNotificationsNotificationsMockData';
import {
  replayTrainerMockMutation,
  resetTrainerMockMutationReplays,
} from '@/app/frontend_trainer/trainer_account/account_notifications/mocks/utils/TrainerAccountNotificationsIdempotentMockResponse';
import { TRAINER_NOTIFICATIONS_HTTP_STATUS_CODES } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsNotificationsHttpStatusCodes';

const trainerMockJson = (body: unknown, init?: Parameters<typeof HttpResponse.json>[1]) => {
  if (!body || typeof body !== 'object' || !('success' in body)) {
    return HttpResponse.json(body as Parameters<typeof HttpResponse.json>[0], init);
  }
  const response = body as Record<string, unknown>;
  const success = response.success === true;
  const statusCode = init?.status ?? StatusCodes.BAD_REQUEST;
  return HttpResponse.json(
    {
      ...response,
      requestId: typeof response.requestId === 'string' ? response.requestId : crypto.randomUUID(),
      ...(!success
        ? {
            data: null,
            error: typeof response.error === 'string' ? response.error : `HTTP_${statusCode}`,
            errorCode: typeof response.errorCode === 'string' ? response.errorCode : `MOCK_HTTP_${statusCode}`,
            statusCode,
          }
        : {}),
    },
    { ...init, status: success ? init?.status : statusCode },
  );
};

const BASE = env.NEXT_PUBLIC_API_URL.replace(/\/$/, '');
let notificationsDB = TRAINER_NOTIFICATIONS_MOCK_TRAINER_NOTIFICATIONS.map((n) => ({ ...n }));

/** Restores initial notification fixtures and idempotent replay registry for deterministic tests. */
export function resetTrainerNotificationsMockState(): void {
  notificationsDB = TRAINER_NOTIFICATIONS_MOCK_TRAINER_NOTIFICATIONS.map((n) => ({ ...n }));
  resetTrainerMockMutationReplays();
}

function endpointUrl(path: string): string {
  const mswPath = path.replace('%3Aid', ':id');
  return BASE ? `${BASE}${mswPath}` : `*${mswPath}`;
}

export const TrainerNotificationsMockHandlers = [
  http.get(endpointUrl(TRAINER_ACCOUNT_NOTIFICATIONS_API.LIST), async ({ request }) => {
    await delay(10);
    const url = new URL(request.url);
    const page = Number(url.searchParams.get('page') ?? '1');
    const limit = Number(url.searchParams.get('limit') ?? '20');
    if (!Number.isSafeInteger(page) || page < 1 || !Number.isSafeInteger(limit) || limit < 1 || limit > 100) {
      return trainerMockJson(
        { success: false, message: 'Invalid pagination values.', data: null },
        { status: StatusCodes.BAD_REQUEST },
      );
    }
    const start = (page - 1) * limit;
    const filter = (url.searchParams.get('filter') ?? '').toLowerCase();
    const typeFilter = (url.searchParams.get('type') ?? '').toUpperCase();
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    let filtered = notificationsDB;
    if (filter === 'unread') filtered = filtered.filter((n) => n.unread);
    if (typeFilter && typeFilter !== 'ALL') filtered = filtered.filter((n) => (n.type ?? 'SYSTEM') === typeFilter);
    if (search) {
      filtered = filtered.filter(
        (n) => n.text.toLowerCase().includes(search) || (n.type?.toLowerCase().includes(search) ?? false),
      );
    }
    const total = filtered.length;
    const totalPages = total === 0 ? 0 : Math.ceil(total / limit);
    return trainerMockJson({
      success: true,
      message: 'Notifications loaded.',
      data: { notifications: filtered.slice(start, start + limit), total },
      meta: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: totalPages > 0 && page < totalPages,
        hasPrevPage: totalPages > 0 && page > 1,
      },
    });
  }),

  http.patch(endpointUrl(TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_READ(':id')), async ({ params, request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(10);
      const index = notificationsDB.findIndex((n) => n.id === params.id);
      if (index === -1) {
        return trainerMockJson(
          { success: false, message: 'Notification not found.', data: null },
          { status: TRAINER_NOTIFICATIONS_HTTP_STATUS_CODES.NOT_FOUND },
        );
      }
      notificationsDB[index] = { ...notificationsDB[index]!, unread: false };
      return trainerMockJson({
        success: true,
        message: 'Notification marked as read.',
        data: { ...notificationsDB[index]! },
      });
    });
  }),

  http.patch(endpointUrl(TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_ALL_READ), async ({ request }) => {
    return replayTrainerMockMutation(request, async () => {
      await delay(10);
      notificationsDB = notificationsDB.map((n) => ({ ...n, unread: false }));
      return trainerMockJson({
        success: true,
        message: 'All notifications marked as read.',
        data: null,
      });
    });
  }),
];
