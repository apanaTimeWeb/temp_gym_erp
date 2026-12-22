// RESPONSIBILITY: Renders ManagerCommunicationsCampaignsComposer with semantic form, DTO maxLength, localized template chips, and sanitized WhatsApp URL builder.
'use client';

import { useState } from 'react';
import { MessageCircle, Mail, Send, Loader2, Users, Eye, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useWatch } from 'react-hook-form';

import {
  COMPOSE_MESSAGE_MAX_LENGTH,
  COMPOSE_SUBJECT_MAX_LENGTH,
  COMPOSE_TITLE_MAX_LENGTH,
} from '@/app/frontend_manager/manager_communications/communications_compose/api/manager_communications_communications_compose.api';
import ManagerCommunicationsCampaignsBulkMessageModal from '@/app/frontend_manager/manager_communications/communications_compose/components/ManagerCommunicationsComposeBulkMessageModal';
import ManagerCommunicationsCampaignsSegmentPicker from '@/app/frontend_manager/manager_communications/communications_compose/components/ManagerCommunicationsComposeSegmentPicker';
import ManagerCommunicationsComposeSectionBoundary from '@/app/frontend_manager/manager_communications/communications_compose/components/ManagerCommunicationsComposeSectionBoundary';
import {
  COMM_SEGMENT_OPTIONS,
  WHATSAPP_WEB_BASE_URL,
} from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns_shared.constants';
import { useManagerCommunicationsCampaignsForm } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeForm';
import type { CommChannel } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

function buildSafeWhatsAppUrl(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  return `${WHATSAPP_WEB_BASE_URL}/${normalized}?text=${encodeURIComponent(message)}`;
}

