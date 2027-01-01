"use client";
// RESPONSIBILITY: Modal dialog for sending idempotent broadcast announcements to assigned trainees via RHF + Zod.
import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { AlertCircle, CheckCircle2, Loader2, Megaphone, Send, ShieldCheck, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import TrainerMembersDirectoryAndProfileBroadcastTargets from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/components/TrainerMembersDirectoryAndProfileBroadcastTargets';
import { useTrainerInfrastructureDialogFocusTrap } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/TrainerMembersDirectoryAndProfileuseTrainerInfrastructureDialogFocusTrap';
import { useTrainerInfrastructureIdempotencyKey } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/TrainerMembersDirectoryAndProfileuseTrainerInfrastructureIdempotencyKey';
import { useTrainerMembersMutations } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileMutations';
import { useTrainerMembersBroadcastSummaryQuery } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/hooks/useTrainerMembersDirectoryAndProfileProfileQueries';
import {
  TrainerMembersBroadcastFormSchema,
  type TrainerMembersBroadcastFormValues,
} from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/schemas/TrainerMembersDirectoryAndProfileProfileDataSchemas';
import { TrainerInfrastructureUserSafeError } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/utils/TrainerMembersDirectoryAndProfileTrainerInfrastructureUserSafeError';
import type { TrainerMembersDirectoryAndProfileBroadcastModalProps } from '@/app/frontend_trainer/trainer_members/members_directory_and_profile/types/TrainerMembersDirectoryAndProfileBroadcastModalProps';

export type { TrainerMembersDirectoryAndProfileBroadcastModalProps };

/** Accessible RHF+Zod dialog for broadcasting messages to trainer-assigned members. */
export default function TrainerMembersDirectoryAndProfileBroadcastModal({
  isOpen,
  onClose,
}: TrainerMembersDirectoryAndProfileBroadcastModalProps) {
  const t = useTranslations('TRAINER_MEMBERS');
  const dialogRef = useRef<HTMLDivElement>(null);
  const [lastFingerprint, setLastFingerprint] = useState<string | null>(null);
  const actionKeys = useTrainerInfrastructureIdempotencyKey();
  const { sendBroadcast, sendBroadcastPending } = useTrainerMembersMutations();
  const summaryQuery = useTrainerMembersBroadcastSummaryQuery(isOpen);
  const counts = summaryQuery.data ?? { totalCount: 0, ptCount: 0, attentionCount: 0 };

  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const form = useForm({
    resolver: zodResolver(TrainerMembersBroadcastFormSchema),
    defaultValues: {
      subject: '',
      message: '',
      audience: 'ALL' as const,
      channel: 'WHATSAPP' as const,
    },
    mode: 'onTouched',
  });

  const audience = useWatch({ control: form.control, name: 'audience' });
  const channel = useWatch({ control: form.control, name: 'channel' });
  const isBusy = sendBroadcastPending || form.formState.isSubmitting;

  useTrainerInfrastructureDialogFocusTrap({
    isOpen,
    dialogRef,
    onEscape: () => {
      if (!isBusy) onClose();
    },
  });

  // Effect contract: close modal briefly after successful broadcast submission and clear timer on unmount.
  useEffect(() => {
    if (statusMessage?.type !== 'success') return undefined;
    const timerId = window.setTimeout(() => {
      setStatusMessage(null);
      onClose();
    }, 1200);
    return () => window.clearTimeout(timerId);
  }, [onClose, statusMessage]);

  if (!isOpen) return null;

  const { errors } = form.formState;

  const onValidSubmit = async (values: TrainerMembersBroadcastFormValues) => {
    setStatusMessage(null);
    const actionId = 'trainer-members-broadcast';
    const payload = {
      subject: values.subject.trim() || undefined,
      message: values.message.trim(),
      audience: values.audience,
      channel: values.channel,
    };
    const fingerprint = JSON.stringify(payload);
    if (lastFingerprint !== null && lastFingerprint !== fingerprint) {
      actionKeys.clear(actionId);
    }
    setLastFingerprint(fingerprint);

    try {
      const response = await sendBroadcast({ payload, idempotencyKey: actionKeys.begin(actionId) });
      actionKeys.clear(actionId);
      setLastFingerprint(null);
      const fallbackCount =
        values.audience === 'ALL'
          ? counts.totalCount
          : values.audience === 'PT_ONLY'
            ? counts.ptCount
            : counts.attentionCount;
      const deliveredCount = response.data?.recipientCount ?? fallbackCount;
      const channelLabel =
        values.channel === 'WHATSAPP'
          ? t('TEXT_WHATSAPP')
          : values.channel === 'EMAIL'
            ? t('TEXT_EMAIL')
            : t('TEXT_BROADCAST_APP_PUSH');
      setStatusMessage({
        type: 'success',
        text: response.message || t('TEXT_BROADCAST_SENT_SUMMARY', { count: deliveredCount, channel: channelLabel }),
      });
      form.reset();
    } catch (error: unknown) {
      setStatusMessage({
        type: 'error',
        text: TrainerInfrastructureUserSafeError(error, t('TEXT_BROADCAST_FAILED')),
      });
    }
  };

  const handleInvalidSubmit = (formErrors: Record<string, unknown>) => {
    const firstField = Object.keys(formErrors)[0] as keyof TrainerMembersBroadcastFormValues | undefined;
    if (firstField) form.setFocus(firstField);
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-overlay-backdrop p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="broadcast-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isBusy) onClose();
      }}
      data-testid="trainer_members-broadcast-modal"
    >
      <div
        ref={dialogRef}
        className="my-auto bg-overlay border border-border rounded-2xl w-full max-w-lg max-h-dialog-desktop flex flex-col shadow-dialog overflow-hidden"
      >
        <div className="flex items-center justify-between px-4 sm:px-6 py-4 border-b border-border bg-card shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-primary-subtle text-primary-text flex items-center justify-center border border-border">
              <Megaphone size={18} strokeWidth={2} aria-hidden="true" />
            </div>
            <div>
              <h3 id="broadcast-modal-title" className="text-sm font-bold text-text-primary">
                {t('TEXT_BROADCAST_MODAL_TITLE')}
              </h3>
              <p className="text-xs text-text-secondary">{t('TEXT_BROADCAST_MODAL_SUBTITLE')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            className="min-w-11 min-h-11 inline-flex items-center justify-center text-text-secondary hover:text-text-primary rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring cursor-pointer"
            aria-label={t('TEXT_CLOSE_MODAL')}
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form noValidate onSubmit={form.handleSubmit(onValidSubmit, handleInvalidSubmit)} className="p-4 sm:p-6 space-y-4 overflow-y-auto">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-info-bg border border-border text-xs text-info-text">
            <ShieldCheck size={18} strokeWidth={2} className="shrink-0 mt-0.5 text-info-text" aria-hidden="true" />
            <p>{t('TEXT_BROADCAST_SCOPE_NOTICE', { total: counts.totalCount })}</p>
          </div>

          <TrainerMembersDirectoryAndProfileBroadcastTargets
            audience={audience}
            channel={channel}
            counts={counts}
            onAudienceChange={(value) => form.setValue('audience', value)}
            onChannelChange={(value) => form.setValue('channel', value)}
          />

          <div>
            <label htmlFor="broadcast-subject" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              {t('TEXT_BROADCAST_SUBJECT_LABEL')}
            </label>
            <input
              id="broadcast-subject"
              type="text"
              maxLength={160}
              {...form.register('subject')}
              placeholder={t('PLACEHOLDER_BROADCAST_SUBJECT')}
              className="w-full min-h-11 px-4 bg-input border border-border-input rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              data-testid="trainer_members-broadcast-subject-input"
            />
          </div>

          <div>
            <label htmlFor="broadcast-message" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">
              {t('TEXT_BROADCAST_MESSAGE_LABEL')}
            </label>
            <textarea
              id="broadcast-message"
              rows={4}
              maxLength={2000}
              {...form.register('message')}
              aria-invalid={Boolean(errors.message)}
              aria-describedby={errors.message ? 'broadcast-message-error' : undefined}
              placeholder={t('PLACEHOLDER_BROADCAST_MESSAGE')}
              className={`w-full p-3 bg-input border rounded-lg text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${
                errors.message ? 'border-danger' : 'border-border-input'
              }`}
              data-testid="trainer_members-broadcast-message-input"
            />
            {errors.message && (
              <p id="broadcast-message-error" className="text-xs text-danger-text mt-1">
                {t(errors.message.message ?? 'ERR_BROADCAST_MESSAGE_REQUIRED')}
              </p>
            )}
          </div>

          {statusMessage && (
            <div
              role={statusMessage.type === 'error' ? 'alert' : 'status'}
              className={`p-3 rounded-lg flex items-center gap-2 text-xs font-medium border ${
                statusMessage.type === 'success'
                  ? 'bg-success-bg text-success-text border-border'
                  : 'bg-danger-bg text-danger-text border-danger'
              }`}
            >
              {statusMessage.type === 'success' ? (
                <CheckCircle2 size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{statusMessage.text}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isBusy}
              className="min-h-11 px-4 rounded-xl border border-border text-xs font-semibold text-text-primary hover:bg-surface-hover cursor-pointer disabled:opacity-50"
            >
              {t('TEXT_CANCEL')}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              data-testid="trainer_members-broadcast-submit-button"
              className="min-h-11 px-5 rounded-xl bg-primary text-on-primary text-xs font-semibold hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isBusy ? (
                <>
                  <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
                  <span>{t('TEXT_BROADCAST_SENDING')}</span>
                </>
              ) : (
                <>
                  <Send size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{t('TEXT_BROADCAST_SEND')}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export const TrainerMembersBroadcastModal = TrainerMembersDirectoryAndProfileBroadcastModal;
export type TrainerMembersBroadcastModalProps = TrainerMembersDirectoryAndProfileBroadcastModalProps;
