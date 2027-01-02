/**
 * @description Canonical actor/tenant-scoped TanStack Query key registry for the Superadmin Messaging feature.
 * @invariant Server-state identities remain isolated for messages, tenants, WhatsApp, and insights.
 */
export interface SuperadminCommunicationMessagingScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminCommunicationMessagingScopeKey(
  scope?: SuperadminCommunicationMessagingScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_COMMUNICATION_MESSAGING_QUERY_KEYS = {
  messages: ['superadmin_communication_messaging', 'messaging', 'messages'] as const,
  scopedMessages: (scope?: SuperadminCommunicationMessagingScope | string | null) =>
    [
      'superadmin_communication_messaging',
      'messaging',
      buildSuperadminCommunicationMessagingScopeKey(scope),
      'messages',
    ] as const,
  messagesList: (queryParams: Readonly<Record<string, string>>) =>
    ['superadmin_communication_messaging', 'messaging', 'messages', queryParams] as const,
  scopedMessagesList: (
    scope: SuperadminCommunicationMessagingScope | string | null | undefined,
    queryParams: Readonly<Record<string, string>>,
  ) =>
    [
      ...SUPERADMIN_COMMUNICATION_MESSAGING_QUERY_KEYS.scopedMessages(scope),
      queryParams,
    ] as const,
  tenants: ['superadmin_communication_messaging', 'messaging', 'tenants'] as const,
  scopedTenants: (scope?: SuperadminCommunicationMessagingScope | string | null) =>
    [
      'superadmin_communication_messaging',
      'messaging',
      buildSuperadminCommunicationMessagingScopeKey(scope),
      'tenants',
    ] as const,
  scopedPublicBookings: (scope?: SuperadminCommunicationMessagingScope | string | null) =>
    [
      'superadmin_communication_messaging',
      'messaging',
      buildSuperadminCommunicationMessagingScopeKey(scope),
      'public-bookings',
    ] as const,
  scopedPublicContacts: (scope?: SuperadminCommunicationMessagingScope | string | null) =>
    [
      'superadmin_communication_messaging',
      'messaging',
      buildSuperadminCommunicationMessagingScopeKey(scope),
      'public-contacts',
    ] as const,
  whatsappBulkCenter: ['superadmin_communication_messaging', 'messaging', 'whatsapp-bulk-center'] as const,
  templateInsights: ['superadmin_communication_messaging', 'messaging_template_insights'] as const,
} as const;
