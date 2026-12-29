// RESPONSIBILITY: Renders searchable, channel-filtered, paginated campaign history table with semantic tokens and accessible states.
'use client';

import { Search, MessageCircle, Mail, Users, RefreshCw, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import ManagerCommunicationsHistoryEmptyState from '@/app/frontend_manager/manager_communications/communications_history/components/ManagerCommunicationsHistoryEmptyState';

import ManagerPagination from '@/components/ui/manager_pagination/ManagerPagination';
import ManagerTableSkeleton from '@/components/ui/manager_table_skeleton/ManagerTableSkeleton';

import { COMM_ITEMS_PER_PAGE, COMM_STATUS_STYLES } from '@/app/frontend_manager/manager_communications/communications_history/constants/manager_communications_campaigns_shared.constants';
import { MANAGER_COMMUNICATION_HISTORY_HEADER_KEYS } from '@/app/frontend_manager/manager_communications/communications_history/constants/manager_communications_campaigns_table.constants';
import { useManagerCommunicationsCampaignsLogic } from '@/app/frontend_manager/manager_communications/communications_history/hooks/useManagerCommunicationsHistoryLogic';
import {
  ManagerCommunicationsCampaignsFormatDate,
  ManagerCommunicationsCampaignsFormatNumber,
} from '@/app/frontend_manager/manager_communications/communications_history/utils/ManagerCommunicationsHistoryFormatters';
import CopyButton from '@/components/ui/CopyButton';

const STATUS_LABEL_KEY_BY_VALUE: Record<string, string> = {
  sent: 'COPY_HISTORY_STATUS_SENT',
  partial: 'COPY_HISTORY_STATUS_PARTIAL',
  failed: 'COPY_HISTORY_STATUS_FAILED',
  scheduled: 'COPY_HISTORY_STATUS_SCHEDULED',
};

/** @description Renders the searchable, channel-filtered, paginated campaign history table with solid semantic tokens and accessible Clear Filters recovery. */
export default function ManagerCommunicationsCampaignsHistory() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const locale = useLocale();
  const headers = MANAGER_COMMUNICATION_HISTORY_HEADER_KEYS.map((key) => t(key));

  const {
    campaignsTotal,
    paginatedCampaigns,
    isPending,
    isError,
    errorMessage,
    historySearch,
    setHistorySearch,
    historyChannelFilter,
    setHistoryChannelFilter,
    resetFilters,
    currentPage,
    setCurrentPage,
    totalPages,
    reload,
  } = useManagerCommunicationsCampaignsLogic();

  if (isPending) return <ManagerTableSkeleton rows={5} />;

  if (isError) {
    return (
      <div data-testid="manager_communications-manager-communications-history-status" role="alert" className="bg-card border border-danger rounded-xl p-12 text-center space-y-3">
        <p className="text-sm font-semibold text-danger-text">{errorMessage || t('TEXT_GENERIC_ERROR')}</p>
        <p className="text-sm text-text-secondary">{t('COPY_RETRY_REQUEST_ADJUST_CURRENT_FILTERS')}</p>
        <button
          type="button"
          onClick={() => { void reload(); }}
          className="mx-auto inline-flex min-h-11 min-w-11 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
        >
          <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
          {t('COPY_RETRY')}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-card p-4 rounded-2xl border border-border shadow-card">
        <div className="relative flex-1 sm:max-w-sm">
          <Search size={18} strokeWidth={2} className="absolute start-3 top-1/2 -translate-y-1/2 text-primary-text pointer-events-none" aria-hidden="true" />
          <input
            className="w-full min-h-11 ps-9 pe-11 py-2 bg-input border border-border rounded-xl text-sm text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="manager_communications-manager-communications-history-input-text"
            type="text"
            placeholder={t('COPY_SEARCH_CAMPAIGNS')}
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            aria-label={t('COPY_SEARCH_CAMPAIGNS')}
          />
          {historySearch.length > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              aria-label={t('COPY_HISTORY_CLEAR_SEARCH')}
              className="absolute end-0 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-xl text-text-secondary hover:text-primary-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            >
              <X size={16} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {(['all', 'whatsapp', 'email'] as const).map((ch, mapIndex) => (
            <button
              className={`min-h-11 min-w-11 px-3 py-2 rounded-lg text-xs font-semibold border motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                historyChannelFilter === ch
                  ? 'bg-primary-subtle border-primary text-primary-text'
                  : 'bg-input border-border text-text-secondary hover:text-primary-text'
              }`}
              data-testid={`manager_communications-communications-managercommunicationshistory-button-all-channels-${mapIndex}`}
              key={ch}
              onClick={() => setHistoryChannelFilter(ch)}
              aria-pressed={historyChannelFilter === ch}
              type="button"
            >
              {ch === 'all' ? t('COPY_ALL_CHANNELS') : ch === 'whatsapp' ? t('COPY_WHATSAPP_1') : t('COPY_EMAIL_2')}
            </button>
          ))}
        </div>
      </div>

      {paginatedCampaigns.length === 0 ? (
        <ManagerCommunicationsHistoryEmptyState
          isFiltered={Boolean(historySearch.trim() || historyChannelFilter !== 'all')}
          onResetFilters={resetFilters}
        />
      ) : (
        <div className="relative bg-card rounded-2xl border border-border shadow-card overflow-hidden">
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary z-10" />
          <div
            role="region"
            tabIndex={0}
            aria-label={t('COPY_HISTORY_TITLE')}
            className="max-h-160 overflow-auto focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            <ManagerInfrastructureResponsiveTable labels={headers}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="sticky top-0 z-10 bg-surface-highlight border-b border-border">
                    {headers.map((headerLabel, hIdx) => (
                      <th
                        key={headerLabel}
                        scope="col"
                        className={`px-4 py-3.5 text-start text-xs font-bold text-text-secondary uppercase tracking-wider whitespace-nowrap ${
                          hIdx === 0 ? 'sticky start-0 z-10 bg-surface-highlight border-e border-border' : ''
                        }`}
                      >
                        {headerLabel}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {paginatedCampaigns.map((c) => {
                    const statusStyle = COMM_STATUS_STYLES[c.status] ?? COMM_STATUS_STYLES.sent;
                    const statusLabelKey = STATUS_LABEL_KEY_BY_VALUE[c.status];
                    const isWA = c.channel === 'whatsapp';
                    return (
                      <tr key={c.id} className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-fast group">
                        <td className="px-4 py-3 sticky start-0 z-10 bg-card border-e border-border whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-text-primary">{c.title}</p>
                            <CopyButton value={c.title} label={t('COPY_HISTORY_COPY_TITLE')} />
                          </div>
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${isWA ? 'bg-success text-on-success' : 'bg-info text-on-info'}`}
                            data-testid={`manager_communications-managercommunicationshistory-channel-badge-${c.id}`}
                          >
                            {isWA ? <MessageCircle size={18} strokeWidth={2} aria-hidden="true" /> : <Mail size={18} strokeWidth={2} aria-hidden="true" />}
                            {isWA ? t('COPY_WHATSAPP_1') : t('COPY_EMAIL_2')}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">{c.segmentLabel}</td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1 text-sm text-text-secondary">
                            <Users size={18} strokeWidth={2} aria-hidden="true" />
                            {ManagerCommunicationsCampaignsFormatNumber(c.recipientCount, locale)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-text-primary font-medium whitespace-nowrap">
                          {ManagerCommunicationsCampaignsFormatNumber(c.sentCount, locale)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          <span data-testid={`manager_communications-manager-communications-history-status-${c.id}`} className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusStyle?.bg || ''} ${statusStyle?.text || ''}`}>
                            {statusLabelKey ? t(statusLabelKey) : c.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm text-text-secondary whitespace-nowrap">
                          {ManagerCommunicationsCampaignsFormatDate(c.sentAt, locale)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </ManagerInfrastructureResponsiveTable>
          </div>
          <div className="border-t border-border p-4 bg-card">
            <ManagerPagination
              data-testid="manager_communications-managercommunicationshistory-managerpagination-1"
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
              totalItems={campaignsTotal}
              itemsPerPage={COMM_ITEMS_PER_PAGE}
            />
          </div>
        </div>
      )}
    </div>
  );
}
