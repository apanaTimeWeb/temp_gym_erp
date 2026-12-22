// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Earnings server state.
import type { TrainerEarningsQueryParams } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsQueryTypes';
import {
  DEFAULT_TRAINER_EARNINGS_QUERY_SCOPE,
  type TrainerEarningsQueryTenantScope,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerQueryScope';

export type TrainerEarningsQueryScope = Partial<TrainerEarningsQueryTenantScope>;

export const TRAINER_EARNINGS_QUERY_KEYS = {
  all: ['trainer_earnings'] as const,
  dataAll: () => [...TRAINER_EARNINGS_QUERY_KEYS.all, 'data'] as const,
  data: (params: TrainerEarningsQueryParams, scope?: TrainerEarningsQueryScope) =>
    [
      ...TRAINER_EARNINGS_QUERY_KEYS.dataAll(),
      params,
      {
        tenantId: scope?.tenantId?.trim() || DEFAULT_TRAINER_EARNINGS_QUERY_SCOPE.tenantId,
        branchId: scope?.branchId?.trim() || DEFAULT_TRAINER_EARNINGS_QUERY_SCOPE.branchId,
        userId: scope?.userId?.trim() || DEFAULT_TRAINER_EARNINGS_QUERY_SCOPE.userId,
      },
    ] as const,
} as const;
