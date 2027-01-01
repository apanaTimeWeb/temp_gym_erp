// DATA FLOW: Compose UI state + verified session scope → recipient query + idempotent send mutation → Compose UI.
'use client';
import { useCallback, useEffect, useRef } from 'react';

import { COMM_MESSAGE_TEMPLATES, COMM_SEGMENT_OPTIONS } from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns_shared.constants';
import { useManagerCommunicationsCampaignsMutations } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeMutations';
import { useManagerCommunicationsCampaignsQueries } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeQueries';
import { useManagerCommunicationsCampaignsStore } from '@/app/frontend_manager/manager_communications/communications_compose/state/useManagerCommunicationsComposeStore';
import type { CommFormValues, CommSegment } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

/**
 * @description Coordinates selected segment/channel, recipient lookup, template defaults, scope-switch cleanup, and idempotent campaign submission.
 * @dependencies Uses the compose Zustand store, query/mutation hooks, and segment/template constants.
 * @edge-case Resets transient store selections when the authenticated tenant/branch/user scope switches.
 */
export function useManagerCommunicationsCampaignsLogic() {
  const store = useManagerCommunicationsCampaignsStore();
  const {
    scope,
    segmentRecipients,
    loadingRecipients,
    recipientsError,
    recipientsErrorValue,
    retryRecipients,
  } = useManagerCommunicationsCampaignsQueries(store.selectedSegment);

  const scopeKey = `${scope.tenantId ?? 'anon-tenant'}|${scope.branchId ?? 'all'}|${scope.userId ?? 'anon'}`;
  const prevScopeKeyRef = useRef(scopeKey);
  const resetUi = store.resetComposeUi;

  // EFFECT: Clear transient channel/segment selection whenever authenticated tenant/branch/user scope switches.
  useEffect(() => {
    if (prevScopeKeyRef.current !== scopeKey) {
      prevScopeKeyRef.current = scopeKey;
      resetUi();
    }
  }, [resetUi, scopeKey]);

  const { sendMutation, sendCampaign } = useManagerCommunicationsCampaignsMutations(scope);
  const handleSegmentChange = useCallback((segment: CommSegment) => store.setSelectedSegment(segment), [store]);

  const handleSend = useCallback(async (form: CommFormValues): Promise<boolean> => {
    const segmentLabel = COMM_SEGMENT_OPTIONS.find((option) => option.value === store.selectedSegment)?.label ?? store.selectedSegment;
    return sendCampaign({
      ...form,
      segment: store.selectedSegment,
      subject: form.subject ?? '',
      recipientCount: segmentRecipients.length,
      segmentLabel,
    });
  }, [segmentRecipients.length, sendCampaign, store.selectedSegment]);

  return {
    selectedSegment: store.selectedSegment,
    selectedChannel: store.selectedChannel,
    setSelectedChannel: store.setSelectedChannel,
    templateDefaults: COMM_MESSAGE_TEMPLATES[store.selectedSegment],
    handleSegmentChange,
    segmentRecipients,
    loadingRecipients,
    recipientsError,
    recipientsErrorValue,
    retryRecipients,
    handleSend,
    sending: sendMutation.isPending,
  };
}
