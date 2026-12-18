// RESPONSIBILITY: Renders the Support Tickets list table with row click to open the conversation thread drawer.
'use client';
import { AlertCircle, Archive, ArrowRight, CheckCircle2, Clock, MessageSquare, Tag } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import ManagerInfrastructureResponsiveTable from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureResponsiveTable';
import CopyButton from '@/components/ui/CopyButton';
import ManagerSupportTicketsEmptyState from '@/app/frontend_manager/manager_help_support/support_tickets/components/ManagerSupportTicketsEmptyState';
import type { SupportTicket } from '@/app/frontend_manager/manager_help_support/support_tickets/types/manager_support_tickets.types';
import {
  TICKET_CATEGORY_LABEL_KEYS,
  TICKET_PRIORITY_LABEL_KEYS,
  TICKET_PRIORITY_STYLES,
  TICKET_STATUS_LABEL_KEYS,
  TICKET_STATUS_STYLES,
  TICKET_TABLE_HEADER_KEYS,
  type TicketStatus,
} from '@/app/frontend_manager/manager_help_support/support_tickets/constants/manager_support_tickets.constants';
import { ManagerSupportTicketsFormatDateTime, ManagerSupportTicketsFormatNumber } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsFormatters';

interface Props {
  tickets: SupportTicket[];
  onSelectTicket: (t: SupportTicket) => void;
  hasActiveFilters?: boolean;
  onClearFilters?: () => void;
}

const TABLE_COLUMN_COUNT = 7;

function renderStatusIcon(status: TicketStatus) {
  switch (status) {
    case 'RESOLVED':
      return <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />;
    case 'IN_PROGRESS':
      return <Clock size={18} strokeWidth={2} aria-hidden="true" />;
    case 'CLOSED':
      return <Archive size={18} strokeWidth={2} aria-hidden="true" />;
    default:
      return <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />;
  }
}

/** @description Support ticket table with keyboard-scrollable region, RTL support, and dedicated EmptyState. */
export default function ManagerSupportTicketsTable({ tickets, onSelectTicket, hasActiveFilters = false, onClearFilters }: Props) {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');
  const locale = useLocale();
  const tableHeaders = TICKET_TABLE_HEADER_KEYS.map((key) => t(key));

  return (
    <div className="relative bg-card border border-border rounded-2xl shadow-card overflow-hidden" data-testid="manager_support-table-container">
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-primary via-info to-transparent z-30" />
      <div className="max-h-160 overflow-auto" role="region" aria-label={t('TITLE')} tabIndex={0}>
        <ManagerInfrastructureResponsiveTable mobilePattern="horizontal-scroll" labels={tableHeaders}>
          <table className="w-full text-start border-collapse">
            <thead className="sticky top-0 z-20 bg-surface-highlight border-b border-border">
              <tr>
                {tableHeaders.map((headerLabel, idx) => (
                  <th
                    key={TICKET_TABLE_HEADER_KEYS[idx]}
                    className={`px-5 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider whitespace-nowrap ${
                      idx === 0 ? 'sticky start-0 z-30 bg-surface-highlight border-e border-border' : ''
                    }`}
                  >
                    {headerLabel}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan={TABLE_COLUMN_COUNT} className="p-0">
                    <ManagerSupportTicketsEmptyState hasActiveFilters={hasActiveFilters} onClearFilters={onClearFilters} />
                  </td>
                </tr>
              ) : (
                tickets.map((ticket) => {
                  const priStyle = TICKET_PRIORITY_STYLES[ticket.priority] || TICKET_PRIORITY_STYLES.LOW;
                  const statStyle = TICKET_STATUS_STYLES[ticket.status] || TICKET_STATUS_STYLES.OPEN;

                  return (
                    <tr
                      key={ticket.id}
                      tabIndex={0}
                      onClick={() => onSelectTicket(ticket)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectTicket(ticket);
                        }
                      }}
                      data-testid={`manager_support-ticket-row-${ticket.id}`}
                      className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-focus-ring"
                    >
                      <td className="sticky start-0 z-10 bg-card border-e border-border px-4 sm:px-5 py-3.5 max-w-60 sm:max-w-sm">
                        <div className="flex items-start sm:items-center gap-2 min-w-44">
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="font-mono text-xs font-bold text-primary-text">{ticket.ticketNumber}</span>
                            <CopyButton value={ticket.ticketNumber} label={t('COPY_TICKET_NUMBER')} />
                          </div>
                          <span className="text-sm font-semibold text-text-primary break-words">{ticket.subject}</span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-xs text-text-secondary whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 bg-input px-2 py-0.5 rounded border border-border font-medium">
                          <Tag size={18} strokeWidth={2} aria-hidden="true" />
                          {t(TICKET_CATEGORY_LABEL_KEYS[ticket.category])}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${priStyle.bg} ${priStyle.text}`}>
                          {t(TICKET_PRIORITY_LABEL_KEYS[ticket.priority])}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${statStyle.bg} ${statStyle.text}`}>
                          {renderStatusIcon(ticket.status)}
                          <span>{t(TICKET_STATUS_LABEL_KEYS[ticket.status])}</span>
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-xs text-text-secondary whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 font-semibold tabular-nums text-text-primary">
                          <MessageSquare size={18} strokeWidth={2} className="text-primary-text shrink-0" aria-hidden="true" />
                          {ManagerSupportTicketsFormatNumber(ticket.messages.length, locale)}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-xs text-text-secondary whitespace-nowrap">
                        {ManagerSupportTicketsFormatDateTime(ticket.updatedAt, locale)}
                      </td>

                      <td className="px-5 py-3.5 text-end whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-primary-text group-hover:underline">
                          {t('VIEW_THREAD')}
                          <ArrowRight size={18} strokeWidth={2} className="rtl:rotate-180" aria-hidden="true" />
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </ManagerInfrastructureResponsiveTable>
      </div>
    </div>
  );
}
