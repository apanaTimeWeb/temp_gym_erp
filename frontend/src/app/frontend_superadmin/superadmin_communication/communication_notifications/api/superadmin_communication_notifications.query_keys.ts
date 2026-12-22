/** Independent actor/tenant-scoped query identity for the notifications aggregate. */
export interface SuperadminCommunicationNotificationsScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminCommunicationNotificationsScopeKey(
  scope?: SuperadminCommunicationNotificationsScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_COMMUNICATION_NOTIFICATIONS_QUERY_KEYS = {
  notifications: ['superadmin_communication_notifications', 'notifications'] as const,
  scoped: (scope?: SuperadminCommunicationNotificationsScope | string | null) =>
    [
      'superadmin_communication_notifications',
      buildSuperadminCommunicationNotificationsScopeKey(scope),
      'notifications',
    ] as const,
} as const;
