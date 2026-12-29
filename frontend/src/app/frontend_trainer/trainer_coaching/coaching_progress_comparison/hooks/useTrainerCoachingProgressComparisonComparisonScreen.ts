"use client";
// RESPONSIBILITY: Owns comparison-only progress queries, selections, snapshots and retry actions (1:1 BE ownership).
// DATA FLOW: selected comparison IDs -> single batched snapshots query -> read-only comparison view.
import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchTrainerProgressComparisonSnapshots } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/api/TrainerCoachingProgressComparisonProgressTrackingApi';
import { useTrainerProgressTrackingMembersQuery } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/hooks/useTrainerCoachingProgressComparisonProgressTrackingQuery';
import { useTrainerProgressTrackingStore } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/state/useTrainerCoachingProgressComparisonProgressTrackingStore';
import { TRAINER_PROGRESS_TRACKING_QUERY_KEYS } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonProgressTrackingQueryKeys';
import { useComparisonQueryScope } from '@/app/frontend_trainer/trainer_coaching/coaching_progress_comparison/utils/TrainerCoachingProgressComparisonQueryScope';

/** Read-only comparison lifecycle calling strictly /api/v1/trainer/trainer_progress_comparison/{members,snapshots}. */
export function useTrainerCoachingProgressComparisonComparisonScreen() {
  const scope = useComparisonQueryScope();
  const membersQuery = useTrainerProgressTrackingMembersQuery();
  const selectedComparisonIds = useTrainerProgressTrackingStore(state => state.selectedComparisonIds);
  const toggleComparisonMember = useTrainerProgressTrackingStore(state => state.toggleComparisonMember);
  const activeComparisonMetric = useTrainerProgressTrackingStore(state => state.activeComparisonMetric);
  const setActiveComparisonMetric = useTrainerProgressTrackingStore(state => state.setActiveComparisonMetric);

  const shouldCompare = selectedComparisonIds.length >= 2;
  const snapshotsQuery = useQuery({
    queryKey: TRAINER_PROGRESS_TRACKING_QUERY_KEYS.snapshots(selectedComparisonIds, scope),
    queryFn: () => fetchTrainerProgressComparisonSnapshots(selectedComparisonIds),
    enabled: shouldCompare,
    staleTime: 5 * 60 * 1000,
  });

  const comparisonSnapshots = shouldCompare ? (snapshotsQuery.data ?? []) : [];
  const comparisonIsPending = shouldCompare && snapshotsQuery.isPending;
  const comparisonIsError = shouldCompare && snapshotsQuery.isError;
  const retryComparisonQueries = useCallback(() => {
    void snapshotsQuery.refetch();
  }, [snapshotsQuery]);
  const retryMembers = useCallback(() => { void membersQuery.refetch(); }, [membersQuery]);

  return {
    tData: { members: membersQuery.data ?? [] }, membersQuery, retryMembers,
    selectedComparisonIds, toggleComparisonMember, activeComparisonMetric, setActiveComparisonMetric,
    comparisonSnapshots, comparisonIsPending, comparisonIsError, retryComparisonQueries,
  };
}
