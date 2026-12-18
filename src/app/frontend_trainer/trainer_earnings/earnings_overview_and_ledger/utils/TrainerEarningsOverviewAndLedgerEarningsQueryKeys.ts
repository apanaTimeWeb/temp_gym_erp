// RESPONSIBILITY: Canonical TanStack Query key registry for Trainer Earnings server state.
import type { TrainerEarningsQueryParams } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsQueryTypes';

export interface TrainerEarningsQueryScope {
  tenantId?: string;
  userId?: string;
}

export const TRAINER_EARNINGS_QUERY_KEYS = {
  all: ['trainer_earnings'] as const,
  dataAll: () => [...TRAINER_EARNINGS_QUERY_KEYS.all, 'data'] as const,
  data: (params: TrainerEarningsQueryParams, scope?: TrainerEarningsQueryScope) => {
    const hasScope = Boolean(scope?.tenantId || scope?.userId);
    return hasScope
      ? ([...TRAINER_EARNINGS_QUERY_KEYS.dataAll(), params, { tenantId: scope?.tenantId ?? null, userId: scope?.userId ?? null }] as const)
      : ([...TRAINER_EARNINGS_QUERY_KEYS.dataAll(), params] as const);
  },
} as const;
