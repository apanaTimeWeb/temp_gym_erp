// RESPONSIBILITY: Renders ManagerCommunicationsCampaignsBulkMessageModal's feature UI and orchestrates presentation through module-owned hooks; it does not own API transport or business rules.
'use client';
import { useCallback, useRef } from 'react';
import { X, Send, MessageCircle, Mail, CheckCircle, Users, Sparkles } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerCommunicationsComposeUnsavedGuard } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeUnsavedGuard';

import ManagerCommunicationsComposeRecipientQueue, { type BulkQueueRecipient } from '@/app/frontend_manager/manager_communications/communications_compose/components/ManagerCommunicationsComposeRecipientQueue';
import { WHATSAPP_WEB_BASE_URL } from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns_shared.constants';
import { useManagerCommunicationsCampaignsBulkMessageDraft } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeBulkMessageDraft';
import type { ManagerCommunicationsCampaignsBulkMessageModalProps } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_campaigns_bulk_message_modal.types';

const WHATSAPP_PRESETS = [
  { labelKey: 'COPY_COMPOSE_PRESET_RENEWAL', text: 'Hi {name}, your gym membership renewal is coming up soon. Renew this week to keep your streak going!' },
  { labelKey: 'COPY_COMPOSE_PRESET_OFFER', text: 'Hi {name}, special member offer at our gym this week! Message us back to claim your discount.' },
  { labelKey: 'COPY_COMPOSE_PRESET_CHECKIN', text: 'Hi {name}, we missed seeing you at the gym! Let us know when you plan your next workout.' },
] as const;

