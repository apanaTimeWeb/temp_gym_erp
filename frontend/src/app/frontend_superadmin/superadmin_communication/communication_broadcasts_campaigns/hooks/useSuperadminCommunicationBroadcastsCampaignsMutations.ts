'use client';
import { useMemo } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslations as useFeedbackTranslations } from 'next-intl';
import { usePermissions } from '@/lib/usePermissions';
import { toast } from '@/lib/toast';

import { broadcastsApi } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.api';
import { SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/api/superadmin_communication_broadcasts_campaigns.query_keys';
import { SUPERADMIN_BROADCAST_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/constants/superadmin_communication_broadcasts_campaigns_broadcast.constants';
import { resolveSuperadminCommunicationBroadcastsCampaignsFeedback } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFeedback';
import {
  applySuperadminCommunicationBroadcastsCampaignsFormApiErrors,
  createSuperadminCommunicationBroadcastsCampaignsFormApiError,
  sanitizeSuperadminCommunicationBroadcastsMessage,
} from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFormApiErrors';

import type { BroadcastFormData, Broadcast, SuperadminCommunicationBroadcastsTenant } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns.types';
import type { ApiResponse } from '@/lib/api';
import type { UseFormReturn } from 'react-hook-form';

interface BroadcastMutationsParams {
  setIsModalOpen: (val: boolean) => void;
  setEditingId: (val: string | null) => void;
  form: UseFormReturn<BroadcastFormData>;
  gyms: SuperadminCommunicationBroadcastsTenant[];
  setQueueBroadcastId: (val: string | null) => void;
  setQueueRecipients: (val: { id: string; name: string; phone: string }[]) => void;
  setQueueTitle: (val: string) => void;
  setQueueModalOpen: (val: boolean) => void;
}

const BROADCAST_FIELDS = ['title', 'content', 'targetGymIds', 'status', 'scheduledDate'] as const;

// DATA FLOW: Superadmin UI -> useSuperadminCommunicationBroadcastsCampaignsMutations -> scoped Broadcasts cache invalidation.
export const useSuperadminCommunicationBroadcastsCampaignsMutations = ({
  setIsModalOpen, setEditingId, form, gyms, setQueueRecipients, setQueueBroadcastId, setQueueTitle, setQueueModalOpen,
}: BroadcastMutationsParams) => {
  const feedback = useFeedbackTranslations('superadmin_communication_broadcasts');
  const { user } = usePermissions();
  const queryClient = useQueryClient();
  const scope = useMemo(() => ({ tenantId: user?.tenantId ?? null, userId: user?.id ?? null, role: user?.role ?? null }), [user?.id, user?.role, user?.tenantId]);
  const scopedAllKey = useMemo(() => SUPERADMIN_COMMUNICATION_BROADCASTS_QUERY_KEYS.scopedAll(scope), [scope]);
  const invalidateBroadcasts = () => queryClient.invalidateQueries({ queryKey: scopedAllKey });

  const openQueue = (broadcast: Broadcast) => {
    const targetGymIds = broadcast.targetGymIds || [];
    const selectedGyms = targetGymIds.length ? (gyms?.filter((g) => targetGymIds.includes(g.id)) || []) : (gyms || []);
    setQueueRecipients(selectedGyms.map((g) => ({ id: g.id, name: g.name, phone: g.phone || 'N/A' })));
    setQueueBroadcastId(broadcast.id);
    setQueueTitle(broadcast.title);
    setQueueModalOpen(true);
  };

  const handleSaveSuccess = async (res: ApiResponse<Broadcast>, status: BroadcastFormData['status'] | undefined, toastId: string, errToastId: string, clearEdit: boolean, openQueueOnSuccess?: boolean) => {
    if (!res.success || !res.data) {
      toast.error(sanitizeSuperadminCommunicationBroadcastsMessage(res.message, res.statusCode, feedback('errors.unexpected')), { id: errToastId });
      return;
    }
    await invalidateBroadcasts();
    setIsModalOpen(false);
    if (clearEdit) setEditingId(null);
    form.reset();
    // Honor explicit openQueueOnSuccess=false when editing an already-SENT broadcast so the delivery queue does not re-open.
    const shouldOpenQueue = openQueueOnSuccess ?? (status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT);
    if (shouldOpenQueue) {
      openQueue(res.data);
    } else {
      toast.success(res.message?.trim() || feedback('ui.broadcast_saved_success'), { id: toastId });
    }
  };

  const createMutation = useMutation({
    mutationFn: async ({ data, idempotencyKey }: { data: BroadcastFormData; idempotencyKey: string; openQueueOnSuccess?: boolean }) => {
      const response = await broadcastsApi.createBroadcast(data, idempotencyKey);
      if (!response.success || !response.data) throw createSuperadminCommunicationBroadcastsCampaignsFormApiError(response);
      return response;
    },
    onSuccess: (res: ApiResponse<Broadcast>, variables) =>
      handleSaveSuccess(res, variables.data.status, 'superadmin-toast-31b3e26cea', 'superadmin-toast-a262452314', false, variables.openQueueOnSuccess),
    onError: (error: Error) => {
      applySuperadminCommunicationBroadcastsCampaignsFormApiErrors(error, form.setError, BROADCAST_FIELDS);
      toast.error(resolveSuperadminCommunicationBroadcastsCampaignsFeedback(error, feedback('errors.unexpected')), { id: 'superadmin-toast-703cf4178b' });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data, idempotencyKey }: { id: string; data: Partial<BroadcastFormData>; idempotencyKey: string; openQueueOnSuccess?: boolean }) =>
      broadcastsApi.updateBroadcast(id, data, idempotencyKey).then((response) => {
        if (!response.success || !response.data) throw createSuperadminCommunicationBroadcastsCampaignsFormApiError(response);
        return response;
      }),
    onSuccess: (res: ApiResponse<Broadcast>, variables) =>
      handleSaveSuccess(res, variables.data.status, 'superadmin-toast-f944ba3197', 'superadmin-toast-158990c2be', true, variables.openQueueOnSuccess),
    onError: (error: Error) => {
      applySuperadminCommunicationBroadcastsCampaignsFormApiErrors(error, form.setError, BROADCAST_FIELDS);
      toast.error(resolveSuperadminCommunicationBroadcastsCampaignsFeedback(error, feedback('errors.unexpected')), { id: 'superadmin-toast-46f7e97dc8' });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, idempotencyKey }: { id: string; idempotencyKey: string }) => {
      const response = await broadcastsApi.deleteBroadcast(id, idempotencyKey);
      if (!response.success) throw createSuperadminCommunicationBroadcastsCampaignsFormApiError(response);
      return response;
    },
    onSuccess: async (res: ApiResponse<Record<string, unknown>>) => {
      if (res.success) {
        await invalidateBroadcasts();
        toast.success(res.message?.trim() || feedback('ui.broadcast_deleted_success'), { id: 'superadmin-toast-1ab4bc4752' });
      } else {
        toast.error(sanitizeSuperadminCommunicationBroadcastsMessage(res.message, res.statusCode, feedback('errors.unexpected')), { id: 'superadmin-toast-3edb8dabdf' });
      }
    },
    onError: (error: Error) => {
      toast.error(resolveSuperadminCommunicationBroadcastsCampaignsFeedback(error, feedback('errors.unexpected')), { id: 'superadmin-toast-809e8c4528' });
    },
  });

  return { createMutation, updateMutation, deleteMutation, openQueue, isMutating: createMutation.isPending || updateMutation.isPending || deleteMutation.isPending };
};
