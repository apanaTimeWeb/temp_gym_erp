// DATA FLOW: User intent → core member mutations → module API → scoped query invalidation → UI feedback.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { ValidationErrorItem } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { ManagerMembersDirectoryQueryKeys } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { MEMBER_ACTIVE_STATUS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory.constants';
import type { MemberFormValues } from '@/app/frontend_manager/manager_members/members_directory/schemas/manager_members_directory_form.schemas';
import type { ManagerMembersDirectoryPaymentMethod, Member } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory.types';
import type { ManagerToastType } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryLocalToastTypes';
import {
  buildCreateMemberApiPayload,
  buildUpdateMemberApiPayload,
  normalizeMemberBillingCycleForApi,
} from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryBuildMemberPayload';
import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalDomainError';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalGetErrorMessage';
import { ManagerInfrastructureToManagerMinorUnits } from '@/app/frontend_manager/manager_members/members_directory/utils/ManagerMembersDirectoryLocalToMinorUnits';

/** Domain error carrying optional backend 400 validationErrors for member modal field mapping. */
export class ManagerMembersDirectoryValidationError extends ManagerInfrastructureDomainError {
  readonly validationErrors?: ValidationErrorItem[];

  constructor(message: string, validationErrors?: ValidationErrorItem[]) {
    super(message);
    this.name = 'ManagerMembersDirectoryValidationError';
    this.validationErrors = validationErrors;
  }
}

/** Coordinates create/update/delete/renew/record-payment mutations with tenant-scoped cache invalidation. */
export function useManagerMembersDirectoryCoreMutations(
  showToast: (msg: string, t: ManagerToastType) => void,
  selectedMember: Member | null,
  setSelectedMember: (member: Member | null) => void,
  editId: string | null,
  setShowAddModal: (s: boolean) => void,
  setShowRenewModal: (s: boolean) => void,
  setShowPaymentModal: (s: boolean) => void,
) {
  const t = useTranslations('MANAGER_MEMBERS_DIRECTORY');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const scope = { tenantId: user?.tenantId ?? null, branchId: null, userId: user?.id ?? null };

  const saveMutation = useMutation({
    mutationFn: async ({ data, idempotencyKey }: { data: MemberFormValues; idempotencyKey: string }) => {
      if (editId) {
        const response = await ManagerMembersDirectoryApi.updateMember(editId, buildUpdateMemberApiPayload(data), idempotencyKey);
        if (!response.success) throw new ManagerMembersDirectoryValidationError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors);
        return response;
      }
      const paidMinor = data.paidAmount === undefined ? undefined : ManagerInfrastructureToManagerMinorUnits(data.paidAmount);
      const payload = buildCreateMemberApiPayload(data, paidMinor, MEMBER_ACTIVE_STATUS);
      const res = await ManagerMembersDirectoryApi.createMember(payload as Partial<Member>, idempotencyKey);
      if (!res.success) throw new ManagerMembersDirectoryValidationError(res.message || t('TEXT_GENERIC_ERROR'), res.validationErrors);
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      setShowAddModal(false);
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await ManagerMembersDirectoryApi.deleteMember(id, idempotencyKey);
      if (!response.success) throw new ManagerMembersDirectoryValidationError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors);
      return response;
    },
    onSuccess: (res, id) => {
      showToast(res.message, 'success');
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
      if (selectedMember?.id === id.id) setSelectedMember(null);
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  const renewMutation = useMutation({
    mutationFn: async (data: { planId: string; newExpiryDate: string; amountPaid: number; paymentMethod: string; billingCycle: string; customDays?: number; memberId: string; idempotencyKey: string }) => {
      const billingCycle = normalizeMemberBillingCycleForApi(data.billingCycle);
      const payload = {
        planId: data.planId,
        billingCycle,
        ...(billingCycle === 'CUSTOM' && data.customDays && data.customDays > 0 ? { customDays: data.customDays } : {}),
        amountPaid: ManagerInfrastructureToManagerMinorUnits(data.amountPaid),
        paymentMethod: data.paymentMethod,
        ...(data.newExpiryDate ? { newExpiryDate: data.newExpiryDate } : {}),
      };
      const res = await ManagerMembersDirectoryApi.renewMember(data.memberId, payload, data.idempotencyKey);
      if (!res.success) throw new ManagerMembersDirectoryValidationError(res.message || t('TEXT_GENERIC_ERROR'), res.validationErrors);
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      setShowRenewModal(false);
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  const recordPaymentMutation = useMutation({
    mutationFn: async (data: { amount: number; method: string; memberId: string; idempotencyKey: string }) => {
      const res = await ManagerMembersDirectoryApi.createMemberPayment(
        data.memberId,
        { amount: ManagerInfrastructureToManagerMinorUnits(data.amount), method: data.method as ManagerMembersDirectoryPaymentMethod },
        data.idempotencyKey,
      );
      if (!res.success) throw new ManagerMembersDirectoryValidationError(res.message || t('TEXT_GENERIC_ERROR'), res.validationErrors);
      return res;
    },
    onSuccess: (res) => {
      showToast(res.message, 'success');
      setShowPaymentModal(false);
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  return { saveMutation, deleteMutation, renewMutation, recordPaymentMutation };
}
