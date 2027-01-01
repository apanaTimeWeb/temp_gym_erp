// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Dashboard server state.
import type { TrainerDashboardDateRange } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/types/TrainerDashboardOverviewDateRangeTypes';
import type { TrainerDashboardQueryParams } from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/types/TrainerDashboardOverviewQueryParamsTypes';
import {
  DEFAULT_TRAINER_DASHBOARD_QUERY_SCOPE,
  type TrainerDashboardQueryTenantScope,
} from '@/app/frontend_trainer/trainer_dashboard/dashboard_overview/utils/TrainerDashboardOverviewQueryScope';

export type TrainerDashboardQueryScope = Partial<TrainerDashboardQueryTenantScope>;

export type { TrainerDashboardQueryParams };

export const TRAINER_DASHBOARD_QUERY_KEYS = {
  all: ['trainer_dashboard'] as const,
  statsAll: () => [...TRAINER_DASHBOARD_QUERY_KEYS.all, 'stats'] as const,
  stats: (
    range?: TrainerDashboardDateRange,
    startDate?: string,
    endDate?: string,
    scope?: TrainerDashboardQueryScope,
  ) =>
    [
      ...TRAINER_DASHBOARD_QUERY_KEYS.statsAll(),
      { range, startDate, endDate },
      {
        tenantId: scope?.tenantId?.trim() || DEFAULT_TRAINER_DASHBOARD_QUERY_SCOPE.tenantId,
        branchId: scope?.branchId?.trim() || DEFAULT_TRAINER_DASHBOARD_QUERY_SCOPE.branchId,
        userId: scope?.userId?.trim() || DEFAULT_TRAINER_DASHBOARD_QUERY_SCOPE.userId,
      },
    ] as const,
} as const;
