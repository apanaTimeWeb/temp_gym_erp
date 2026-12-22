// DATA FLOW: User intent → core member mutations → module API → scoped query invalidation → UI feedback.
'use client';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import type { ValidationErrorItem } from '@/lib/api';
import { usePermissions } from '@/lib/usePermissions';

import { ManagerMembersDirectoryApi } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.api';
import { ManagerMembersDirectoryQueryKeys } from '@/app/frontend_manager/manager_members/members_directory/api/manager_members_directory.query_keys';
import { MEMBER_ACTIVE_STATUS, MEMBER_PAID_STATUS } from '@/app/frontend_manager/manager_members/members_directory/constants/manager_members_directory.constants';
import type { MemberFormValues } from '@/app/frontend_manager/manager_members/members_directory/schemas/manager_members_directory_form.schemas';
import type { ManagerMembersDirectoryPaymentMethod, Member } from '@/app/frontend_manager/manager_members/members_directory/types/manager_members_directory.types';
import type { ManagerToastType } from '@/app/frontend_manager/manager_members/members_directory/types/ManagerMembersDirectoryLocalToastTypes';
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
        const response = await ManagerMembersDirectoryApi.updateMember(editId, data, idempotencyKey);
        if (!response.success) throw new ManagerMembersDirectoryValidationError(response.message || t('TEXT_GENERIC_ERROR'), response.validationErrors);
        return { ...response, paymentPending: false };
      }
      const payload = {
        ...data,
        status: MEMBER_ACTIVE_STATUS,
        paidAmount: data.paidAmount === undefined ? undefined : ManagerInfrastructureToManagerMinorUnits(data.paidAmount),
        pendingAmount: data.pendingAmount === undefined ? undefined : ManagerInfrastructureToManagerMinorUnits(data.pendingAmount),
        advanceAmount: data.advanceAmount === undefined ? undefined : ManagerInfrastructureToManagerMinorUnits(data.advanceAmount),
      };
      const res = await ManagerMembersDirectoryApi.createMember(payload, idempotencyKey);
      if (!res.success) throw new ManagerMembersDirectoryValidationError(res.message || t('TEXT_GENERIC_ERROR'), res.validationErrors);
      let paymentPending = false;
      if (data.paidAmount && data.paidAmount > 0 && res.data.id) {
        const payment = await ManagerMembersDirectoryApi.createMemberPayment(
          res.data.id,
          { amount: ManagerInfrastructureToManagerMinorUnits(data.paidAmount), method: 'UPI', status: MEMBER_PAID_STATUS, paidAt: new Date() },
          `${idempotencyKey}:initial-payment`,
        );
        paymentPending = !payment.success;
      }
      return { ...res, paymentPending };
    },
    onSuccess: (res) => {
      const paymentPending = 'paymentPending' in res && res.paymentPending;
      showToast(paymentPending ? t('TEXT_MEMBER_CREATED_PAYMENT_PENDING') : res.message, paymentPending ? 'warning' : 'success');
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
      const payload = { planId: data.planId, expiryDate: data.newExpiryDate, billingCycle: data.billingCycle, customDays: data.customDays, status: MEMBER_ACTIVE_STATUS };
      const updateResponse = await ManagerMembersDirectoryApi.updateMember(data.memberId, payload, `${data.idempotencyKey}:renewal`);
      if (!updateResponse.success) throw new ManagerMembersDirectoryValidationError(updateResponse.message || t('TEXT_GENERIC_ERROR'), updateResponse.validationErrors);
      const paymentResponse = await ManagerMembersDirectoryApi.createMemberPayment(
        data.memberId,
        { amount: ManagerInfrastructureToManagerMinorUnits(data.amountPaid), method: data.paymentMethod as ManagerMembersDirectoryPaymentMethod, status: MEMBER_PAID_STATUS, paidAt: new Date() },
        `${data.idempotencyKey}:renewal-payment`,
      );
      return { payload, res: paymentResponse, paymentPending: !paymentResponse.success };
    },
    onSuccess: (data) => {
      showToast(data.paymentPending ? t('TEXT_MEMBER_CREATED_PAYMENT_PENDING') : data.res.message, data.paymentPending ? 'warning' : 'success');
      setShowRenewModal(false);
      void queryClient.invalidateQueries({ queryKey: ManagerMembersDirectoryQueryKeys.scopedAll(scope) });
    },
    onError: (err: Error) => showToast(ManagerInfrastructureGetErrorMessage(err, t('TEXT_GENERIC_ERROR')), 'error'),
  });

  const recordPaymentMutation = useMutation({
    mutationFn: async (data: { amount: number; method: string; memberId: string; idempotencyKey: string }) => {
      const res = await ManagerMembersDirectoryApi.createMemberPayment(
        data.memberId,
        { amount: ManagerInfrastructureToManagerMinorUnits(data.amount), method: data.method as ManagerMembersDirectoryPaymentMethod, status: MEMBER_PAID_STATUS, paidAt: new Date() },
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
