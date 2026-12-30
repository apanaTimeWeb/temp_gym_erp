// RESPONSIBILITY: Renders the Broadcasts & Campaigns header with localized search, status filter, clear-filter reset, and Create CTA.
'use client';

import { Megaphone, Plus, Search, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SUPERADMIN_BROADCAST_STATUS_FILTER_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/constants/superadmin_communication_broadcasts_campaigns_broadcast.constants';

import type {
  BroadcastStatusFilter,
  SuperadminCommunicationBroadcastsHeaderProps,
} from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns.types';

/** Page header toolbar for searching, filtering by campaign status, and launching a new broadcast. */
export default function SuperadminCommunicationBroadcastsCampaignsHeader({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  onCreateClick,
}: SuperadminCommunicationBroadcastsHeaderProps) {
  const t = useTranslations('superadmin_communication_broadcasts');
  const hasActiveFilters = Boolean(
    searchQuery || (statusFilter && statusFilter !== SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.ALL),
  );

  return (
    <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-4 sm:p-6 shadow-card lg:flex-row lg:items-center">
      <div className="min-w-0">
        <h1 className="text-page-title font-bold flex items-center gap-2.5 text-text-primary">
          <span
            className="shrink-0 rounded-xl border border-border bg-primary-subtle p-2 text-primary-text"
            aria-hidden="true"
          >
            <Megaphone size={18} strokeWidth={2} />
          </span>
          <span className="leading-tight">{t('ui.announcements_broadcasts_f72fd168')}</span>
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          {t('ui.push_notifications_and_announcements_to_all__f1453a1c')}
        </p>
      </div>

      <div className="flex w-full shrink-0 flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center lg:w-auto">
        <div className="relative w-full min-w-0 sm:w-56">
          <Search
            size={18}
            strokeWidth={2}
            aria-hidden="true"
            className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary"
          />
          <input
            type="text"
            aria-label={t('ui.search_broadcasts_d23d02d2')}
            placeholder={t('ui.search_broadcasts_d23d02d2')}
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            className="min-h-11 w-full rounded-xl border border-border-input bg-input pe-12 ps-9 py-2 text-sm text-text-primary motion-safe:transition-colors focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-header-superadmin-broadcasts-header-text"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute end-0.5 top-1/2 inline-flex min-h-11 min-w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-text-secondary hover:text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              aria-label={t('ui.clear_search')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          ) : null}
        </div>

        {onStatusFilterChange ? (
          <select
            aria-label={t('ui.status_ec53a8c4')}
            value={statusFilter}
            onChange={(e) => onStatusFilterChange(e.target.value as BroadcastStatusFilter)}
            className="min-h-11 w-full rounded-xl border border-border-input bg-input px-3 py-2 text-sm text-text-primary motion-safe:transition-colors focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
            data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-header-superadmin-broadcasts-header-select"
          >
            <option value={SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.ALL} data-testid="superadminbroadcastsheader-option-3882">
              {t('ui.all_status_162647d9')}
            </option>
            <option value={SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.DRAFT} data-testid="superadminbroadcastsheader-option-3953">
              {t('ui.draft_f03ab16c')}
            </option>
            <option value={SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.SCHEDULED} data-testid="superadminbroadcastsheader-option-4021">
              {t('ui.scheduled_2b7dabba')}
            </option>
            <option value={SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.SENT} data-testid="superadminbroadcastsheader-option-4097">
              {t('ui.sent_7f8c0283')}
            </option>
            <option value={SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.FAILED} data-testid="superadminbroadcastsheader-option-4163">
              {t('ui.failed_d7c8c85b')}
            </option>
          </select>
        ) : null}

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={() => {
              onSearchChange('');
              if (onStatusFilterChange) onStatusFilterChange(SUPERADMIN_BROADCAST_STATUS_FILTER_CODES.ALL);
            }}
            className="min-h-11 w-full cursor-pointer rounded-xl border border-danger bg-danger-bg px-3 py-2 text-xs font-semibold text-danger-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto"
          >
            {t('ui.clear_filters')}
          </button>
        ) : null}

        <button
          type="button"
          onClick={onCreateClick}
          className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto"
          data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-header-broadcasts-header-new-broadcast"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('ui.new_broadcast_10fa2e62')}</span>
        </button>
      </div>
    </section>
  );
}
