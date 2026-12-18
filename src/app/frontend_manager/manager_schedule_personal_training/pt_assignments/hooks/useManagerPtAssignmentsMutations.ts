// DATA FLOW: PT user action → dedicated mutation hook → ManagerPtAssignmentsApi → Query cache invalidation → PT UI.
'use client';
import { useRef } from 'react';
import { useTranslations } from 'next-intl';

import { useQueryClient, useMutation } from '@tanstack/react-query';

import { getUser } from '@/lib/api';

import { ManagerInfrastructureDomainError } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureDomainError';
import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { ManagerInfrastructureShowErrorToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowErrorToast';
import { ManagerInfrastructureShowSuccessToast } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureShowSuccessToast';

import { ManagerPtAssignmentsApi } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.api';
import { ManagerPtAssignmentsQueryKeys } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/api/manager_pt_assignments.query_keys';
import type { CreatePtAssignmentPayload } from '@/app/frontend_manager/manager_schedule_personal_training/pt_assignments/types/manager_pt_assignments.types';

/**
 * @description Owns PT assignment creation and session-completion mutations with success/error feedback and cache invalidation.
 * @dependencies Uses ManagerPtAssignmentsApi, ManagerPtAssignmentsQueryKeys, ManagerInfrastructureDomainError, idempotency and toast infrastructure.
 * @edge-case Generates the idempotency key at the action boundary for each new user intent; throws ManagerInfrastructureDomainError on failed responses.
 */
export function useManagerPtAssignmentsMutations() {
  const t = useTranslations('MANAGER_PT_ASSIGNMENTS');
  const queryClient = useQueryClient();
  const user = getUser();
  const scope = { tenantId: user?.tenantId ?? null, userId: user?.id ?? null };
  const sessionKeysRef = useRef(new Map<string, string>());
  const createAssignmentMutation = useMutation({
    mutationFn: async ({ body, idempotencyKey }: { body: CreatePtAssignmentPayload; idempotencyKey: string }) => {
      const response = await ManagerPtAssignmentsApi.createAssignment(body, idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response;
    },
    onSuccess: (response) => {
      ManagerInfrastructureShowSuccessToast(`${response.message} • ${t('TEXT_MEMBER_NOTIFIED_WHATSAPP')}`, 'manager-pt-success');
      void queryClient.invalidateQueries({ queryKey: ManagerPtAssignmentsQueryKeys.scopedAll(scope) });
    },
    onError: (error) => ManagerInfrastructureShowErrorToast(error, 'manager-pt-assign-error'),
  });
  const markSessionMutation = useMutation({
    mutationFn: async ({ assignmentId, idempotencyKey }: { assignmentId: string; idempotencyKey: string }) => {
      const response = await ManagerPtAssignmentsApi.markSessionComplete(assignmentId, idempotencyKey);
      if (!response.success) throw new ManagerInfrastructureDomainError(response.message || t('TEXT_GENERIC_ERROR'));
      return response;
    },
    onSuccess: (response) => {
      ManagerInfrastructureShowSuccessToast(response.message, 'manager-pt-success');
      void queryClient.invalidateQueries({ queryKey: ManagerPtAssignmentsQueryKeys.scopedAll(scope) });
    },
    onError: (error) => ManagerInfrastructureShowErrorToast(error, 'manager-pt-session-error'),
  });
  return {
    createAssignment: createAssignmentMutation.mutateAsync,
    assignmentSaving: createAssignmentMutation.isPending,
    handleMarkSession: async (assignmentId: string) => { const key = sessionKeysRef.current.get(assignmentId) ?? ManagerInfrastructureIdempotency(); sessionKeysRef.current.set(assignmentId, key); const response = await markSessionMutation.mutateAsync({ assignmentId, idempotencyKey: key }); sessionKeysRef.current.delete(assignmentId); return response; },
    sessionSaving: markSessionMutation.isPending,
    markingId: markSessionMutation.isPending ? markSessionMutation.variables?.assignmentId : null,
  };
}
