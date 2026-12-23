// RESPONSIBILITY: Maps raw DB rows through NotificationDomainModel into frozen FE wire DTOs (Rules 80, 89, 111).
// FLOW: RawPlatformNotificationRow -> toNotificationDomainModel() -> mapNotificationDomainToWire().

import {
  isNotificationRead,
  resolveNotificationType,
  toNullableUtcDate,
  toUtcDate,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-domain/superadmin-notifications.domain';

import type {
  NotificationDomainModel,
  NotificationWireItem,
  RawPlatformNotificationRow,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';

/**
 * Converts a raw PostgreSQL notification row into a pure domain model (Rule 89).
 * @param row - Raw row returned from platform_notifications.
 * @returns Normalized NotificationDomainModel.
 */
export function toNotificationDomainModel(
  row: RawPlatformNotificationRow,
): NotificationDomainModel {
  const readAt = toNullableUtcDate(row.read_at);
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    type: resolveNotificationType(row.type),
    readAt,
    isRead: isNotificationRead(readAt),
    createdAt: toUtcDate(row.created_at),
  };
}

/**
 * Projects a NotificationDomainModel to the exact FE wire shape (zero user_id PII exposure).
 * @param model - Normalized notification domain model.
 * @returns Wire DTO conforming to SuperadminCommunicationNotificationSchema.
 */
export function mapNotificationDomainToWire(model: NotificationDomainModel): NotificationWireItem {
  return {
    id: model.id,
    title: model.title,
    body: model.body,
    type: model.type,
    read: model.isRead,
    createdAt: model.createdAt.toISOString(),
  };
}

/**
 * Convenience mapper converting a raw DB row directly to wire format via the domain model.
 * @param row - Raw row from platform_notifications.
 * @returns Wire DTO matching SuperadminNotification.
 */
export function mapNotificationRowToWire(row: RawPlatformNotificationRow): NotificationWireItem {
  return mapNotificationDomainToWire(toNotificationDomainModel(row));
}
