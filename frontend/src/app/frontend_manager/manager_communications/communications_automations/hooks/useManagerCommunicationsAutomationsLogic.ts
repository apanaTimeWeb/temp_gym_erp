// DATA FLOW: Automation query + update mutation → automation editor UI.
'use client';
import { useManagerCommunicationsCampaignsMutations } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsMutations';
import { useAutomationsTenantScope, useManagerCommunicationsCampaignsQueries } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsQueries';

export function useManagerCommunicationsCampaignsLogic() {
  const scope = useAutomationsTenantScope();
  const {
    automations,
    automationsLoading,
    automationsError,
    automationsErrorValue,
    retryAutomations,
  } = useManagerCommunicationsCampaignsQueries(scope);
  const { automationMutation, updateAutomation, updatingId } = useManagerCommunicationsCampaignsMutations(scope);
  return {
    automations,
    automationsLoading,
    automationsError,
    automationsErrorValue,
    retryAutomations,
    updateAutomation,
    isUpdatingAutomation: automationMutation.isPending,
    updatingId,
  };
}
