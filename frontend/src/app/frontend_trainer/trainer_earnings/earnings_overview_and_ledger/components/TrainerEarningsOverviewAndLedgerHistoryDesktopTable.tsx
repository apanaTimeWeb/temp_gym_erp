"use client";
// RESPONSIBILITY: Renders the sortable desktop table for the Trainer earnings ledger.
import { ArrowDown, ArrowUp, ArrowUpDown, Eye } from 'lucide-react';
import { useTranslations } from 'next-intl';
import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';
import TrainerInfrastructureTooltip from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/components/TrainerEarningsOverviewAndLedgerTrainerInfrastructureTooltip';
import { TRAINER_EARNINGS_PAYOUT_STATUS_STYLES } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsConstants';
import {
  TrainerEarningsFormatDate,
  TrainerEarningsResolveRowLocaleKeys,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsDisplayFormatters';
import { TrainerEarningsFormatCurrency } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/utils/TrainerEarningsOverviewAndLedgerEarningsFormatCurrency';
import type { TrainerEarningsHistoryRow } from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsTypes';
import type {
  TrainerEarningsEarningsSortDirection,
  TrainerEarningsEarningsSortField,
} from '@/app/frontend_trainer/trainer_earnings/earnings_overview_and_ledger/types/TrainerEarningsOverviewAndLedgerEarningsSortTypes';

interface TrainerEarningsHistoryDesktopTableProps {
  rows: TrainerEarningsHistoryRow[];
  locale: string;
  sortBy: TrainerEarningsEarningsSortField;
  sortDirection: TrainerEarningsEarningsSortDirection;
  onSort: (field: TrainerEarningsEarningsSortField) => void;
  onSelectPayslip: (row: TrainerEarningsHistoryRow) => void;
}

interface SortHeaderButtonProps {
  field: TrainerEarningsEarningsSortField;
  label: string;
  sortBy: TrainerEarningsEarningsSortField;
  sortDirection: TrainerEarningsEarningsSortDirection;
  onSort: (field: TrainerEarningsEarningsSortField) => void;
  testId: string;
  ascLabel: string;
  descLabel: string;
}

function SortHeaderButton({
  field,
  label,
  sortBy,
  sortDirection,
  onSort,
  testId,
  ascLabel,
  descLabel,
}: SortHeaderButtonProps) {
  const isActive = sortBy === field;
  const nextDirectionLabel = isActive && sortDirection === 'asc' ? descLabel : ascLabel;

  return (
    <button
      type="button"
      onClick={() => onSort(field)}
      className="min-h-11 inline-flex items-center gap-1.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
      aria-label={`${label}: ${nextDirectionLabel}`}
      data-testid={testId}
    >
      {label}
      {isActive ? (
        sortDirection === 'asc' ? (
          <ArrowUp size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
        ) : (
          <ArrowDown size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
        )
      ) : (
        <ArrowUpDown size={18} strokeWidth={2} className="text-text-secondary" aria-hidden="true" />
      )}
    </button>
  );
}

/** Sortable desktop ledger table with payslip action per row. */
export default function TrainerEarningsOverviewAndLedgerHistoryDesktopTable({
  rows,
  locale,
  sortBy,
  sortDirection,
  onSort,
  onSelectPayslip,
}: TrainerEarningsHistoryDesktopTableProps) {
  const t = useTranslations('TRAINER_EARNINGS');
  const ascLabel = t('TEXT_ASCENDING');
  const descLabel = t('TEXT_DESCENDING');

  return (
    <div className="hidden md:block max-h-160 overflow-y-auto overflow-x-auto">
      <table className="w-full text-start border-collapse">
        <thead className="sticky top-0 z-10 bg-header border-b border-border shadow-card">
          <tr className="bg-header" data-testid="trainer_earnings-TrainerEarningsHistory-row-1">
            <th scope="col" className="py-3 px-4 text-start text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
              <SortHeaderButton
                field="date"
                label={t('TEXT_SORT_DATE')}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={onSort}
                testId="trainer_earnings-earnings-history-sort-date"
                ascLabel={ascLabel}
                descLabel={descLabel}
              />
            </th>
            <th scope="col" className="py-3 px-4 text-start text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
              {t('TEXT_TYPE_HEADER')}
            </th>
            <th scope="col" className="py-3 px-4 text-start text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
              <SortHeaderButton
                field="description"
                label={t('TEXT_SORT_DESCRIPTION')}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={onSort}
                testId="trainer_earnings-earnings-history-sort-description"
                ascLabel={ascLabel}
                descLabel={descLabel}
              />
            </th>
            <th scope="col" className="py-3 px-4 text-end text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
              <SortHeaderButton
                field="amount"
                label={t('TEXT_SORT_AMOUNT')}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={onSort}
                testId="trainer_earnings-earnings-history-sort-amount"
                ascLabel={ascLabel}
                descLabel={descLabel}
              />
            </th>
            <th scope="col" className="py-3 px-4 text-end text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
              {t('TEXT_TDS_HEADER')}
            </th>
            <th scope="col" className="py-3 px-4 text-end text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
              {t('TEXT_NET_PAYOUT')}
            </th>
            <th scope="col" className="py-3 px-4 text-center text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
              <SortHeaderButton
                field="status"
                label={t('TEXT_SORT_STATUS')}
                sortBy={sortBy}
                sortDirection={sortDirection}
                onSort={onSort}
                testId="trainer_earnings-earnings-history-sort-status"
                ascLabel={ascLabel}
                descLabel={descLabel}
              />
            </th>
            <th scope="col" className="py-3 px-4 text-center text-xs font-semibold text-text-secondary uppercase tracking-wider whitespace-nowrap">
              {t('TEXT_ACTIONS_HEADER')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => {
            const style = TRAINER_EARNINGS_PAYOUT_STATUS_STYLES[row.status];
            const { statusKey, typeKey } = TrainerEarningsResolveRowLocaleKeys(row.status, row.type, Boolean(style));

            return (
              <tr
                key={row.id}
                data-testid={`trainer_earnings-earnings-history-row-${row.id}`}
                className="hover:bg-surface-hover motion-safe:transition-colors"
              >
                <td className="py-3.5 px-4 text-sm text-text-secondary whitespace-nowrap">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-text-primary text-sm">{TrainerEarningsFormatDate(row.date, locale)}</span>
                    <CopyButton value={TrainerEarningsFormatDate(row.date, locale)} />
                  </div>
                  <p className="text-xs text-text-secondary font-mono mt-0.5">#{row.id.slice(-6)}</p>
                </td>
                <td className="py-3.5 px-4 whitespace-nowrap">
                  <span className="inline-flex px-2.5 py-1 rounded-lg border border-border bg-info-bg text-xs font-semibold text-info-text">
                    {t(typeKey)}
                  </span>
                </td>
                <td className="py-3.5 px-4 min-w-48">
                  <TrainerInfrastructureTooltip content={row.description}>
                    <p className="text-sm font-medium text-text-primary truncate max-w-md">{row.description}</p>
                  </TrainerInfrastructureTooltip>
                  {row.invoiceNumber && (
                    <p className="text-xs text-text-secondary font-mono mt-0.5">{row.invoiceNumber}</p>
                  )}
                </td>
                <td className="py-3.5 px-4 text-sm font-semibold text-text-primary text-end whitespace-nowrap tabular-nums">
                  {TrainerEarningsFormatCurrency(row.amount, row.currency, locale)}
                </td>
                <td className="py-3.5 px-4 text-sm text-danger-text text-end whitespace-nowrap tabular-nums">
                  {row.tdsDeducted == null
                    ? displayValue(row.tdsDeducted)
                    : `-${TrainerEarningsFormatCurrency(row.tdsDeducted, row.currency, locale)}`}
                </td>
                <td className="py-3.5 px-4 text-sm font-bold text-success-text text-end whitespace-nowrap tabular-nums">
                  {row.netPayout == null
                    ? displayValue(row.netPayout)
                    : TrainerEarningsFormatCurrency(row.netPayout, row.currency, locale)}
                </td>
                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${style?.bg ?? 'bg-input'} ${style?.text ?? 'text-text-secondary'}`}
                    data-testid={`trainer_earnings-earnings-history-status-${row.id}`}
                  >
                    {t(statusKey)}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-center whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => onSelectPayslip(row)}
                    className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 rounded-xl border border-border bg-info-bg text-info-text hover:bg-primary hover:text-on-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
                    aria-label={t('TEXT_VIEW_PAYSLIP_ARIA', { description: row.description })}
                    title={t('TEXT_VIEW_PAYSLIP_TITLE')}
                    data-testid={`trainer_earnings-view-payslip-${row.id}`}
                  >
                    <Eye size={18} strokeWidth={2} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
