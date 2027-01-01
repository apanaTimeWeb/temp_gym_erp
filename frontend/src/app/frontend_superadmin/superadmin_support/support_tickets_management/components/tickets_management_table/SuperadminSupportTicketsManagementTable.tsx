// RESPONSIBILITY: Renders/orchestrates SuperadminSupportTicketsTable within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { AlertOctagon, CheckCircle2, ExternalLink, Eye, MessageSquare, UserCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRouter } from 'next/navigation';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

import SuperadminSupportTicketsEmptyState from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/components/tickets_management_empty_state/SuperadminSupportTicketsManagementEmptyState';
import { SUPERADMIN_SUPPORT_TICKETS_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/config/superadmin_support_tickets_management.url_config';
import {
  PriorityColors,
  SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES,
  StatusColors,
} from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/constants/superadmin_support_tickets_management.constants';
import { formatDateTime } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/utils/SuperadminSupportTicketsManagementFormatters';
import { getSuperadminSupportTicketsSlaRemainingMs } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/utils/SuperadminSupportTicketsManagementSlaUtils';

import type { SupportTicket } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/types/superadmin_support_tickets_management.types';
import type { SuperadminSupportTicketsTableProps } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/types/superadmin_support_tickets_management_table.types';

const TABLE_COLUMN_COUNT = 8;

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-start border-collapse max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-lg max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

/** @description Responsive data table for Superadmin support tickets with semantic tokens and keyboard-accessible actions. */
export default function SuperadminSupportTicketsManagementTable({
  tickets,
  onReply,
  onInspect,
  onClose,
  onAssign,
}: SuperadminSupportTicketsTableProps) {
  const t = useTranslations('superadmin_support_tickets');
  const router = useRouter();

  const getSlaStatus = (ticket: SupportTicket) => {
    if (
      ticket.status === SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.RESOLVED ||
      ticket.status === SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.CLOSED
    ) {
      return { label: displayValue(null), color: 'text-text-secondary', icon: null };
    }
    if (!ticket.slaDeadline) {
      return { label: t('ui.sla_no_sla'), color: 'text-text-secondary', icon: null };
    }
    const diff = getSuperadminSupportTicketsSlaRemainingMs(ticket.slaDeadline);
    if (diff === null) return { label: t('ui.sla_unavailable'), color: 'text-text-secondary', icon: null };
    if (diff < 0) {
      return {
        label: t('ui.sla_breached'),
        color: 'text-danger-text',
        icon: <AlertOctagon size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />,
      };
    }
    if (diff < 12 * 60 * 60 * 1000) {
      return {
        label: t('ui.sla_approaching'),
        color: 'text-warning-text',
        icon: <AlertOctagon size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />,
      };
    }
    return {
      label: t('ui.sla_ok'),
      color: 'text-success-text',
      icon: <CheckCircle2 size={18} strokeWidth={2} className="shrink-0" aria-hidden="true" />,
    };
  };

  return (
    <div className="flex flex-col flex-1">
      <div className="overflow-x-auto flex-1">
        <table className={`w-full text-start border-collapse min-w-max ${MOBILE_CARD_TABLE_CLASSES}`}>
          <thead className="sticky top-0 z-10 bg-header border-b border-border shadow-card">
            <tr className="border-b border-border text-sm" data-testid="superadmin_support_tickets-superadmin-tickets-table-tickets-table-action-1">
              <th className="sticky start-0 z-10 bg-header border-b border-e border-border px-4 py-3.5 text-start font-bold text-xs uppercase tracking-wider text-text-secondary w-36">
                {t('ui.ticket_id_bfe2ba9')}
              </th>
              <th className="px-4 py-3.5 font-bold text-text-secondary text-start text-xs uppercase tracking-wider">{t('ui.gym_4f5e8a8')}</th>
              <th className="px-4 py-3.5 font-bold text-text-secondary text-start text-xs uppercase tracking-wider">{t('ui.subject_5f39e42')}</th>
              <th className="px-4 py-3.5 font-bold text-text-secondary text-start text-xs uppercase tracking-wider w-28">{t('ui.priority_292b027')}</th>
              <th className="px-4 py-3.5 font-bold text-text-secondary text-start text-xs uppercase tracking-wider w-28">{t('ui.status_b9a439d')}</th>
              <th className="px-4 py-3.5 font-bold text-text-secondary text-start text-xs uppercase tracking-wider w-32">{t('ui.response_time_22cd6ee')}</th>
              <th className="px-4 py-3.5 font-bold text-text-secondary text-start text-xs uppercase tracking-wider w-36">{t('ui.last_updated_a6d2b1f')}</th>
              <th className="px-4 py-3.5 font-bold text-text-secondary text-end text-xs uppercase tracking-wider w-32">{t('ui.actions_67b65eb')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {tickets.length === 0 ? (
              <tr data-testid="superadmin_support_tickets-superadmin-tickets-table-tickets-table-action-2">
                <td colSpan={TABLE_COLUMN_COUNT} data-mobile-label={t('ui.mobile_ticket_id')}>
                  <SuperadminSupportTicketsEmptyState />
                </td>
              </tr>
            ) : (
              tickets.map((ticket, index) => {
                const sla = getSlaStatus(ticket);
                return (
                  <tr
                    key={ticket.id}
                    tabIndex={0}
                    aria-label={t('ui.a11y_open_ticket', { id: ticket.id })}
                    data-testid={`superadmin_support_tickets-table-${ticket.id}-open`}
                    className="hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-focus-ring motion-safe:transition-colors cursor-pointer group"
                    onClick={() => onInspect(ticket.id)}
                    onKeyDown={(event) => {
                      if (event.target !== event.currentTarget) return;
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        onInspect(ticket.id);
                      }
                    }}
                  >
                    <td
                      className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover group-focus-within:bg-surface-hover border-b border-e border-border px-4 py-3.5 motion-safe:transition-colors font-mono text-sm"
                      data-mobile-label={t('ui.mobile_ticket_id')}
                    >
                      <span className="flex items-center gap-1.5 font-mono text-sm font-semibold text-text-primary">
                        <span title={ticket.id}>#{ticket.id.slice(0, 8).toUpperCase()}</span>
                        <CopyButton
                          value={ticket.id}
                          label={t('ui.a11y_copy_ticket_id', { id: ticket.id })}
                          data-testid={`superadmin_support_tickets-tickets-table-copy-id-${ticket.id}`}
                        />
                      </span>
                    </td>
                    <td className="border-b border-border p-4 text-sm text-text-secondary" data-mobile-label={t('ui.mobile_gym')}>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          router.push(`${SUPERADMIN_SUPPORT_TICKETS_MANAGEMENT_ROUTES.GYMS}?id=${encodeURIComponent(ticket.tenantId)}`);
                        }}
                        className="min-w-11 min-h-11 flex items-center gap-1.5 hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                        title={t('ui.view_gym_37e8508')}
                        data-testid={`superadmin_support_tickets-table-view-${index}`}
                      >
                        <span>{displayValue(ticket.tenantName)}</span>
                        <ExternalLink size={18} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </td>
                    <td className="border-b border-border p-4 text-sm text-text-primary font-medium" data-mobile-label={t('ui.mobile_subject')}>
                      {displayValue(ticket.subject)}
                    </td>
                    <td className="border-b border-border p-4 text-sm" data-mobile-label={t('ui.mobile_priority')}>
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold border ${PriorityColors[ticket.priority]}`}>
                        {t(`ui.priority_${ticket.priority.toLowerCase()}`)}
                      </span>
                    </td>
                    <td className="border-b border-border p-4 text-sm font-bold" data-mobile-label={t('ui.mobile_status')}>
                      <span data-testid={`superadmin_support_tickets-status-${ticket.id}`} className={StatusColors[ticket.status]}>
                        {t(`ui.status_${ticket.status.toLowerCase()}`)}
                      </span>
                    </td>
                    <td className="border-b border-border p-4 text-sm" data-mobile-label={t('ui.mobile_response_time')}>
                      <span className={`flex items-center gap-1.5 text-xs font-semibold ${sla.color}`}>
                        {sla.icon}
                        <span>{sla.label}</span>
                      </span>
                    </td>
                    <td className="border-b border-border p-4 text-sm text-text-secondary" data-mobile-label={t('ui.mobile_last_updated')}>
                      {formatDateTime(ticket.lastUpdated)}
                    </td>
                    <td className="border-b border-border p-4 text-sm text-end" data-mobile-label={t('ui.mobile_actions')}>
                      <div className="flex items-center justify-end gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 motion-safe:transition-opacity">
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onInspect(ticket.id);
                          }}
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
                          aria-label={t('ui.inspect_ticket', { id: ticket.id })}
                        >
                          <Eye size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(event) => {
                            event.stopPropagation();
                            onReply(ticket.id);
                          }}
                          className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-primary-text hover:bg-surface-hover rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:active:scale-95 cursor-pointer"
                          title={t('ui.reply_to_ticket_d555f35')}
                          aria-label={t('ui.a11y_reply_ticket', { id: ticket.id })}
                          data-testid={`superadmin_support_tickets-table-reply-${index}`}
                        >
                          <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                        {onAssign ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onAssign(ticket.id);
                            }}
                            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-text-secondary hover:bg-surface-hover hover:text-text-primary rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                            title={t('ui.assign_to_4306f8c')}
                            aria-label={t('ui.a11y_assign_ticket', { id: ticket.id })}
                            data-testid={`superadmin_support_tickets-table-assign-${index}`}
                          >
                            <UserCheck size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                        ) : null}
                        {onClose &&
                        ticket.status !== SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.RESOLVED &&
                        ticket.status !== SUPERADMIN_SUPPORT_TICKETS_STATUS_CODES.CLOSED ? (
                          <button
                            type="button"
                            onClick={(event) => {
                              event.stopPropagation();
                              onClose(ticket.id);
                            }}
                            className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-success-text hover:bg-success-bg rounded-lg motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                            title={t('ui.close_ticket_94a4dc0')}
                            aria-label={t('ui.a11y_close_ticket', { id: ticket.id })}
                            data-testid={`superadmin_support_tickets-table-close-${index}`}
                          >
                            <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
