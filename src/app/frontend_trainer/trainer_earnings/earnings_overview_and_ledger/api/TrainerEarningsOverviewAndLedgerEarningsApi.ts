// RESPONSIBILITY: Owns the Trainer Earnings HTTP contract and validates every response before UI consumption.
import { StatusCodes } from 'http-status-codes';
import { z } from 'zod';
import { apiFetch } from '@/lib/api';
import { TrainerEarningsDataSchema } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/schemas/TrainerEarningsOverviewAndLedgerEarningsDomainSchemas';
import { TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/config/trainer_earnings_overview_and_ledger.url_config';
import { TrainerInfrastructureApiResponseSchema } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/schemas/TrainerEarningsOverviewAndLedgerTrainerInfrastructureApiResponseSchema';
import type { TrainerEarningsEarningsSortDirection, TrainerEarningsEarningsSortField } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsSortTypes';
import type { TrainerEarningsAdvanceRequestPayload, TrainerEarningsData } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsTypes';

export class TrainerEarningsApiError extends Error {
  public readonly statusCode: number;
  public readonly errorCode: string;

  constructor(message: string, statusCode: number, errorCode: string) {
    super(message);
    this.name = 'TrainerEarningsApiError';
    this.statusCode = statusCode;
    this.errorCode = errorCode;
  }
}

function throwApiFailure(response: unknown, fallbackCode: string): never {
  const failure = response as {
    message?: string;
    statusCode?: number;
    errorCode?: string;
  };
  throw new TrainerEarningsApiError(
    failure.message ?? '',
    failure.statusCode ?? StatusCodes.INTERNAL_SERVER_ERROR,
    failure.errorCode ?? fallbackCode,
  );
}

export const TrainerEarningsApi = {
  fetchEarningsData: async (
    startDate?: string,
    endDate?: string,
    search?: string,
    page = 1,
    limit = 10,
    sortBy: TrainerEarningsEarningsSortField = 'date',
    sortDirection: TrainerEarningsEarningsSortDirection = 'desc',
    range?: string,
    status?: string,
    type?: string,
  ): Promise<TrainerEarningsData> => {
    const params = new URLSearchParams();
    if (range) params.set('range', range);
    if (startDate) params.set('startDate', startDate);
    if (endDate) params.set('endDate', endDate);
    if (search) params.set('search', search);
    if (status && status !== 'ALL') params.set('status', status);
    if (type && type !== 'ALL') params.set('type', type);
    params.set('page', String(page));
    params.set('limit', String(limit));
    params.set('sortBy', sortBy);
    params.set('sortDirection', sortDirection);
    const queryString = params.toString();
    const raw = await apiFetch<unknown>(`${TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API.DATA}?${queryString}`);
    const response = TrainerInfrastructureApiResponseSchema(TrainerEarningsDataSchema).parse(raw);
    if (!response.success) throwApiFailure(response, 'EARNINGS_FETCH_FAILED');
    return response.data;
  },

  requestAdvance: async (
    body: TrainerEarningsAdvanceRequestPayload,
    idempotencyKey: string,
  ): Promise<{ message: string }> => {
    const raw = await apiFetch<unknown>(TRAINER_EARNINGS_OVERVIEW_AND_LEDGER_API.ADVANCE_REQUEST, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: { 'Idempotency-Key': idempotencyKey },
    });
    const response = TrainerInfrastructureApiResponseSchema(z.unknown().nullable()).parse(raw);
    if (!response.success) throwApiFailure(response, 'EARNINGS_ADVANCE_REQUEST_FAILED');
    return { message: response.message };
  },
};
