// RESPONSIBILITY: Root client orchestrator for affiliates_payout_history; composes header navigation and URL-filtered table.
'use client';

import { ArrowLeft, History } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SuperadminAffiliatesPayoutHistorySectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/components/SuperadminAffiliatesPayoutHistorySectionErrorBoundary';
import SuperadminAffiliatesPayoutHistoryTable from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/components/SuperadminAffiliatesPayoutHistoryTable';
import { SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/config/superadmin_affiliates_payout_history.url_config';
import { useSuperadminAffiliatesPayoutHistoryPage } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_payout_history/hooks/useSuperadminAffiliatesPayoutHistoryPage';

/**
 * @description Orchestrates header card, sibling link to Affiliates Management, and error-bounded payout table.
 * @dependencies Uses useSuperadminAffiliatesPayoutHistoryPage and centralized route constants.
 * @edge-case Handles empty, pending, error+retry, and deep-linked ?search= filtering seamlessly.
 */
export function SuperadminAffiliatesPayoutHistoryMain() {
  const t = useTranslations('superadmin_affiliates');
  const {
    payouts,
    totalRecords,
    totalPages,
    currentPage,
    pageSize,
    isPending,
    isError,
    refetch,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    setPage,
    setPageLimit,
    clearFilters,
  } = useSuperadminAffiliatesPayoutHistoryPage();

  return (
    <section className="space-y-5 min-w-0" data-testid="affiliates_payout_history-main-ready">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary flex items-center gap-2.5">
            <span
              className="p-2 rounded-xl border border-border bg-primary-subtle text-primary-text shrink-0"
              aria-hidden="true"
            >
              <History size={18} strokeWidth={2} />
            </span>
            <span className="break-words">{t('ui.payout_history_625c04c')}</span>
          </h1>
          <p className="text-sm text-text-secondary mt-1 break-words">{t('ui.payout_history_subtitle')}</p>
        </div>

        <Link
          href={SUPERADMIN_AFFILIATES_PAYOUT_HISTORY_ROUTES.AFFILIATES_MANAGEMENT}
          className="min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card hover:bg-surface-hover px-4 py-2 text-xs sm:text-sm font-semibold text-primary-text motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page shrink-0 self-start sm:self-auto"
        >
          <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.affiliates_list_f2da5c6')}
        </Link>
      </header>

      <SuperadminAffiliatesPayoutHistorySectionErrorBoundary>
        <SuperadminAffiliatesPayoutHistoryTable
          payouts={payouts}
          isPending={isPending}
          isError={isError}
          onRetry={() => void refetch()}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          currentPage={currentPage}
          totalPages={totalPages}
          pageSize={pageSize}
          totalRecords={totalRecords}
          onPageChange={setPage}
          onPageSizeChange={setPageLimit}
          onClearFilters={clearFilters}
        />
      </SuperadminAffiliatesPayoutHistorySectionErrorBoundary>
    </section>
  );
}
