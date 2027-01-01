// RESPONSIBILITY: Root client orchestrator for affiliates_management; composes header, KPI stats bar, table, and create/edit modal.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import SuperadminAffiliatesHeader from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_header/SuperadminAffiliatesManagementHeader';
import { SuperadminAffiliatesAffiliateModal } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_modals/SuperadminAffiliatesManagementAffiliateModal';
import SuperadminAffiliatesStatsBar from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_stats_bar/SuperadminAffiliatesManagementStatsBar';
import SuperadminAffiliatesTable from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_table/SuperadminAffiliatesManagementTable';
import { SuperadminAffiliatesManagementErrorBoundary } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/SuperadminAffiliatesManagementErrorBoundary';
import SuperadminAffiliatesManagementPageSuspenseSkeleton from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/SuperadminAffiliatesManagementPageSuspenseSkeleton';
import { SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/config/superadmin_affiliates_management.url_config';
import { useSuperadminAffiliatesManagementPage } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/hooks/useSuperadminAffiliatesManagementPage';

/**
 * @description Root orchestrator for the Affiliates Management page. Delegates all queries and mutations to useSuperadminAffiliatesManagementPage.
 * @dependencies Uses centralized routes, ErrorBoundary, Header, StatsBar, Table, and AffiliateModal.
 * @edge-case Redirects legacy ?tab=PAYOUTS query links cleanly to the dedicated affiliates_payout_history route.
 */
export default function SuperadminAffiliatesManagementMain() {
  const t = useTranslations('superadmin_affiliates');
  const {
    affiliates,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    isModalOpen,
    setIsModalOpen,
    handleCloseModal,
    form,
    handleAddAffiliate,
    handleEditAffiliate,
    handleToggleAffiliateStatus,
    handleDeleteAffiliate,
    handlePayCommission,
    openEditModal,
    totalAffiliates,
    totalCommission,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    currentPage,
    pageLimit,
    setPageLimit,
    totalPages,
    setPage,
    editingAffiliate,
    isMutating,
    status,
    isError,
    retryAffiliates,
  } = useSuperadminAffiliatesManagementPage();

  const router = useRouter();
  const params = useSearchParams();

  // EFFECT: Redirects legacy tab=PAYOUTS deep links to the owning affiliates_payout_history submodule.
  useEffect(() => {
    if (params.get('tab')?.toUpperCase() === 'PAYOUTS') {
      router.replace(SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES.PAYOUT_HISTORY);
    }
  }, [router, params]);

  if (status === 'pending') {
    return (
      <div data-testid="superadmin_affiliates-superadmin-affiliates-main-page">
        <SuperadminAffiliatesManagementPageSuspenseSkeleton />
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className="rounded-2xl border border-danger-text bg-danger-bg p-6 sm:p-8 text-center shadow-card"
        role="alert"
        data-testid="superadmin_affiliates-superadmin-affiliates-main-affiliates-affiliates-client-alert"
      >
        <div className="flex flex-col items-center gap-3 text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
          <p className="text-sm font-medium">{t('ui.affiliates_could_not_be_loaded_6ac4dd1')}</p>
        </div>
        <div className="mt-4 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            onClick={retryAffiliates}
            className="min-h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-medium text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base cursor-pointer"
          >
            <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
            {t('actions.retry')}
          </button>
          <Link
            href={SUPERADMIN_AFFILIATES_MANAGEMENT_ROUTES.PAYOUT_HISTORY}
            className="min-h-11 inline-flex items-center justify-center rounded-lg border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base"
          >
            {t('ui.payout_history_625c04c')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 w-full min-w-0" data-testid="superadmin_affiliates-superadmin-affiliates-main-page-ready">
      <SuperadminAffiliatesHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onAddClick={() => setIsModalOpen(true)}
        startDate={startDate ?? ''}
        onStartDateChange={setStartDate}
        endDate={endDate ?? ''}
        onEndDateChange={setEndDate}
      />

      <SuperadminAffiliatesStatsBar
        totalAffiliates={totalAffiliates}
        totalCommission={totalCommission}
        currency={affiliates[0]?.currency || 'INR'}
      />

      <SuperadminAffiliatesManagementErrorBoundary variant="inline">
        <SuperadminAffiliatesTable
          onAddClick={() => setIsModalOpen(true)}
          affiliates={affiliates}
          onToggleStatus={handleToggleAffiliateStatus}
          onEdit={openEditModal}
          onDelete={handleDeleteAffiliate}
          onPayCommission={handlePayCommission}
          currentPage={currentPage}
          totalPages={totalPages}
          setPage={setPage}
          total={totalAffiliates}
          pageSize={pageLimit}
          onPageSizeChange={setPageLimit}
        />
      </SuperadminAffiliatesManagementErrorBoundary>

      <SuperadminAffiliatesAffiliateModal
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        form={form}
        onSubmit={editingAffiliate ? handleEditAffiliate : handleAddAffiliate}
        isEdit={Boolean(editingAffiliate)}
        isMutating={isMutating}
      />
    </div>
  );
}
