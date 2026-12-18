// DATA FLOW: Selected churn member + tier → composer state hook → churn-recovery composer UI → message/channel action.
'use client';

import { useState } from 'react';

import { CANCELLATIONS_WIN_BACK_TEMPLATES, COMM_CHANNEL_VALUES } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_shared.constants';
import type { CommChannel, WinBackTemplateTier } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_communications_churn_recovery.types';

/**
 * @description Owns the churn-recovery composer draft and resets it synchronously when the selected member or default tier changes.
 * @dependencies Module-owned win-back templates and channel constants.
 * @edge-case Reinitializes draft content cleanly without an effect cascade whenever memberId or defaultTier changes.
 */
export function useManagerCommunicationsCampaignsChurnRecoveryComposerState(member: unknown, defaultTier: WinBackTemplateTier) {
  const memberId = member && typeof member === 'object' && 'memberId' in member ? String((member as { memberId?: unknown }).memberId ?? '') : '';
  const contextKey = `${memberId}:${defaultTier}`;

  const [prevContextKey, setPrevContextKey] = useState(contextKey);
  const [channel, setChannel] = useState<CommChannel>(COMM_CHANNEL_VALUES[0]);
  const [tier, setTier] = useState<WinBackTemplateTier>(defaultTier);
  const [message, setMessage] = useState(CANCELLATIONS_WIN_BACK_TEMPLATES[defaultTier].message);
  const [subject, setSubject] = useState(CANCELLATIONS_WIN_BACK_TEMPLATES[defaultTier].subject);

  if (contextKey !== prevContextKey) {
    const template = CANCELLATIONS_WIN_BACK_TEMPLATES[defaultTier];
    setPrevContextKey(contextKey);
    setTier(defaultTier);
    setMessage(template.message);
    setSubject(template.subject);
    setChannel(COMM_CHANNEL_VALUES[0]);
  }

  const handleTierChange = (newTier: WinBackTemplateTier) => {
    setTier(newTier);
    const template = CANCELLATIONS_WIN_BACK_TEMPLATES[newTier];
    setMessage(template.message);
    setSubject(template.subject);
  };

  return { channel, setChannel, tier, setTier, message, setMessage, subject, setSubject, handleTierChange };
}
