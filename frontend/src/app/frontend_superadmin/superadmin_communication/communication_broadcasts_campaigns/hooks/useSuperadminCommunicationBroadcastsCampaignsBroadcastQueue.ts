'use client';

// RESPONSIBILITY: Owns the broadcast recipient-delivery queue lifecycle and state transitions for this leaf.
// DATA FLOW: Modal props -> queue hook -> feature delivery mutation -> validated response -> recipient state -> presentation.
// INVARIANT: Exactly one recipient is processed at a time; failures stop progression until explicit retry.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useTranslations } from 'next-intl';

import { SUPERADMIN_BROADCAST_QUEUE_STATE_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/constants/superadmin_communication_broadcasts_campaigns_broadcast.constants';
import { useSuperadminCommunicationBroadcastsCampaignsBroadcastDelivery } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/hooks/useSuperadminCommunicationBroadcastsCampaignsBroadcastDelivery';
import { createSuperadminCommunicationBroadcastsCampaignsFormApiError } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFormApiErrors';

import type {
  SuperadminBroadcastQueueRecipientState,
  SuperadminCommunicationBroadcastsBroadcastQueueModalProps,
} from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns_broadcast_queue_modal.types';

interface BroadcastQueueSessionSnapshot {
  sessionKey: string;
  currentIndex: number;
  states: Record<string, SuperadminBroadcastQueueRecipientState>;
  lastError: string | null;
}

/** Owns the delivery queue state machine; the modal remains a presentation-only view. */
export function useSuperadminCommunicationBroadcastsCampaignsBroadcastQueue({
  isOpen,
  recipients,
  broadcastId,
  onComplete,
}: Pick<SuperadminCommunicationBroadcastsBroadcastQueueModalProps, 'isOpen' | 'recipients' | 'broadcastId' | 'onComplete'>) {
  const t = useTranslations('superadmin_communication_broadcasts');
  const sessionKey = broadcastId ? `${broadcastId}:${recipients.map((recipient) => recipient.id).join(',')}` : '';
  const [snapshot, setSnapshot] = useState<BroadcastQueueSessionSnapshot | null>(null);
  const processingAttemptRef = useRef<string | null>(null);
  const { deliverRecipient } = useSuperadminCommunicationBroadcastsCampaignsBroadcastDelivery();

  const effectiveSnapshot = useMemo<BroadcastQueueSessionSnapshot>(() => {
    if (snapshot && snapshot.sessionKey === sessionKey) {
      return snapshot;
    }
    const initialStates: Record<string, SuperadminBroadcastQueueRecipientState> = {};
    for (const recipient of recipients) {
      initialStates[recipient.id] = SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.PENDING;
    }
    return {
      sessionKey,
      currentIndex: sessionKey && recipients.length > 0 ? 0 : -1,
      states: initialStates,
      lastError: null,
    };
  }, [recipients, sessionKey, snapshot]);

  const { currentIndex, states, lastError } = effectiveSnapshot;
  const isReady = Boolean(sessionKey);

  // EFFECT INTENT: sequentially delivers one pending recipient at a time when the queue modal is open.
  useEffect(() => {
    if (!isOpen || !isReady || !broadcastId || currentIndex < 0 || currentIndex >= recipients.length) return;
    const recipient = recipients[currentIndex];
    if (!recipient) return;
    const recipientState = states[recipient.id];
    if (
      recipientState === SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.QUEUED ||
      recipientState === SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.DELIVERED ||
      recipientState === SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.FAILED
    ) {
      return;
    }

    const attemptKey = `${sessionKey}:${currentIndex}`;
    if (processingAttemptRef.current === attemptKey) return;
    processingAttemptRef.current = attemptKey;

    let cancelled = false;
    void Promise.resolve().then(async () => {
      if (cancelled) {
        if (processingAttemptRef.current === attemptKey) processingAttemptRef.current = null;
        return;
      }

      setSnapshot((previous) => {
        const base = previous && previous.sessionKey === sessionKey ? previous : effectiveSnapshot;
        return {
          ...base,
          lastError: null,
          states: { ...base.states, [recipient.id]: SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.PROCESSING },
        };
      });

      try {
        const response = await deliverRecipient({ broadcastId, recipientId: recipient.id });
        if (!response.success || !response.data) {
          throw createSuperadminCommunicationBroadcastsCampaignsFormApiError(response);
        }
        const isLast = currentIndex + 1 >= recipients.length;
        const nextState =
          response.data.deliveryStatus === 'PENDING'
            ? SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.QUEUED
            : SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.DELIVERED;
        setSnapshot((previous) => {
          const base = previous && previous.sessionKey === sessionKey ? previous : effectiveSnapshot;
          return {
            ...base,
            currentIndex: isLast ? -1 : currentIndex + 1,
            states: { ...base.states, [recipient.id]: nextState },
          };
        });
        if (isLast) {
          onComplete(response.message);
        }
      } catch {
        setSnapshot((previous) => {
          const base = previous && previous.sessionKey === sessionKey ? previous : effectiveSnapshot;
          return {
            ...base,
            lastError: t('ui.action_failed_retry'),
            states: { ...base.states, [recipient.id]: SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.FAILED },
          };
        });
      } finally {
        if (processingAttemptRef.current === attemptKey) {
          processingAttemptRef.current = null;
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [broadcastId, currentIndex, deliverRecipient, effectiveSnapshot, isOpen, isReady, onComplete, recipients, sessionKey, states, t]);

  const retryRecipient = useCallback((recipientId: string) => {
    const index = recipients.findIndex((recipient) => recipient.id === recipientId);
    if (index < 0) return;
    setSnapshot((previous) => {
      const base = previous && previous.sessionKey === sessionKey ? previous : effectiveSnapshot;
      return {
        ...base,
        lastError: null,
        currentIndex: index,
        states: { ...base.states, [recipientId]: SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.PENDING },
      };
    });
  }, [effectiveSnapshot, recipients, sessionKey]);

  return { currentIndex, states, lastError, isReady, retryRecipient };
}
