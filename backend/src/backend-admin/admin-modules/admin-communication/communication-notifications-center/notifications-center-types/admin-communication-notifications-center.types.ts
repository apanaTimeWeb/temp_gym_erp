// RESPONSIBILITY: Internal raw row, audit/event input, and canonical API response types for communication-notifications-center.
// FLOW: Repos -> Mappers -> Services -> Controllers.

import type { NotificationSeverity } from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-repositories/notification.entity';
import type { PaginationMeta } from '@/core/types/pagination.types';

export interface RawNotificationRow {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly severity: NotificationSeverity;
  readonly read_at: Date | string | null;
  readonly created_at: Date | string;
  readonly branch_id: string | null;
  readonly branch_name: string | null;
}

export interface NotificationItemDto {
  readonly id: string;
  readonly title: string;
  readonly body: string;
  readonly severity: NotificationSeverity;
  readonly read: boolean;
  readonly createdAt: string;
  readonly readAt: string | null;
  readonly branchId?: string;
  readonly branchName?: string;
}

export type NotificationListResult = {
  readonly success: true;
  readonly message: string;
  readonly data: NotificationItemDto[];
  readonly meta: PaginationMeta;
  readonly requestId: string;
};

export type NotificationSingleResult = {
  readonly success: true;
  readonly message: string;
  readonly data: NotificationItemDto;
  readonly requestId: string;
};

export type NotificationReadAllResult = {
  readonly success: true;
  readonly message: string;
  readonly data: null;
  readonly requestId: string;
};

export interface NotificationAuditEventInput {
  readonly gymId: string;
  readonly branchId: string | null;
  readonly actorId: string;
  readonly actorRole: string;
  readonly aggregateId: string;
  readonly correlationId: string;
  readonly eventName: string;
  readonly eventPayload: Record<string, unknown>;
  readonly oldValue: Record<string, unknown> | null;
  readonly newValue: Record<string, unknown>;
}
