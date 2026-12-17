'use client';

// DATA FLOW: Superadmin UI → useSuperadminAffiliatesManagementMutation → TanStack Query mutation → caller callback.
// RESPONSIBILITY: Provides the Affiliate feature's shared mutation lifecycle with layered error reporting and cache invalidation.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { SUPERADMIN_AFFILIATES_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/api/superadmin_affiliates_management.query_keys';
import { createSuperadminAffiliatesFormApiError } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/utils/SuperadminAffiliatesManagementFormApiErrors';

import type {
  SuperadminAffiliatesMutationExecutor,
  SuperadminAffiliatesMutationOptions,
} from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_mutation.types';

/**
 * @description Executes affiliate mutations, invalidates authoritative query state, and emits layered feedback toasts.
 * @dependencies Uses TanStack Query useMutation, query keys, FormApiError helper, and Sonner toast.
 * @edge-case Surfaces backend domain res.message for ApiFailure and localized fallback for network/unexpected exceptions.
 */
export function useSuperadminAffiliatesManagementMutation() {
  const t = useTranslations('superadmin_affiliates');
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async ({
      execute,
      options,
    }: {
      execute: SuperadminAffiliatesMutationExecutor<unknown>;
      options: SuperadminAffiliatesMutationOptions;
    }) => {
      const response = await execute();
      if (!response.success) {
        throw createSuperadminAffiliatesFormApiError(response, t('ui.action_failed_retry'));
      }
      if (response.message) {
        toast.success(response.message, { id: options.toastId });
      }
      return response.data ?? null;
    },
    onSuccess: async (data, variables) => {
      await queryClient.invalidateQueries({ queryKey: SUPERADMIN_AFFILIATES_QUERY_KEYS.all });
      variables.options.onSuccess?.(data);
    },
    onError: (error: unknown, variables) => {
      if (error instanceof Error && error.name === 'SuperadminAffiliatesFormApiError') {
        toast.error(error.message, { id: variables.options.toastId });
        variables.options.onError?.(error);
        return;
      }
      const fallbackMessage =
        typeof navigator !== 'undefined' && navigator.onLine === false
          ? t('errors.network')
          : t('errors.unexpected');
      toast.error(fallbackMessage, { id: variables.options.toastId });
      variables.options.onError?.(error instanceof Error ? error : new Error(fallbackMessage));
    },
  });

  const mutate = <T,>(
    execute: SuperadminAffiliatesMutationExecutor<T>,
    options: SuperadminAffiliatesMutationOptions,
  ): Promise<T | null> =>
    mutation
      .mutateAsync({
        execute: execute as SuperadminAffiliatesMutationExecutor<unknown>,
        options,
      })
      .then((value) => value as T | null)
      .catch(() => null);

  return { mutate, isMutating: mutation.isPending };
}
