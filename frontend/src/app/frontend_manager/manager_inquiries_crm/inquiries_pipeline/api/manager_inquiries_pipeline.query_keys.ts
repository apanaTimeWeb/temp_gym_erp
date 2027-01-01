// RESPONSIBILITY: Owns the canonical tenant-, branch-, and user-scoped TanStack Query key registry for the Manager inquiries module.

export interface InquiriesQueryTenantScope {
  tenantId?: string | null;
  branchId?: string | null;
  userId?: string | null;
}

export const MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS = {
  all: ['manager_inquiries'] as const,
  scopedAll: (scope: InquiriesQueryTenantScope = {}) =>
    [
      'manager_inquiries',
      'scoped',
      scope.tenantId ?? null,
      scope.branchId ?? 'all',
      scope.userId ?? 'anon',
    ] as const,
  detail: (id: string, scope: InquiriesQueryTenantScope = {}) =>
    [...MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS.scopedAll(scope), 'detail', id] as const,
  list: <T extends object>(params: T, scope: InquiriesQueryTenantScope = {}) =>
    [...MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS.scopedAll(scope), 'list', params] as const,
  stats: <T extends object>(params?: T, scope: InquiriesQueryTenantScope = {}) =>
    [...MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS.scopedAll(scope), 'stats', params ?? {}] as const,
  plans: (scope: InquiriesQueryTenantScope = {}) =>
    [...MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS.scopedAll(scope), 'plans'] as const,
  plansSnapshot: (scope: InquiriesQueryTenantScope = {}) =>
    [...MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS.scopedAll(scope), 'plans-snapshot'] as const,
} as const;

/** Canonical PascalCase alias consumed by module query/mutation hooks. */
export const ManagerInquiriesPipelineQueryKeys = MANAGER_INQUIRIES_PIPELINE_QUERY_KEYS;
