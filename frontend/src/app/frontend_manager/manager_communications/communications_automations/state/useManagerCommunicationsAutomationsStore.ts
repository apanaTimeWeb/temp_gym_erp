// DATA FLOW: Feature-owned UI actions → module-scoped Zustand state → selectors → module-owned components.
import { create } from 'zustand';

import type { CommSegment, CommChannel } from '@/app/frontend_manager/manager_communications/communications_automations/types/manager_communications_communications_automations.types';

interface ManagerCommunicationsCampaignsStore {
  selectedSegment: CommSegment;
  setSelectedSegment: (segment: CommSegment) => void;
  selectedChannel: CommChannel;
  setSelectedChannel: (channel: CommChannel) => void;
  resetComposer: () => void;
  isChurnComposerOpen: boolean;
  selectedChurnedMemberId: string | null;
  openChurnComposer: (memberId: string) => void;
  closeChurnComposer: () => void;
}

/**
 * @description Holds transient client-only UI state for the communications_automations leaf (zero server/API cache).
 * @edge-case Preserves existing public store fields for backward compatibility; automations server records stay in TanStack Query.
 */
export const useManagerCommunicationsCampaignsStore = create<ManagerCommunicationsCampaignsStore>((set) => ({
  selectedSegment: 'expiring_7_days',
  setSelectedSegment: (selectedSegment) => set({ selectedSegment }),
  selectedChannel: 'whatsapp',
  setSelectedChannel: (selectedChannel) => set({ selectedChannel }),
  resetComposer: () => set({ selectedSegment: 'expiring_7_days', selectedChannel: 'whatsapp' }),
  isChurnComposerOpen: false,
  selectedChurnedMemberId: null,
  openChurnComposer: (memberId) => set({ isChurnComposerOpen: true, selectedChurnedMemberId: memberId }),
  closeChurnComposer: () => set({ isChurnComposerOpen: false, selectedChurnedMemberId: null }),
}));