/** @description Renders the bulk-message preview/dispatch modal with focus trap, unsaved-changes guard, preset helpers, and recipient queue delegation. @dependencies Draft hook, focus trap, unsaved-changes guard, and RecipientQueue component. @edge-case Protects unsaved drafts with confirmAndClose and masks contact details in queue display. */
export default function ManagerCommunicationsCampaignsBulkMessageModal({
  open,
  onClose,
  recipients,
  type,
  defaultMessage = '',
  whatsappUrlBuilder,
}: ManagerCommunicationsCampaignsBulkMessageModalProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  const { message, setMessage, subject, setSubject, openedRecipientKeys, setOpenedRecipientKeys, initialSubject } =
    useManagerCommunicationsCampaignsBulkMessageDraft(open || false, defaultMessage);

  const isDirty = Boolean(open && (message !== defaultMessage || subject !== initialSubject || openedRecipientKeys.size > 0));
  const { confirmAndClose } = useManagerCommunicationsComposeUnsavedGuard(isDirty);
  const dialogRef = useRef<HTMLDivElement>(null);
  const handleGuardedClose = useCallback(() => { void confirmAndClose(onClose); }, [confirmAndClose, onClose]);
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: Boolean(open), onClose: handleGuardedClose });

  if (!open) return null;

  const Icon = type === 'whatsapp' ? MessageCircle : Mail;
  const label = type === 'whatsapp' ? t('TEXT_CHANNEL_WHATSAPP') : t('TEXT_CHANNEL_EMAIL');

  const handleSendEmail = () => {
    const validEmails = recipients
      .map((r) => r.email?.trim() ?? '')
      .filter((email) => email.length > 0 && !/[\r\n]/.test(email))
      .map((email) => encodeURIComponent(email))
      .join(',');
    if (!validEmails) return;
    window.location.href = `mailto:?bcc=${validEmails}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    onClose();
  };

  const personalizeMessage = (baseMsg: string, name: string) => baseMsg.replace(/{name}/gi, name);
  const getRecipientKey = (rec: BulkQueueRecipient) => `${rec.phone ?? ''}-${rec.email ?? ''}-${rec.name}`;
  const hasValidContact = (rec: BulkQueueRecipient) =>
    type === 'whatsapp' ? Boolean(rec.phone?.replace(/\D/g, '')) : Boolean(rec.email?.trim());

  const validRecipients = recipients.filter(hasValidContact);
  const missingCount = recipients.length - validRecipients.length;
  const sentCount = validRecipients.filter((rec) => openedRecipientKeys.has(getRecipientKey(rec))).length;
  const nextPendingIndex = recipients.findIndex((rec) => hasValidContact(rec) && !openedRecipientKeys.has(getRecipientKey(rec)));
  const previewName = validRecipients[0]?.name || recipients[0]?.name || t('COPY_RECIPIENTS');

  const handleSendWhatsApp = (index: number) => {
    const recipient = recipients[index];
    if (!recipient) return;
    const phone = recipient.phone?.replace(/\D/g, '') || '';
    if (!phone) return;
    const personalizedMessage = personalizeMessage(message, recipient.name);
    const buildUrl = whatsappUrlBuilder ?? ((p: string, m: string) => {
      const cleanPhone = p.startsWith('91') && p.length === 12 ? p : p.length === 10 ? `91${p}` : p;
      return `${WHATSAPP_WEB_BASE_URL}/${cleanPhone}?text=${encodeURIComponent(m)}`;
    });
    const url = buildUrl(phone, personalizedMessage);
    if (!url) return;
    const openedWindow = window.open(url, '_blank', 'noopener,noreferrer');
    if (openedWindow) openedWindow.opener = null;
    setOpenedRecipientKeys((prev) => new Set(prev).add(getRecipientKey(recipient)));
  };

  const allWhatsAppSent = type === 'whatsapp' && validRecipients.length > 0 && sentCount === validRecipients.length;
  const handleDone = () => { setOpenedRecipientKeys(new Set()); setMessage(defaultMessage); setSubject(initialSubject); onClose(); };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm overflow-y-auto">
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-2xl relative overflow-hidden border border-border max-h-dialog-desktop flex flex-col motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-base"
        role="dialog"
        aria-modal="true"
        aria-label={t('TEXT_BULK_MESSAGE_DIALOG_LABEL')}
      >
        <div className={`px-6 py-4 flex items-center justify-between gap-3 shrink-0 ${type === 'whatsapp' ? 'bg-social-whatsapp text-on-primary' : 'bg-info-bg text-info-text'}`}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-card flex items-center justify-center">
              <Icon size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
            </div>
            <div>
              <p className="font-bold text-base leading-tight">{t('COPY_BULK')} {label} {t('COPY_MESSAGE_1')}</p>
              <p className="text-xs flex items-center gap-1 opacity-90">
                <Users size={18} strokeWidth={2} aria-hidden="true" />
                {t('COPY_SENDING_2')} {recipients.length} {t('COPY_RECIPIENTS')}
              </p>
            </div>
          </div>
          <button
            className="min-w-11 min-h-11 rounded-full bg-card hover:bg-surface-hover flex items-center justify-center motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="manager_communications-manager-communications-bulk-message-modal-button-close"
            aria-label={t('COPY_CLOSE_BULK_MESSAGE_DIALOG')}
            onClick={handleGuardedClose}
            type="button"
          >
            <X size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 flex flex-col">
          {type === 'email' && (
            <div className="px-6 pt-5 pb-2 shrink-0">
              <label htmlFor="manager-managercommunicationsbulkmessagemodal-field-1" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">{t('COPY_SUBJECT')}</label>
              <input
                id="manager-managercommunicationsbulkmessagemodal-field-1"
                className="min-h-11 w-full px-3 py-2 text-sm bg-input border border-border rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-primary text-text-primary"
                data-testid="manager_communications-manager-communications-bulk-message-modal-input-text"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={t('COPY_EMAIL_SUBJECT_2')}
              />
            </div>
          )}

          <div className={`px-6 pb-2 shrink-0 ${type === 'whatsapp' ? 'pt-5' : 'pt-2'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-success-bg text-success-text font-semibold">
                  {t('COPY_COMPOSE_READY_COUNT', { count: validRecipients.length })}
                </span>
                {missingCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-warning-bg text-warning-text font-semibold">
                    {t(type === 'whatsapp' ? 'COPY_COMPOSE_MISSING_PHONE' : 'COPY_COMPOSE_MISSING_EMAIL', { count: missingCount })}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMessage((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}{name}`)}
                className="min-h-11 min-w-11 text-xs font-semibold px-3 py-1.5 rounded-lg border border-border bg-input hover:bg-surface-hover text-primary-text motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                + {'{name}'}
              </button>
            </div>

            {type === 'whatsapp' && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {WHATSAPP_PRESETS.map((preset) => (
                  <button
                    key={preset.labelKey}
                    type="button"
                    onClick={() => setMessage(preset.text)}
                    className="min-h-11 min-w-11 inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded-lg bg-input border border-border hover:border-border-focus text-text-secondary hover:text-text-primary motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Sparkles size={18} strokeWidth={2} aria-hidden="true" /> {t(preset.labelKey)}
                  </button>
                ))}
              </div>
            )}

            <label htmlFor="manager-managercommunicationsbulkmessagemodal-field-2" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">{t('COPY_MESSAGE_CONTENT')}</label>
            <textarea
              id="manager-managercommunicationsbulkmessagemodal-field-2"
              className="w-full px-3 py-2.5 text-sm bg-input border border-border rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:border-primary text-text-primary resize-none"
              data-testid="manager_communications-manager-communications-bulk-message-modal-textarea-message-input"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t('TEXT_TYPE_MESSAGE', { value: label })}
            />
            {message.trim() && (
              <div className="mt-2 px-3 py-2 rounded-lg bg-input border border-border text-xs text-text-secondary">
                <span className="font-semibold text-text-primary">{t('COPY_COMPOSE_PREVIEW_PREFIX', { name: previewName })}</span>
                <span>{personalizeMessage(message, previewName)}</span>
              </div>
            )}
          </div>

          <ManagerCommunicationsComposeRecipientQueue
            recipients={recipients}
            validCount={validRecipients.length}
            sentCount={sentCount}
            nextPendingIndex={nextPendingIndex}
            type={type}
            hasMessage={Boolean(message.trim())}
            openedRecipientKeys={openedRecipientKeys}
            getRecipientKey={getRecipientKey}
            hasValidContact={hasValidContact}
            onSendWhatsApp={handleSendWhatsApp}
          />
        </div>

        <div className="px-6 py-4 bg-input border-t border-border flex gap-3 shrink-0">
          <button
            className="min-h-11 min-w-11 px-5 py-2.5 text-sm border border-border rounded-xl hover:bg-overlay text-text-primary font-medium motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
            data-testid="manager_communications-manager-communications-bulk-message-modal-button-action"
            onClick={handleGuardedClose}
            type="button"
          >
            {t('COPY_CANCEL_1')}
          </button>
          {type === 'email' ? (
            <button
              data-testid="manager_communications-manager-communications-bulk-message-modal-send-email"
              onClick={handleSendEmail}
              disabled={!message.trim()}
              className="min-h-11 flex-1 px-4 py-2.5 text-sm font-semibold text-on-info rounded-xl flex items-center justify-center gap-2 motion-safe:transition-colors disabled:opacity-50 bg-info motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              type="button"
            >
              <Send size={18} strokeWidth={2} aria-hidden="true" />
              {t('COPY_OPEN_EMAIL_CLIENT_BCC_ALL')}
            </button>
          ) : (
            <button
              data-testid="manager_communications-manager-communications-bulk-message-modal-all-whats-app-sent"
              onClick={allWhatsAppSent ? handleDone : handleGuardedClose}
              className={`min-h-11 flex-1 px-4 py-2.5 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                allWhatsAppSent ? 'bg-success text-on-success' : 'bg-overlay border border-border text-text-primary hover:bg-surface-hover'
              }`}
              type="button"
            >
              {allWhatsAppSent ? <><CheckCircle size={18} strokeWidth={2} aria-hidden="true" />{t('COPY_ALL_DONE')}</> : t('COPY_CLOSE_QUEUE')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
