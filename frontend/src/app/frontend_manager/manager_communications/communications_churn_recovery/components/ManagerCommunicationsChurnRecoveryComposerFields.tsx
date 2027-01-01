// RESPONSIBILITY: Renders the form fields inside the churn-recovery win-back composer drawer (tier picker, channel picker, subject, message, WhatsApp notice).
'use client';

import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { AlertTriangle, Mail, MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import {
  WIN_BACK_MESSAGE_MAX_LENGTH,
  WIN_BACK_SUBJECT_MAX_LENGTH,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/api/manager_communications_communications_churn_recovery.api';
import { MANAGER_COMMUNICATIONS_CAMPAIGNS_WIN_BACK_TIER_OPTIONS } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_shared.constants';
import type { CommChannel, WinBackTemplateTier } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_communications_churn_recovery.types';

export interface WinBackComposerFormValues {
  channel: CommChannel;
  tier: WinBackTemplateTier;
  subject: string;
  message: string;
}

export interface ManagerCommunicationsChurnRecoveryComposerFieldsProps {
  channel: CommChannel;
  tier: WinBackTemplateTier;
  messageLength: number;
  register: UseFormRegister<WinBackComposerFormValues>;
  errors: FieldErrors<WinBackComposerFormValues>;
  submitError?: string | null;
  onTierChange: (tier: WinBackTemplateTier) => void;
  onChannelChange: (channel: CommChannel) => void;
}

/** @description Accessible field group for the win-back composer form with inline validation alerts, DTO maxLength, and WhatsApp manual-send notice. */
export default function ManagerCommunicationsChurnRecoveryComposerFields({
  channel,
  tier,
  messageLength,
  register,
  errors,
  submitError,
  onTierChange,
  onChannelChange,
}: ManagerCommunicationsChurnRecoveryComposerFieldsProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const isEmailChannel = channel === 'email';

  return (
    <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
      {submitError && (
        <div
          role="alert"
          data-testid="manager_communications-manager-churn-recovery-submit-error"
          className="rounded-lg bg-danger-bg border border-danger px-4 py-3 text-xs text-danger-text flex items-start gap-2"
        >
          <AlertTriangle size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      <div>
        <span className="block text-sm font-medium text-text-secondary mb-2">{t('COPY_TEMPLATE_BASED_TIME_SINCE_EXIT')}</span>
        <div className="flex flex-wrap gap-2">
          {MANAGER_COMMUNICATIONS_CAMPAIGNS_WIN_BACK_TIER_OPTIONS.map((opt, mapIndex) => (
            <button
              className={`min-h-11 min-w-11 px-3 py-2 rounded-lg text-xs font-medium border motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                tier === opt.value
                  ? 'bg-primary-subtle text-primary-text border-primary'
                  : 'bg-input border-border text-text-secondary hover:text-primary-text'
              }`}
              data-testid={`manager_communications-communications-managerchurnrecoverycomposer-button-secondary-${mapIndex}`}
              key={opt.value}
              type="button"
              onClick={() => onTierChange(opt.value)}
              aria-pressed={tier === opt.value}
            >
              {t(opt.labelKey)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <span className="block text-sm font-medium text-text-secondary mb-2">{t('COPY_CHANNEL')}</span>
        <div className="flex flex-wrap gap-3" role="group" aria-label={t('COPY_CHANNEL')}>
          <button
            className={`min-h-11 min-w-11 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
              channel === 'whatsapp'
                ? 'bg-success border-success text-on-success'
                : 'bg-input border-border text-text-secondary hover:text-primary-text'
            }`}
            data-testid="manager_communications-manager-churn-recovery-button-action-1"
            type="button"
            onClick={() => onChannelChange('whatsapp')}
            aria-pressed={channel === 'whatsapp'}
          >
            <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_WHATSAPP_1')}
          </button>
          <button
            className={`min-h-11 min-w-11 flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
              channel === 'email'
                ? 'bg-info border-info text-on-info'
                : 'bg-input border-border text-text-secondary hover:text-primary-text'
            }`}
            data-testid="manager_communications-manager-churn-recovery-button-action-2"
            type="button"
            onClick={() => onChannelChange('email')}
            aria-pressed={channel === 'email'}
          >
            <Mail size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_EMAIL_2')}
          </button>
        </div>
      </div>

      {isEmailChannel && (
        <div>
          <label htmlFor="churn-subject" className="block text-sm font-medium text-text-secondary mb-1.5">
            {t('COPY_EMAIL_SUBJECT_3')} <span className="text-danger-text" aria-hidden="true">*</span>
          </label>
          <input
            {...register('subject')}
            id="churn-subject"
            type="text"
            maxLength={WIN_BACK_SUBJECT_MAX_LENGTH}
            placeholder={t('COPY_ENTER_EMAIL_SUBJECT')}
            aria-required="true"
            aria-invalid={errors.subject ? 'true' : undefined}
            aria-describedby={errors.subject ? 'churn-subject-error' : undefined}
            data-testid="manager_communications-manager-churn-recovery-churn-subject"
            className={`min-h-11 w-full px-3 py-2 text-sm bg-input border rounded-lg text-text-primary placeholder:text-text-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors motion-safe:duration-base ease-in-out ${
              errors.subject ? 'border-danger' : 'border-border focus-visible:border-primary'
            }`}
          />
          {errors.subject?.message && (
            <p id="churn-subject-error" role="alert" className="mt-1 text-xs text-danger-text font-medium">
              {errors.subject.message}
            </p>
          )}
        </div>
      )}

      <div>
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <label htmlFor="churn-message" className="block text-sm font-medium text-text-secondary">
            {t('COPY_MESSAGE_2')} <span className="text-danger-text" aria-hidden="true">*</span>
          </label>
          <span className="text-xs text-text-secondary" aria-live="polite">
            {t('COPY_TEMPLATE_CHARS', { count: messageLength, max: WIN_BACK_MESSAGE_MAX_LENGTH })}
          </span>
        </div>
        <textarea
          {...register('message')}
          id="churn-message"
          rows={10}
          maxLength={WIN_BACK_MESSAGE_MAX_LENGTH}
          placeholder={t('COPY_WRITE_WIN_BACK_MESSAGE')}
          aria-required="true"
          aria-invalid={errors.message ? 'true' : undefined}
          aria-describedby={errors.message ? 'churn-message-error churn-message-hint' : 'churn-message-hint'}
          data-testid="manager_communications-manager-churn-recovery-churn-message"
          className={`w-full px-3 py-2 text-sm bg-input border rounded-lg text-text-primary placeholder:text-text-secondary resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-colors custom-scrollbar motion-safe:duration-base ease-in-out ${
            errors.message ? 'border-danger' : 'border-border focus-visible:border-primary'
          }`}
        />
        {errors.message?.message && (
          <p id="churn-message-error" role="alert" className="mt-1 text-xs text-danger-text font-medium">
            {errors.message.message}
          </p>
        )}
        <p id="churn-message-hint" className="text-xs text-text-secondary mt-1">
          {t('COPY_USE_2')} <code className="bg-input px-1 py-0.5 rounded text-text-primary">{'{name}'}</code> {t('COPY_AS_PLACEHOLDER_BACKEND_WILL_REPLACE_IT_MEMBERAPOSS_REAL_NAME')}
        </p>
      </div>

      {channel === 'whatsapp' && (
        <div className="rounded-lg bg-warning-bg border border-warning px-4 py-3 text-xs text-warning-text leading-relaxed flex items-start gap-2">
          <AlertTriangle size={18} strokeWidth={2} className="shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>{t('COPY_WHATSAPP_CANNOT_BE_SENT_BULK')}</strong> {t('COPY_CLICKING_QUOT_SEND_QUOT_BELOW_WILL_OPEN_WHATSAPP_PRE')}
          </div>
        </div>
      )}
    </div>
  );
}
