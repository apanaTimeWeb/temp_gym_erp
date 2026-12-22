"use client";
// DATA FLOW: Selected member ID and URL view state -> profile & broadcast support queries -> TrainerMembersApi -> TanStack Query -> UI.
import { useQuery } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import {
  TrainerMembersApi,
  TrainerMembersApiError,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/api/TrainerMembersDirectoryAndProfileApi';
import { TRAINER_MEMBERS_QUERY_KEYS } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileQueryKeys';
import { getTrainerMembersQueryScope } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileQueryScope';

function resolveProfileQueryScope() {
  return getTrainerMembersQueryScope(typeof getUser === 'function' ? getUser() : null);
}

/** Fetches member attendance records for the profile attendance calendar tab. */
export function useTrainerMembersMemberAttendanceQuery(memberId: string) {
  const scope = resolveProfileQueryScope();
  return useQuery({
    queryKey: TRAINER_MEMBERS_QUERY_KEYS.attendance(memberId, scope),
    queryFn: async () => {
      const response = await TrainerMembersApi.fetchMemberAttendance(memberId);
      if (!response.success) {
        throw new TrainerMembersApiError(response.message, response.errorCode, response.statusCode);
      }
      return response.data;
    },
    enabled: Boolean(memberId),
    staleTime: 5 * 60 * 1000,
  });
}

/** Fetches assignable diet-plan options for the member diet profile tab. */
export function useTrainerMembersMemberDietPlansQuery(enabled: boolean) {
  const scope = resolveProfileQueryScope();
  return useQuery({
    queryKey: TRAINER_MEMBERS_QUERY_KEYS.dietPlans(scope),
    queryFn: async () => {
      const response = await TrainerMembersApi.fetchDietPlans();
      if (!response.success) {
        throw new TrainerMembersApiError(response.message, response.errorCode, response.statusCode);
      }
      return response.data.dietPlans;
    },
    enabled,
  });
}

/** Fetches assignable workout-plan options for the member workout profile tab. */
export function useTrainerMembersMemberWorkoutPlansQuery(enabled: boolean) {
  const scope = resolveProfileQueryScope();
  return useQuery({
    queryKey: TRAINER_MEMBERS_QUERY_KEYS.workoutPlans(scope),
    queryFn: async () => {
      const response = await TrainerMembersApi.fetchWorkoutPlans();
      if (!response.success) {
        throw new TrainerMembersApiError(response.message, response.errorCode, response.statusCode);
      }
      return response.data.workouts;
    },
    enabled,
  });
}

/** Fetches member body-measurement progress entries for the member profile progress tab. */
export function useTrainerMembersMemberProgressEntriesQuery(memberId: string) {
  const scope = resolveProfileQueryScope();
  return useQuery({
    queryKey: TRAINER_MEMBERS_QUERY_KEYS.progress(memberId, scope),
    queryFn: async () => {
      const response = await TrainerMembersApi.fetchMemberProgressEntries(memberId);
      if (!response.success) {
        throw new TrainerMembersApiError(response.message, response.errorCode, response.statusCode);
      }
      return response.data;
    },
    enabled: Boolean(memberId),
    staleTime: 5 * 60 * 1000,
  });
}

/** Fetches real-time broadcast audience counts while the broadcast modal is open. */
export function useTrainerMembersBroadcastSummaryQuery(enabled: boolean) {
  const scope = resolveProfileQueryScope();
  return useQuery({
    queryKey: TRAINER_MEMBERS_QUERY_KEYS.broadcastSummary(scope),
    queryFn: async () => {
      const response = await TrainerMembersApi.fetchBroadcastSummary();
      return response.data;
    },
    enabled,
  });
}