/** @description Renders the campaign composer workflow with segment picker, channel radio selection, RHF+Zod validation, preview modal, and submit/reset actions. */
export default function ManagerCommunicationsCampaignsComposer() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  const {
    setSelectedChannel,
    segmentRecipients,
    loadingRecipients,
    recipientsError,
    sending,
    form,
    applyTemplate,
    submit,
    handleCancel,
  } = useManagerCommunicationsCampaignsForm();
  const [showPreview, setShowPreview] = useState(false);
  const watchedChannel = useWatch({ control: form.control, name: 'channel' });
  const watchedMessage = useWatch({ control: form.control, name: 'message' }) ?? '';
  const bulkRecipients = segmentRecipients.map((r) => ({ name: r.name, phone: r.phone, email: r.email }));

  return (
    <form
      noValidate
      onSubmit={(event) => { void submit(event); }}
      className="relative overflow-hidden bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-card space-y-6"
    >
      <ManagerCommunicationsCampaignsSegmentPicker />

      <div className="space-y-2">
        <div id="manager-communications-channel-label" className="block text-sm font-semibold text-text-secondary uppercase tracking-wider">
          {t('COPY_2_CHOOSE_CHANNEL')}
        </div>
        <div data-testid="manager_communications-managercommunicationscomposer-radiogroup" role="radiogroup" aria-labelledby="manager-communications-channel-label" className="flex flex-wrap gap-3">
          <label className={`min-h-11 min-w-11 flex items-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer motion-safe:transition-colors motion-safe:duration-base ease-in-out ${watchedChannel === 'whatsapp' ? 'bg-social-whatsapp text-on-primary border-social-whatsapp' : 'bg-input border-border text-text-secondary hover:text-primary-text'}`}>
            <input
              data-testid="manager_communications-manager-communications-composer-input-radio-select-1"
              type="radio"
              value="whatsapp"
              {...form.register('channel')}
              className="sr-only"
              checked={watchedChannel === 'whatsapp'}
              onChange={() => { setSelectedChannel('whatsapp'); form.setValue('channel', 'whatsapp', { shouldDirty: true, shouldValidate: true }); }}
            />
            <MessageCircle size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_WHATSAPP_2')}
          </label>
          <label className={`min-h-11 min-w-11 flex items-center gap-2 px-5 py-2.5 rounded-xl border text-sm font-semibold cursor-pointer motion-safe:transition-colors motion-safe:duration-base ease-in-out ${watchedChannel === 'email' ? 'bg-primary text-on-primary border-primary' : 'bg-input border-border text-text-secondary hover:text-primary-text'}`}>
            <input
              data-testid="manager_communications-manager-communications-composer-input-radio-select-2"
              type="radio"
              value="email"
              {...form.register('channel')}
              className="sr-only"
              checked={watchedChannel === 'email'}
              onChange={() => { setSelectedChannel('email'); form.setValue('channel', 'email', { shouldDirty: true, shouldValidate: true }); }}
            />
            <Mail size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_EMAIL_1')}
          </label>
        </div>
      </div>

      <div className="space-y-4">
        <span className="block text-sm font-semibold text-text-secondary uppercase tracking-wider">{t('COPY_3_COMPOSE_MESSAGE')}</span>
        <div className="bg-input border border-border rounded-lg p-3">
          <span className="text-xs font-semibold text-text-primary mb-2 flex items-center gap-1.5">
            <Zap size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />
            {t('COPY_QUICK_TEMPLATES')}
          </span>
          <div className="flex flex-wrap gap-2">
            {COMM_SEGMENT_OPTIONS.map((opt, mapIndex) => (
              <button
                className="min-h-11 min-w-11 px-3 py-1.5 text-xs font-medium bg-card border border-border rounded-md text-text-primary hover:border-border-focus motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                data-testid={`manager_communications-communications-managercommunicationscomposer-button-3-compose-message-${mapIndex}`}
                key={opt.value}
                type="button"
                onClick={() => applyTemplate(opt.value)}
              >
                {t(opt.labelKey)}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="manager-communications-title" className="block text-xs font-medium text-text-secondary mb-1">{t('COPY_CAMPAIGN_TITLE')}</label>
          <input
            data-testid="manager_communications-manager-communications-composer-manager-communications-title"
            id="manager-communications-title"
            maxLength={COMPOSE_TITLE_MAX_LENGTH}
            aria-required="true"
            aria-invalid={form.formState.errors.title ? 'true' : undefined}
            aria-describedby={form.formState.errors.title ? 'manager-communications-title-error' : undefined}
            {...form.register('title')}
            className={`min-h-11 w-full bg-input border rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
              form.formState.errors.title ? 'border-danger' : 'border-border'
            }`}
          />
          {form.formState.errors.title && <p id="manager-communications-title-error" role="alert" className="text-xs text-danger-text mt-1">{form.formState.errors.title.message}</p>}
        </div>

        {watchedChannel === 'email' && (
          <div>
            <label htmlFor="manager-communications-subject" className="block text-xs font-medium text-text-secondary mb-1">{t('COPY_EMAIL_SUBJECT_1')}</label>
            <input
              data-testid="manager_communications-manager-communications-composer-manager-communications-subject"
              id="manager-communications-subject"
              maxLength={COMPOSE_SUBJECT_MAX_LENGTH}
              aria-required="true"
              aria-invalid={form.formState.errors.subject ? 'true' : undefined}
              aria-describedby={form.formState.errors.subject ? 'manager-communications-subject-error' : undefined}
              {...form.register('subject')}
              className={`min-h-11 w-full bg-input border rounded-lg px-3 py-2 text-sm text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                form.formState.errors.subject ? 'border-danger' : 'border-border'
              }`}
            />
            {form.formState.errors.subject && <p id="manager-communications-subject-error" role="alert" className="text-xs text-danger-text mt-1">{form.formState.errors.subject.message}</p>}
          </div>
        )}

        <div>
          <label htmlFor="manager-communications-message" className="block text-xs font-medium text-text-secondary mb-1">{t('COPY_MESSAGE_BODY')}</label>
          <textarea
            data-testid="manager_communications-manager-communications-composer-manager-communications-message"
            id="manager-communications-message"
            rows={6}
            maxLength={COMPOSE_MESSAGE_MAX_LENGTH}
            aria-required="true"
            aria-invalid={form.formState.errors.message ? 'true' : undefined}
            aria-describedby={form.formState.errors.message ? 'manager-communications-message-error' : undefined}
            {...form.register('message')}
            className={`w-full bg-input border rounded-xl px-3 py-2.5 text-sm text-text-primary resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
              form.formState.errors.message ? 'border-danger' : 'border-border'
            }`}
          />
          <p className="text-xs text-text-secondary mt-1" aria-live="polite">
            {t('COPY_TEMPLATE_CHARS', { count: watchedMessage.length, max: COMPOSE_MESSAGE_MAX_LENGTH })}
          </p>
          {form.formState.errors.message && <p id="manager-communications-message-error" role="alert" className="text-xs text-danger-text mt-1">{form.formState.errors.message.message}</p>}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-4 border-t border-border">
        <div className="flex items-center gap-2 text-sm text-text-secondary">
          {loadingRecipients ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Users size={18} strokeWidth={2} aria-hidden="true" />}
          {loadingRecipients
            ? t('COPY_LOADING_RECIPIENTS')
            : t(segmentRecipients.length === 1 ? 'TEXT_RECIPIENT_SINGULAR' : 'TEXT_RECIPIENT_PLURAL', { count: segmentRecipients.length })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {form.formState.isDirty && (
            <button
              type="button"
              onClick={handleCancel}
              className="min-h-11 min-w-11 px-4 py-2 rounded-lg border border-border text-sm font-medium text-text-secondary hover:text-primary-text motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            >
              {t('COPY_COMPOSE_RESET')}
            </button>
          )}
          {segmentRecipients.length > 0 && (
            <button
              className="min-h-11 min-w-11 flex items-center gap-2 px-4 py-2 bg-input border border-border rounded-lg text-sm font-medium text-text-primary hover:border-border-focus motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              data-testid="manager_communications-manager-communications-composer-button-preview"
              type="button"
              onClick={() => setShowPreview(true)}
            >
              <Eye size={18} strokeWidth={2} aria-hidden="true" />
              {t('COPY_PREVIEW_SEND')}
            </button>
          )}
          <button
            data-testid="manager_communications-manager-communications-composer-button-submit"
            type="submit"
            disabled={sending || loadingRecipients || recipientsError || segmentRecipients.length === 0}
            className="min-h-11 min-w-36 flex items-center justify-center gap-2 px-5 py-2 bg-primary text-on-primary rounded-lg text-sm font-semibold hover:bg-primary-hover disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {sending ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Send size={18} strokeWidth={2} aria-hidden="true" />}
            {sending ? t('COPY_SENDING_3') : t('COPY_SEND_CAMPAIGN')}
          </button>
        </div>
      </div>

      {showPreview && (
        <ManagerCommunicationsComposeSectionBoundary
          sectionName="bulk-preview-modal"
          fallbackMessage={t('TEXT_GENERIC_ERROR')}
          retryLabel={t('COPY_RETRY')}
        >
          <ManagerCommunicationsCampaignsBulkMessageModal
            data-testid="manager_communications-managercommunicationscomposer-managercommunicationsbulkmessagemodal-1"
            whatsappUrlBuilder={buildSafeWhatsAppUrl}
            open={showPreview}
            onClose={() => setShowPreview(false)}
            recipients={bulkRecipients}
            type={watchedChannel as CommChannel}
            defaultMessage={watchedMessage}
          />
        </ManagerCommunicationsComposeSectionBoundary>
      )}
    </form>
  );
}
