/**
 * @description Canonical actor/tenant-scoped TanStack Query key registry for Superadmin Tickets.
 * @invariant Query identity preserves scope plus list and detail resource identities.
 */
export interface SuperadminSupportTicketsScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminSupportTicketsScopeKey(
  scope?: SuperadminSupportTicketsScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_SUPPORT_TICKETS_QUERY_KEYS = {
  all: ['superadmin_support_tickets', 'tickets'] as const,
  scopedAll: (scope?: SuperadminSupportTicketsScope | string | null) =>
    ['superadmin_support_tickets', 'tickets', buildSuperadminSupportTicketsScopeKey(scope)] as const,
  list: (queryParams: Readonly<Record<string, string>>) =>
    ['superadmin_support_tickets', 'tickets', queryParams] as const,
  scopedList: (
    scope: SuperadminSupportTicketsScope | string | null | undefined,
    queryParams: Readonly<Record<string, string>>,
  ) =>
    [
      'superadmin_support_tickets',
      'tickets',
      buildSuperadminSupportTicketsScopeKey(scope),
      'list',
      queryParams,
    ] as const,
  detail: (ticketId: string) => ['superadmin_support_tickets', 'tickets', 'detail', ticketId] as const,
  scopedDetail: (
    scope: SuperadminSupportTicketsScope | string | null | undefined,
    ticketId: string,
  ) =>
    [
      'superadmin_support_tickets',
      'tickets',
      buildSuperadminSupportTicketsScopeKey(scope),
      'detail',
      ticketId,
    ] as const,
} as const;
