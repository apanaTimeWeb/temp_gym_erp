"use client";
// RESPONSIBILITY: Render active health alerts, sortable/paginated records, configured action links, and confirmed dismissals.
// DATA FLOW: feature data/state and user input → AdminGymsHealthAlertsMonitoringTable → accessible UI/events routed to owning hooks (admin_gym_health_alerts/gym_health_alerts_monitoring/components/table/AdminGymsHealthAlertsMonitoringTable.tsx)

import { useMemo, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { ArrowDown, ArrowUp, ArrowUpDown, CheckCircle2, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { formatDateTime } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/utils/AdminGymsHealthAlertsMonitoringFormatters';
import { useAdminGymHealthAlertsLogic } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/hooks/useAdminGymsHealthAlertsMonitoringLogic';
import { ADMIN_GYMS_HEALTH_ALERTS_MONITORING_ROUTES } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/config/admin_gyms_health_alerts_monitoring.url_config';
import { GYM_HEALTH_ALERT_SEVERITY_LABEL_KEYS, GYM_HEALTH_ALERT_SEVERITY_STYLES, GYM_HEALTH_ITEMS_PER_PAGE } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/constants/AdminGymsHealthAlertsMonitoringConstants';
import type { GymHealthAlert } from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/types/AdminGymsHealthAlertsMonitoringTypes';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_gyms/gyms_health_alerts_monitoring/components/AdminGymsHealthAlertsMonitoringTableSkeleton';
import { CopyButton } from '@/components/ui/CopyButton';

const TABLE_COLUMN_COUNT = 6;

 type SortKey = 'severity' | 'title' | 'gymName' | 'detectedAt';
 type SortDirection = 'asc' | 'desc';

function resolveActionUrl(actionKey: string): string | null {
  if (actionKey === 'members') return ADMIN_GYMS_HEALTH_ALERTS_MONITORING_ROUTES.members;
  if (actionKey === 'finance') return ADMIN_GYMS_HEALTH_ALERTS_MONITORING_ROUTES.finance;
  if (actionKey === 'hr') return ADMIN_GYMS_HEALTH_ALERTS_MONITORING_ROUTES.hr;
  if (actionKey === 'attendance') return ADMIN_GYMS_HEALTH_ALERTS_MONITORING_ROUTES.attendance;
  return null;
}

function compareAlerts(left: GymHealthAlert, right: GymHealthAlert, key: SortKey): number {
  if (key === 'detectedAt') {
    const leftTime = Date.parse(left.detectedAt);
    const rightTime = Date.parse(right.detectedAt);
    if (Number.isFinite(leftTime) && Number.isFinite(rightTime)) return leftTime - rightTime;
    if (Number.isFinite(leftTime)) return 1;
    if (Number.isFinite(rightTime)) return -1;
  }
  return String(left[key]).localeCompare(String(right[key]), undefined, { numeric: true, sensitivity: 'base' });
}

/**
 * @description AdminGymsHealthAlertsMonitoringTable renders the GymHealthAlertsMonitoringTable interface for its owning feature.
 * @dependencies Uses feature-local hooks and zero-business UI primitives.
 * @edge-case Preserves contract-defined loading, empty, error, permission, and recovery states.
 */
export default function AdminGymsHealthAlertsMonitoringTable() {
  const t = useTranslations();
  const locale = useLocale();
  const { alerts, status, dismissAlert, retryAlerts, hasActiveFilters } = useAdminGymHealthAlertsLogic();
  const [sortKey, setSortKey] = useState<SortKey | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [pageSize, setPageSize] = useState<number>(GYM_HEALTH_ITEMS_PER_PAGE);
  const filterKey = `${alerts.length}:${alerts[0]?.id ?? ''}:${pageSize}:${hasActiveFilters}`;
  const [pageState, setPageState] = useState<{ key: string; page: number }>({ key: filterKey, page: 1 });
  const currentPage = pageState.key === filterKey ? pageState.page : 1;

  const sortedAlerts = useMemo(() => {
    if (!sortKey) return alerts;
    return [...alerts].sort((left, right) => compareAlerts(left, right, sortKey) * (sortDirection === 'asc' ? 1 : -1));
  }, [alerts, sortDirection, sortKey]);
  const totalPages = Math.max(1, Math.ceil(sortedAlerts.length / pageSize));
  const activePage = Math.min(currentPage, totalPages);
  const visibleAlerts = sortedAlerts.slice((activePage - 1) * pageSize, activePage * pageSize);
  const startRecord = sortedAlerts.length ? (activePage - 1) * pageSize + 1 : 0;
  const endRecord = Math.min(activePage * pageSize, sortedAlerts.length);

  function setPage(updater: number | ((prev: number) => number)) {
    const next = typeof updater === 'function' ? updater(activePage) : updater;
    setPageState({ key: filterKey, page: next });
  }

  function changeSort(nextKey: SortKey) {
    setPage(1);
    if (sortKey === nextKey) setSortDirection((current) => current === 'asc' ? 'desc' : 'asc');
    else { setSortKey(nextKey); setSortDirection('asc'); }
  }

  function renderSortHeader(key: SortKey, label: string) {
    const active = sortKey === key;
    const sortIcon = !active ? <ArrowUpDown size={14} aria-hidden="true" /> : sortDirection === 'asc' ? <ArrowUp size={14} aria-hidden="true" /> : <ArrowDown size={14} aria-hidden="true" />;
    return (
      <th
        scope="col"
        aria-sort={active ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'}
        className={`px-4 py-3 ${key === 'severity' ? 'sticky start-0 z-10 bg-floating border-e border-border' : ''}`}
      >
        <button
          type="button"
          onClick={() => changeSort(key)}
          aria-label={t('gym-health-alerts.admin_gym_health_alerts_table.sortBy', { column: label })}
          className="inline-flex min-h-11 items-center gap-2 rounded text-start hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="gym-health-alerts-monitoring-gym-health-alerts-monitoring-table-change-sort"
        >
          {label}
          {sortIcon}
        </button>
      </th>
    );
  }

  if (status === 'pending') return <AdminNavigationLayoutTableSkeleton rows={6} cols={TABLE_COLUMN_COUNT} />;
  if (status === 'error') return <div className="rounded-2xl border border-border bg-card p-8 text-center text-sm text-danger-text shadow-card" role="alert" data-testid="admin_gym_health_alerts-admin_gym_health_alerts-table-control"><p>{t('gym-health-alerts.admin_gym_health_alerts_table.text_9f3ad23bcd')}</p><button type="button" onClick={() => void retryAlerts()} className="mt-3 min-h-11 min-w-11 rounded px-3 underline text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="gym-health-alerts-monitoring-gym-health-alerts-monitoring-table-retry-alerts">{t('gym-health-alerts.admin_gym_health_alerts_table.retry')}</button></div>;
  if (!alerts.length) return <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-card">{!hasActiveFilters && <CheckCircle2 size={18} strokeWidth={2} className="mx-auto mb-3 text-success-text" aria-hidden="true" />}<p className="text-sm font-semibold text-text-primary">{t(hasActiveFilters ? 'gym-health-alerts.admin_gym_health_alerts_table.noMatches' : 'gym-health-alerts.admin_gym_health_alerts_table.text_d0a3276f46')}</p></div>;

  return (
    <section className="rounded-2xl border border-border bg-card shadow-card overflow-hidden" aria-label={t('gym-health-alerts.admin_gym_health_alerts_table.text_b969680a49')}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 bg-floating">
        <p className="text-sm text-secondary" aria-live="polite" data-testid="gym-health-alerts-monitoring-gym-health-alerts-monitoring-table-live-region">{t('gym-health-alerts.admin_gym_health_alerts_table.paginationSummary', { start: startRecord, end: endRecord, total: sortedAlerts.length })}</p>
        <label className="flex items-center gap-2 text-sm text-secondary">{t('gym-health-alerts.admin_gym_health_alerts_table.rowsPerPage')}
          <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="min-h-11 rounded-md border border-border bg-input px-2 text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" aria-label={t('gym-health-alerts.admin_gym_health_alerts_table.rowsPerPage')} data-testid="gym-health-alerts-monitoring-gym-health-alerts-monitoring-table-set-page-size">
            {[10, 25, 50].map((size) => <option key={size} value={size}>{size}</option>)}
          </select>
        </label>
      </div>
      <div className="overflow-x-auto max-h-160 overflow-auto">
        <table className="w-full md:min-w-200 text-start border-collapse max-md:[&_tbody_td]:gap-3 max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:text-start max-md:[&_tbody_td::before]:text-start" data-admin-responsive-table>
          <thead className="sticky top-0 z-10 bg-floating">
            <tr className="border-b border-border text-xs uppercase tracking-wider text-secondary">
              {renderSortHeader('severity', t('gym-health-alerts.admin_gym_health_alerts_table.text_de314fa0c9'))}
              {renderSortHeader('title', t('gym-health-alerts.admin_gym_health_alerts_table.text_b969680a49'))}
              {renderSortHeader('gymName', t('gym-health-alerts.admin_gym_health_alerts_table.text_bc4359231d'))}
              {renderSortHeader('detectedAt', t('gym-health-alerts.admin_gym_health_alerts_table.text_74fb2cc6c8'))}
              <th scope="col" className="px-4 py-3">{t('gym-health-alerts.admin_gym_health_alerts_table.text_97c89a4d66')}</th>
              <th scope="col" className="px-4 py-3 text-end">{t('gym-health-alerts.admin_gym_health_alerts_table.text_70afe9eff3')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visibleAlerts.map((alert) => {
              const href = resolveActionUrl(alert.actionKey);
              return (
                <tr key={alert.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group">
                  <td className="max-md:static sticky start-0 bg-card md:border-e md:border-border px-5 py-4">
                    <span className={`inline-flex w-fit rounded-full border px-2.5 py-1 text-xs font-semibold uppercase ${GYM_HEALTH_ALERT_SEVERITY_STYLES[alert.severity]}`} data-testid={`admin_gym_health_alerts-admin_gym_health_alerts-table-severity-${alert.id}`}>{t(GYM_HEALTH_ALERT_SEVERITY_LABEL_KEYS[alert.severity])}</span>
                  </td>
                  <td className="px-4 py-4">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-semibold text-text-primary">{alert.title}</p>
                        <CopyButton text={alert.title} label={alert.title} />
                      </div>
                      <p className="text-xs text-secondary">{alert.description}</p>
                      <p className="text-xs text-secondary">{alert.metric} {t('gym-health-alerts.admin_gym_health_alerts_table.text_e7d139364f')}{' '}{alert.threshold}</p>
                    </div>
                  </td>
                  <td className="px-4 py-4 text-sm text-text-primary">
                    <Link
                      href={ADMIN_GYMS_HEALTH_ALERTS_MONITORING_ROUTES.branchSearch(alert.gymName)}
                      className="inline-flex min-h-11 items-center font-medium text-text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                      title={t('gym-health-alerts.admin_gym_health_alerts_table.viewInDirectory', { gymName: alert.gymName })}
                    >
                      {alert.gymName}
                    </Link>
                  </td>
                  <td className="px-4 py-4 text-sm text-secondary tabular-nums">{formatDateTime(alert.detectedAt, locale)}</td>
                  <td className="px-4 py-4">{href ? <Link data-testid={`admin_gym_health_alerts-admin_gym_health_alerts-table-navigate-${alert.id}`} href={href} className="inline-flex min-h-11 items-center text-sm font-semibold text-primary underline-offset-4 hover:underline rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring">{t('gym-health-alerts.admin_gym_health_alerts_table.text_c0ba32fc60')}</Link> : <span className="text-xs text-disabled">{t('gym-health-alerts.admin_gym_health_alerts_table.text_a42c475248')}</span>}</td>
                  <td className="px-4 py-4 text-end"><button type="button" onClick={() => dismissAlert(alert.id, alert.title)} aria-label={t('gym-health-alerts.AdminGymHealthAlertsTable.auto_dismiss', { title: alert.title })} className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-lg text-secondary hover:bg-danger-bg hover:text-danger-text motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid={`admin_gym_health_alerts-admin_gym_health_alerts-table-dismiss-${alert.id}`}><X size={18} strokeWidth={2} aria-hidden="true" /></button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <nav aria-label={t('gym-health-alerts.admin_gym_health_alerts_table.paginationNavigation')} className="flex flex-wrap items-center justify-end gap-2 border-t border-border p-3 bg-floating">
        <button type="button" disabled={activePage <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="min-h-11 min-w-11 inline-flex items-center gap-1 rounded-md border border-border px-3 text-sm text-text-primary disabled:cursor-not-allowed disabled:text-disabled focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="gym-health-alerts-monitoring-gym-health-alerts-monitoring-table-set-page"><ChevronLeft size={16} aria-hidden="true" />{t('gym-health-alerts.admin_gym_health_alerts_table.previousPage')}</button>
        <span className="min-w-20 text-center text-sm text-secondary" aria-live="polite" data-testid="gym-health-alerts-monitoring-gym-health-alerts-monitoring-table-live-region-2">{t('gym-health-alerts.admin_gym_health_alerts_table.pageSummary', { page: activePage, pages: totalPages })}</span>
        <button type="button" disabled={activePage >= totalPages} onClick={() => setPage((current) => Math.min(totalPages, current + 1))} className="min-h-11 min-w-11 inline-flex items-center gap-1 rounded-md border border-border px-3 text-sm text-text-primary disabled:cursor-not-allowed disabled:text-disabled focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring" data-testid="gym-health-alerts-monitoring-gym-health-alerts-monitoring-table-set-page-2">{t('gym-health-alerts.admin_gym_health_alerts_table.nextPage')}<ChevronRight size={16} aria-hidden="true" /></button>
      </nav>
    </section>
  );
}
