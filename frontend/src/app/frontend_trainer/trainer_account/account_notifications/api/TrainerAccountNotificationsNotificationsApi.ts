// RESPONSIBILITY: API functions for the Trainer Notifications module with canonical response validation.
// DATA FLOW: HTTP response -> Zod schema -> notification Query -> UI.
import { apiFetch } from '@/lib/api';

import {
  TrainerNotificationsResponseSchema,
  TrainerNotificationsTrainerNotificationMutationResponseSchema,
} from '@/app/frontend_trainer/trainer_account/account_notifications/schemas/TrainerAccountNotificationsNotificationsApiSchema';
import { TRAINER_ACCOUNT_NOTIFICATIONS_API } from '@/app/frontend_trainer/trainer_account/account_notifications/config/trainer_account_notifications.url_config';
import { TrainerNotificationsDomainError } from '@/app/frontend_trainer/trainer_account/account_notifications/utils/TrainerAccountNotificationsTrainerInfrastructureUserSafeError';
import type {
  TrainerNotificationsApiResponse,
  TrainerNotificationsListQueryFilters,
} from '@/app/frontend_trainer/trainer_account/account_notifications/types/TrainerAccountNotificationsNotificationsTypes';

/**
 * @description Fetches paginated trainer notifications through the canonical @/lib/api envelope.
 * @dependencies HTTP response -> Zod schema -> notification Query -> UI.
 * @edge-case Rejects non-success envelopes with a typed domain error rather than falling back to mock data.
 */
export async function fetchTrainerNotifications(
  page = 1,
  limit = 20,
  filters?: TrainerNotificationsListQueryFilters,
): Promise<TrainerNotificationsApiResponse> {
  const raw = await apiFetch<unknown>(
    TRAINER_ACCOUNT_NOTIFICATIONS_API.LIST_PAGINATED(page, limit, filters),
  );
  const response = TrainerNotificationsResponseSchema.parse(raw);
  if (!response.success) {
    throw new TrainerNotificationsDomainError(response.message, response.errorCode, response.statusCode);
  }
  return {
    notifications: response.data.notifications,
    total: response.data.total,
    meta: response.meta,
  };
}

/**
 * @description Marks a single notification as read with deterministic Idempotency-Key forwarding.
 * @dependencies Uses TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_READ and Zod envelope validation.
 * @edge-case Surfaces authoritative backend error messages via TrainerNotificationsDomainError when !response.success.
 */
export async function markTrainerNotificationsTrainerNotificationRead(
  id: string,
  idempotencyKey: string,
): Promise<{ message: string }> {
  const raw = await apiFetch<unknown>(TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_READ(id), {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerNotificationsTrainerNotificationMutationResponseSchema.parse(raw);
  if (!response.success) {
    throw new TrainerNotificationsDomainError(response.message, response.errorCode, response.statusCode);
  }
  return { message: response.message };
}

/**
 * @description Marks all trainer notifications as read with deterministic Idempotency-Key forwarding.
 * @dependencies Uses TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_ALL_READ and Zod envelope validation.
 * @edge-case Surfaces authoritative backend error messages via TrainerNotificationsDomainError when !response.success.
 */
export async function markTrainerNotificationsAllTrainerNotificationsRead(
  idempotencyKey: string,
): Promise<{ message: string }> {
  const raw = await apiFetch<unknown>(TRAINER_ACCOUNT_NOTIFICATIONS_API.MARK_ALL_READ, {
    method: 'PATCH',
    headers: { 'Idempotency-Key': idempotencyKey },
  });
  const response = TrainerNotificationsTrainerNotificationMutationResponseSchema.parse(raw);
  if (!response.success) {
    throw new TrainerNotificationsDomainError(response.message, response.errorCode, response.statusCode);
  }
  return { message: response.message };
}
