// RESPONSIBILITY: Renders KPI cards for Manager Support Tickets.
'use client';
import { Ticket, Clock, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { ManagerSupportTicketsFormatNumber } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsFormatters';
import type { SupportTicketKPIs } from '@/app/frontend_manager/manager_help_support/support_tickets/types/manager_support_tickets.types';

interface ManagerSupportTicketsKPIsProps {
  kpis?: SupportTicketKPIs;
  isPending?: boolean;
  error?: unknown;
  onRetry?: () => void;
}

/** @description Displays support ticket counts with explicit loading skeletons and recoverable KPI error handling. */
export default function ManagerSupportTicketsKPIs({ kpis, isPending = false, error, onRetry }: ManagerSupportTicketsKPIsProps) {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');
  const locale = useLocale();

  if (isPending && !kpis) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="manager_support-kpis-loading" aria-busy="true" aria-label={t('TEXT_LOADING')}>
        {[1, 2, 3, 4].map((item) => (
          <div key={item} className="h-20 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
        ))}
      </div>
    );
  }

  if (error && !kpis) {
    return (
      <div role="alert" data-testid="manager_support-kpis-error" className="rounded-2xl border border-danger bg-danger-bg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-bold text-danger-text">{t('ERROR_LOAD_TITLE')}</p>
          <p className="text-xs text-text-secondary">{ManagerInfrastructureGetErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
        </div>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            data-testid="manager_support-kpis-retry"
            className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <RefreshCw size={18} strokeWidth={2} aria-hidden="true" />
            <span>{t('ERROR_LOAD_RETRY')}</span>
          </button>
        )}
      </div>
    );
  }

  const metrics: SupportTicketKPIs = kpis ?? { totalTickets: 0, openTickets: 0, inProgressTickets: 0, resolvedTickets: 0 };
  const cards = [
    { key: 'total', label: t('TOTAL_TICKETS'), value: metrics.totalTickets, icon: Ticket, color: 'text-primary-text', bg: 'bg-primary-subtle' },
    { key: 'open', label: t('OPEN_TICKETS'), value: metrics.openTickets, icon: AlertCircle, color: 'text-info-text', bg: 'bg-info-bg' },
    { key: 'inProgress', label: t('IN_PROGRESS_TICKETS'), value: metrics.inProgressTickets, icon: Clock, color: 'text-warning-text', bg: 'bg-warning-bg' },
    { key: 'resolved', label: t('RESOLVED_TICKETS'), value: metrics.resolvedTickets, icon: CheckCircle2, color: 'text-success-text', bg: 'bg-success-bg' },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="manager_support-kpis">
      {cards.map((c) => {
        const Icon = c.icon;
        return (
          <div key={c.key} className="relative overflow-hidden p-4 rounded-2xl bg-card border border-border shadow-card flex items-center gap-3">
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-info to-transparent" />
            <div className={`w-10 h-10 rounded-xl border border-border ${c.bg} ${c.color} flex items-center justify-center shrink-0`}>
              <Icon size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-text-secondary font-medium break-words">{c.label}</p>
              <p className="text-xl font-extrabold tabular-nums text-text-primary">{ManagerSupportTicketsFormatNumber(c.value, locale)}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
