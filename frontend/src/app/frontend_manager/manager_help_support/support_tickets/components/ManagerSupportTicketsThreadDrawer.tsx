// RESPONSIBILITY: Renders the ticket detail & conversation thread slide-over drawer for two-way communication between Manager and Admin.
'use client';
import { useCallback, useMemo, useRef, useState } from 'react';
import { X, Send, ShieldCheck, Tag, Loader2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';
import type { SupportTicket } from '@/app/frontend_manager/manager_help_support/support_tickets/types/manager_support_tickets.types';
import {
  TICKET_CATEGORY_LABEL_KEYS,
  TICKET_PRIORITY_LABEL_KEYS,
  TICKET_PRIORITY_STYLES,
  TICKET_STATUS_LABEL_KEYS,
  TICKET_STATUS_STYLES,
} from '@/app/frontend_manager/manager_help_support/support_tickets/constants/manager_support_tickets.constants';
import {
  buildReplySupportTicketSchema,
  TICKET_REPLY_MAX_LENGTH,
  type ReplySupportTicketFormValues,
} from '@/app/frontend_manager/manager_help_support/support_tickets/schemas/manager_support_tickets.schemas';
import { getManagerSupportTicketsErrorMessage } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsDomainError';
import { ManagerSupportTicketsFormatTime } from '@/app/frontend_manager/manager_help_support/support_tickets/utils/ManagerSupportTicketsFormatters';

interface Props {
  ticket: SupportTicket | null;
  onClose: () => void;
  onSendReply: (ticketId: string, values: ReplySupportTicketFormValues) => Promise<boolean>;
  isReplying: boolean;
  backendReplyError?: unknown;
}

/** @description Accessible conversation drawer preserving draft reply text across backend errors while resetting across ticket selection. */
export default function ManagerSupportTicketsThreadDrawer({ ticket, onClose, onSendReply, isReplying, backendReplyError }: Props) {
  const t = useTranslations('MANAGER_SUPPORT_TICKETS');
  const locale = useLocale();
  const drawerRef = useRef<HTMLDivElement>(null);
  const [replyText, setReplyText] = useState('');
  const [replyError, setReplyError] = useState('');
  const currentTicketId = ticket?.id ?? null;
  const [prevTicketId, setPrevTicketId] = useState<string | null>(currentTicketId);
  if (currentTicketId !== prevTicketId) {
    setPrevTicketId(currentTicketId);
    setReplyText('');
    setReplyError('');
  }

  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(replyText.trim().length > 0 && !isReplying);
  const handleClose = useCallback(() => {
    if (!isReplying) {
      void confirmAndClose(onClose);
    }
  }, [confirmAndClose, isReplying, onClose]);

  useManagerInfrastructureDialogFocusTrap({ dialogRef: drawerRef, isOpen: Boolean(ticket), onClose: handleClose });

  const replySchema = useMemo(() => buildReplySupportTicketSchema({
    replyMin: t('VAL_REPLY_MIN'),
    replyMax: t('VAL_REPLY_MAX'),
  }), [t]);

  if (!ticket) return null;

  const priStyle = TICKET_PRIORITY_STYLES[ticket.priority] || TICKET_PRIORITY_STYLES.LOW;
  const statStyle = TICKET_STATUS_STYLES[ticket.status] || TICKET_STATUS_STYLES.OPEN;
  const visibleError = replyError || (backendReplyError ? getManagerSupportTicketsErrorMessage(backendReplyError, t('TEXT_GENERIC_ERROR')) : '');

  const isClosed = ticket.status === 'CLOSED';
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isReplying || isClosed) return;
    const parsed = replySchema.safeParse({ message: replyText });
    if (!parsed.success) {
      setReplyError(parsed.error.issues[0]?.message ?? '');
      return;
    }
    setReplyError('');
    const ok = await onSendReply(ticket.id, parsed.data);
    if (ok) {
      setReplyText('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex justify-end bg-overlay-backdrop motion-safe:transition-opacity motion-safe:duration-base"
      role="presentation"
      onClick={handleClose}
    >
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ticket-drawer-title"
        data-testid="manager_support-thread-drawer"
        className="w-full max-w-xl bg-card border-s border-border h-full shadow-dialog flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drawer Header */}
        <div className="shrink-0 p-5 border-b border-border bg-overlay flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 mb-1 flex-wrap">
              <span className="font-mono text-xs font-bold text-primary-text">{ticket.ticketNumber}</span>
              <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${priStyle.bg} ${priStyle.text}`}>
                {t(TICKET_PRIORITY_LABEL_KEYS[ticket.priority])}
              </span>
              <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${statStyle.bg} ${statStyle.text}`}>
                {t(TICKET_STATUS_LABEL_KEYS[ticket.status])}
              </span>
            </div>
            <h2 id="ticket-drawer-title" className="text-base font-bold text-text-primary break-words">
              {ticket.subject}
            </h2>
            <p className="text-xs text-text-secondary mt-0.5 flex items-center gap-1">
              <Tag size={18} strokeWidth={2} aria-hidden="true" />
              {t(TICKET_CATEGORY_LABEL_KEYS[ticket.category])}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label={t('BTN_CLOSE')}
            className="min-h-11 min-w-11 inline-flex items-center justify-center p-2 text-text-secondary hover:text-text-primary hover:bg-surface-hover rounded-lg motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        {/* Conversation Stream */}
        <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar p-5 space-y-4 bg-page">
          {ticket.messages.map((m) => {
            const isManager = m.senderRole === 'MANAGER';

            return (
              <div key={m.id} className={`flex flex-col ${isManager ? 'items-end' : 'items-start'}`}>
                <div className="flex items-center gap-1.5 mb-1 px-1 text-xs text-text-secondary">
                  {isManager ? (
                    <>
                      <span className="font-semibold text-text-primary">{m.senderName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ManagerSupportTicketsFormatTime(m.sentAt, locale)}</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />
                      <span className="font-semibold text-info-text">{m.senderName} {t('DRAWER_ADMIN_ROLE_SUFFIX')}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ManagerSupportTicketsFormatTime(m.sentAt, locale)}</span>
                    </>
                  )}
                </div>

                <div
                  className={`max-w-md rounded-2xl p-3.5 text-sm ${
                    isManager
                      ? 'bg-primary text-on-primary'
                      : 'bg-card border border-border text-text-primary shadow-card'
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words">{m.message}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Reply Box */}
        <form noValidate onSubmit={handleSend} className="shrink-0 p-4 border-t border-border bg-overlay space-y-2">
          {isClosed ? (
            <p data-testid="manager_support-drawer-closed-notice" className="rounded-lg border border-border bg-input px-3 py-2 text-xs font-medium text-text-secondary">
              {t('DRAWER_TICKET_CLOSED_NOTICE')}
            </p>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="text"
                maxLength={TICKET_REPLY_MAX_LENGTH}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder={t('DRAWER_REPLY_PLACEHOLDER')}
                aria-label={t('DRAWER_REPLY_PLACEHOLDER')}
                aria-invalid={visibleError ? 'true' : undefined}
                aria-describedby={visibleError ? 'ticket-drawer-reply-error' : undefined}
                data-testid="manager_support-input-reply"
                className="min-h-11 flex-1 rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              />
              <button
                type="submit"
                disabled={!replyText.trim() || isReplying}
                aria-busy={isReplying}
                data-testid="manager_support-button-send-reply"
                className="min-h-11 min-w-24 flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:active:scale-95 motion-safe:transition-colors motion-safe:duration-base disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
              >
                {isReplying ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" /> : <Send size={18} strokeWidth={2} aria-hidden="true" />}
                {t('DRAWER_SEND_REPLY')}
              </button>
            </div>
          )}
          {!isClosed && visibleError && (
            <p id="ticket-drawer-reply-error" role="alert" data-testid="manager_support-drawer-reply-error" className="text-xs text-danger-text">{visibleError}</p>
          )}
        </form>
      </div>
    </div>
  );
}
