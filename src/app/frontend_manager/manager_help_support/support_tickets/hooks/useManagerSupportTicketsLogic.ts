// DATA FLOW: TanStack Query + UI store → useManagerSupportTicketsLogic → ManagerSupportTicketsMain.
'use client';
import { useRef, useState } from 'react';

import { ManagerInfrastructureIdempotency } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureIdempotency';
import { useManagerSupportTicketsQueries } from '@/app/frontend_manager/manager_help_support/support_tickets/hooks/useManagerSupportTicketsQueries';
import { useManagerSupportTicketsMutations } from '@/app/frontend_manager/manager_help_support/support_tickets/hooks/useManagerSupportTicketsMutations';
import { useManagerSupportTicketsUiStore } from '@/app/frontend_manager/manager_help_support/support_tickets/state/useManagerSupportTicketsUiStore';
import type { CreateSupportTicketFormValues, ReplySupportTicketFormValues } from '@/app/frontend_manager/manager_help_support/support_tickets/schemas/manager_support_tickets.schemas';
import type { SupportTicket } from '@/app/frontend_manager/manager_help_support/support_tickets/types/manager_support_tickets.types';

/**
 * @description Orchestrates live queries, search filtering, idempotent create/reply actions, and selected drawer resolution.
 * @dependencies Uses queries, mutations, UI store, and UUIDv4 idempotency helper.
 * @edge-case Reuses the same Idempotency-Key across failed retries for the same payload; surfaces create/reply submission errors cleanly.
 */
export function useManagerSupportTicketsLogic() {
  const ui = useManagerSupportTicketsUiStore();
  const { ticketsQuery, kpisQuery } = useManagerSupportTicketsQueries(ui.statusFilter, ui.categoryFilter);
  const mutations = useManagerSupportTicketsMutations();
  const createKeyRef = useRef<{ signature: string; key: string } | null>(null);
  const replyKeyByTicketRef = useRef(new Map<string, { signature: string; key: string }>());
  const [createError, setCreateError] = useState<unknown>(null);
  const [replyError, setReplyError] = useState<unknown>(null);

  const rawTickets = ticketsQuery.data ?? [];
  const tickets = rawTickets.filter((t) => {
    if (!ui.search.trim()) return true;
    const q = ui.search.trim().toLowerCase();
    return (
      t.ticketNumber.toLowerCase().includes(q) ||
      t.subject.toLowerCase().includes(q) ||
      t.description.toLowerCase().includes(q) ||
      t.category.toLowerCase().includes(q)
    );
  });

  const selectedTicket: SupportTicket | null =
    ui.selectedTicketId ? rawTickets.find((item) => item.id === ui.selectedTicketId) ?? null : null;

  const setSelectedTicket = (ticket: SupportTicket | null) => {
    setReplyError(null);
    ui.setSelectedTicketId(ticket ? ticket.id : null);
  };

  const handleCreateTicket = async (values: CreateSupportTicketFormValues): Promise<boolean> => {
    setCreateError(null);
    try {
      const signature = JSON.stringify(values);
      const existing = createKeyRef.current;
      const idempotencyKey = existing?.signature === signature ? existing.key : ManagerInfrastructureIdempotency();
      createKeyRef.current = { signature, key: idempotencyKey };
      await mutations.createTicket({ values, idempotencyKey });
      if (createKeyRef.current?.key === idempotencyKey) createKeyRef.current = null;
      ui.setIsCreateModalOpen(false);
      return true;
    } catch (submissionError) {
      setCreateError(submissionError);
      return false;
    }
  };

  const handleSendReply = async (ticketId: string, values: ReplySupportTicketFormValues): Promise<boolean> => {
    setReplyError(null);
    try {
      const signature = values.message.trim();
      const existing = replyKeyByTicketRef.current.get(ticketId);
      const idempotencyKey = existing?.signature === signature ? existing.key : ManagerInfrastructureIdempotency();
      replyKeyByTicketRef.current.set(ticketId, { signature, key: idempotencyKey });
      await mutations.sendReply({ ticketId, values, idempotencyKey });
      if (replyKeyByTicketRef.current.get(ticketId)?.key === idempotencyKey) {
        replyKeyByTicketRef.current.delete(ticketId);
      }
      return true;
    } catch (submissionError) {
      setReplyError(submissionError);
      return false;
    }
  };

  const reload = () => {
    void ticketsQuery.refetch();
    void kpisQuery.refetch();
  };

  const hasActiveFilters = Boolean(ui.search.trim() || ui.statusFilter !== 'ALL' || ui.categoryFilter !== 'ALL');
  const clearFilters = () => {
    ui.setSearch('');
    ui.setStatusFilter('ALL');
    ui.setCategoryFilter('ALL');
  };

  return {
    tickets,
    kpis: kpisQuery.data,
    isPending: ticketsQuery.isPending,
    isError: ticketsQuery.isError,
    error: ticketsQuery.error ?? null,
    kpisPending: kpisQuery.isPending,
    kpisError: kpisQuery.isError ? kpisQuery.error : null,
    reload,
    statusFilter: ui.statusFilter,
    setStatusFilter: ui.setStatusFilter,
    categoryFilter: ui.categoryFilter,
    setCategoryFilter: ui.setCategoryFilter,
    search: ui.search,
    setSearch: ui.setSearch,
    hasActiveFilters,
    clearFilters,
    isCreateModalOpen: ui.isCreateModalOpen,
    setIsCreateModalOpen: (open: boolean) => {
      if (open) setCreateError(null);
      ui.setIsCreateModalOpen(open);
    },
    selectedTicket,
    setSelectedTicket,
    handleCreateTicket,
    handleSendReply,
    createError,
    replyError,
    isCreating: mutations.isCreating,
    isReplying: mutations.isReplying,
  };
}
