/**
 * @description Central actor/tenant-scoped TanStack Query key registry for Broadcasts & Campaigns.
 * @invariant Keys remain stable across retries and isolated per actor/tenant scope.
 */
export interface SuperadminCommunicationBroadcastsScope {
  tenantId?: string | null;
  userId?: string | null;
  role?: string | null;
}

export function buildSuperadminCommunicationBroadcastsScopeKey(
  scope?: SuperadminCommunicationBroadcastsScope | string | null,
): string {
  if (typeof scope === 'string') return scope.trim() || 'anonymous';
  const tenantId = scope?.tenantId?.trim() || 'global';
  const userId = scope?.userId?.trim() || 'anonymous';
  const role = scope?.role?.trim() || 'unverified';
  return `${tenantId}:${userId}:${role}`;
}

export const SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS = {
  all: ['superadmin_communication_broadcasts'] as const,
  scopedAll: (scope?: SuperadminCommunicationBroadcastsScope | string | null) =>
    [
      'superadmin_communication_broadcasts',
      buildSuperadminCommunicationBroadcastsScopeKey(scope),
    ] as const,
  list: (params: unknown) => ['superadmin_communication_broadcasts', 'list', params] as const,
  scopedList: (
    scope: SuperadminCommunicationBroadcastsScope | string | null | undefined,
    params: unknown,
  ) =>
    [
      'superadmin_communication_broadcasts',
      buildSuperadminCommunicationBroadcastsScopeKey(scope),
      'list',
      params,
    ] as const,
  tenants: ['superadmin_communication_broadcasts', 'tenants'] as const,
  scopedTenants: (scope?: SuperadminCommunicationBroadcastsScope | string | null) =>
    [
      'superadmin_communication_broadcasts',
      buildSuperadminCommunicationBroadcastsScopeKey(scope),
      'tenants',
    ] as const,
  modalTenants: ['superadmin_communication_broadcasts', 'modal-tenants'] as const,
  scopedModalTenants: (scope?: SuperadminCommunicationBroadcastsScope | string | null) =>
    [
      'superadmin_communication_broadcasts',
      buildSuperadminCommunicationBroadcastsScopeKey(scope),
      'modal-tenants',
    ] as const,
  modalRecipientCount: ['superadmin_communication_broadcasts', 'modal-recipient-count'] as const,
  scopedModalRecipientCount: (scope?: SuperadminCommunicationBroadcastsScope | string | null) =>
    [
      'superadmin_communication_broadcasts',
      buildSuperadminCommunicationBroadcastsScopeKey(scope),
      'modal-recipient-count',
    ] as const,
  detail: (id: string) => ['superadmin_communication_broadcasts', 'detail', id] as const,
  scopedDetail: (
    scope: SuperadminCommunicationBroadcastsScope | string | null | undefined,
    id: string,
  ) =>
    [
      'superadmin_communication_broadcasts',
      buildSuperadminCommunicationBroadcastsScopeKey(scope),
      'detail',
      id,
    ] as const,
} as const;
