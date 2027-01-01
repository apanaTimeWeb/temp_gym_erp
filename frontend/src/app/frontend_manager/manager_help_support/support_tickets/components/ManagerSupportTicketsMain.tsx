// RESPONSIBILITY: Main page coordinator for Manager Support Tickets.
'use client';
import { RefreshCw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerTableSkeleton from '@/components/ui/manager_table_skeleton/ManagerTableSkeleton';
import ManagerSupportTicketsKPIs from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsKPIs';
import ManagerSupportTicketsToolbar from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsToolbar';
import ManagerSupportTicketsTable from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsTable';
import ManagerSupportTicketsCreateModal from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsCreateModal';
import ManagerSupportTicketsThreadDrawer from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsThreadDrawer';
import { ManagerSupportTicketsSectionBoundary } from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsSectionBoundary';
import { useManagerSupportTicketsLogic } from '@/app/frontend_manager/manager_help_support/support_tickets/hooks/useManagerSupportTicketsLogic';
import { getManagerSupportTicketsErrorMessage } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsDomainError';

export default function ManagerSupportTicketsMain() {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');
  const {
    tickets,
    kpis,
    isPending,
    isError,
    error,
    kpisPending,
    kpisError,
    reload,
    statusFilter,
    setStatusFilter,
    categoryFilter,
    setCategoryFilter,
    search,
    setSearch,
    hasActiveFilters,
    clearFilters,
    isCreateModalOpen,
    setIsCreateModalOpen,
    selectedTicket,
    setSelectedTicket,
    handleCreateTicket,
    handleSendReply,
    createError,
    replyError,
    isCreating,
    isReplying,
  } = useManagerSupportTicketsLogic();

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-7xl mx-auto" data-testid="manager_support-main-container">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <h1 className="relative text-page-title font-extrabold text-text-primary">{t('TITLE')}</h1>
        <p className="relative text-sm text-text-secondary mt-1">{t('SUBTITLE')}</p>
      </div>

      <ManagerSupportTicketsSectionBoundary
        sectionName="kpis"
        fallbackTitle={t('ERROR_LOAD_TITLE')}
        retryLabel={t('ERROR_LOAD_RETRY')}
      >
        <ManagerSupportTicketsKPIs kpis={kpis} isPending={kpisPending} error={kpisError} onRetry={reload} />
      </ManagerSupportTicketsSectionBoundary>

      <ManagerSupportTicketsToolbar
        search={search}
        setSearch={setSearch}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        categoryFilter={categoryFilter}
        setCategoryFilter={setCategoryFilter}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
        onOpenCreate={() => setIsCreateModalOpen(true)}
      />

      <ManagerSupportTicketsSectionBoundary
        sectionName="table"
        fallbackTitle={t('ERROR_LOAD_TITLE')}
        retryLabel={t('ERROR_LOAD_RETRY')}
      >
        {isPending ? (
          <ManagerTableSkeleton rows={5} />
        ) : isError ? (
          <div
            role="alert"
            aria-live="assertive"
            data-testid="manager_support-error-state"
            className="rounded-2xl border border-danger bg-danger-bg p-6 text-center space-y-3"
          >
            <p className="text-sm font-bold text-danger-text">{t('ERROR_LOAD_TITLE')}</p>
            <p className="text-xs text-text-secondary">{getManagerSupportTicketsErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
            <button
              type="button"
              onClick={reload}
              data-testid="manager_support-button-retry"
              className="min-h-11 min-w-11 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
            >
              <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
              {t('ERROR_LOAD_RETRY')}
            </button>
          </div>
        ) : (
          <ManagerSupportTicketsTable
            tickets={tickets}
            onSelectTicket={(ticket) => setSelectedTicket(ticket)}
            hasActiveFilters={hasActiveFilters}
            onClearFilters={clearFilters}
          />
        )}
      </ManagerSupportTicketsSectionBoundary>

      <ManagerSupportTicketsCreateModal
        open={isCreateModalOpen}
        saving={isCreating}
        submitError={createError}
        onClose={() => setIsCreateModalOpen(false)}
        onSubmit={handleCreateTicket}
      />

      <ManagerSupportTicketsThreadDrawer
        ticket={selectedTicket}
        onClose={() => setSelectedTicket(null)}
        onSendReply={handleSendReply}
        isReplying={isReplying}
        backendReplyError={replyError}
      />
    </div>
  );
}
