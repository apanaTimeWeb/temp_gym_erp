// RESPONSIBILITY: Renders Superadmin Communication Broadcasts Campaigns Send Now Confirmation Dialog using its declared props and feature-local hooks.
'use client';

import { useEffect, useRef, useState } from 'react';

import { AlertTriangle, Loader2 } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminCommunicationBroadcastsSendNowConfirmationDialogProps } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns_send_now_confirmation_dialog.types';

/**
 * @description Renders the type-to-confirm dialog for immediate broadcast delivery within the owning Superadmin feature.
 * @dependencies Consumes declared typed props and feature translations only.
 * @edge-case Traps focus, handles Escape when not pending, resets confirmation phrase cleanly per broadcast ID.
 */
export default function SuperadminCommunicationBroadcastsCampaignsSendNowConfirmationDialog({
  broadcast,
  isPending,
  onCancel,
  onConfirm,
}: SuperadminCommunicationBroadcastsSendNowConfirmationDialogProps) {
  const t = useTranslations('superadmin_communication_broadcasts');
  const activeBroadcastId = broadcast?.id ?? null;
  const [phraseState, setPhraseState] = useState<{ id: string | null; value: string }>({ id: null, value: '' });
  const phrase = phraseState.id === activeBroadcastId ? phraseState.value : '';
  const dialogRef = useRef<HTMLDivElement>(null);
  const phraseRef = useRef<HTMLInputElement>(null);
  const cancelRef = useRef(onCancel);
  const pendingRef = useRef(isPending);

  useEffect(() => {
    cancelRef.current = onCancel;
    pendingRef.current = isPending;
  }, [onCancel, isPending]);

  // EFFECT INTENT: traps focus inside dialog and handles Escape when broadcast confirmation opens.
  useEffect(() => {
    if (!activeBroadcastId) return;
    const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    phraseRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !pendingRef.current) {
        event.preventDefault();
        cancelRef.current();
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const items = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled])'),
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [activeBroadcastId]);

  if (!broadcast) return null;

  const audience = broadcast.targetGymIds?.length
    ? t('ui.send_now_confirmation_audience_count', { count: broadcast.targetGymIds.length })
    : t('ui.send_now_confirmation_audience_all');
  const canSend = phrase === 'SEND' && !isPending;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-overlay-backdrop p-4 backdrop-blur-sm"
      data-testid="superadmin_communication_broadcasts-send-now-dialog-backdrop"
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="superadmin-broadcast-send-now-title"
        aria-describedby="superadmin-broadcast-send-now-description"
        className="my-auto flex max-h-dialog-desktop w-full max-w-lg flex-col rounded-xl border border-border bg-overlay shadow-dialog"
      >
        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          <div className="mb-4 flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-warning-bg text-warning-text">
              <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <h2 id="superadmin-broadcast-send-now-title" className="text-lg font-semibold text-text-primary">
                {t('ui.send_now_confirmation_title')}
              </h2>
              <p id="superadmin-broadcast-send-now-description" className="mt-2 text-sm text-text-secondary">
                {t('ui.send_now_confirmation_description', { title: broadcast.title, audience })}
              </p>
            </div>
          </div>
          <label htmlFor="superadmin-broadcast-send-now-phrase" className="block text-sm font-semibold text-text-primary">
            {t('ui.send_now_confirmation_phrase_label')}
          </label>
          <input
            ref={phraseRef}
            id="superadmin-broadcast-send-now-phrase"
            value={phrase}
            onChange={(event) => setPhraseState({ id: activeBroadcastId, value: event.target.value })}
            autoComplete="off"
            aria-describedby="superadmin-broadcast-send-now-instruction"
            aria-invalid={phrase.length > 0 && phrase !== 'SEND'}
            className="mt-2 min-h-11 w-full rounded-lg border border-border-input bg-input px-3 py-2 text-sm text-text-primary focus-visible:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            data-testid="superadmin_communication_broadcasts-send-now-phrase"
          />
          <p id="superadmin-broadcast-send-now-instruction" className="mt-2 text-xs text-text-secondary">
            {t('ui.send_now_confirmation_instruction')}
          </p>
          {phrase.length > 0 && phrase !== 'SEND' ? (
            <p role="status" className="mt-1 text-xs text-danger-text">
              {t('ui.send_now_confirmation_phrase_invalid')}
            </p>
          ) : null}
        </div>
        <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-border p-5 sm:p-6">
          <button
            type="button"
            disabled={isPending}
            onClick={onCancel}
            className="min-h-11 rounded-lg border border-border px-4 py-2 text-sm font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:opacity-50"
          >
            {t('ui.send_now_confirmation_cancel')}
          </button>
          <button
            type="button"
            disabled={!canSend}
            aria-busy={isPending}
            onClick={() => void onConfirm(phrase)}
            className="flex min-h-11 min-w-40 items-center justify-center gap-2 rounded-lg bg-danger px-4 py-2 text-sm font-semibold text-on-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50"
            data-testid="superadmin_communication_broadcasts-send-now-submit"
          >
            {isPending ? (
              <>
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
                <span>{t('ui.delivering_eb32871c')}</span>
              </>
            ) : (
              t('ui.send_now_confirmation_submit')
            )}
          </button>
        </div>
      </section>
    </div>
  );
}
