// RESPONSIBILITY: Renders and composes SuperadminCommunicationBroadcastsBroadcastModal for the owning feature module; business logic and API transport remain in module-owned hooks/services.
'use client';

import React, { useEffect, useState } from 'react';

import { Loader2, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';

import SuperadminCommunicationBroadcastsMessageFields from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_forms_and_filters/SuperadminCommunicationBroadcastsCampaignsMessageFields';
import SuperadminCommunicationBroadcastsScheduleFields from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_forms_and_filters/SuperadminCommunicationBroadcastsCampaignsScheduleFields';
import SuperadminCommunicationBroadcastsSendConfirmationFields from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_forms_and_filters/SuperadminCommunicationBroadcastsCampaignsSendConfirmationFields';
import SuperadminCommunicationBroadcastsTargetGymSelector from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_forms_and_filters/SuperadminCommunicationBroadcastsCampaignsTargetGymSelector';
import SuperadminCommunicationBroadcastsStatusField from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/SuperadminCommunicationBroadcastsCampaignsStatusField';
import { SUPERADMIN_BROADCAST_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/constants/superadmin_communication_broadcasts_campaigns_broadcast.constants';
import { useSuperadminCommunicationBroadcastsCampaignsBroadcastModalData } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/hooks/useSuperadminCommunicationBroadcastsCampaignsBroadcastModalData';
import { useSuperadminCommunicationBroadcastsCampaignsDialogA11y } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/hooks/useSuperadminCommunicationBroadcastsCampaignsDialogA11y';
import {
  combineSuperadminBroadcastScheduleDateTime,
  splitSuperadminBroadcastScheduleDateTime,
} from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsBroadcastScheduleUtils';

import type { SuperadminCommunicationBroadcastsBroadcastModalProps } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns_broadcast_modal.types';

function resolveScheduleExceptionMessage(error: unknown): string {
  if (error instanceof RangeError && error.message.includes('Ambiguous')) {
    return 'scheduled_date_time_ambiguous_error';
  }
  if (error instanceof RangeError && error.message.includes('Nonexistent')) {
    return 'scheduled_date_time_nonexistent_error';
  }
  return 'scheduled_date_time_invalid_error';
}

function BroadcastModalDialogBody({
  onClose,
  form,
  onSubmit,
  isEditMode = false,
  isMutating = false,
}: Omit<SuperadminCommunicationBroadcastsBroadcastModalProps, 'isOpen'>) {
  const t = useTranslations('superadmin_communication_broadcasts');
  const { confirm } = useConfirm();
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    clearErrors,
    formState: { errors },
  } = form;
  const status = watch('status');
  const [phraseState, setPhraseState] = useState<{ status: string; value: string }>({
    status: '',
    value: '',
  });
  const confirmationPhrase = phraseState.status === status ? phraseState.value : '';
  const [isAllGymsMode, setIsAllGymsMode] = useState(
    () => (form.getValues('targetGymIds') || []).length === 0,
  );
  const [scheduleDraft, setScheduleDraft] = useState(() =>
    splitSuperadminBroadcastScheduleDateTime(form.getValues('scheduledDate')),
  );

  const requestClose = async () => {
    if (isMutating) return;
    if (form.formState.isDirty) {
      const confirmed = await confirm({
        title: t('ui.discard_broadcast_changes_title'),
        message: t('ui.discard_broadcast_changes_message'),
        type: 'warning',
        confirmText: t('ui.discard_changes_action'),
        cancelText: t('actions.cancel'),
      });
      if (!confirmed) return;
    }
    onClose();
  };

  const dialogRef = useSuperadminCommunicationBroadcastsCampaignsDialogA11y(true, () => {
    void requestClose();
  });

  // EFFECT INTENT: clears scheduledDate validation errors when the campaign switches away from SCHEDULED status.
  useEffect(() => {
    if (status !== SUPERADMIN_BROADCAST_STATUS_CODES.SCHEDULED) {
      clearErrors('scheduledDate');
    }
  }, [status, clearErrors]);

  const targetGymIds = watch('targetGymIds') || [];
  const updateSchedule = (date: string, time: string) => {
    setScheduleDraft({ date, time });
    if (!date || !time) {
      setValue('scheduledDate', '', { shouldValidate: true });
      clearErrors('scheduledDate');
      return;
    }
    try {
      setValue('scheduledDate', combineSuperadminBroadcastScheduleDateTime(date, time), { shouldValidate: true });
      clearErrors('scheduledDate');
    } catch (error) {
      setValue('scheduledDate', '', { shouldValidate: true });
      setError('scheduledDate', { type: 'manual', message: resolveScheduleExceptionMessage(error) });
    }
  };

  const {
    gyms,
    isPendingGyms,
    recipientCount,
    gymsError,
    retryGyms,
    isRecipientCountLoading,
    recipientCountError,
    retryRecipientCount,
  } = useSuperadminCommunicationBroadcastsCampaignsBroadcastModalData(
    true,
    status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT,
  );
  const allGymIds = gyms.map((g) => g.id);

  const scheduleErrorMessage = (() => {
    const code = errors.scheduledDate?.message;
    if (code === 'scheduled_date_time_ambiguous_error') return t('ui.scheduled_date_time_ambiguous_error');
    if (code === 'scheduled_date_time_nonexistent_error') return t('ui.scheduled_date_time_nonexistent_error');
    if (code === 'scheduled_date_time_invalid_error') return t('ui.scheduled_date_time_invalid_error');
    if (errors.scheduledDate) return t('ui.scheduled_date_validation_error');
    return undefined;
  })();

  const isSubmitDisabled =
    isMutating ||
    (!isAllGymsMode && targetGymIds.length === 0) ||
    (status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT &&
      (confirmationPhrase !== 'SEND' ||
        isPendingGyms ||
        Boolean(gymsError) ||
        gyms.length === 0 ||
        isRecipientCountLoading ||
        Boolean(recipientCountError)));

  const renderSubmitLabel = () => {
    if (isMutating) {
      return (
        <>
          <Loader2 size={18} strokeWidth={2} aria-hidden="true" className="motion-safe:animate-spin" />
          <span>{t('ui.saving_broadcast')}</span>
        </>
      );
    }
    if (status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT) {
      return t('ui.send_to_gyms_button', { count: targetGymIds.length || gyms.length });
    }
    return t('ui.save_broadcast');
  };

  return (
    <div
      ref={dialogRef}
      className="fixed inset-0 z-30 flex items-center justify-center overflow-y-auto bg-overlay-backdrop p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="superadmin-broadcast-modal-title"
      data-testid="superadmin_communication_broadcasts-broadcast-modal-dialog"
    >
      <div className="my-auto flex max-h-dialog-desktop w-full max-w-md flex-col overflow-hidden rounded-2xl border border-border bg-overlay shadow-dialog">
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-4 sm:px-7 sm:py-5">
          <h2 id="superadmin-broadcast-modal-title" className="text-lg font-bold text-text-primary">
            {isEditMode ? t('ui.edit_broadcast_4c7d1a2e') : t('ui.new_broadcast_6b2e9d1c')}
          </h2>
          <button
            type="button"
            onClick={() => {
              void requestClose();
            }}
            aria-label={t('ui.close_broadcast_modal_aria')}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-text-secondary hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-broadcast-modal-superadmin-broadcast-modal-button"
          >
            <X size={18} strokeWidth={2} aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit((data) => {
            if (!isAllGymsMode && data.targetGymIds.length === 0) {
              setError('targetGymIds', { type: 'manual', message: 'target_gyms_validation_error' });
              return;
            }
            if (isSubmitDisabled) return;
            onSubmit(data);
          })}
          className="flex min-h-0 flex-1 flex-col"
          data-testid="superadmin_communication_broadcasts-superadminbroadcastsbroadcastmodal-form-1"
        >
          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto custom-scrollbar p-5 sm:p-7">
            {errors.root?.server?.message ? (
              <p role="alert" className="rounded-md border border-danger bg-danger-bg p-3 text-sm text-danger-text">
                {String(errors.root.server.message)}
              </p>
            ) : null}
            <SuperadminCommunicationBroadcastsMessageFields register={register} errors={errors} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <SuperadminCommunicationBroadcastsTargetGymSelector
                gyms={gyms}
                isPending={isPendingGyms}
                selectedGymIds={targetGymIds}
                isAllGymsTarget={isAllGymsMode}
                loadError={Boolean(gymsError)}
                onRetry={() => {
                  void retryGyms();
                }}
                onToggleAll={() => {
                  clearErrors('targetGymIds');
                  if (isAllGymsMode) {
                    setIsAllGymsMode(false);
                    setValue('targetGymIds', allGymIds, { shouldValidate: true });
                  } else {
                    setIsAllGymsMode(true);
                    setValue('targetGymIds', [], { shouldValidate: true });
                  }
                }}
                onToggleGym={(id) => {
                  const next = targetGymIds.includes(id)
                    ? targetGymIds.filter((gymId: string) => gymId !== id)
                    : [...targetGymIds, id];
                  setValue('targetGymIds', next, { shouldValidate: true });
                  if (next.length === 0) {
                    setError('targetGymIds', { type: 'manual', message: 'target_gyms_validation_error' });
                  } else {
                    clearErrors('targetGymIds');
                  }
                }}
                errorMessage={errors.targetGymIds ? t('ui.target_gyms_validation_error') : undefined}
              />
              <SuperadminCommunicationBroadcastsStatusField control={form.control} errors={errors} />
            </div>
            {status === SUPERADMIN_BROADCAST_STATUS_CODES.SCHEDULED ? (
              <>
                <SuperadminCommunicationBroadcastsScheduleFields
                  date={scheduleDraft.date}
                  time={scheduleDraft.time}
                  hasError={Boolean(errors.scheduledDate)}
                  errorMessage={scheduleErrorMessage}
                  timezoneHint={t('ui.scheduled_timezone_browser_local_hint')}
                  onDateChange={(date) => updateSchedule(date, scheduleDraft.time || '00:00')}
                  onTimeChange={(time) => updateSchedule(scheduleDraft.date, time)}
                />
                <input type="hidden" {...register('scheduledDate')} />
              </>
            ) : null}
            {status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT ? (
              <SuperadminCommunicationBroadcastsSendConfirmationFields
                recipientCount={recipientCount ?? 0}
                isRecipientCountLoading={isRecipientCountLoading}
                recipientCountError={Boolean(recipientCountError)}
                onRetryRecipientCount={() => {
                  void retryRecipientCount();
                }}
                targetGymCount={targetGymIds.length}
                phrase={confirmationPhrase}
                onPhraseChange={(value) => setPhraseState({ status, value })}
              />
            ) : null}
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-3 border-t border-border p-4 sm:p-5">
            <button
              type="button"
              onClick={() => {
                void requestClose();
              }}
              className="min-h-11 min-w-11 rounded-lg border border-border bg-transparent px-5 py-2.5 text-sm font-medium text-text-primary hover:bg-surface-highlight motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-broadcast-modal-superadmin-broadcast-modal-cancel"
            >
              {t('ui.cancel_ea478870')}
            </button>
            <button
              type="submit"
              disabled={isSubmitDisabled}
              className="flex min-h-11 min-w-32 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:opacity-50"
              data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-broadcast-modal-superadmin-broadcast-modal-submit"
            >
              {renderSubmitLabel()}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** @description Renders the broadcast create/edit form modal and delegates mutation orchestration to the owning hook. @dependencies Consumes React Hook Form state, feature translation strings, and mutation callbacks. @edge-case Preserves form values after failed submission and disables duplicate submission while pending. */
export const SuperadminCommunicationBroadcastsBroadcastModal: React.FC<
  SuperadminCommunicationBroadcastsBroadcastModalProps
> = ({ isOpen, onClose, form, onSubmit, isEditMode = false, isMutating = false }) => {
  if (!isOpen) return null;
  return (
    <BroadcastModalDialogBody
      onClose={onClose}
      form={form}
      onSubmit={onSubmit}
      isEditMode={isEditMode}
      isMutating={isMutating}
    />
  );
};
