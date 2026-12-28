// RESPONSIBILITY: Declares internal SQL rows, filter inputs, wire DTO shapes, and command envelopes (Rules 4, 28, 70, 82).
// FLOW: Repositories -> raw rows -> Mapper/Domain -> Wire responses.

import type {
  TRAINER_NOTIFICATION_READ_FILTERS,
  TRAINER_NOTIFICATION_TYPE_FILTERS,
  TRAINER_NOTIFICATION_TYPES,
} from '@/backend-trainer/trainer-modules/trainer-account/account-notifications/notifications-constants/trainer-account-notifications.constants';
import type { PaginationMeta } from '@/core/types/pagination.types';
import type { HttpStatus } from '@nestjs/common';

export type TrainerNotificationType = (typeof TRAINER_NOTIFICATION_TYPES)[number];
export type TrainerNotificationTypeFilter = (typeof TRAINER_NOTIFICATION_TYPE_FILTERS)[number];
export type TrainerNotificationReadFilter = (typeof TRAINER_NOTIFICATION_READ_FILTERS)[number];

/** Raw SQL row selected strictly from TENANT_DB.notifications. */
export interface RawTrainerNotificationRow {
  id: string;
  title: string;
  body: string;
  severity: string;
  created_at: Date | string;
  read_at: Date | string | null;
}

/** Scoped repository filter parameters derived strictly from JWT context and validated DTO. */
export interface TrainerNotificationsFilterParams {
  gymId: string;
  branchId: string | null;
  recipientUserId: string;
  page: number;
  limit: number;
  filter: TrainerNotificationReadFilter;
  type: TrainerNotificationTypeFilter;
  search: string;
}

/** Wire notification item matching FE TrainerNotificationsTrainerNotificationItemSchema 1:1. */
export interface TrainerNotificationItemWireData {
  id: string;
  text: string;
  time: string;
  unread: boolean;
  type: TrainerNotificationType;
  metadata: Record<string, unknown>;
}

/** List payload returned inside ApiSuccess.data matching FE TrainerNotificationsResponseSchema. */
export interface TrainerNotificationsListWireData {
  notifications: TrainerNotificationItemWireData[];
  total: number;
}

/** Paginated result consumed by ResponseInterceptor (sets top-level ApiSuccess.meta). */
export interface TrainerNotificationsPaginatedResult {
  data: TrainerNotificationsListWireData;
  meta: PaginationMeta;
  message: string;
}

/** Canonical JSON command envelope preserving exact FE Zod compatibility (Rule 28). */
export interface TrainerNotificationsCommandEnvelope<TData> {
  success: true;
  message: string;
  data: TData;
  requestId: string;
}

/** Result returned by Orchestrator carrying HTTP status and replay flag (Rule 103). */
export interface TrainerNotificationsCommandResult<TData> {
  replayed: boolean;
  statusCode: HttpStatus;
  body: TrainerNotificationsCommandEnvelope<TData>;
}

/** Scoped transactional outbox + redacted audit record descriptor (Rules 8A.1, 30). */
export interface TrainerNotificationAuditEventInput {
  eventName: string;
  gymId: string;
  branchId: string | null;
  actorId: string;
  aggregateId: string;
  correlationId: string;
  eventPayload: Record<string, unknown>;
  oldValue: Record<string, unknown> | null;
  newValue: Record<string, unknown>;
}
