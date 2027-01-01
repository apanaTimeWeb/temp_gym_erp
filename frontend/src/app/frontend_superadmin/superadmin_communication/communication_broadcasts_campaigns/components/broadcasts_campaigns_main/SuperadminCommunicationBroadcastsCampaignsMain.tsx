// RESPONSIBILITY: Renders and orchestrates SuperadminCommunicationBroadcastsMain for the owning Superadmin feature module; presentation stays free of direct API calls.
'use client';

import { useTranslations } from 'next-intl';

import SuperadminCommunicationBroadcastsHeader from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_header/SuperadminCommunicationBroadcastsCampaignsHeader';
import { SuperadminCommunicationBroadcastsBroadcastModal } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_modals/SuperadminCommunicationBroadcastsCampaignsBroadcastModal';
import SuperadminCommunicationBroadcastsBroadcastQueueModal from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_modals/SuperadminCommunicationBroadcastsCampaignsBroadcastQueueModal';
import SuperadminCommunicationBroadcastsSendNowConfirmationDialog from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_modals/SuperadminCommunicationBroadcastsCampaignsSendNowConfirmationDialog';
import SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_states_and_feedback/SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary';
import SuperadminCommunicationBroadcastsTable from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_table/SuperadminCommunicationBroadcastsCampaignsTable';
import { useSuperadminCommunicationBroadcastsCampaignsPage } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/hooks/useSuperadminCommunicationBroadcastsCampaignsPage';

/**
 * @description Root orchestrator for Broadcasts & Campaigns. Composes Header, Table, Modals, and SectionErrorBoundaries using useSuperadminCommunicationBroadcastsCampaignsPage.
 * @dependencies Next-intl translations and feature-local orchestration hook.
 * @state Server state via TanStack Query; modal/queue transient UI state via hook orchestration.
 * @edge-cases Preserves structural loading skeleton, retryable error recovery, and unsaved-changes/type-to-confirm safety dialogs.
 */
export default function SuperadminCommunicationBroadcastsCampaignsMain() {
  const t = useTranslations('superadmin_communication_broadcasts');
  const {
    broadcasts,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    currentPage,
    totalPages,
    setCurrentPage,
    isModalOpen,
    setIsModalOpen,
    form,
    handleCreateBroadcast,
    handleDeleteBroadcast,
    handleSendBroadcast,
    sendConfirmationBroadcast,
    isConfirmingSend,
    confirmSendBroadcast,
    cancelSendConfirmation,
    openEditModal,
    openCreateModal,
    editingId,
    isMutating,
    status,
    error,
    retryBroadcasts,
    queueModalOpen,
    queueRecipients,
    queueBroadcastId,
    queueTitle,
    onQueueComplete,
    setQueueModalOpen,
  } = useSuperadminCommunicationBroadcastsCampaignsPage();

  if (status === 'pending') {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="min-h-24 rounded-2xl border border-border bg-card p-6">
          <div className="h-7 w-48 rounded bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div className="min-h-96 space-y-3 rounded-2xl border border-border bg-card p-6">
          <div className="h-10 w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-12 w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
          <div className="h-12 w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <section
        role="alert"
        className="flex flex-col items-center justify-center gap-3 rounded-xl border border-danger bg-danger-bg p-8 text-center"
      >
        <p className="text-sm font-medium text-danger-text">
          {t('ui.broadcasts_could_not_be_loaded_please_retry_5c1c1316')}
        </p>
        <button
          type="button"
          onClick={() => void retryBroadcasts()}
          className="min-h-11 min-w-11 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          {t('ui.retry_6327b4e5')}
        </button>
      </section>
    );
  }

  return (
    <div
      className="flex w-full min-w-0 flex-col gap-6"
      data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-main-page-ready"
    >
      <SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary>
        <SuperadminCommunicationBroadcastsHeader
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          onCreateClick={openCreateModal}
        />
      </SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary>

      <SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary>
        <SuperadminCommunicationBroadcastsTable
          onCreateClick={openCreateModal}
          broadcasts={broadcasts}
          onSend={handleSendBroadcast}
          onEdit={openEditModal}
          onDelete={handleDeleteBroadcast}
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      </SuperadminCommunicationBroadcastsCampaignsSectionErrorBoundary>

      <SuperadminCommunicationBroadcastsBroadcastModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        form={form}
        onSubmit={handleCreateBroadcast}
        isEditMode={Boolean(editingId)}
        isMutating={isMutating}
      />

      <SuperadminCommunicationBroadcastsSendNowConfirmationDialog
        broadcast={sendConfirmationBroadcast}
        isPending={isConfirmingSend}
        onCancel={cancelSendConfirmation}
        onConfirm={confirmSendBroadcast}
      />

      <SuperadminCommunicationBroadcastsBroadcastQueueModal
        isOpen={queueModalOpen}
        onClose={() => setQueueModalOpen(false)}
        recipients={queueRecipients}
        broadcastId={queueBroadcastId}
        broadcastTitle={queueTitle}
        onComplete={onQueueComplete}
      />
    </div>
  );
}
