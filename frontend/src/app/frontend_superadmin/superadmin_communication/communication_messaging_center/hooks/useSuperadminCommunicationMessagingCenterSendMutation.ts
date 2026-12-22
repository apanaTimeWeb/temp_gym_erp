'use client';

// RESPONSIBILITY: Owns outbound tenant-message mutation, UUIDv4 idempotency, and scoped message-list cache reconciliation.
import { useMemo, useRef } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { superadminMessagingApi } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center.api';
import {
  SUPERADMIN_COMMUNICATION_MESSAGING_QUERY_KEYS,
  type SuperadminCommunicationMessagingScope,
} from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/api/superadmin_communication_messaging_center.query_keys';
import { createSuperadminCommunicationMessagingFormApiError } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/utils/SuperadminCommunicationMessagingCenterFormApiErrors';

/**
 * @description Sends a tenant-scoped messaging request through the feature API and reconciles only the active actor/tenant cache.
 * @dependencies Uses the messaging API facade, idempotency-key lifecycle, and TanStack Query cache.
 * @edge-case Keeps one key per send intent, surfaces safe failure handling, and invalidates scoped lists only after authoritative success.
 */
export function useSuperadminCommunicationMessagingCenterSendMutation(
  scope?: SuperadminCommunicationMessagingScope | string | null,
) {
  const queryClient = useQueryClient();
  const scopedMessagesKey = useMemo(
    () => SUPERADMIN_COMMUNICATION_MESSAGING_QUERY_KEYS.scopedMessages(scope),
    [scope],
  );
  const idempotencyKeyRef = useRef<{ fingerprint: string; key: string } | null>(null);
  return useMutation({
    mutationFn: async (payload: Parameters<typeof superadminMessagingApi.sendMessage>[0]) => {
      const fingerprint = JSON.stringify(payload);
      if (!idempotencyKeyRef.current || idempotencyKeyRef.current.fingerprint !== fingerprint) {
        idempotencyKeyRef.current = { fingerprint, key: crypto.randomUUID() };
      }
      const response = await superadminMessagingApi.sendMessage(payload, idempotencyKeyRef.current.key);
      if (!response.success) throw createSuperadminCommunicationMessagingFormApiError(response);
      return response;
    },
    onSuccess: () => {
      idempotencyKeyRef.current = null;
      void queryClient.invalidateQueries({ queryKey: scopedMessagesKey });
    },
  });
}
