// RESPONSIBILITY: Renders Superadmin Support Tickets Management Detail Modal using its declared props and feature-local hooks.
'use client';

import { Loader2, MessageSquare, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { displayValue } from '@/lib/display_value';

import { SUPERADMIN_SUPPORT_TICKETS_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/config/superadmin_support_tickets_management.url_config';
import { useSuperadminSupportTicketsManagementDetail } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementDetail';
import { useSuperadminSupportTicketsManagementDialogA11y } from '@/app/frontend_superadmin/superadmin_support/support_tickets_management/hooks/useSuperadminSupportTicketsManagementDialogA11y';

interface SuperadminSupportTicketsDetailModalProps {
  ticketId: string | null;
  onClose: () => void;
  onReply: (ticketId: string) => void;
}

/**
 * @description Renders the Superadmin tickets detail modal interface within its owning Superadmin feature using the declared typed props.
 * @dependencies Consumes the component props and local imports listed in this file; domain logic must remain in the owning feature module.
 * @edge-case Keep null/empty data safe, expose validation or error feedback where applicable, and preserve keyboard/focus and repeated-action behavior.
 */
export default function SuperadminSupportTicketsManagementDetailModal({
  ticketId,
  onClose,
  onReply,
}: SuperadminSupportTicketsDetailModalProps) {
  const t = useTranslations('superadmin_support_tickets');
  const dialogRef = useSuperadminSupportTicketsManagementDialogA11y(Boolean(ticketId), onClose);
  const query = useSuperadminSupportTicketsManagementDetail(ticketId);

  if (!ticketId) return null;

  const ticket = query.data?.data;

  const renderBody = () => {
    if (query.isPending) {
      return (
        <div className="flex min-h-40 items-center justify-center gap-2 text-text-secondary p-6" role="status" aria-busy="true">
          <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
          <span>{t('ui.loading_ticket_details')}</span>
        </div>
      );
    }

    if (query.isError || !ticket || typeof ticket !== 'object' || Array.isArray(ticket)) {
      return (
        <div className="space-y-3 p-6" role="alert">
          <p className="text-sm text-danger-text">{t('ui.failed_to_load_ticket_details')}</p>
          <button
            type="button"
            onClick={() => void query.refetch()}
            className="min-h-11 rounded-md border border-border px-4 py-2 text-sm text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('actions.retry')}
          </button>
        </div>
      );
    }

    return (
      <div className="min-h-0 flex-1 overflow-y-auto space-y-5 p-6">
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase text-text-secondary">{t('ui.tenant')}</dt>
            <dd className="mt-1 text-sm font-medium text-text-primary">
              {ticket.tenantId ? (
                <Link
                  href={SUPERADMIN_SUPPORT_TICKETS_MANAGEMENT_ROUTES.GYM_DETAIL(ticket.tenantId)}
                  className="hover:underline hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring rounded"
                  title={t('ui.view_gym_37e8508')}
                >
                  {displayValue(ticket.tenantName)}
                </Link>
              ) : (
                displayValue(ticket.tenantName)
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-text-secondary">{t('ui.status')}</dt>
            <dd className="mt-1 text-sm text-text-primary">
              {ticket.status ? t(`ui.status_${String(ticket.status).toLowerCase()}`) : displayValue(null)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-text-secondary">{t('ui.priority')}</dt>
            <dd className="mt-1 text-sm text-text-primary">
              {ticket.priority ? t(`ui.priority_${String(ticket.priority).toLowerCase()}`) : displayValue(null)}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase text-text-secondary">{t('ui.assigned_to')}</dt>
            <dd className="mt-1 text-sm text-text-primary">{ticket.assignedTo || t('ui.unassigned')}</dd>
          </div>
        </dl>
        <div>
          <h3 className="text-sm font-semibold text-text-primary">{t('ui.description')}</h3>
          <p className="mt-2 whitespace-pre-wrap text-sm text-text-secondary">{ticket.description || t('ui.no_description')}</p>
        </div>
        {ticket.messages?.length ? (
          <div>
            <h3 className="text-sm font-semibold text-text-primary">{t('ui.conversation')}</h3>
            <ol className="mt-2 max-h-48 space-y-3 overflow-y-auto">
              {ticket.messages.map((message) => (
                <li
                  key={message.id}
                  data-testid={message.isInternalNote ? 'superadmin_support_tickets-message-internal' : 'superadmin_support_tickets-message-public'}
                  className={message.isInternalNote ? 'rounded-lg border border-warning bg-warning-bg p-3' : 'rounded-lg border border-border bg-page p-3'}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold text-text-primary">{displayValue(message.senderName)}</p>
                    {message.isInternalNote ? (
                      <span className="inline-flex rounded px-2 py-0.5 text-badge font-semibold bg-warning-bg text-warning-text border border-warning">
                        {t('ui.internal_note_badge')}
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-text-secondary">{displayValue(message.content)}</p>
                </li>
              ))}
            </ol>
          </div>
        ) : null}
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-ticket-detail-title"
      data-testid="superadmin_support_tickets-ticket-detail-dialog"
      ref={dialogRef}
    >
      <section className="relative my-auto flex max-h-dialog-desktop w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog">
        <header className="shrink-0 flex items-start justify-between gap-4 border-b border-border p-5 sm:p-6 bg-card">
          <div>
            <h2 id="superadmin-ticket-detail-title" className="text-lg font-bold text-text-primary" title={ticketId}>
              {t('ui.ticket_details')} · #{ticketId.slice(0, 8).toUpperCase()}
            </h2>
            {ticket && typeof ticket === 'object' && 'subject' in ticket ? (
              <p className="mt-1 text-sm text-text-secondary">{ticket.subject}</p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('ui.close_ticket_details')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center rounded-md text-text-secondary hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </header>

        {renderBody()}

        <footer className="shrink-0 sticky bottom-0 flex justify-end gap-3 border-t border-border p-5 sm:p-6 bg-overlay">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-md border border-border px-4 py-2 text-sm text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            {t('ui.close')}
          </button>
          {ticket && typeof ticket === 'object' && !Array.isArray(ticket) ? (
            <button
              type="button"
              onClick={() => onReply(ticket.id)}
              className="inline-flex min-h-11 items-center gap-2 rounded-md bg-primary hover:bg-primary-hover px-4 py-2 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            >
              <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
              <span>{t('ui.reply_to_ticket_d555f35')}</span>
            </button>
          ) : null}
        </footer>
      </section>
    </div>
  );
}
