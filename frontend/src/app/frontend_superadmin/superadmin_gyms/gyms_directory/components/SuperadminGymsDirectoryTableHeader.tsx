'use client';

// RESPONSIBILITY: Renders the sticky, sortable gyms table header with semantic tokens and i18n labels.

import React from 'react';
import { useTranslations } from 'next-intl';

export interface SuperadminGymsDirectoryTableHeaderProps {
  effectiveSortBy: string;
  effectiveSortOrder: 'asc' | 'desc';
  handleSort: (col: string) => void;
  renderSortIndicator: (col: string) => React.ReactNode;
  isColVisible: (col: string) => boolean;
  scrolledLeft: boolean;
  scrolledRight: boolean;
}

const STICKY_HEADER_CLASS = 'sticky-header-cell z-20 p-3.5 border-b border-border whitespace-nowrap hidden md:table-cell';
const SORT_BUTTON_CLASS = 'inline-flex items-center gap-1.5 hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded cursor-pointer min-h-11';

/**
 * @description Sortable header row for the gyms table.
 * @dependencies Reads only header props and next-intl labels.
 * @edge-case Exposes aria-sort for every sortable column and keeps sticky scroll shadows.
 */
export function SuperadminGymsDirectoryTableHeader({
  effectiveSortBy,
  effectiveSortOrder,
  handleSort,
  renderSortIndicator,
  isColVisible,
  scrolledLeft,
  scrolledRight,
}: SuperadminGymsDirectoryTableHeaderProps) {
  const t = useTranslations('superadmin_gyms');
  const sortState = (column: string, keys: string[]): 'ascending' | 'descending' | 'none' => {
    if (!keys.includes(effectiveSortBy)) return 'none';
    return effectiveSortOrder === 'asc' ? 'ascending' : 'descending';
  };
  const sortOrderLabel = (column: string, keys: string[]): string => {
    const isActive = keys.includes(effectiveSortBy);
    return isActive && effectiveSortOrder === 'asc' ? t('ui.descending') : t('ui.ascending');
  };

  return (
    <thead className="sticky top-0 z-10 bg-floating border-b border-border shadow-card text-xs font-bold uppercase tracking-wider text-text-secondary">
      <tr>
        <th
          scope="col"
          aria-sort={sortState('gymName', ['gymName', 'name'])}
          className={`sticky-header-corner-left bg-floating z-20 p-3 text-center w-40 min-w-36 max-w-48 border-b border-e border-border motion-safe:transition-shadow motion-safe:duration-fast whitespace-nowrap ${
            scrolledLeft ? 'shadow-card' : ''
          }`}
        >
          <button type="button" onClick={() => handleSort('gymName')} aria-label={t('ui.sort_by_name_aria')} className={SORT_BUTTON_CLASS}>
            <span>{t('ui.column_gym_name')}</span>
            {renderSortIndicator('gymName')}
          </button>
        </th>

        {isColVisible('owner') && (
          <th scope="col" aria-sort={sortState('ownerName', ['ownerName', 'owner'])} className={`${STICKY_HEADER_CLASS} text-start w-36 min-w-32`}>
            <button type="button" onClick={() => handleSort('ownerName')} aria-label={t('ui.sort_by_owner_aria')} className={SORT_BUTTON_CLASS}>
              <span>{t('ui.column_owner')}</span>
              {renderSortIndicator('ownerName')}
            </button>
          </th>
        )}
        {isColVisible('plan') && <th scope="col" className={`${STICKY_HEADER_CLASS} text-start w-20 min-w-[72px]`}>{t('ui.column_plan')}</th>}
        {isColVisible('status') && <th scope="col" className={`${STICKY_HEADER_CLASS} text-start w-24 min-w-[88px]`}>{t('ui.column_status')}</th>}
        {isColVisible('members') && (
          <th scope="col" aria-sort={sortState('memberCount', ['memberCount'])} className={`${STICKY_HEADER_CLASS} text-end w-22 min-w-20`}>
            <button type="button" onClick={() => handleSort('memberCount')} aria-label={t('ui.sort_member_count_aria', { order: sortOrderLabel('memberCount', ['memberCount']) })} className={`${SORT_BUTTON_CLASS} justify-end ms-auto`}>
              <span>{t('ui.members_ef53538a')}</span>
              {renderSortIndicator('memberCount')}
            </button>
          </th>
        )}
        {isColVisible('mrr') && (
          <th scope="col" aria-sort={sortState('monthlyRevenue', ['monthlyRevenue'])} className={`${STICKY_HEADER_CLASS} text-end w-24 min-w-20`}>
            <button type="button" onClick={() => handleSort('monthlyRevenue')} aria-label={t('ui.sort_monthly_revenue_aria', { order: sortOrderLabel('monthlyRevenue', ['monthlyRevenue']) })} className={`${SORT_BUTTON_CLASS} justify-end ms-auto`}>
              <span>{t('ui.mrr_35432afe')}</span>
              {renderSortIndicator('monthlyRevenue')}
            </button>
          </th>
        )}
        {isColVisible('expiry') && (
          <th scope="col" aria-sort={sortState('planExpiresAt', ['planExpiresAt'])} className={`${STICKY_HEADER_CLASS} text-start w-28 min-w-24`}>
            <button type="button" onClick={() => handleSort('planExpiresAt')} aria-label={t('ui.sort_by_expiry_aria')} className={SORT_BUTTON_CLASS}>
              <span>{t('ui.column_expiry_date')}</span>
              {renderSortIndicator('planExpiresAt')}
            </button>
          </th>
        )}
        {isColVisible('planActivatedAt') && (
          <th scope="col" className={`${STICKY_HEADER_CLASS} text-start w-36 min-w-36`}>{t('ui.column_plan_activated_at')}</th>
        )}
        {isColVisible('lastStatusChange') && (
          <th scope="col" aria-sort={sortState('lastActiveAt', ['lastActiveAt'])} className={`${STICKY_HEADER_CLASS} text-start w-48 min-w-48`}>
            <button type="button" onClick={() => handleSort('lastActiveAt')} aria-label={t('ui.sort_last_active_time_aria', { order: sortOrderLabel('lastActiveAt', ['lastActiveAt']) })} className={SORT_BUTTON_CLASS}>
              <span>{t('ui.last_active_b32a44ea')}</span>
              {renderSortIndicator('lastActiveAt')}
            </button>
          </th>
        )}
        {isColVisible('separateSubscription') && (
          <th scope="col" className={`${STICKY_HEADER_CLASS} text-start w-32 min-w-32`}>{t('ui.column_subscription')}</th>
        )}
        {isColVisible('separateAccess') && (
          <th scope="col" className={`${STICKY_HEADER_CLASS} text-start w-28 min-w-28`}>{t('ui.column_access')}</th>
        )}

        <th
          scope="col"
          className={`sticky-header-corner-right bg-floating z-20 p-2 text-center w-40 min-w-40 max-w-40 border-b border-s border-border motion-safe:transition-shadow motion-safe:duration-fast whitespace-nowrap ${
            scrolledRight ? 'shadow-card' : ''
          }`}
        >
          {t('ui.actions_06df3300')}
        </th>
      </tr>
    </thead>
  );
}

export default SuperadminGymsDirectoryTableHeader;
