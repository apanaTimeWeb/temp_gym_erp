import { buildSuperadminJobsScopeKey } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/utils/SuperadminSystemOpsJobsFeedback';

import type { SuperadminJobsScope } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_jobs/utils/SuperadminSystemOpsJobsFeedback';

/**
 * @description Canonical TanStack Query key registry for the Superadmin Jobs feature.
 * @invariant Query identity preserves the active list resource identity and supports session-scoped cache isolation.
 */
export const SUPERADMIN_JOBS_QUERY_KEYS = {
  all: ['superadmin_system_ops_jobs', 'jobs'] as const,
  list: (queryParams: Readonly<Record<string, string>>) => ['superadmin_system_ops_jobs', 'jobs', queryParams] as const,
  scopedAll: (scope?: SuperadminJobsScope | null) => ['superadmin_system_ops_jobs', 'jobs', buildSuperadminJobsScopeKey(scope)] as const,
  scopedList: (scope: SuperadminJobsScope | null | undefined, queryParams: Readonly<Record<string, string>>) =>
    ['superadmin_system_ops_jobs', 'jobs', buildSuperadminJobsScopeKey(scope), queryParams] as const,
} as const;
