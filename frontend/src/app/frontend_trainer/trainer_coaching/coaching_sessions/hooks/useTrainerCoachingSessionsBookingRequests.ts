"use client";
// RESPONSIBILITY: Owns client booking requests server query and accept/decline mutations with idempotency keys.
// DATA FLOW: Booking requests API -> TanStack Query/Mutations -> Sessions screen -> authoritative invalidation.
import { useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  acceptTrainerSessionsBookingRequest,
  declineTrainerSessionsBookingRequest,
  fetchTrainerSessionsBookingRequests,
} from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/api/TrainerCoachingSessionsApi';
import { TRAINER_SESSIONS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/config/TrainerCoachingSessionsQueryKeys';
import { useTrainerInfrastructureFeedback } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/TrainerCoachingSessionsuseTrainerInfrastructureFeedback';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/hooks/TrainerCoachingSessionsuseTrainerInfrastructureIdempotencyKey';
import { resolveSessionsQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_sessions/utils/TrainerCoachingSessionsQueryScope';

export function useTrainerCoachingSessionsBookingRequests() {
  const scope = resolveSessionsQueryScope();
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useTrainerInfrastructureFeedback();
  const idempotency = useTrainerInfrastructureIdempotencyKey();

  const requestsQuery = useQuery({
    queryKey: TRAINER_SESSIONS_QUERY_KEYS.bookingRequests(scope),
    queryFn: fetchTrainerSessionsBookingRequests,
    staleTime: 60 * 1000,
    retry: false,
  });

  const invalidateBookingRequests = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: TRAINER_SESSIONS_QUERY_KEYS.bookingRequests(scope) });
  }, [queryClient, scope]);

  const acceptMutation = useMutation({
    mutationFn: ({ id, key }: { id: string; key: string }) => acceptTrainerSessionsBookingRequest(id, key),
    onSuccess: invalidateBookingRequests,
  });

  const declineMutation = useMutation({
    mutationFn: ({ id, key }: { id: string; key: string }) => declineTrainerSessionsBookingRequest(id, key),
    onSuccess: invalidateBookingRequests,
  });

  const acceptBooking = useCallback(async (id: string) => {
    const actionId = `booking-accept-${id}`;
    try {
      const response = await acceptMutation.mutateAsync({ id, key: idempotency.begin(actionId) });
      idempotency.clear(actionId);
      showSuccess(response.message, actionId);
    } catch (error) {
      showError(error, actionId);
    }
  }, [acceptMutation, idempotency, showError, showSuccess]);

  const declineBooking = useCallback(async (id: string) => {
    const actionId = `booking-decline-${id}`;
    try {
      const response = await declineMutation.mutateAsync({ id, key: idempotency.begin(actionId) });
      idempotency.clear(actionId);
      showSuccess(response.message, actionId);
    } catch (error) {
      showError(error, actionId);
    }
  }, [declineMutation, idempotency, showError, showSuccess]);

  return {
    bookingRequests: requestsQuery.data ?? [],
    bookingRequestsPending: requestsQuery.isPending,
    bookingRequestsError: requestsQuery.isError,
    refetchBookingRequests: () => { void requestsQuery.refetch(); },
    acceptBooking,
    declineBooking,
  };
}
