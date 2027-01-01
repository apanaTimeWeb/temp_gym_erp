// RESPONSIBILITY: Pure mapper projecting TENANT_DB notification rows into canonical FE-compatible DTOs.
// FLOW: QueryService/Orchestrator -> mapNotificationRow().

import type {
  NotificationItemDto,
  RawNotificationRow,
} from '@/backend-admin/admin-modules/admin-communication/communication-notifications-center/notifications-center-types/admin-communication-notifications-center.types';

function toIso(val: Date | string): string {
  return val instanceof Date ? val.toISOString() : new Date(val).toISOString();
}

export function mapNotificationRow(row: RawNotificationRow): NotificationItemDto {
  const readAt = row.read_at ? toIso(row.read_at) : null;
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    severity: row.severity,
    read: readAt !== null,
    createdAt: toIso(row.created_at),
    readAt,
    ...(row.branch_id ? { branchId: row.branch_id } : {}),
    ...(row.branch_name ? { branchName: row.branch_name } : {}),
  };
}
