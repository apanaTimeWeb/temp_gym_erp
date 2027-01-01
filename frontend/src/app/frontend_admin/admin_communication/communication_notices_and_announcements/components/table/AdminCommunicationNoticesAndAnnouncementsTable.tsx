"use client";
// RESPONSIBILITY: Announcements table with search/filter toolbar, status badges, pin/edit/delete row actions.
// DATA FLOW: feature data/state and user input → AdminCommunicationNoticesAndAnnouncementsTable → accessible UI/events routed to owning hooks (admin_communication/communication_notices_and_announcements/components/table/AdminCommunicationNoticesAndAnnouncementsTable.tsx)

import { useLocale, useTranslations } from 'next-intl';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { displayValue } from '@/lib/display_value';
import { ADMIN_ANNOUNCEMENTS_ROUTES } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/config/admin_communication_notices_and_announcements.url_config';
import { formatDate, formatNumber } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/utils/AdminCommunicationNoticesAndAnnouncementsFormatters';

import { Search, Pin, PinOff, Edit2, Trash2, Eye, RotateCcw, ArrowUp, ArrowDown, ArrowUpDown, Shield } from 'lucide-react';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/components/AdminCommunicationNoticesAndAnnouncementsPagination';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/components/AdminCommunicationNoticesAndAnnouncementsTableSkeleton';
import { useAdminAnnouncementsLogic } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/hooks/useAdminCommunicationNoticesAndAnnouncementsLogic';
import { useAdminAnnouncementsStore } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/state/useAdminCommunicationNoticesAndAnnouncementsStore';
import {
  ANNOUNCEMENTS_ITEMS_PER_PAGE,
  ANNOUNCEMENT_STATUS_OPTIONS,
  ANNOUNCEMENT_PRIORITY_OPTIONS,
  ANNOUNCEMENT_GYM_OPTIONS,
  ANNOUNCEMENT_STATUS_STYLES, ANNOUNCEMENT_STATUS_LABEL_KEYS, ANNOUNCEMENT_PRIORITY_LABEL_KEYS,
  ANNOUNCEMENT_PRIORITY_STYLES,
} from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/constants/AdminCommunicationNoticesAndAnnouncementsConstants';
import type { AnnouncementStatus, AnnouncementPriority } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/types/AdminCommunicationNoticesAndAnnouncementsTypes';
import AdminAnnouncementsEmptyState from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/components/empty_state/AdminCommunicationNoticesAndAnnouncementsEmptyState';
import { CopyButton } from '@/components/ui/CopyButton';
import { extractSafeAnnouncementErrorMessage } from '@/app/frontend_admin/admin_communication/communication_notices_and_announcements/utils/AdminCommunicationNoticesAndAnnouncementsSafeError';

const TABLE_COLUMN_COUNT = 11;

/**
 * AdminCommunicationNoticesAndAnnouncementsTable renders the admin announcements table UI surface and coordinates only the state or handlers required by its owning module.
 * @remarks Business behavior remains inside the feature module and semantic theme tokens are consumed at the JSX boundary.
 * @description AdminCommunicationNoticesAndAnnouncementsTable: Announcements table with search/filter toolbar, status badges, pin/edit/delete row actions.
 * @dependencies Consumes AdminAnnouncementsFormatters, AdminAnnouncementsFormatters, AdminNavigationLayoutPagination, AdminNavigationLayoutTableSkeleton, useAdminAnnouncementsLogic.
 * @edge-case Preserves loading, empty, error, permission, and recovery states and keeps API/mutation ownership outside the view layer.
 */
const ANNOUNCEMENT_HEADER_KEYS = ['empty', 'titlePreview', 'audience', 'branches', 'schedule', 'priority', 'status', 'views', 'acknowledged', 'delivery', 'actions'] as const;

