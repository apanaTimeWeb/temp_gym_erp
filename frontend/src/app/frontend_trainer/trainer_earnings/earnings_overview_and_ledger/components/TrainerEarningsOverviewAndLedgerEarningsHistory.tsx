"use client";
// RESPONSIBILITY: Renders the browseable Trainer earnings ledger with URL-backed search, filtering, sorting, pagination, CSV export, and payslip modal.
/**
 * @description Renders the Trainer earnings history ledger with URL-synchronized filter/sort/pagination controls and payslip inspection.
 * @dependencies Consumes earnings query results and module-local formatter, toolbar, table, mobile card list, and payslip modal components.
 * @edge-cases Handles nullable descriptions/dates, localized currency formatting, empty history, missing pagination metadata, and error retry recovery.
 */
import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import TrainerEarningsEmptyState from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerEarningsEmptyState';
import TrainerEarningsOverviewAndLedgerEarningsToolbar from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerEarningsToolbar';
import TrainerEarningsOverviewAndLedgerHistoryMobileList from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerHistoryMobileList';
import TrainerEarningsOverviewAndLedgerHistoryDesktopTable from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerHistoryDesktopTable';
import TrainerEarningsOverviewAndLedgerPayslipModal from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerPayslipModal';
import TrainerInfrastructureSkeletonBlock from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerTrainerInfrastructureSkeletonBlock';
import { useTrainerEarningsQuery } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/useTrainerEarningsOverviewAndLedgerEarningsQuery';
import { useTrainerInfrastructureDebounce } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/hooks/TrainerEarningsOverviewAndLedgeruseTrainerInfrastructureDebounce';
import {
  TRAINER_EARNINGS_EARNINGS_ITEMS_PER_PAGE,
  TRAINER_EARNINGS_EARNINGS_SORT_OPTIONS,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsConstants';
import {
  TrainerEarningsFormatNumber,
  TrainerEarningsSanitizeCsvCell,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsDisplayFormatters';
import type { TrainerEarningsHistoryRow } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsTypes';
import type {
  TrainerEarningsEarningsSortDirection,
  TrainerEarningsEarningsSortField,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsSortTypes';

/** Browseable Trainer earnings ledger with URL-synced search, filters, sorting, and pagination. */
export default function TrainerEarningsHistory() {
  const t = useTranslations('TRAINER_EARNINGS');
  const locale = useLocale();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const [draftSearch, setDraftSearch] = useState(searchParams.get('search') ?? '');
  const [selectedPayslipRow, setSelectedPayslipRow] = useState<TrainerEarningsHistoryRow | null>(null);
  const debouncedSearch = useTrainerInfrastructureDebounce(draftSearch, 300);

  const search = searchParams.get('search') ?? '';
  const [prevSearch, setPrevSearch] = useState(search);
  if (prevSearch !== search) {
    setPrevSearch(search);
    setDraftSearch(search);
  }

  const statusFilter = searchParams.get('status') ?? 'ALL';
  const typeFilter = searchParams.get('type') ?? 'ALL';
  const currentPageValue = Number(searchParams.get('page') ?? '1');
  const currentPage = Number.isInteger(currentPageValue) && currentPageValue > 0 ? currentPageValue : 1;
  const defaultSortField: TrainerEarningsEarningsSortField =
    TRAINER_EARNINGS_EARNINGS_SORT_OPTIONS[0]?.value ?? 'date';
  const sortByValue = searchParams.get('sortBy') ?? defaultSortField;
  const sortBy: TrainerEarningsEarningsSortField = TRAINER_EARNINGS_EARNINGS_SORT_OPTIONS.some(
    (option) => option.value === sortByValue
  )
    ? (sortByValue as TrainerEarningsEarningsSortField)
    : defaultSortField;
  const sortDirection: TrainerEarningsEarningsSortDirection =
    searchParams.get('sortDirection') === 'asc' ? 'asc' : 'desc';

  // Effect contract: synchronize debounced search input into URL state and reset pagination on filter changes.
  useEffect(() => {
    if (debouncedSearch === search) return;
    const params = new URLSearchParams(searchParams.toString());
    if (debouncedSearch) params.set('search', debouncedSearch);
    else params.delete('search');
    params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [debouncedSearch, pathname, router, search, searchParams]);

  const updateUrlParam = (key: string, value: string | null) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    if (key !== 'page') params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const handlePageChange = (page: number) => updateUrlParam('page', String(page));

  const handleSort = (field: TrainerEarningsEarningsSortField) => {
    const direction = field === sortBy && sortDirection === 'asc' ? 'desc' : 'asc';
    const params = new URLSearchParams(searchParams.toString());
    params.set('sortBy', field);
    params.set('sortDirection', direction);
    params.set('page', '1');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const { data, isPending, isError, isFetching, refetch } = useTrainerEarningsQuery();

  const filteredHistory = useMemo(() => {
    const history = data?.history ?? [];
    return history.filter((row) => {
      if (statusFilter !== 'ALL' && row.status.toLowerCase() !== statusFilter.toLowerCase()) {
        return false;
      }
      if (typeFilter !== 'ALL' && !row.type.toLowerCase().includes(typeFilter.toLowerCase())) {
        return false;
      }
      return true;
    });
  }, [data?.history, statusFilter, typeFilter]);

  const hasPaginationMetadata = Boolean(
    data &&
      typeof data.historyTotal === 'number' &&
      typeof data.historyPage === 'number' &&
      typeof data.historyLimit === 'number' &&
      data.historyPage === currentPage &&
      data.historyLimit === TRAINER_EARNINGS_EARNINGS_ITEMS_PER_PAGE
  );
  const historyTotal = data?.historyTotal;
  const historyLimit = data?.historyLimit;
  const totalPages =
    hasPaginationMetadata && typeof historyTotal === 'number' && typeof historyLimit === 'number'
      ? Math.max(1, Math.ceil(historyTotal / historyLimit))
      : 1;

  if (isPending) {
    return (
      <div
        className="p-4 space-y-3"
        aria-busy="true"
        aria-label={t('TEXT_LOADING_EARNINGS_LEDGER')}
        data-testid="trainer_earnings-earnings-history_loading_earnings_ledger"
      >
        {['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6'].map((slot) => (
          <TrainerInfrastructureSkeletonBlock key={slot} className="h-14 rounded-lg border border-border" />
        ))}
      </div>
    );
  }

  if (isError || !data || !hasPaginationMetadata) {
    const isPaginationError = Boolean(data && !isError && !hasPaginationMetadata);
    return (
      <div
        className="m-4 p-5 bg-danger-bg border border-border rounded-xl"
        role="alert"
        data-testid={
          isPaginationError
            ? 'trainer_earnings-earnings-history_pagination_metadata_error'
            : 'trainer_earnings-earnings-history_unable_to_load_earnings_history'
        }
      >
        <p className="text-sm text-danger-text" data-testid="trainer_earnings-history-error_state">
          {t('TEXT_UNABLE_TO_LOAD_EARNINGS_HISTORY')}
        </p>
        <button
          type="button"
          onClick={() => void refetch()}
          disabled={isFetching}
          className="mt-3 min-h-11 min-w-28 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-danger text-on-danger text-sm font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          data-testid="trainer_earnings-trainerearningshistory-button_1"
        >
          {isFetching ? (
            <>
              <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
              {t('TEXT_RETRYING')}
            </>
          ) : (
            t('TEXT_RETRY')
          )}
        </button>
      </div>
    );
  }

  const handleExportCsv = () => {
    const header = ['ID', 'Date', 'Type', 'Description', 'Amount', 'TDS', 'Net Payout', 'Currency', 'Status', 'Invoice'];
    const csvRows = [
      header.join(','),
      ...filteredHistory.map((row) =>
        [
          TrainerEarningsSanitizeCsvCell(row.id),
          TrainerEarningsSanitizeCsvCell(row.date),
          TrainerEarningsSanitizeCsvCell(row.type),
          TrainerEarningsSanitizeCsvCell(row.description),
          TrainerEarningsSanitizeCsvCell(row.amount),
          TrainerEarningsSanitizeCsvCell(row.tdsDeducted ?? ''),
          TrainerEarningsSanitizeCsvCell(row.netPayout ?? ''),
          TrainerEarningsSanitizeCsvCell(row.currency),
          TrainerEarningsSanitizeCsvCell(row.status),
          TrainerEarningsSanitizeCsvCell(row.invoiceNumber ?? ''),
        ].join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'trainer_earnings_statement.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <TrainerEarningsOverviewAndLedgerEarningsToolbar
        draftSearch={draftSearch}
        setDraftSearch={setDraftSearch}
        statusFilter={statusFilter}
        typeFilter={typeFilter}
        updateUrlParam={updateUrlParam}
        onExportCsv={handleExportCsv}
        onRefresh={() => void refetch()}
        isRefreshing={isFetching}
      />

      <div className="bg-card border border-border rounded-2xl shadow-card flex flex-col overflow-hidden">
        <div className="flex-1 overflow-x-hidden">
          {filteredHistory.length === 0 ? (
            <TrainerEarningsEmptyState />
          ) : (
            <>
              <TrainerEarningsOverviewAndLedgerHistoryMobileList
                rows={filteredHistory}
                locale={locale}
                onSelectPayslip={setSelectedPayslipRow}
              />
              <TrainerEarningsOverviewAndLedgerHistoryDesktopTable
                rows={filteredHistory}
                locale={locale}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={handleSort}
                onSelectPayslip={setSelectedPayslipRow}
              />
            </>
          )}
        </div>

        <div
          className="p-3.5 border-t border-border bg-header flex flex-col sm:flex-row items-center justify-between gap-3 text-sm"
          data-testid="trainer_earnings-pagination-bar"
        >
          <div className="flex items-center gap-3 text-xs text-text-secondary">
            <span>
              {t('TEXT_PAGE')} {TrainerEarningsFormatNumber(currentPage, locale)} {t('TEXT_OF')}{' '}
              {TrainerEarningsFormatNumber(totalPages, locale)}
            </span>
            <span className="hidden sm:inline" aria-hidden="true">·</span>
            <span className="hidden sm:inline">
              {t('TEXT_SHOWING_ENTRIES', {
                shown: TrainerEarningsFormatNumber(filteredHistory.length, locale),
                total: TrainerEarningsFormatNumber(data?.historyTotal ?? filteredHistory.length, locale),
              })}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
              className="min-h-11 min-w-24 px-3.5 rounded-xl border border-border bg-input text-text-primary disabled:opacity-40 hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
              data-testid="trainer_earnings-trainerearningshistory-button_7"
            >
              {t('TEXT_PREVIOUS')}
            </button>
            <button
              type="button"
              onClick={() => handlePageChange(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage >= totalPages}
              className="min-h-11 min-w-24 px-3.5 rounded-xl border border-border bg-primary text-on-primary disabled:opacity-40 hover:bg-primary-hover shadow-card motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring text-xs font-semibold cursor-pointer disabled:cursor-not-allowed"
              data-testid="trainer_earnings-trainerearningshistory-button_8"
            >
              {t('TEXT_NEXT')}
            </button>
          </div>
        </div>
      </div>

      <TrainerEarningsOverviewAndLedgerPayslipModal
        isOpen={Boolean(selectedPayslipRow)}
        row={selectedPayslipRow}
        onClose={() => setSelectedPayslipRow(null)}
      />
    </div>
  );
}
