// DATA FLOW: Automation query + update mutation → automation editor UI.
'use client';
import { useManagerCommunicationsCampaignsMutations } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsMutations';
import { useManagerCommunicationsCampaignsQueries } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsQueries';

export function useManagerCommunicationsCampaignsLogic() {
  const {
    automations,
    automationsLoading,
    automationsError,
    automationsErrorValue,
    retryAutomations,
  } = useManagerCommunicationsCampaignsQueries();
  const { automationMutation, updateAutomation } = useManagerCommunicationsCampaignsMutations();
  return {
    automations,
    automationsLoading,
    automationsError,
    automationsErrorValue,
    retryAutomations,
    updateAutomation,
    isUpdatingAutomation: automationMutation.isPending,
  };
}
