// RESPONSIBILITY: Renders ManagerInquiriesPipelineBulkMessageModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { X, Send, MessageCircle, Mail, CheckCircle, Phone, AtSign, Users, Sparkles, ArrowRight } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';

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

  if (!open) return null;

  const Icon = type === 'whatsapp' ? MessageCircle : Mail;
  const label = type === 'whatsapp' ? t('TEXT_CHANNEL_WHATSAPP') : t('TEXT_CHANNEL_EMAIL');
  const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(message !== defaultMessage || subject !== initialSubject || openedRecipientKeys.size > 0);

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
  const previewName = validRecipients[0]?.name || recipients[0]?.name || 'Member';

  const WHATSAPP_PRESETS = [
    { label: 'Follow-Up', text: 'Hi {name}, thanks for your gym inquiry! Would you like to book a free trial tour this week?' },
    { label: 'Trial Invite', text: 'Hi {name}, your complimentary gym trial pass is ready. Reply with your preferred time slot!' },
    { label: 'Special Offer', text: 'Hi {name}, we have a limited-time membership offer live this week. Let us know if you would like details!' },
  ];

  const handleSendWhatsApp = (index: number) => {
    const recipient = recipients[index];
    if (!recipient) return;
    const phone = recipient.phone?.replace(/\D/g, '') || '';
    if (!phone) return;

    const personalizedMessage = personalizeMessage(message, recipient.name);
    const buildUrl = whatsappUrlBuilder ?? ((p: string, m: string) => {
      const cleanPhone = p.startsWith('91') && p.length === 12 ? p : p.length === 10 ? `91${p}` : p;
      return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(m)}`;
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
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-overlay-backdrop backdrop-blur-sm overflow-y-auto">
      <div className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-2xl relative overflow-hidden border border-border max-h-dialog-desktop flex flex-col motion-safe:animate-in motion-safe:zoom-in-95 motion-safe:duration-200" role="dialog" aria-modal="true" aria-label={t("TEXT_BULK_MESSAGE_DIALOG_LABEL")}>
        <div
          className={`px-6 py-4 flex items-center justify-between shrink-0 ${type === 'whatsapp' ? 'bg-social-whatsapp' : 'bg-info-bg'}`}
          
        >
          <div className="flex flex-wrap items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary-subtle flex items-center justify-center">
              <Icon size={18} className="text-text-primary" />
            </div>
            <div>
              <p className="text-text-primary font-bold text-base leading-tight">{t("COPY_BULK")}{label}{t("COPY_MESSAGE_2")}</p>
              <p className="text-text-primary text-xs flex items-center gap-1">
                <Users size={18} strokeWidth={2}/>{t("COPY_SENDING_2")}{recipients.length}{t("COPY_RECIPIENTS")}</p>
            </div>
          </div>
          <button className={ ["focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page", "w-8 h-8 rounded-full bg-primary-subtle hover:bg-primary-subtle flex items-center justify-center motion-safe:transition-all motion-safe:duration-200 ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:brightness-110"].filter((value) => Boolean(value)).join(' ') } data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-button-close"
            aria-label={t("COPY_CLOSE_BULK_MESSAGE_DIALOG")}
            onClick={() => { void confirmAndClose(onClose); }}
            
           type="button">
            <X size={18} strokeWidth={2} className="text-primary" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto min-h-0 flex flex-col">
          {type === 'email' && (
            <div className="px-6 pt-5 pb-2 shrink-0">
              <label htmlFor="manager-managerinquiriesbulkmessagemodal-field-1" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">{t("COPY_SUBJECT_2")}</label>
              <input id="manager-managerinquiriesbulkmessagemodal-field-1" className={ ["focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page", "w-full px-3 py-2.5 text-sm bg-input border border-border rounded-lg focus-visible:outline-none focus-visible:border-primary text-text-primary"].filter((value) => Boolean(value)).join(' ') } data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-input-text"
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
                  Ready: {validRecipients.length}
                </span>
                {missingCount > 0 && (
                  <span className="px-2.5 py-0.5 rounded-full bg-warning-bg text-warning-text font-semibold">
                    Missing {type === 'whatsapp' ? 'phone' : 'email'}: {missingCount}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setMessage((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}{name}`)}
                className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-border bg-input hover:bg-surface-hover text-primary cursor-pointer"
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
                    className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-lg bg-input border border-border hover:border-primary text-text-secondary hover:text-text-primary transition-colors cursor-pointer"
                  >
                    <Sparkles size={12} /> {preset.label}
                  </button>
                ))}
              </div>
            )}
            <label htmlFor="manager-managerinquiriesbulkmessagemodal-field-2" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">{t("COPY_MESSAGE_CONTENT")}</label>
            <textarea id="manager-managerinquiriesbulkmessagemodal-field-2" className={ ["focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page", "w-full px-3 py-2.5 text-sm bg-input border border-border rounded-xl focus-visible:outline-none focus-visible:border-primary text-text-primary resize-none"].filter((value) => Boolean(value)).join(' ') } data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-textarea-message-input"
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              
              placeholder={t("TEXT_TYPE_MESSAGE", { value: label })}
            />
            {message.trim() && (
              <div className="mt-2 px-3 py-2 rounded-lg bg-input border border-border text-xs text-text-secondary">
                <span className="font-semibold text-text-primary">Preview ({previewName}): </span>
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-social-whatsapp text-text-primary text-xs font-semibold hover:brightness-110 disabled:opacity-50 cursor-pointer"
                      data-testid="manager_inquiries-bulk-send-next"
                    >
                      Send Next <ArrowRight size={13} />
                    </button>
                  )}
                </div>
              )}
            </div>
            {type === 'whatsapp' && validRecipients.length > 0 && (
              <div className="w-full h-1.5 rounded-full bg-input overflow-hidden mb-2">
                <div
                  className="h-full bg-success transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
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
                      <div className="w-8 h-8 rounded-full flex items-center justify-center text-primary font-bold text-xs shrink-0 bg-primary-subtle">
                        {rec.name.charAt(0)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-text-primary truncate">{rec.name}</p>
                        <div className="flex items-center gap-1 mt-0.5 text-xs text-text-secondary">
                          {type === 'whatsapp' ? <Phone size={18} strokeWidth={2}/> : <AtSign size={18} strokeWidth={2}/>}
                          <span className="truncate">{(type === 'whatsapp' ? rec.phone : rec.email) || 'Not provided'}</span>
                        </div>
                      </div>
                    </div>

                    {type === 'whatsapp' && (
                      hasContactInfo ? (
                        <button className={ ["focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page", (`shrink-0 px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 motion-safe:transition-all ${
                            isSent
                              ? 'bg-success-bg text-success-text border border-success'
                              : 'bg-social-whatsapp text-text-primary disabled:opacity-50'
                          } motion-safe:duration-200 ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:brightness-110`)].filter((value) => Boolean(value)).join(' ') } data-testid={`manager_inquiries-inquiries-managerinquiriesbulkmessagemodal-button-secondary-${idx}`}
                          onClick={() => handleSendWhatsApp(idx)}
                          disabled={!message.trim()}
                          type="button">
                          {isSent ? (
                            <><CheckCircle size={18} strokeWidth={2}/>{t("COPY_OPENED_2")}</>
                          ) : (
                            <><Send size={18} strokeWidth={2}/>{t("COPY_SEND")}</>
                          )}
                        </button>
                      ) : (
                        <span className="text-xs px-2.5 py-1 rounded-lg bg-warning-bg text-warning-text font-medium shrink-0">
                          No phone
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
          <button className={ ["focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page", "px-5 py-2.5 text-sm border border-border rounded-xl hover:bg-overlay text-text-primary font-medium motion-safe:transition-all motion-safe:duration-200 ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:brightness-110"].filter((value) => Boolean(value)).join(' ') } data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-button-action" onClick={() => { void confirmAndClose(onClose); }}  type="button">{t("COPY_CANCEL_3")}</button>
          {(() => { if (type === 'email') { return (
            <button data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-send-email" onClick={handleSendEmail} disabled={!message.trim()} className="flex-1 px-4 py-2.5 text-sm font-semibold text-on-info rounded-xl flex items-center justify-center gap-2 motion-safe:transition-all disabled:opacity-50 bg-info motion-safe:duration-200 ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:brightness-110" type="button">
              <Send size={18} strokeWidth={2}/>{t("COPY_OPEN_EMAIL_CLIENT_BCC_ALL")}</button>
          ); } return (
            <button data-testid="manager_inquiries-manager-inquiries-bulk-message-modal-all-whats-app-sent" onClick={allWhatsAppSent ? handleDone : () => { void confirmAndClose(onClose); }} className={`flex-1 px-4 py-2.5 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 motion-safe:transition-all ${allWhatsAppSent ? 'bg-success text-on-success' : 'bg-overlay border border-border text-text-primary'} motion-safe:duration-200 ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none hover:brightness-110`} type="button">
              {allWhatsAppSent ? <><CheckCircle size={18} strokeWidth={2}/>{t("COPY_ALL_DONE")}</> : t('COPY_CLOSE_QUEUE')}
            </button>
          ); })()}
        </div>
      </div>
    </div>
  );
}
