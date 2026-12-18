"use client";
// RESPONSIBILITY: Owns Trainer member list and KPI server-state queries with tenant/user cache isolation.
// DATA FLOW: Members URL/query state -> TanStack Query -> TrainerMembersApi -> validated records -> list/profile UI.
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { getUser } from '@/lib/api';
import { TrainerMembersApi } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/api/TrainerMembersDirectoryAndProfileApi';
import {
  TRAINER_MEMBERS_QUERY_KEYS,
  type TrainerMembersQueryScope,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/config/TrainerMembersDirectoryAndProfileQueryKeys';
import type { TrainerMembersQueryParams } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileQueryTypes';

function resolveQueryScope(): TrainerMembersQueryScope | undefined {
  const user = typeof getUser === 'function' ? getUser() : null;
  if (!user) return undefined;
  const tenantId = user.tenantId ?? user.gymId;
  const userId = user.id;
  if (!tenantId && !userId) return undefined;
  return { ...(tenantId ? { tenantId } : {}), ...(userId ? { userId } : {}) };
}

/**
 * @description Fetches the paginated/filterable Trainer member list and keeps server data owned by TanStack Query.
 * @dependencies TrainerMembersApi, tenant/user-scoped query keys, and the URL-derived TrainerMembersQueryParams contract.
 */
export function useTrainerMembersQuery(params: TrainerMembersQueryParams) {
  const scope = resolveQueryScope();
  return useQuery({
    queryKey: TRAINER_MEMBERS_QUERY_KEYS.list(params, scope),
    queryFn: async () => {
      const stringParams = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])
      );
      const response = await TrainerMembersApi.fetchMembers(stringParams);
      if (!response.success) throw new Error(response.message);
      return response.data;
    },
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}

/**
 * @description Fetches Trainer member KPI statistics through the module API boundary.
 * @dependencies TrainerMembersApi and tenant/user-scoped stats query key.
 */
export function useTrainerMembersMemberStatsQuery() {
  const scope = resolveQueryScope();
  return useQuery({
    queryKey: TRAINER_MEMBERS_QUERY_KEYS.stats(scope),
    queryFn: async () => {
      const response = await TrainerMembersApi.fetchMemberStats();
      if (!response.success) throw new Error(response.message);
      return response.data;
    },
    staleTime: 5 * 60 * 1000,
  });
}
