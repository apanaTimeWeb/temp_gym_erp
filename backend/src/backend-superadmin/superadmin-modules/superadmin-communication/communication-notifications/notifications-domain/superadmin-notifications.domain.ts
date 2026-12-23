// RESPONSIBILITY: Pure domain helpers for severity resolution, timestamp parsing, and read state semantics (Rules 71, 89, 111).
// FLOW: Mappers & Repositories -> pure side-effect-free domain helpers.

import { NOTIFICATION_TYPE_VALUES } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-constants/superadmin-notifications.constants';

import type { NotificationType } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notifications/notifications-types/superadmin-notifications.types';

/**
 * Resolves stored DB severity enum safely against the allowlist (defaults to INFO).
 * @param raw - Raw enum value from PostgreSQL.
 * @returns Normalized NotificationType literal.
 */
export function resolveNotificationType(raw: string): NotificationType {
  const upper = raw.toUpperCase();
  return (NOTIFICATION_TYPE_VALUES as readonly string[]).includes(upper)
    ? (upper as NotificationType)
    : 'INFO';
}

/**
 * Converts a Date or ISO timestamp string into a UTC Date instance.
 * @param value - Database timestamp column value.
 * @returns Parsed Date object.
 */
export function toUtcDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

/**
 * Resolves nullable read_at column value into a nullable UTC Date.
 * @param value - Nullable database read_at column value.
 * @returns Parsed Date when read, otherwise null.
 */
export function toNullableUtcDate(value: Date | string | null): Date | null {
  if (value === null) return null;
  return toUtcDate(value);
}

/**
 * Evaluates whether a notification is read purely from its durable read_at timestamp.
 * @param readAt - Nullable read timestamp.
 * @returns True strictly when readAt is non-null.
 */
export function isNotificationRead(readAt: Date | null): boolean {
  return readAt !== null;
}
