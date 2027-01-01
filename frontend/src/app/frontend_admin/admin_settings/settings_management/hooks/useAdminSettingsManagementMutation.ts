"use client";
// RESPONSIBILITY: Owns one Admin Settings section mutation lifecycle while the caller owns form state.
// DATA FLOW: Settings form submission → mutation hook → AdminSettingsApi → TanStack Query invalidation → Settings UI and backend feedback.

import { useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/lib/usePermissions';
import {
  ADMIN_SETTINGS_QUERY_KEYS,
  type AdminSettingsManagementTenantScope,
} from '@/app/frontend_admin/admin_settings/settings_management/constants/AdminSettingsManagementQueryKeys';
import { adminToast } from '@/app/frontend_admin/admin_settings/settings_management/components/feedback/AdminSettingsManagementToastService';
import { createAdminIdempotencyKey } from '@/app/frontend_admin/admin_settings/settings_management/utils/AdminSettingsManagementCreateIdempotencyKey';
import type { FieldValues } from 'react-hook-form';
import type { AdminSettingsMutationSubmit, AdminSettingsMutationVariables } from '@/app/frontend_admin/admin_settings/settings_management/types/AdminSettingsManagementMutationTypes';

/** @description useAdminSettingsMutation: Owns one Admin Settings section mutation lifecycle while the caller owns form state. @dependencies Consumes AdminSettingsQueryKeys, AdminNavigationLayoutToastService, AdminNavigationLayoutBackendMessage. @edge-case Preserves documented loading, empty, error, permission, and recovery behavior without owning presentation. @param submit - Input consumed by this hook as declared by its TypeScript signature. @param toastId - Input consumed by this hook as declared by its TypeScript signature. @returns The hook’s typed data, state, actions, and recovery handlers. */
export function useAdminSettingsMutation<TFormValues extends FieldValues>(submit: AdminSettingsMutationSubmit<TFormValues>, toastId: string) {
  const t = useTranslations();
  const { user } = usePermissions();
  const tenantScope = useMemo<AdminSettingsManagementTenantScope>(
    () => ({ tenantId: user?.tenantId, branchId: undefined, role: user?.role, userId: user?.id ?? user?.email }),
    [user?.tenantId, user?.role, user?.id, user?.email],
  );
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (variables: AdminSettingsMutationVariables<TFormValues> | TFormValues) => {
      if (variables && typeof variables === 'object' && 'data' in variables && 'idempotencyKey' in variables) {
        return submit((variables as AdminSettingsMutationVariables<TFormValues>).data, (variables as AdminSettingsMutationVariables<TFormValues>).idempotencyKey);
      }
      return submit(variables as TFormValues, createAdminIdempotencyKey());
    },
    onSuccess: (res) => {
      adminToast.success(res.message, toastId);
      void queryClient.invalidateQueries({ queryKey: ADMIN_SETTINGS_QUERY_KEYS.scopedAll(tenantScope) });
    },
    onError: () => adminToast.error(t('settings.AdminRepair.requestFailed'), toastId),
  });
}
