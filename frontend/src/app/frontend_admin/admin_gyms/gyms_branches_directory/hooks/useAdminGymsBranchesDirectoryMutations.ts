"use client";
// RESPONSIBILITY: TanStack Query v5 mutation hooks for branch create, update, and status toggle (zero optimistic writes).
// DATA FLOW: Form/Status modal → mutation hook → AdminBranchesApi (with Idempotency-Key) → invalidate cache + deterministic toast.

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { toast } from '@/lib/toast';
import { AdminBranchesApi } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/api/admin_gyms_branches_directory_api';
import { ADMIN_BRANCHES_QUERY_KEYS } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/constants/AdminGymsBranchesDirectoryQueryKeys';
import { getSafeBranchesDirectoryErrorMessage } from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/utils/AdminGymsBranchesDirectorySafeError';
import type {
  CreateBranchPayload,
  UpdateBranchPayload,
  UpdateBranchStatusPayload,
} from '@/app/frontend_admin/admin_gyms/gyms_branches_directory/types/AdminGymsBranchesDirectoryTypes';

/** Provides create, update, and status-transition mutations reconciled against server responses. */
export function useAdminBranchesMutations() {
  const queryClient = useQueryClient();
  const t = useTranslations();

  const createMutation = useMutation({
    mutationFn: (vars: { payload: CreateBranchPayload; idempotencyKey: string }) =>
      AdminBranchesApi.createBranch(vars.payload, vars.idempotencyKey),
    onSuccess: (res) => {
      toast.success(res.message || t('branches.modal.create_success'), { id: 'admin-branch-create-success' });
      void queryClient.invalidateQueries({ queryKey: ADMIN_BRANCHES_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(getSafeBranchesDirectoryErrorMessage(err, t('branches.modal.create_error')), {
        id: 'admin-branch-create-error',
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: (vars: { branchId: string; payload: UpdateBranchPayload; idempotencyKey: string }) =>
      AdminBranchesApi.updateBranch(vars.branchId, vars.payload, vars.idempotencyKey),
    onSuccess: (res) => {
      toast.success(res.message || t('branches.modal.update_success'), { id: 'admin-branch-update-success' });
      void queryClient.invalidateQueries({ queryKey: ADMIN_BRANCHES_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(getSafeBranchesDirectoryErrorMessage(err, t('branches.modal.update_error')), {
        id: 'admin-branch-update-error',
      });
    },
  });

  const statusMutation = useMutation({
    mutationFn: (vars: { branchId: string; payload: UpdateBranchStatusPayload; idempotencyKey: string }) =>
      AdminBranchesApi.updateBranchStatus(vars.branchId, vars.payload, vars.idempotencyKey),
    onSuccess: (res) => {
      toast.success(res.message || t('branches.status_modal.success'), { id: 'admin-branch-status-success' });
      void queryClient.invalidateQueries({ queryKey: ADMIN_BRANCHES_QUERY_KEYS.all });
    },
    onError: (err) => {
      toast.error(getSafeBranchesDirectoryErrorMessage(err, t('branches.status_modal.error')), {
        id: 'admin-branch-status-error',
      });
    },
  });

  return { createMutation, updateMutation, statusMutation };
}
