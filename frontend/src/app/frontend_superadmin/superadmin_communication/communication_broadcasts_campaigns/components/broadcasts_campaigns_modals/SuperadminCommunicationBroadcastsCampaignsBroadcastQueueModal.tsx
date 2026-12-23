// RESPONSIBILITY: Renders/orchestrates SuperadminCommunicationBroadcastsBroadcastQueueModal within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Bell, CheckCircle, Clock, Loader2, Phone, RotateCcw, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { maskBroadcastPhoneDisplay } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsFeedback';

import { SUPERADMIN_BROADCAST_QUEUE_STATE_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/constants/superadmin_communication_broadcasts_campaigns_broadcast.constants';
import { useSuperadminCommunicationBroadcastsCampaignsBroadcastQueue } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/hooks/useSuperadminCommunicationBroadcastsCampaignsBroadcastQueue';
import { useSuperadminCommunicationBroadcastsCampaignsDialogA11y } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/hooks/useSuperadminCommunicationBroadcastsCampaignsDialogA11y';

import type { SuperadminCommunicationBroadcastsBroadcastQueueModalProps } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns_broadcast_queue_modal.types';

function resolveRecipientRowClass(isProcessing: boolean, isDone: boolean, isFailed: boolean): string {
  if (isProcessing) return 'border-border-focus bg-primary-subtle';
  if (isDone) return 'border-border bg-success-bg';
  if (isFailed) return 'border-border bg-danger-bg';
  return 'border-border bg-input';
}

function resolveWhatsAppChannelClass(isProcessing: boolean, isDone: boolean, isFailed: boolean): string {
  if (isDone || isProcessing) return 'text-success-text';
  if (isFailed) return 'text-danger-text';
  return 'text-text-disabled';
}

/**
 * @description Renders the Superadmin broadcast delivery queue modal.
 * @dependencies Delegates queue progression to useSuperadminCommunicationBroadcastsCampaignsBroadcastQueue.
 * @edge-cases Supports retry on individual failed recipients and masks PII phone numbers in list display.
 */
export default function SuperadminCommunicationBroadcastsCampaignsBroadcastQueueModal({
  isOpen,
  onClose,
  recipients,
  broadcastId,
  broadcastTitle,
  onComplete,
}: SuperadminCommunicationBroadcastsBroadcastQueueModalProps) {
  const t = useTranslations('superadmin_communication_broadcasts');
  const dialogRef = useSuperadminCommunicationBroadcastsCampaignsDialogA11y(isOpen, onClose);
  const { states, lastError, isReady, retryRecipient } =
    useSuperadminCommunicationBroadcastsCampaignsBroadcastQueue({
      isOpen,
      recipients,
      broadcastId,
      onComplete,
    });

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-overlay-backdrop p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      ref={dialogRef}
      aria-labelledby="superadmin-broadcast-queue-title"
      data-testid="superadmin_communication_broadcasts-broadcast-queue-modal-dialog"
    >
      <div className="my-auto flex max-h-dialog-desktop w-full max-w-lg flex-col overflow-hidden rounded-xl border border-border bg-overlay shadow-dialog">
        <div className="flex shrink-0 items-center justify-between border-b border-border bg-primary-subtle px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <h2 id="superadmin-broadcast-queue-title" className="truncate text-lg font-bold text-text-primary">
              {t('ui.automated_broadcast_ff617205')}
            </h2>
            <p className="text-xs text-text-secondary">
              {t('ui.processing_delivery_for_e271e10b')}
              {recipients.length} {t('ui.selected_tenants_49a95cf7')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('ui.close_broadcast_delivery_queue_c9578fd1')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-text-primary hover:bg-surface-hover motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-broadcast-queue-modal-close-broadcast-delivery-queue"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <div
          className="min-h-0 flex-1 space-y-3 overflow-y-auto p-5 sm:p-6"
          aria-live="polite"
          data-testid="superadmin_communication_broadcasts-broadcast-queue-list"
        >
          <p className="mb-4 text-sm text-text-secondary">{broadcastTitle}</p>
          {recipients.length === 0 ? (
            <div
              role="alert"
              className="rounded-lg border border-danger bg-danger-bg p-4 text-sm text-danger-text"
              data-testid="superadmin_communication_broadcasts-queue-empty-error"
            >
              {t('ui.no_recipients_to_deliver')}
            </div>
          ) : null}
          {recipients.map((recipient) => {
            const state = states[recipient.id] ?? SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.PENDING;
            const isProcessing = state === SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.PROCESSING;
            const isQueued = state === SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.QUEUED;
            const isDone = state === SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.DELIVERED;
            const isFailed = state === SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.FAILED;
            return (
              <div
                key={recipient.id}
                className={`flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4 motion-safe:transition-all motion-safe:duration-base ${resolveRecipientRowClass(
                  isProcessing || isQueued,
                  isDone,
                  isFailed,
                )}`}
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-text-primary">{recipient.name}</p>
                  <p className="mt-0.5 truncate font-mono text-xs text-text-secondary">
                    {maskBroadcastPhoneDisplay(recipient.phone)}
                  </p>
                  {isFailed ? (
                    <p
                      className="mt-1 text-xs text-danger-text"
                      role="alert"
                      data-testid="superadmin_communication_broadcasts-broadcast-queue-error"
                    >
                      {lastError || t('ui.action_failed_retry')}
                    </p>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <div
                    className={`flex flex-col items-center gap-1 ${resolveWhatsAppChannelClass(
                      isProcessing,
                      isDone,
                      isFailed,
                    )}`}
                    aria-label={t('ui.whatsapp_delivery_channel_8fa3581b')}
                  >
                    <Phone size={18} strokeWidth={2} aria-hidden="true" />
                    <span className="text-badge font-bold">{t('ui.wa_4306a046')}</span>
                  </div>
                  <div
                    className={`flex flex-col items-center gap-1 ${
                      isDone || isProcessing ? 'text-text-primary' : 'text-text-disabled'
                    }`}
                    aria-label={t('ui.in_app_notification_channel_d29e6979')}
                  >
                    <Bell size={18} strokeWidth={2} aria-hidden="true" />
                    <span className="text-badge font-bold">{t('ui.app_0bdbb2c3')}</span>
                  </div>
                  <div className="ms-3 flex min-h-11 w-20 items-center justify-end gap-2">
                    {isProcessing ? (
                      <Loader2
                        size={18}
                        strokeWidth={2}
                        className="text-primary-text motion-safe:animate-spin"
                        aria-label={t('ui.delivering_eb32871c')}
                      />
                    ) : null}
                    {isQueued ? (
                      <Clock
                        size={18}
                        strokeWidth={2}
                        className="text-primary-text"
                        aria-label={t('ui.queued_for_delivery')}
                      />
                    ) : null}
                    {isDone ? (
                      <CheckCircle
                        size={18}
                        strokeWidth={2}
                        className="text-success-text"
                        aria-label={t('ui.delivered_67edd3b9')}
                      />
                    ) : null}
                    {isFailed ? (
                      <button
                        type="button"
                        onClick={() => retryRecipient(recipient.id)}
                        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-md border border-border px-2 py-1 text-xs font-medium text-danger-text hover:bg-danger-bg motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                        aria-label={t('ui.retry_delivery_aria', { name: recipient.name })}
                        data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-broadcast-queue-modal-broadcast-queue-modal-retry"
                      >
                        <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
                        <span>{t('ui.retry_6327b4e5')}</span>
                      </button>
                    ) : null}
                    {state === SUPERADMIN_BROADCAST_QUEUE_STATE_CODES.PENDING && !isReady ? (
                      <span className="h-2 w-2 rounded-full bg-surface-highlight" aria-hidden="true" />
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
