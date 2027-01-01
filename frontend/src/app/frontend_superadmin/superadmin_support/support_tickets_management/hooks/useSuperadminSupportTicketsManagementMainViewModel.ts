'use client';

import { useState } from 'react';

import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

import { useSuperadminSupportTicketsManagement } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagement';
import { useSuperadminSupportTicketsManagementTicketMutations } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementTicketMutations';
import { useSuperadminSupportTicketsManagementStore } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/state/useSuperadminSupportTicketsManagementStore';

// DATA FLOW: Feature/API/query inputs -> useSuperadminSupportTicketsManagementMainViewModel -> owning feature view/components.
/**
 * @description Owns ticket page form state, modal triggers, query state, and mutation callbacks for the Main view.
 * @dependencies Delegates server state to feature query/mutation hooks and confirmation prompts to approved global hooks.
 * @edge-case Assignment modal state is reset on cancel or after successful assignment; repeated assignment is blocked while pending.
 */
export function useSuperadminSupportTicketsManagementMainViewModel() {
  const t = useTranslations('superadmin_support_tickets');
  const { confirm } = useConfirm();
  const [assigneeInput, setAssigneeInput] = useState('');
  const query = useSuperadminSupportTicketsManagement();
  const mutations = useSuperadminSupportTicketsManagementTicketMutations();
  const store = useSuperadminSupportTicketsManagementStore();

  const handleCloseTicket = async (ticketId: string): Promise<void> => {
    const ok = await confirm({
      title: t('ui.close_ticket_94a4dc0'),
      message: t('ui.close_ticket_confirm_message'),
      type: 'warning',
      confirmText: t('ui.close_ticket_94a4dc0'),
      cancelText: t('actions.cancel'),
    });
    if (!ok) return;

    try {
      await mutations.closeTicket(ticketId);
    } catch {
      return;
    }
  };

  const handleOpenAssign = (ticketId: string): void => {
    setAssigneeInput('');
    store.setAssignModalTicketId(ticketId);
  };

  const handleCancelAssign = (): void => {
    if (mutations.isAssigning) return;
    store.setAssignModalTicketId(null);
    setAssigneeInput('');
  };

  const handleConfirmAssign = async (): Promise<void> => {
    const ticketId = store.assignModalTicketId;
    if (!ticketId || !assigneeInput.trim() || mutations.isAssigning) return;
    try {
      await mutations.assignTicket({ ticketId, input: { assignee: assigneeInput } });
      store.setAssignModalTicketId(null);
      setAssigneeInput('');
    } catch {
      return;
    }
  };

  return {
    t,
    ...query,
    ...store,
    ...mutations,
    assigneeInput,
    setAssigneeInput,
    handleCloseTicket,
    handleOpenAssign,
    handleCancelAssign,
    handleConfirmAssign,
  };
}
