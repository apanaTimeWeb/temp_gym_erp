// DATA FLOW: PT user action → dedicated mutation hook → ManagerPtAssignmentsApi → Query cache invalidation → PT UI.
'use client';

import { useMemo, useRef } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';

import { usePermissions } from '@/lib/usePermissions';

import { ManagerPtAssignmentsApi } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.api';
import { ManagerPtAssignmentsQueryKeys } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.query_keys';
import type { CreatePtAssignmentPayload } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments.types';
import { ManagerPtAssignmentsDomainError } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsDomainError';
import {
  showManagerPtAssignmentsErrorToast,
  showManagerPtAssignmentsSuccessToast,
} from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsErrorToast';
import { createManagerPtAssignmentsIdempotencyKey } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/utils/ManagerPtAssignmentsIdempotency';

/**
 * @description Owns PT assignment creation and session-completion mutations with deterministic toast feedback and scoped cache invalidation.
 * @dependencies Uses ManagerPtAssignmentsApi, ManagerPtAssignmentsQueryKeys, usePermissions, and module-local domain error, idempotency, and toast helpers.
 * @edge-case Reuses the same idempotency key per pending assignment intent until success; throws ManagerPtAssignmentsDomainError on envelope failure.
 */
export function useManagerPtAssignmentsMutations() {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const queryClient = useQueryClient();
  const { user } = usePermissions();
  const tenantId = user?.tenantId ?? null;
  const userId = user?.id ?? null;
  const scope = useMemo(() => ({ tenantId, branchId: null, userId }), [tenantId, userId]);
  const sessionKeysRef = useRef(new Map<string, string>());

  const createAssignmentMutation = useMutation({
    mutationFn: async ({ body, idempotencyKey }: { body: CreatePtAssignmentPayload; idempotencyKey: string }) => {
      const response = await ManagerPtAssignmentsApi.createAssignment(body, idempotencyKey);
      if (!response.success) {
        throw new ManagerPtAssignmentsDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response;
    },
    onSuccess: (response) => {
      showManagerPtAssignmentsSuccessToast(
        `${response.message} • ${t('TEXT_MEMBER_NOTIFIED_WHATSAPP')}`,
        'manager-pt-success',
      );
      void queryClient.invalidateQueries({ queryKey: ManagerPtAssignmentsQueryKeys.scopedAll(scope) });
    },
    onError: (error) => {
      showManagerPtAssignmentsErrorToast(error, 'manager-pt-assign-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  const markSessionMutation = useMutation({
    mutationFn: async ({ assignmentId, idempotencyKey }: { assignmentId: string; idempotencyKey: string }) => {
      const response = await ManagerPtAssignmentsApi.markSessionComplete(assignmentId, idempotencyKey);
      if (!response.success) {
        throw new ManagerPtAssignmentsDomainError(
          response.message || t('TEXT_GENERIC_ERROR'),
          response.statusCode,
          response.errorCode,
        );
      }
      return response;
    },
    onSuccess: (response) => {
      showManagerPtAssignmentsSuccessToast(response.message, 'manager-pt-success');
      void queryClient.invalidateQueries({ queryKey: ManagerPtAssignmentsQueryKeys.scopedAll(scope) });
    },
    onError: (error) => {
      showManagerPtAssignmentsErrorToast(error, 'manager-pt-session-error', t('TEXT_GENERIC_ERROR'));
    },
  });

  return {
    createAssignment: createAssignmentMutation.mutateAsync,
    assignmentSaving: createAssignmentMutation.isPending,
    handleMarkSession: async (assignmentId: string) => {
      const key = sessionKeysRef.current.get(assignmentId) ?? createManagerPtAssignmentsIdempotencyKey();
      sessionKeysRef.current.set(assignmentId, key);
      const response = await markSessionMutation.mutateAsync({ assignmentId, idempotencyKey: key });
      sessionKeysRef.current.delete(assignmentId);
      return response;
    },
    sessionSaving: markSessionMutation.isPending,
    markingId: markSessionMutation.isPending ? markSessionMutation.variables?.assignmentId : null,
  };
}
