// DATA FLOW: URL deep-link query params -> pre-filled Add Member modal draft -> cleared URL params.
'use client';
import { useEffect } from 'react';
import type { ReadonlyURLSearchParams } from 'next/navigation';

import { ManagerMembersDirectoryCreateDefaultForm } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryCreateDefaultForm';
import type { MemberFormValues } from '@/app/frontend_manager/manager_members/members_directory/schemas/manager_members_directory_form.schemas';
import type { PlanSnapshot } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory_snapshot.types';

interface AddMemberDeepLinkParams {
  searchParams: ReadonlyURLSearchParams;
  plans: PlanSnapshot[];
  isPlansPending: boolean;
  setEditId: (id: string | null) => void;
  setEditData: (data: MemberFormValues | null) => void;
  setShowAddModal: (show: boolean) => void;
  clearUrlParams: (keys: readonly string[]) => void;
}

/** Consumes `?action=add_member` URL deep-link parameters once plans finish loading, pre-filling the modal draft and stripping consumed PII params. */
export function useManagerMembersDirectoryAddDeepLink({
  searchParams,
  plans,
  isPlansPending,
  setEditId,
  setEditData,
  setShowAddModal,
  clearUrlParams,
}: AddMemberDeepLinkParams): void {
  // EFFECT: Consumes incoming add_member deep-link parameters once live plans finish loading and cleans consumed PII URL params.
  useEffect(() => {
    if (searchParams.get('action') !== 'add_member') return;
    if (isPlansPending) return;

    const name = searchParams.get('name') || '';
    const phone = searchParams.get('phone') || '';
    const email = searchParams.get('email') || '';
    const address = searchParams.get('address') || '';
    const medicalHistory = searchParams.get('medicalHistory') || searchParams.get('notes') || '';
    const rawGender = (searchParams.get('gender') || '').toUpperCase();
    const gender: 'MALE' | 'FEMALE' | 'OTHER' = ['MALE', 'FEMALE', 'OTHER'].includes(rawGender)
      ? (rawGender as 'MALE' | 'FEMALE' | 'OTHER')
      : 'MALE';

    const planParam = searchParams.get('planId') || searchParams.get('plan') || '';
    let resolvedPlanId = '';
    if (planParam) {
      const match = plans.find((plan) =>
        String(plan.id) === planParam ||
        plan.name.toLowerCase() === planParam.toLowerCase() ||
        plan.name.toLowerCase().includes(planParam.toLowerCase()) ||
        planParam.toLowerCase().includes(plan.name.toLowerCase()),
      );
      resolvedPlanId = match ? String(match.id) : planParam;
    }

    setEditId(null);
    setEditData({
      ...ManagerMembersDirectoryCreateDefaultForm(),
      name,
      phone,
      email,
      address,
      gender,
      medicalHistory,
      ...(resolvedPlanId ? { planId: resolvedPlanId } : {}),
    });
    setShowAddModal(true);
    clearUrlParams(['action', 'name', 'phone', 'email', 'address', 'medicalHistory', 'notes', 'gender', 'plan', 'planId']);
  }, [plans, isPlansPending, setEditId, setEditData, setShowAddModal, searchParams, clearUrlParams]);
}
