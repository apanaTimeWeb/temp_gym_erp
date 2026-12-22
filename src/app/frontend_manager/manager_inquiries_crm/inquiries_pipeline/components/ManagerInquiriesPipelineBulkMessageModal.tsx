// RESPONSIBILITY: Renders ManagerInquiriesPipelineBulkMessageModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useRef } from 'react';
import { X, Send, MessageCircle, Mail, CheckCircle, Phone, AtSign, Users, Sparkles, ArrowRight } from 'lucide-react';
import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';

import { MANAGER_INQUIRIES_PIPELINE_API } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import { useManagerInquiriesPipelineBulkMessageDraft } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/hooks/useManagerInquiriesPipelineBulkMessageDraft';
import type { ManagerInquiriesPipelineBulkMessageModalProps } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_bulk_message_modal.types';




/** @description Renders the ManagerInquiriesPipelineBulkMessageModal component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (2 documented module/import dependencies).. @edge-case Preserves modal lifecycle. */
export default function ManagerInquiriesPipelineBulkMessageModal({
  open,
  onClose,
  recipients,
  type,
  defaultMessage = '',
  whatsappUrlBuilder }: ManagerInquiriesPipelineBulkMessageModalProps) {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');

  const { message, setMessage, subject, setSubject, openedRecipientKeys, setOpenedRecipientKeys, initialSubject } = useManagerInquiriesPipelineBulkMessageDraft(open || false, defaultMessage);
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(Boolean(open) && (message !== defaultMessage || subject !== initialSubject || openedRecipientKeys.size > 0));
  const dialogRef = useRef<HTMLDivElement>(null);
  const handleBulkClose = () => { void confirmAndClose(onClose); };
  useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: Boolean(open), onClose: handleBulkClose });

  if (!open) return null;

  const Icon = type === 'whatsapp' ? MessageCircle : Mail;
  const label = type === 'whatsapp' ? t('TEXT_CHANNEL_WHATSAPP') : t('TEXT_CHANNEL_EMAIL');

  const handleSendEmail = () => {
    const validEmails = recipients.map(r => r.email).filter(Boolean).join(',');
    if (!validEmails) return;

    const url = `mailto:?bcc=${validEmails}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    window.location.href = url;

    onClose();
  };

  const personalizeMessage = (baseMsg: string, name: string) => {
    return baseMsg.replace(/{name}/gi, name);
  };

  const getRecipientKey = (rec: { phone?: string; email?: string; name: string }) =>
    `${rec.phone ?? ''}-${rec.email ?? ''}-${rec.name}`;

  const hasValidContact = (rec: { phone?: string; email?: string }) =>
    type === 'whatsapp' ? Boolean(rec.phone?.replace(/\D/g, '')) : Boolean(rec.email?.trim());

  const validRecipients = recipients.filter(hasValidContact);
  const missingCount = recipients.length - validRecipients.length;
  const sentCount = validRecipients.filter((rec) => openedRecipientKeys.has(getRecipientKey(rec))).length;
  const progressPercent = validRecipients.length > 0 ? Math.round((sentCount / validRecipients.length) * 100) : 0;
  const nextPendingIndex = recipients.findIndex((rec) => hasValidContact(rec) && !openedRecipientKeys.has(getRecipientKey(rec)));
  const previewName = validRecipients[0]?.name || recipients[0]?.name || t('COPY_MEMBER_FALLBACK');

  const WHATSAPP_PRESETS = [
    { label: t('COPY_BULK_PRESET_FOLLOWUP_LABEL'), text: t('COPY_BULK_PRESET_FOLLOWUP_TEXT') },
    { label: t('COPY_BULK_PRESET_TRIAL_LABEL'), text: t('COPY_BULK_PRESET_TRIAL_TEXT') },
    { label: t('COPY_BULK_PRESET_OFFER_LABEL'), text: t('COPY_BULK_PRESET_OFFER_TEXT') },
  ];

  const handleSendWhatsApp = (index: number) => {
    const recipient = recipients[index];
    if (!recipient) return;
    const phone = recipient.phone?.replace(/\D/g, '') || '';
    if (!phone) return;

    const personalizedMessage = personalizeMessage(message, recipient.name);
    const buildUrl = whatsappUrlBuilder ?? ((p: string, m: string) => {
      const cleanPhone = p.startsWith('91') && p.length === 12 ? p : p.length === 10 ? `91${p}` : p;
      return `${MANAGER_INQUIRIES_PIPELINE_API.INTEGRATIONS.WHATSAPP_WEB_BASE}/${cleanPhone}?text=${encodeURIComponent(m)}`;
    });
    const url = buildUrl(phone, personalizedMessage);
    if (!url) return;
    const popup = window.open(url, '_blank', 'noopener,noreferrer');
    if (popup) {
      popup.opener = null;
    }

    const recipientKey = getRecipientKey(recipient);
    setOpenedRecipientKeys(prev => new Set(prev).add(recipientKey));
  };


  const allWhatsAppSent = type === 'whatsapp' && validRecipients.length > 0 && sentCount === validRecipients.length;

  const handleDone = () => { setOpenedRecipientKeys(new Set()); setMessage(defaultMessage); setSubject(initialSubject); onClose(); };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm overflow-y-auto">
      <div ref={dialogRef} tabIndex={-1} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-2xl relative overflow-hidden border border-border max-h-dialog-desktop flex flex-col motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-base" role="dialog" aria-modal="true" aria-label={t("TEXT_BULK_MESSAGE_DIALOG_LABEL")}>
        <div
          className={`px-6 py-4 flex items-center justify-between shrink-0 ${type === 'whatsapp' ? 'bg-social-whatsapp' : 'bg-info-bg'}`}
          
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary-subtle flex items-center justify-center">
              <Icon size={18} className="text-text-primary" aria-hidden="true" />
            </div>
            <div>
              <p className="text-text-primary font-bold text-base leading-tight">{t("COPY_BULK")}{label}{t("COPY_MESSAGE_2")}</p>
              <p className="text-text-primary text-xs flex items-center gap-1">
                <Users size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_SENDING_2")}{recipients.length}{t("COPY_RECIPIENTS")}</p>
            </div>
          </div>
          <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 rounded-full bg-primary-subtle hover:bg-surface-hover flex items-center justify-center motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-button-close"
            aria-label={t("COPY_CLOSE_BULK_MESSAGE_DIALOG")}
            onClick={() => { void confirmAndClose(onClose); }}
            
           type="button">
            <X size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 flex flex-col">
          {type === 'email' && (
            <div className="px-6 pt-5 pb-2 shrink-0">
              <label htmlFor="manager-managerinquiriesbulkmessagemodal-field-1" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">{t("COPY_SUBJECT_2")}</label>
              <input id="manager-managerinquiriesbulkmessagemodal-field-1" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 w-full px-3 py-2.5 text-sm bg-input border border-border-input rounded-lg focus-visible:border-primary text-text-primary" data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-input-text"
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                
                placeholder={t("COPY_EMAIL_SUBJECT_2")}
              />
            </div>
          )}

          <div className={`px-6 pb-2 shrink-0 ${type === 'whatsapp' ? 'pt-5' : 'pt-2'}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="px-2.5 py-0.5 rounded-full bg-success-bg text-success-text font-semibold">
                  {t('COPY_BULK_READY_COUNT', { count: validRecipients.length })}
                </span>
                {missingCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-warning-bg text-warning-text font-semibold">
                    {type === 'whatsapp' ? t('COPY_BULK_MISSING_PHONE_COUNT', { count: missingCount }) : t('COPY_BULK_MISSING_EMAIL_COUNT', { count: missingCount })}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMessage((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}{name}`)}
                className="min-h-11 text-xs font-semibold px-2.5 py-1 rounded-lg border border-border bg-input hover:bg-surface-hover text-primary-text cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                data-testid="manager_inquiries-bulk-insert-name"
              >
                + {'{name}'}
              </button>
            </div>
            {type === 'whatsapp' && (
              <div className="flex flex-wrap gap-1.5 mb-2">
                {WHATSAPP_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setMessage(preset.text)}
                    className="min-h-11 inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-input border border-border hover:border-primary text-text-secondary hover:text-text-primary motion-safe:transition-colors motion-safe:duration-base cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  >
                    <Sparkles size={18} strokeWidth={2} aria-hidden="true" /> {preset.label}
                  </button>
                ))}
              </div>
            )}
            <label htmlFor="manager-managerinquiriesbulkmessagemodal-field-2" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">{t("COPY_MESSAGE_CONTENT")}</label>
            <textarea id="manager-managerinquiriesbulkmessagemodal-field-2" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page w-full px-3 py-2.5 text-sm bg-input border border-border-input rounded-xl focus-visible:border-primary text-text-primary resize-none" data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-textarea-message-input"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              
              placeholder={t("TEXT_TYPE_MESSAGE", { value: label })}
            />
            {message.trim() && (
              <div className="mt-2 px-3 py-2 rounded-lg bg-input border border-border text-xs text-text-secondary">
                <span className="font-semibold text-text-primary">{t('COPY_BULK_PREVIEW_PREFIX', { name: previewName })}</span>
                <span>{personalizeMessage(message, previewName)}</span>
              </div>
            )}
          </div>

          <div className="px-6 pb-2 pt-2 flex-1 flex flex-col min-h-0">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <label className="block text-xs font-semibold text-text-secondary uppercase tracking-wider">{t("COPY_RECIPIENTS_QUEUE")}</label>
              {type === 'whatsapp' && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-input border border-border text-text-secondary">
                    {sentCount} / {validRecipients.length}{t("COPY_OPENED_3")}
                  </span>
                  {nextPendingIndex >= 0 && (
                    <button
                      type="button"
                      disabled={!message.trim()}
                      onClick={() => handleSendWhatsApp(nextPendingIndex)}
                      className="min-h-11 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-social-whatsapp text-on-primary text-xs font-semibold disabled:opacity-50 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                      data-testid="manager_inquiries-bulk-send-next"
                    >
                      {t('COPY_BULK_SEND_NEXT')} <ArrowRight size={18} strokeWidth={2} className="rtl:rotate-180" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </div>
            {type === 'whatsapp' && validRecipients.length > 0 && (
              <progress
                value={progressPercent}
                max={100}
                aria-label={t('COPY_RECIPIENTS_QUEUE')}
                className="w-full h-1.5 rounded-full bg-input overflow-hidden mb-2 motion-safe:transition-colors motion-safe:duration-slow"
              />
            )}

            <div className="flex-1 overflow-y-auto bg-input rounded-xl border border-border p-2 space-y-1.5">
              {recipients.map((rec, idx) => {
                const recipientKey = getRecipientKey(rec);
                const isSent = openedRecipientKeys.has(recipientKey);
                const hasContactInfo = hasValidContact(rec);
                const stableKey = `${recipientKey}-${idx}`;

                return (
                  <div key={stableKey} className="flex items-center justify-between p-2.5 bg-overlay rounded-lg border border-border">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-primary-text font-bold text-xs shrink-0 bg-primary-subtle">
                        {rec.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-primary truncate">{rec.name}</p>
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-text-secondary">
                          {type === 'whatsapp' ? <Phone size={18} strokeWidth={2} aria-hidden="true" /> : <AtSign size={18} strokeWidth={2} aria-hidden="true" />}
                          <span className="truncate">{(type === 'whatsapp' ? rec.phone : rec.email) || t('COPY_BULK_NOT_PROVIDED')}</span>
                        </div>
                      </div>
                    </div>

                    {type === 'whatsapp' && (
                      hasContactInfo ? (
                        <button className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 shrink-0 px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 motion-safe:transition-colors ${
                            isSent
                              ? 'bg-success-bg text-success-text border border-success'
                              : 'bg-social-whatsapp text-on-primary disabled:opacity-50'
                          } motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer`} data-testid={`manager_inquiries-inquiries-managerinquiriesbulkmessagemodal-button-secondary-${idx}`}
                          onClick={() => handleSendWhatsApp(idx)}
                          disabled={!message.trim()}
                          type="button">
                          {isSent ? (
                            <><CheckCircle size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_OPENED_2")}</>
                          ) : (
                            <><Send size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_SEND")}</>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-warning-bg text-warning-text font-medium shrink-0">
                          {t('COPY_BULK_NO_PHONE')}
                        </span>
                      )
                    )}
                  </div>
                );
              })}
            </div>
            {type === 'whatsapp' && (
              <p className="text-xs text-text-secondary mt-2 italic text-center">{t("COPY_WHATSAPP_PREVENTS_AUTOMATED_BULK_SENDING_CLICK_QUOT_OPEN_QUOT")}</p>
            )}
          </div>
        </div>

        <div className="px-6 py-4 bg-input border-t border-border flex gap-3 shrink-0">
          <button className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 px-5 py-2.5 text-sm border border-border rounded-xl hover:bg-overlay text-text-primary font-medium motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 cursor-pointer" data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-button-action" onClick={() => { void confirmAndClose(onClose); }} type="button">{t("COPY_CANCEL_3")}</button>
          {(() => { if (type === 'email') { return (
            <button data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-send-email" onClick={handleSendEmail} disabled={!message.trim()} className="min-h-11 flex-1 px-4 py-2.5 text-sm font-semibold text-on-info rounded-xl flex items-center justify-center gap-2 motion-safe:transition-[opacity,transform] disabled:opacity-50 bg-info hover:opacity-90 motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer" type="button">
              <Send size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_OPEN_EMAIL_CLIENT_BCC_ALL")}</button>
          ); } return (
            <button data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-all-whats-app-sent" onClick={allWhatsAppSent ? handleDone : () => { void confirmAndClose(onClose); }} className={`min-h-11 flex-1 px-4 py-2.5 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 motion-safe:transition-colors ${allWhatsAppSent ? 'bg-success text-on-success' : 'bg-overlay border border-border text-text-primary hover:bg-surface-hover'} motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer`} type="button">
              {allWhatsAppSent ? <><CheckCircle size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_ALL_DONE")}</> : t('COPY_CLOSE_QUEUE')}
            </button>
          ); })()}
        </div>
      </div>
    </div>
  );
}
