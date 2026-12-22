// RESPONSIBILITY: Coordinates the slide-over win-back composer drawer shell with RHF v7 + Zod validation, focus trap, and unsaved-changes guard.
'use client';
import { useEffect, useMemo, useRef } from 'react';
import { useForm, useWatch, type FieldErrors } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Loader2, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  WIN_BACK_MESSAGE_MAX_LENGTH,
  WIN_BACK_SUBJECT_MAX_LENGTH,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import ManagerCommunicationsChurnRecoveryComposerFields, {
  type WinBackComposerFormValues,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryComposerFields';
import ManagerCommunicationsCampaignsChurnRecoveryComposerHeader from '@/app/frontend_manager/manager_communications/communications_churn_recovery/components/ManagerCommunicationsChurnRecoveryComposerHeader';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerCommunicationsChurnRecoveryUnsavedGuard } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/hooks/useManagerCommunicationsChurnRecoveryUnsavedGuard';
import {
  CANCELLATIONS_WIN_BACK_TEMPLATES,
  COMM_CHANNEL_VALUES,
  WIN_BACK_TEMPLATE_TIER_VALUES,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_shared.constants';
import type { ManagerCommunicationsCampaignsChurnRecoveryComposerProps } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_campaigns_churn_recovery_composer.types';
import type { CommChannel, WinBackTemplateTier } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_communications_churn_recovery.types';

const SUBJECT_MIN_LENGTH = 3;
const MESSAGE_MIN_LENGTH = 10;

/** @description Slide-over win-back composer drawer — keeps Submit clickable on invalid input and focuses/scrolls topmost invalid field. */
export default function ManagerCommunicationsCampaignsChurnRecoveryComposer({
  member,
  isOpen,
  onClose,
  onSend,
  isSending,
  defaultTier,
  submitError,
  onClearSubmitError,
}: ManagerCommunicationsCampaignsChurnRecoveryComposerProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const dialogRef = useRef<HTMLElement>(null);

  const schema = useMemo(() => z.object({
    channel: z.enum(COMM_CHANNEL_VALUES),
    tier: z.enum(WIN_BACK_TEMPLATE_TIER_VALUES),
    subject: z.string().max(WIN_BACK_SUBJECT_MAX_LENGTH, t('COPY_VALIDATION_SUBJECT_MAX', { max: WIN_BACK_SUBJECT_MAX_LENGTH })),
    message: z
      .string()
      .trim()
      .min(MESSAGE_MIN_LENGTH, t('COPY_VALIDATION_MESSAGE_MIN', { min: MESSAGE_MIN_LENGTH }))
      .max(WIN_BACK_MESSAGE_MAX_LENGTH, t('COPY_VALIDATION_MESSAGE_MAX', { max: WIN_BACK_MESSAGE_MAX_LENGTH })),
  }).superRefine((values, ctx) => {
    if (values.channel === 'email' && values.subject.trim().length < SUBJECT_MIN_LENGTH) {
      ctx.addIssue({
        code: 'custom',
        path: ['subject'],
        message: t('COPY_VALIDATION_SUBJECT_MIN', { min: SUBJECT_MIN_LENGTH }),
      });
    }
  }), [t]);

  const defaultValues = useMemo<WinBackComposerFormValues>(() => ({
    channel: COMM_CHANNEL_VALUES[0],
    tier: defaultTier,
    subject: CANCELLATIONS_WIN_BACK_TEMPLATES[defaultTier].subject,
    message: CANCELLATIONS_WIN_BACK_TEMPLATES[defaultTier].message,
  }), [defaultTier]);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setValue,
    setFocus,
    formState: { errors, isDirty },
  } = useForm<WinBackComposerFormValues>({
    resolver: zodResolver(schema),
    defaultValues,
    mode: 'onSubmit',
    reValidateMode: 'onChange',
  });

  const memberId = member?.memberId ?? '';
  const channel = useWatch({ control, name: 'channel' });
  const tier = useWatch({ control, name: 'tier' });
  const message = useWatch({ control, name: 'message' });

  // EFFECT: Reset composer form draft cleanly when opening drawer or switching target member/default tier.
  useEffect(() => {
    if (isOpen) reset(defaultValues);
  }, [defaultValues, isOpen, memberId, reset]);

  const { confirmAndClose } = useManagerCommunicationsChurnRecoveryUnsavedGuard(isOpen && !isSending && isDirty);

  function handleClose() {
    void confirmAndClose(() => {
      onClearSubmitError?.();
      onClose();
    });
  }

  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen, onClose: handleClose });

  if (!isOpen) return null;

  const handleTierChange = (nextTier: WinBackTemplateTier) => {
    const template = CANCELLATIONS_WIN_BACK_TEMPLATES[nextTier];
    setValue('tier', nextTier, { shouldDirty: nextTier !== defaultTier });
    setValue('subject', template.subject, { shouldDirty: true, shouldValidate: false });
    setValue('message', template.message, { shouldDirty: true, shouldValidate: false });
    onClearSubmitError?.();
  };

  const handleChannelChange = (nextChannel: CommChannel) => {
    setValue('channel', nextChannel, { shouldDirty: nextChannel !== COMM_CHANNEL_VALUES[0] });
    onClearSubmitError?.();
  };

  const onValidSubmit = (values: WinBackComposerFormValues) => {
    if (!member || isSending) return;
    onClearSubmitError?.();
    onSend(member, values.channel, values.tier, values.message, values.subject);
  };

  const onInvalidSubmit = (fieldErrors: FieldErrors<WinBackComposerFormValues>) => {
    const firstField: keyof WinBackComposerFormValues | null = fieldErrors.subject
      ? 'subject'
      : fieldErrors.message
        ? 'message'
        : null;
    if (!firstField) return;
    const node = document.getElementById(firstField === 'subject' ? 'churn-subject' : 'churn-message');
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    setFocus(firstField);
  };

  return (
    <>
      <div
        data-testid="manager_communications-managerchurnrecoverycomposer-backdrop-close"
        className="fixed inset-0 bg-overlay-backdrop backdrop-blur-sm z-30 motion-safe:transition-opacity motion-safe:duration-base ease-in-out"
        onClick={handleClose}
        aria-hidden="true"
      />

      <aside
        data-testid="manager_communications-managercommunicationschurnrecoverycomposer-dialog"
        ref={dialogRef}
        aria-labelledby="churn-composer-title"
        aria-modal="true"
        role="dialog"
        className="fixed top-0 end-0 h-full w-full sm:w-120 bg-overlay border-s border-border z-30 flex flex-col shadow-dialog motion-safe:transition-transform motion-safe:duration-slow"
      >
        <ManagerCommunicationsCampaignsChurnRecoveryComposerHeader member={member} onClose={handleClose} />

        <form noValidate onSubmit={(event) => { void handleSubmit(onValidSubmit, onInvalidSubmit)(event); }} className="flex flex-col flex-1 min-h-0">
          <ManagerCommunicationsChurnRecoveryComposerFields
            channel={channel}
            tier={tier}
            messageLength={message.length}
            register={register}
            errors={errors}
            submitError={submitError}
            onTierChange={handleTierChange}
            onChannelChange={handleChannelChange}
          />

          <div className="flex flex-wrap items-center justify-end gap-3 px-5 py-4 border-t border-border shrink-0">
            <button
              data-testid="manager_communications-manager-churn-recovery-close-2"
              type="button"
              onClick={handleClose}
              className="min-h-11 min-w-11 px-4 py-2 rounded-lg text-sm font-medium border border-border text-text-secondary hover:text-primary-text bg-transparent motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              {t('COPY_CANCEL_3')}
            </button>
            <button
              data-testid="manager_communications-manager-churn-recovery-send"
              type="submit"
              disabled={isSending || !member}
              className="min-h-11 min-w-36 flex items-center justify-center gap-2 px-5 py-2 rounded-lg text-sm font-semibold bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-50 disabled:cursor-not-allowed motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              {isSending ? (
                <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" />
              ) : (
                <Send size={18} strokeWidth={2} aria-hidden="true" />
              )}
              {isSending ? t('COPY_SENDING_3') : t('COPY_SEND_WIN_BACK')}
            </button>
          </div>
        </form>
      </aside>
    </>
  );
}
