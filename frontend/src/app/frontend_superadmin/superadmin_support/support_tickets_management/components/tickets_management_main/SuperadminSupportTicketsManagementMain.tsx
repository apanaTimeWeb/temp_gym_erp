// RESPONSIBILITY: Renders and orchestrates SuperadminSupportTicketsMain for the owning Superadmin feature module; presentation stays free of direct API calls.
'use client';

import Pagination from '@/components/ui/Pagination';

import { SuperadminSupportTicketsManagementErrorBoundary } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/SuperadminSupportTicketsManagementErrorBoundary';
import SuperadminSupportTicketsHeader from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/tickets_management_header/SuperadminSupportTicketsManagementHeader';
import SuperadminSupportTicketsManagementAssignModal from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/tickets_management_modals/SuperadminSupportTicketsManagementAssignModal';
import SuperadminSupportTicketsDetailModal from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/tickets_management_modals/SuperadminSupportTicketsManagementDetailModal';
import SuperadminSupportTicketsReplyModal from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/tickets_management_reply_modal/SuperadminSupportTicketsManagementReplyModal';
import SuperadminSupportTicketsTable from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/tickets_management_table/SuperadminSupportTicketsManagementTable';
import { useSuperadminSupportTicketsManagementMainViewModel } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementMainViewModel';

const SKELETON_CARD_KEYS = ['kpi-1', 'kpi-2', 'kpi-3', 'kpi-4'] as const;
const SKELETON_FILTER_KEYS = ['filter-1', 'filter-2', 'filter-3'] as const;
const SKELETON_ROW_KEYS = ['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6', 'row-7'] as const;

/**
 * @description Composes the Tickets page from feature-owned query, mutation, store, and modal state; contains no API or business orchestration.
 * @dependencies Delegates domain behavior to the feature-local dependencies imported by this file.
 * @state Keeps server state in TanStack Query and module UI state in the owning feature state layer where applicable.
 * @edge-cases Preserves documented loading, empty, error, disabled, cancellation, retry, and repeated-action behavior.
 */
export default function SuperadminSupportTicketsManagementMain() {
  const vm = useSuperadminSupportTicketsManagementMainViewModel();

  if (vm.isPending) {
    return (
      <div
        className="space-y-6"
        aria-busy="true"
        aria-label={vm.t('ui.loading_tickets')}
        data-testid="superadmin_support_tickets-superadmin-tickets-main-page"
      >
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="h-8 w-48 rounded bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-11 w-64 rounded bg-skeleton-highlight motion-safe:animate-pulse" />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SKELETON_CARD_KEYS.map((key) => (
            <div key={key} className="h-24 rounded-xl border border-border bg-card motion-safe:animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {SKELETON_FILTER_KEYS.map((key) => (
            <div key={key} className="h-11 rounded bg-skeleton-base motion-safe:animate-pulse" />
          ))}
        </div>
        <div className="space-y-3 rounded-xl border border-border bg-card p-4">
          {SKELETON_ROW_KEYS.map((key) => (
            <div key={key} className="h-12 rounded bg-skeleton-base motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (vm.isError) {
    return (
      <div
        className="space-y-3 rounded-xl border border-danger bg-danger-bg p-8 text-center"
        role="alert"
        data-testid="superadmin_support_tickets-superadmin-tickets-main-superadmin_support_tickets-main-error"
      >
        <p className="text-danger-text">{vm.t('ui.tickets_could_not_be_loaded_3f9e2c1')}</p>
        <button
          type="button"
          onClick={() => { void vm.refetch(); }}
          className="min-h-11 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          data-testid="superadmin_support_tickets-superadmin-tickets-main-superadmin_support_tickets-main-retry"
        >
          {vm.t('ui.try_again_bb14de8')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="superadmin_support_tickets-superadmin-tickets-main-page-ready">
      {vm.closeError ? (
        <p
          role="alert"
          className="rounded-lg border border-danger bg-danger-bg px-4 py-3 text-sm text-danger-text"
          data-testid="superadmin_support_tickets-superadmin-tickets-main-close-error"
        >
          {vm.t('ui.action_failed_retry')}
        </p>
      ) : null}

      <SuperadminSupportTicketsHeader
        search={vm.search}
        setSearch={vm.setSearch}
        showFilter={vm.showFilter}
        setShowFilter={vm.setShowFilter}
        statusFilter={vm.statusFilter}
        setStatusFilter={vm.setStatusFilter}
        priorityFilter={vm.priorityFilter}
        setPriorityFilter={vm.setPriorityFilter}
        onFilterChange={() => vm.setCurrentPage(1)}
      />

      <div className="relative bg-card border border-border rounded-2xl shadow-card overflow-hidden flex flex-col min-h-96">
        <SuperadminSupportTicketsManagementErrorBoundary variant="inline">
          <SuperadminSupportTicketsTable
            tickets={vm.paginatedTickets}
            onInspect={vm.setDetailModalTicketId}
            onReply={vm.setReplyModalTicketId}
            onClose={vm.handleCloseTicket}
            onAssign={vm.handleOpenAssign}
          />
        </SuperadminSupportTicketsManagementErrorBoundary>
        <div className="border-t border-border px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between bg-card">
          <p className="text-xs text-text-secondary" aria-live="polite">
            {vm.t('ui.showing_page', { page: vm.currentPage, total: vm.totalPages })}
          </p>
          <Pagination
            currentPage={vm.currentPage}
            totalPages={vm.totalPages}
            onPageChange={vm.setCurrentPage}
            data-testid="superadmin_support_tickets-superadmin-tickets-main-superadmin-tickets-main-pagination"
          />
        </div>
      </div>

      <SuperadminSupportTicketsDetailModal
        ticketId={vm.detailModalTicketId}
        onClose={() => vm.setDetailModalTicketId(null)}
        onReply={(ticketId) => {
          vm.setDetailModalTicketId(null);
          vm.setReplyModalTicketId(ticketId);
        }}
      />

      <SuperadminSupportTicketsReplyModal
        isOpen={Boolean(vm.replyModalTicketId)}
        onClose={() => vm.setReplyModalTicketId(null)}
        ticketId={vm.replyModalTicketId}
      />

      <SuperadminSupportTicketsManagementAssignModal
        ticketId={vm.assignModalTicketId}
        assigneeInput={vm.assigneeInput}
        onAssigneeChange={vm.setAssigneeInput}
        onCancel={vm.handleCancelAssign}
        onConfirm={vm.handleConfirmAssign}
        isAssigning={vm.isAssigning}
        assignError={vm.assignError}
      />

      {vm.isClosing ? (
        <span
          className="sr-only"
          role="status"
          data-testid="superadmin_support_tickets-superadmin-tickets-main-superadmin_support_tickets-main-closing"
        >
          {vm.t('ui.updating_ticket_3a86874')}
        </span>
      ) : null}
    </div>
  );
}
