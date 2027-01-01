// DATA FLOW: User intent → status/assignment mutations → module API → scoped query invalidation → UI feedback.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { ManagerMembersDirectoryQueryKeys } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { MEMBER_ACTIVE_STATUS, MEMBER_FROZEN_STATUS, MEMBER_SUSPENDED_STATUS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory.constants';
import type { DietPlanSnapshot, WorkoutSnapshot } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory_snapshot.types';
import type { ManagerToastType } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryLocalToastTypes';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalDomainError';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalGetErrorMessage';

/** Coordinates diet, workout, freeze, suspend, and trainer assignment mutations with tenant-scoped cache invalidation. */
export function useManagerMembersDirectoryStatusMutations(
  showToast: (msg: string, t: ManagerToastType) => void,
) {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };

  const assignDietMutation = useMutation({
    mutationFn: async ({ memberId, diet, idempotencyKey }: { memberId: string; diet: DietPlanSnapshot | null; idempotencyKey: string }) => {
      if (!diet?.id) throw new ManagerInfrastructureDomainError(t('TEXT_GENERIC_ERROR'));
      const res = await ManagerMembersDirectoryApi.assignDietPlan(memberId, diet.id, idempotencyKey);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  const assignWorkoutMutation = useMutation({
    mutationFn: async ({ memberId, workout, idempotencyKey }: { memberId: string; workout: WorkoutSnapshot | null; idempotencyKey: string }) => {
      if (!workout?.id) throw new ManagerInfrastructureDomainError(t('TEXT_GENERIC_ERROR'));
      const res = await ManagerMembersDirectoryApi.assignWorkout(memberId, workout.id, idempotencyKey);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  const freezeMutation = useMutation({
    mutationFn: async ({ memberId, isFrozen, idempotencyKey }: { memberId: string; isFrozen: boolean; idempotencyKey: string }) => {
      const res = await ManagerMembersDirectoryApi.updateMember(memberId, { status: isFrozen ? MEMBER_FROZEN_STATUS : MEMBER_ACTIVE_STATUS }, idempotencyKey);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  const toggleSuspendMutation = useMutation({
    mutationFn: async ({ memberId, isSuspended, idempotencyKey }: { memberId: string; isSuspended: boolean; idempotencyKey: string }) => {
      const res = await ManagerMembersDirectoryApi.updateMember(memberId, { status: isSuspended ? MEMBER_SUSPENDED_STATUS : MEMBER_ACTIVE_STATUS }, idempotencyKey);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  const assignTrainerMutation = useMutation({
    mutationFn: async ({ memberId, trainerId, trainerName, isPT, idempotencyKey }: { memberId: string; trainerId: string; trainerName: string; isPT: boolean; idempotencyKey: string }) => {
      const res = await ManagerMembersDirectoryApi.updateMember(memberId, { assignedTrainerId: trainerId || '', assignedTrainerName: trainerName || '', isPT }, idempotencyKey);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || t('TEXT_GENERIC_ERROR'));
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  return { assignDietMutation, assignWorkoutMutation, freezeMutation, toggleSuspendMutation, assignTrainerMutation };
}