/**
 * AdminCommunicationNoticesAndAnnouncementsTable is the table-level interaction surface for the Admin Announcements feature.
 * @remarks Owns table presentation, filters, pagination, row actions, and their feature-local wiring; it does not own API or mutation implementation.
 * @dependencies Consumes AdminAnnouncementsConstants, useAdminAnnouncementsLogic, useAdminAnnouncementsStore, AdminNavigationLayoutPagination, AdminNavigationLayoutTableSkeleton, and module formatters.
 * @edge-case Preserves loading/error/empty states, filtered-empty states, keyboard-accessible row actions, and repeatable pagination/filter interactions.
 
 * @description AdminCommunicationNoticesAndAnnouncementsTable renders the AnnouncementsManagementTable interface for its owning feature.
 */
export default function AdminCommunicationNoticesAndAnnouncementsTable() {
  const locale = useLocale();
  const t = useTranslations();

  const {
    paginated, status, error, retryAnnouncements, openEdit,
    deleteAnnouncement, togglePin,
    currentPage, setCurrentPage, totalPages, totalItems,
  } = useAdminAnnouncementsLogic();

  const {
    search, setSearch,
    statusFilter, setStatusFilter,
    priorityFilter, setPriorityFilter,
    gymFilter, setGymFilter,
  } = useAdminAnnouncementsStore();

  const hasFilters = Boolean(search || statusFilter !== 'all' || priorityFilter !== 'all' || gymFilter !== 'all');
  const resetFilters = () => { setSearch(''); setStatusFilter('all'); setPriorityFilter('all'); setGymFilter('all'); setCurrentPage(1); };
  type SortKey = 'title' | 'branches' | 'publishedAt' | 'priority' | 'status' | 'viewCount' | 'acknowledgedCount';
  const [sortKey, setSortKey] = useState<SortKey>('publishedAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const sortableFields: Record<string, SortKey | undefined> = {
    titlePreview: 'title', branches: 'branches', schedule: 'publishedAt', priority: 'priority',
    status: 'status', views: 'viewCount', acknowledged: 'acknowledgedCount',
  };
  const sortedAnnouncements = useMemo(() => [...paginated].sort((left, right) => {
    if (Boolean(left.isPinned) !== Boolean(right.isPinned)) return left.isPinned ? -1 : 1;
    const getValue = (item: (typeof paginated)[number]): string | number => {
      if (sortKey === 'branches') return item.gymNames.join(', ');
      if (sortKey === 'priority') return ({ high: 3, medium: 2, low: 1 } as const)[item.priority] ?? 0;
      const value = item[sortKey];
      return typeof value === 'number' ? value : String(value ?? '');
    };
    const a = getValue(left); const b = getValue(right);
    const result = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), locale, { numeric: true, sensitivity: 'base' });
    return sortDirection === 'asc' ? result : -result;
  }), [paginated, locale, sortDirection, sortKey]);
  const activateSort = (field: SortKey) => {
    if (field === sortKey) setSortDirection((current) => current === 'asc' ? 'desc' : 'asc');
    else { setSortKey(field); setSortDirection(field === 'publishedAt' ? 'desc' : 'asc'); }
  };

  if (status === 'pending') return <AdminNavigationLayoutTableSkeleton rows={6} cols={TABLE_COLUMN_COUNT} />;

  if (status === 'error' && !paginated.length) {
    const safeDetail = extractSafeAnnouncementErrorMessage(error, '');
    return (
      <div role="alert" className="bg-danger-bg border border-border rounded-xl p-6 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <span className="text-sm text-danger-text font-medium">{t('announcements.admin_announcements_table.text_931dc77aed')}</span>
          {safeDetail ? <p className="mt-1 text-xs text-secondary">{safeDetail}</p> : null}
        </div>
        <button type="button" onClick={() => { void retryAnnouncements(); }} className="min-h-11 min-w-11 rounded-lg border border-border px-3 font-semibold text-text-primary hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="announcements-management-announcements-management-table-retry-announcements">{t('announcements.admin_announcements_table.retry')}</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <span className="absolute inset-y-0 start-3 flex items-center pointer-events-none"><Search size={18} className="text-secondary" aria-hidden="true" strokeWidth={2} /></span>
            <input
              type="text"
              placeholder={t('announcements.admin_announcements_table.text_52fbc15299')}
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full ps-9 pe-4 py-2 bg-input border border-border-input rounded-xl text-sm text-text-primary focus-visible:outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base ease-in-out min-h-11"
              aria-label={t('announcements.admin_announcements_table.text_26b646aa94')}
             data-testid="admin_announcements-admin_announcements-table-control"/>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="w-full sm:w-auto bg-input border border-border-input rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:border-primary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11"
            aria-label={t('announcements.admin_announcements_table.text_f43653d7fa')}
           data-testid="admin_announcements-admin_announcements-table-control-2">
            {ANNOUNCEMENT_STATUS_OPTIONS.map((o, __testIdIndex98) => <option key={o.value} value={o.value} data-testid={`admin_announcements-admin_announcements-table-control-3-map98-${__testIdIndex98}-1`}>{t(o.labelKey)}</option>)}
          </select>
          <select
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            className="w-full sm:w-auto bg-input border border-border-input rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:border-primary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11"
            aria-label={t('announcements.admin_announcements_table.text_870c2d046e')}
           data-testid="admin_announcements-admin_announcements-table-control-4">
            <option value="all" data-testid="admin_announcements-admin_announcements-table-control-5">{t('announcements.admin_announcements_table.text_8b807ad7ec')}</option>
            {ANNOUNCEMENT_PRIORITY_OPTIONS.map((o, __testIdIndex107) => <option key={o.value} value={o.value} data-testid={`admin_announcements-admin_announcements-table-control-6-map107-${__testIdIndex107}-1`}>{t(o.labelKey)}</option>)}
          </select>
          <select
            value={gymFilter}
            onChange={e => setGymFilter(e.target.value)}
            className="w-full sm:w-auto bg-input border border-border-input rounded-xl px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:border-primary motion-safe:transition-all motion-safe:duration-base ease-in-out focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11"
            aria-label={t('announcements.admin_announcements_table.text_aee7f4f0e8')}
           data-testid="admin_announcements-admin_announcements-table-control-7">
            {ANNOUNCEMENT_GYM_OPTIONS.map((o, __testIdIndex115) => <option key={o.value} value={o.value} data-testid={`admin_announcements-admin_announcements-table-control-8-map115-${__testIdIndex115}-1`}>{t(o.labelKey)}</option>)}
          </select>
          {hasFilters && (
            <button type="button"
              onClick={resetFilters}
              className="min-h-11 min-w-11 flex items-center gap-1.5 px-3 py-2 bg-input border border-border rounded-xl text-xs text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out motion-safe:active:scale-95"
              aria-label={t('announcements.admin_announcements_table.text_56553100b0')}
             data-testid="admin_announcements-admin_announcements-table-click-2">
              <RotateCcw size={18} aria-hidden="true" strokeWidth={2} /> {t('announcements.admin_announcements_table.text_44c57abd88')}</button>
          )}
          <span className="ms-auto text-xs text-secondary tabular-nums">{t('admin_communication_notices_and_announcements.countSummary', { count: totalItems })}</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-card border border-border rounded-2xl shadow-card overflow-hidden">
        <div className="md:overflow-x-auto md:max-h-160 md:overflow-auto">
          <table data-admin-responsive-table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-10 bg-floating">
              <tr className="border-b border-border">
                {ANNOUNCEMENT_HEADER_KEYS.map((key, idx) => {
                  const field = sortableFields[key];
                  const isSorted = field !== undefined && field === sortKey;
                  const ariaSort = !isSorted ? 'none' : sortDirection === 'asc' ? 'ascending' : 'descending';
                  const SortIcon = !isSorted ? ArrowUpDown : sortDirection === 'asc' ? ArrowUp : ArrowDown;
                  return <th key={key} scope="col" aria-sort={field ? ariaSort : undefined} className={`px-2.5 py-3 text-xs font-semibold text-secondary uppercase tracking-wider whitespace-nowrap ${idx === 0 ? 'max-md:static md:sticky md:start-0 z-10 bg-floating md:border-e md:border-border w-9' : ''}`}>
                    {key === 'empty' ? '' : field ? <button type="button" onClick={() => activateSort(field)} className="inline-flex items-center gap-1 rounded min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t(`announcements.admin_announcements_table.header.${key}`)} data-testid={`announcements-management-announcements-management-table-header-${key}`}>{t(`announcements.admin_announcements_table.header.${key}`)}<SortIcon size={15} aria-hidden="true" strokeWidth={2} /></button> : t(`announcements.admin_announcements_table.header.${key}`)}
                  </th>;
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT}><AdminAnnouncementsEmptyState hasFilters={hasFilters} onResetFilters={resetFilters} /></td>
                </tr>
              ) : sortedAnnouncements.map((a , __testIdIndex145) => (
                <tr key={a.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  {/* Pin indicator */}
                  <td data-label="" className="px-2.5 py-3 md:w-9 max-md:static md:sticky md:start-0 bg-card group-hover:bg-surface-hover md:border-e md:border-border motion-safe:transition-colors motion-safe:duration-base">
                    {a.isPinned ? <Pin size={18} className="text-warning-text" aria-hidden="true" strokeWidth={2} /> : <span className="max-md:hidden" />}
                  </td>
                  {/* Title + preview */}
                  <td data-label={t('announcements.admin_announcements_table.header.titlePreview')} className="px-2.5 py-3 md:max-w-52">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-semibold text-text-primary md:truncate">{displayValue(a.title)}</p>
                        <CopyButton text={a.title} label={a.title} />
                        {(a.createdBy === 'SUPERADMIN' || a.isPlatformNotice) && (
                          <span className="inline-flex w-fit items-center gap-1 px-1.5 py-0.5 rounded text-xs font-bold bg-primary-subtle text-primary-text border border-border uppercase tracking-wider">
                            <Shield size={16} aria-hidden="true" strokeWidth={2} /> {t('admin_communication_notices_and_announcements.platformBadge')}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-secondary md:truncate mt-0.5">{a.body ? `${a.body.slice(0, 65)}…` : '—'}</p>
                    </div>
                  </td>
                  {/* Audience */}
                  <td data-label={t('announcements.admin_announcements_table.header.audience')} className="px-2.5 py-3">
                    <div className="flex flex-wrap gap-1">
                      {a.audience.map((aud: string) => (
                        <span key={aud} className="inline-flex w-fit px-2 py-0.5 bg-primary-subtle text-primary-text text-xs rounded-full font-medium capitalize" data-testid={`announcements-management-announcements-management-table-audience-${a.id}-${aud}`}>{aud}</span>
                      ))}
                    </div>
                  </td>
                  {/* Branches */}
                  <td data-label={t('announcements.admin_announcements_table.header.branches')} className="px-2.5 py-3 text-xs text-secondary md:whitespace-nowrap">
                    {a.gymNames.length === 0 ? '—' : a.gymNames.map((gymName, gIdx) => (<span key={gymName}>{gymName.toLowerCase().includes('all') ? gymName : <Link href={ADMIN_ANNOUNCEMENTS_ROUTES.gymBranchDirectory(gymName)} className="text-primary-text hover:underline">{gymName}</Link>}{gIdx < a.gymNames.length - 1 ? ', ' : ''}</span>))}
                  </td>
                  {/* Schedule */}
                  <td data-label={t('announcements.admin_announcements_table.header.schedule')} className="px-2.5 py-3 text-xs text-secondary whitespace-nowrap">
                    <div>
                      <p>{formatDate(a.publishedAt, locale)}</p>
                      <p className="text-disabled">→ {formatDate(a.expiresAt, locale)}</p>
                    </div>
                  </td>
                  {/* Priority */}
                  <td data-label={t('announcements.admin_announcements_table.header.priority')} className="px-2.5 py-3">
                    <span className={`inline-flex w-fit px-2 py-0.5 rounded-full text-xs font-bold uppercase whitespace-nowrap ${ANNOUNCEMENT_PRIORITY_STYLES[a.priority as AnnouncementPriority]}`} data-testid={`announcements-management-announcements-management-table-priority-${a.id}`}>
                      {t(ANNOUNCEMENT_PRIORITY_LABEL_KEYS[a.priority as AnnouncementPriority])}
                    </span>
                  </td>
                  {/* Status */}
                  <td data-label={t('announcements.admin_announcements_table.header.status')} className="px-2.5 py-3">
                    <span className={`inline-flex w-fit px-2 py-0.5 rounded-full text-xs font-bold border capitalize whitespace-nowrap ${ANNOUNCEMENT_STATUS_STYLES[a.status as AnnouncementStatus]}`} data-testid={`announcements-management-announcements-management-table-status-${a.id}`}>
                      {t(ANNOUNCEMENT_STATUS_LABEL_KEYS[a.status as AnnouncementStatus])}
                    </span>
                  </td>
                  {/* Views */}
                  <td data-label={t('announcements.admin_announcements_table.header.views')} className="px-2.5 py-3">
                    <div className="flex items-center gap-1 text-xs text-secondary tabular-nums">
                      <Eye size={16} aria-hidden="true" strokeWidth={2} /> {(a.viewCount === null || a.viewCount === undefined ? '—' : formatNumber(a.viewCount, locale))}
                    </div>
                  </td>
                  {/* Acknowledged */}
                  <td data-label={t('announcements.admin_announcements_table.header.acknowledged')} className="px-2.5 py-3 text-xs text-secondary whitespace-nowrap tabular-nums">
                    {(a.acknowledgedCount === null || a.acknowledgedCount === undefined ? '—' : formatNumber(a.acknowledgedCount, locale))}
                  </td>
                  {/* Delivery */}
                  <td data-label={t('announcements.admin_announcements_table.header.delivery')} className="px-2.5 py-3 text-xs text-secondary whitespace-nowrap capitalize">
                    {displayValue(a.deliveryStatus)}
                  </td>
                  {/* Actions */}
                  <td data-label={t('announcements.admin_announcements_table.header.actions')} className="px-2.5 py-3">
                    <div className="flex items-center gap-0.5 opacity-100 motion-safe:transition-opacity motion-safe:duration-base">
                      <button type="button"
                        onClick={() => togglePin(a.id)}
                        className={`motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 min-h-11 min-w-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page p-1.5 rounded-lg ${a.isPinned ? 'text-warning-text hover:bg-warning-bg' : 'text-secondary hover:text-warning-text hover:bg-warning-bg'}`}
                        aria-label={a.isPinned ? t('announcements.admin_announcements_table.auto_ed86d9759e') : t('announcements.admin_announcements_table.auto_8f947cbef2')}
                       data-testid={`admin_announcements-admin_announcements-table-click-3-map145-${__testIdIndex145}-1`}>
                        {a.isPinned ? <PinOff size={18} aria-hidden="true" strokeWidth={2} /> : <Pin size={18} aria-hidden="true" strokeWidth={2} />}
                      </button>
                      {a.createdBy === 'SUPERADMIN' || a.isPlatformNotice ? (
                        <span className="text-xs text-secondary italic px-2">{t('admin_communication_notices_and_announcements.managedByPlatform')}</span>
                      ) : (
                        <>
                          <button type="button"
                            onClick={() => openEdit(a)}
                            className="min-h-11 min-w-11 p-1.5 rounded-lg text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out motion-safe:active:scale-95"
                            aria-label={t('announcements.admin_announcements_table.text_e8b9965bfd')}
                           data-testid={`admin_announcements-admin_announcements-table-click-4-map145-${__testIdIndex145}-2`}>
                            <Edit2 size={18} aria-hidden="true" strokeWidth={2} />
                          </button>
                          <button type="button"
                            onClick={() => void deleteAnnouncement(a.id)}
                            className="min-h-11 min-w-11 p-1.5 rounded-lg text-secondary hover:text-danger-text hover:bg-danger-bg motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ease-in-out motion-safe:active:scale-95"
                            aria-label={t('announcements.admin_announcements_table.text_bec58ef798')}
                           data-testid={`admin_announcements-admin_announcements-table-click-5-map145-${__testIdIndex145}-3`}>
                            <Trash2 size={18} aria-hidden="true" strokeWidth={2} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {totalPages > 1 && (
          <div className="border-t border-border">
            <AdminNavigationLayoutPagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={totalItems}
              itemsPerPage={ANNOUNCEMENTS_ITEMS_PER_PAGE}
            />
          </div>
        )}
      </div>
    </div>
  );
}
