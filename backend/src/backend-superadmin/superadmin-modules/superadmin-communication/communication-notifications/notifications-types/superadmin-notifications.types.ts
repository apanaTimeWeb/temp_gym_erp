// RESPONSIBILITY: Declares raw SQL row, pure domain model, audit metadata, and wire types for communication-notifications (Rule 89).
// FLOW: SQL rows -> NotificationDomainModel -> NotificationWireItem (exact FE Zod contract).

import type { NOTIFICATION_TYPE_VALUES } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-constants/superadmin-notifications.constants';

/** Literal notification severity union matching FE SuperadminNotification.type. */
export type NotificationType = (typeof NOTIFICATION_TYPE_VALUES)[number];

/** Raw PostgreSQL row projection for MASTER_DB.platform_notifications (never leaks user_id to wire). */
export interface RawPlatformNotificationRow {
  id: string;
  title: string;
  body: string;
  type: string;
  read_at: Date | string | null;
  created_at: Date | string;
}

/** Pure domain representation separating database storage columns from API wire DTOs (Rule 89). */
export interface NotificationDomainModel {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  readAt: Date | null;
  isRead: boolean;
  createdAt: Date;
}

/** Frozen wire item matching FE SuperadminCommunicationNotificationSchema 1:1. */
export interface NotificationWireItem {
  id: string;
  title: string;
  body: string;
  type: NotificationType;
  read: boolean;
  createdAt: string;
}

/** Audit and correlation metadata propagated from request context into transactional writes. */
export interface NotificationAuditMeta {
  actorId: string;
  correlationId: string;
  ipAddress: string | null;
}

/** Result returned by markAllRead transactional write. */
export interface MarkAllNotificationsReadResult {
  updatedCount: number;
  rows: RawPlatformNotificationRow[];
}
