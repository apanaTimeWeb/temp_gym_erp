// RESPONSIBILITY: Renders the Affiliates Management data table shell, mobile card-stack styles, and pagination bar.
'use client';

import { useLocale, useTranslations } from 'next-intl';

import Pagination from '@/components/ui/Pagination';

import SuperadminAffiliatesEmptyState from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_empty_state/SuperadminAffiliatesManagementEmptyState';
import SuperadminAffiliatesTableRow from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/components/affiliates_management_table/SuperadminAffiliatesManagementTableRow';
import { SUPERADMIN_AFFILIATE_PAGE_SIZE_OPTIONS } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/constants/superadmin_affiliates_management.constants';

import type { SuperadminAffiliatesTableProps } from '@/app/frontend_superadmin/superadmin_affiliates/affiliates_management/types/superadmin_affiliates_management_table.types';

const TABLE_COLUMN_COUNT = 7;

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-start border-collapse max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block max-md:[&_tbody]:p-3',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-xl max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

/**
 * @description Renders paginated affiliate table rows on desktop and semantic card stacks below 768px.
 * @dependencies Uses Pagination primitive, SuperadminAffiliatesEmptyState, and TableRow.
 * @edge-case Maintains strict colSpan === th count === td count parity and 44px touch targets on pagination controls.
 */
export default function SuperadminAffiliatesManagementTable({
  affiliates,
  onToggleStatus,
  onEdit,
  onDelete,
  onAddClick,
  onPayCommission,
  currentPage,
  totalPages,
  setPage,
  total,
  pageSize = 10,
  onPageSizeChange,
}: SuperadminAffiliatesTableProps) {
  const t = useTranslations('superadmin_affiliates');
  const locale = useLocale();

  const totalCount = total ?? affiliates.length;
  const resultStart = totalCount === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const resultEnd = Math.min(currentPage * pageSize, totalCount);
  const formatCount = (value: number) => new Intl.NumberFormat(locale).format(value);

  const thClass = 'px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start';

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-card flex flex-col min-h-96 min-w-0">
      <div className="overflow-x-auto flex-1">
        <table className={MOBILE_CARD_TABLE_CLASSES}>
          <thead className="sticky top-0 z-10 bg-floating border-b border-border shadow-card">
            <tr
              className="border-b border-border"
              data-testid="superadmin_affiliates-superadmin-affiliates-table-affiliates-table-action-1"
            >
              <th
                scope="col"
                className="md:sticky md:start-0 z-10 bg-floating border-b border-e border-border px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start"
              >
                {t('ui.partner_name_d78e689')}
              </th>
              <th scope="col" className={thClass}>
                {t('ui.referral_code_aaebd49')}
              </th>
              <th scope="col" className="w-28 px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start">
                {t('ui.referral_count_63d1eb0')}
              </th>
              <th scope="col" className="w-28 px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start">
                {t('ui.join_rate_026e96a')}
              </th>
              <th scope="col" className={thClass}>
                {t('ui.commission_earned_d380da6')}
              </th>
              <th scope="col" className="w-28 px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-start">
                {t('ui.status_1b84b5c')}
              </th>
              <th scope="col" className="w-auto whitespace-nowrap px-6 py-4 text-xs font-semibold text-text-secondary uppercase tracking-wider text-end">
                {t('ui.actions_56ec880')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {affiliates.length === 0 ? (
              <tr data-testid="superadmin_affiliates-superadmin-affiliates-table-affiliates-table-action-2">
                <td colSpan={TABLE_COLUMN_COUNT} data-mobile-label={t('ui.partner_name_d78e689')}>
                  <SuperadminAffiliatesEmptyState onAddClick={onAddClick} />
                </td>
              </tr>
            ) : (
              affiliates.map((aff) => (
                <SuperadminAffiliatesTableRow
                  key={aff.id}
                  affiliate={aff}
                  onToggleStatus={onToggleStatus}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onPayCommission={onPayCommission}
                />
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col gap-3 border-t border-border bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-text-secondary" aria-live="polite">
          {t('ui.pagination_summary', {
            start: formatCount(resultStart),
            end: formatCount(resultEnd),
            total: formatCount(totalCount),
          })}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          {onPageSizeChange && (
            <div className="flex items-center gap-2">
              <label htmlFor="superadmin-affiliates-page-size" className="text-xs font-medium text-text-secondary">
                {t('ui.rows_per_page')}
              </label>
              <select
                id="superadmin-affiliates-page-size"
                value={pageSize}
                onChange={(e) => onPageSizeChange(Number(e.target.value))}
                className="min-h-11 rounded-xl border border-border-input bg-input px-3 py-1.5 text-xs text-text-primary focus:outline-none focus:border-border-focus focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {SUPERADMIN_AFFILIATE_PAGE_SIZE_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {formatCount(size)}
                  </option>
                ))}
              </select>
            </div>
          )}
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setPage}
            data-testid="superadmin_affiliates-superadmin-affiliates-table-superadmin-affiliates-table-pagination"
          />
        </div>
      </div>
    </div>
  );
}
