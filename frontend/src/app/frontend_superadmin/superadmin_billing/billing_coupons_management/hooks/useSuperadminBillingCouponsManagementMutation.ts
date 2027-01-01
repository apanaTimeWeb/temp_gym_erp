'use client';
// DATA FLOW: Superadmin UI → useSuperadminBillingCouponsManagementMutation → TanStack Query mutation → caller callback.
// RESPONSIBILITY: Provides the Coupons feature's shared mutation lifecycle without owning server data.


import { useMemo } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';

import { usePermissions } from '@/lib/usePermissions';

import { SUPERADMIN_BILLING_COUPONS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/api/superadmin_billing_coupons_management.query_keys';
import { createSuperadminBillingCouponsFormApiError, sanitizeSuperadminBillingCouponsMessage } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/utils/SuperadminBillingCouponsManagementFormApiErrors';

import type { SuperadminBillingCouponsMutationExecutor, SuperadminBillingCouponsMutationOptions } from '@/app/frontend_superadmin/superadmin_billing/billing_coupons_management/types/superadmin_billing_coupons_management_mutation.types';

/** Runs one coupon mutation while TanStack Query owns the asynchronous lifecycle and the hook owns user feedback. */
export function useSuperadminBillingCouponsManagementMutation() {
  const queryClient = useQueryClient();
  const t = useTranslations('superadmin_coupons');
  const { user } = usePermissions();
  const scopedRootKey = useMemo(
    () => SUPERADMIN_BILLING_COUPONS_QUERY_KEYS.scoped({ tenantId: user?.tenantId, userId: user?.id }),
    [user?.tenantId, user?.id],
  );
  const mutation = useMutation({
    mutationFn: async ({ execute, options }: { execute: SuperadminBillingCouponsMutationExecutor<unknown>; options: SuperadminBillingCouponsMutationOptions }) => {
      const response = await execute();
      if (!response.success) throw createSuperadminBillingCouponsFormApiError(response, t('ui.mutation_error_fallback'));
      if (response.message?.trim()) toast.success(response.message, { id: options.toastId });
      return response.data ?? null;
    },
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: scopedRootKey });
      variables.options.onSuccess?.(data);
    },
    onError: (error: unknown, variables) => {
      const message = error instanceof Error && error.name === 'SuperadminBillingCouponsFormApiError'
        ? sanitizeSuperadminBillingCouponsMessage(error.message, (error as { statusCode?: number }).statusCode, t('ui.mutation_error_fallback'))
        : t('ui.mutation_error_fallback');
      toast.error(message, { id: variables.options.toastId });
      variables.options.onError?.(error instanceof Error && error.name === 'SuperadminBillingCouponsFormApiError' ? error : new Error(message));
    },
  });
  const mutate = <T,>(execute: SuperadminBillingCouponsMutationExecutor<T>, options: SuperadminBillingCouponsMutationOptions) =>
    mutation.mutateAsync({ execute: execute as SuperadminBillingCouponsMutationExecutor<unknown>, options }) as Promise<T | null>;
  return { mutate, isMutating: mutation.isPending };
}
