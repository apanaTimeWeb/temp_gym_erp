// DATA FLOW: Feature API/Query → module query hooks → owning feature components
'use client';
import { useQuery } from '@tanstack/react-query';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { isSameMemberScope, ManagerMembersDirectoryQueryKeys } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalDomainError';
import type { MemberStats } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory.types';
import type { AttendanceSnapshot, PaymentSnapshot, PlanSnapshot } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory_snapshot.types';

const MEMBERS_STALE_TIME_MS = 60_000;
const MEMBERS_GC_TIME_MS = 300_000;

function useMembersTenantScope() {
  const { user } = usePermissions();
  return { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };
}

/** Coordinates paginated, sorted, filtered member list queries with tenant/branch/user cache isolation. */
export function useFetchMembers(params: Record<string, string>) {
  const scope = useMembersTenantScope();
  return useQuery({
    queryKey: ManagerMembersDirectoryQueryKeys.list(params, scope),
    queryFn: async () => {
      const res = await ManagerMembersDirectoryApi.fetchMembers(params);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load members');
      return res.data;
    },
    staleTime: MEMBERS_STALE_TIME_MS,
    gcTime: MEMBERS_GC_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isSameMemberScope(previousQuery?.queryKey, scope) ? previousData : undefined,
  });
}

/** Coordinates membership plan snapshot queries for member creation/renewal selectors. */
export function useFetchPlans() {
  const scope = useMembersTenantScope();
  return useQuery<PlanSnapshot[]>({
    queryKey: ManagerMembersDirectoryQueryKeys.plansSnapshot(scope),
    queryFn: async () => {
      const res = await ManagerMembersDirectoryApi.fetchMemberPlans();
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load plans');
      return (res.data as PlanSnapshot[]) || [];
    },
    staleTime: MEMBERS_STALE_TIME_MS,
    gcTime: MEMBERS_GC_TIME_MS,
  });
}

/** Coordinates member summary KPI statistics queries. */
export function useFetchMemberStats() {
  const scope = useMembersTenantScope();
  return useQuery<MemberStats | null>({
    queryKey: ManagerMembersDirectoryQueryKeys.stats(scope),
    queryFn: async () => {
      const res = await ManagerMembersDirectoryApi.fetchMemberStats();
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load member statistics');
      return res.data ?? null;
    },
    staleTime: MEMBERS_STALE_TIME_MS,
    gcTime: MEMBERS_GC_TIME_MS,
  });
}

/** Coordinates trainer staff list queries for PT assignment selectors. */
export function useFetchTrainers() {
  const scope = useMembersTenantScope();
  return useQuery({
    queryKey: ManagerMembersDirectoryQueryKeys.trainers(scope),
    queryFn: async () => {
      const res = await ManagerMembersDirectoryApi.fetchMemberTrainers();
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load trainers');
      return res.data?.staff?.filter((staff) => staff.role.toLowerCase().includes('trainer')) ?? [];
    },
    staleTime: MEMBERS_STALE_TIME_MS,
    gcTime: MEMBERS_GC_TIME_MS,
  });
}

/** Coordinates member payment history queries scoped to the selected member ID and tenant. */
export function useFetchPayments(memberId: string | null) {
  const scope = useMembersTenantScope();
  const resourceId = memberId && memberId.trim() ? memberId : null;
  return useQuery<PaymentSnapshot[]>({
    queryKey: resourceId
      ? ManagerMembersDirectoryQueryKeys.payments(resourceId, scope)
      : ManagerMembersDirectoryQueryKeys.paymentsDisabled(scope),
    queryFn: async () => {
      if (!resourceId) return [];
      const res = await ManagerMembersDirectoryApi.fetchMemberPayments(resourceId);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load member payments');
      return res.data ?? [];
    },
    enabled: Boolean(resourceId),
    staleTime: MEMBERS_STALE_TIME_MS,
    gcTime: MEMBERS_GC_TIME_MS,
  });
}

/** Coordinates member attendance history queries scoped to the selected member ID and tenant. */
export function useFetchAttendance(memberId: string | null) {
  const scope = useMembersTenantScope();
  const resourceId = memberId && memberId.trim() ? memberId : null;
  return useQuery<AttendanceSnapshot[]>({
    queryKey: resourceId
      ? ManagerMembersDirectoryQueryKeys.attendance(resourceId, scope)
      : ManagerMembersDirectoryQueryKeys.attendanceDisabled(scope),
    queryFn: async () => {
      if (!resourceId) return [];
      const res = await ManagerMembersDirectoryApi.fetchMemberAttendance(resourceId);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load member attendance');
      return res.data ?? [];
    },
    enabled: Boolean(resourceId),
    staleTime: MEMBERS_STALE_TIME_MS,
    gcTime: MEMBERS_GC_TIME_MS,
  });
}

/** Coordinates single-member profile detail queries scoped to member ID and tenant. */
export function useFetchMember(memberId: string | null) {
  const scope = useMembersTenantScope();
  const resourceId = memberId && memberId.trim() ? memberId : null;
  return useQuery({
    queryKey: resourceId
      ? ManagerMembersDirectoryQueryKeys.detail(resourceId, scope)
      : ManagerMembersDirectoryQueryKeys.detailDisabled(scope),
    queryFn: async () => {
      if (!resourceId) return null;
      const res = await ManagerMembersDirectoryApi.fetchMemberById(resourceId);
      if (!res.success) throw new ManagerInfrastructureDomainError(res.message || 'Unable to load member');
      return res.data ?? null;
    },
    enabled: Boolean(resourceId),
    staleTime: MEMBERS_STALE_TIME_MS,
    gcTime: MEMBERS_GC_TIME_MS,
  });
}
