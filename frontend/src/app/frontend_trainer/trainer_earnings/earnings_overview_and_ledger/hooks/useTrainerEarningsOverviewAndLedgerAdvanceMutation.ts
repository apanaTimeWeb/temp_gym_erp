"use client";
// DATA FLOW: Advance request intent -> stable Idempotency-Key -> TrainerEarningsApi.requestAdvance -> query invalidation.
// RESPONSIBILITY: Owns advance payout mutation state, retry-safe idempotency lifecycle, and cache reconciliation.
import { useCallback, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { TrainerEarningsApi } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/api/TrainerEarningsOverviewAndLedgerEarningsApi';
import { TRAINER_EARNINGS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsQueryKeys';
import type { TrainerEarningsAdvanceRequestPayload } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsTypes';

export function useTrainerEarningsOverviewAndLedgerAdvanceMutation() {
  const queryClient = useQueryClient();
  const idempotencyKeyRef = useRef<string | null>(null);
  const lastPayloadSignatureRef = useRef<string | null>(null);

  const mutation = useMutation({
    mutationFn: ({ payload, idempotencyKey }: { payload: TrainerEarningsAdvanceRequestPayload; idempotencyKey: string }) =>
      TrainerEarningsApi.requestAdvance(payload, idempotencyKey),
    onSuccess: () => {
      idempotencyKeyRef.current = null;
      lastPayloadSignatureRef.current = null;
      void queryClient.invalidateQueries({ queryKey: TRAINER_EARNINGS_QUERY_KEYS.dataAll() });
    },
  });

  const submitAdvance = useCallback(async (payload: TrainerEarningsAdvanceRequestPayload) => {
    const signature = JSON.stringify(payload);
    if (lastPayloadSignatureRef.current !== null && lastPayloadSignatureRef.current !== signature) {
      idempotencyKeyRef.current = null;
    }
    lastPayloadSignatureRef.current = signature;
    idempotencyKeyRef.current ??= crypto.randomUUID();
    return mutation.mutateAsync({ payload, idempotencyKey: idempotencyKeyRef.current });
  }, [mutation]);

  const resetIdempotency = useCallback(() => {
    idempotencyKeyRef.current = null;
    lastPayloadSignatureRef.current = null;
  }, []);

  return {
    submitAdvance,
    resetIdempotency,
    isPending: mutation.isPending,
  };
}
