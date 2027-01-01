// RESPONSIBILITY: Renders ManagerInquiriesPipelineMessageModal's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import { useMemo, useRef, useState } from 'react';

import { Loader2, X, Send, MessageCircle, Mail, Phone, AtSign } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { useManagerInfrastructureDialogFocusTrap } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureDialogFocusTrap';
import { useManagerInfrastructureUnsavedChangesGuard } from '@/app/frontend_manager/manager_infrastructure/hooks/useManagerInfrastructureUnsavedChangesGuard';

import { MANAGER_INQUIRIES_PIPELINE_API } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/config/manager_inquiries_pipeline.url_config';
import type { ManagerInquiriesPipelineMessageModalProps } from '@/app/frontend_manager/manager_inquiries_crm/inquiries_pipeline/types/manager_inquiries_pipeline_message.types';










/** @description Renders the ManagerInquiriesPipelineMessageModal component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (2 documented module/import dependencies).. @edge-case Preserves modal lifecycle. */
export default function ManagerInquiriesPipelineMessageModal({
 open,
 onClose,
 recipient,
 type,
 defaultMessage,
 message: propMessage,
 subject: suppliedDefaultSubject,
 whatsappUrlBuilder }: ManagerInquiriesPipelineMessageModalProps) {
  const t = useTranslations('MANAGER_INQUIRIES_PIPELINE');
 const defaultSubject = suppliedDefaultSubject ?? t('TEXT_DEFAULT_MESSAGE_SUBJECT');

 const [message, setMessage] = useState(defaultMessage || propMessage || '');
 const [subject, setSubject] = useState(defaultSubject);
 const [sending, setSending] = useState(false);
 const initialMessage = useMemo(() => defaultMessage || propMessage || '', [defaultMessage, propMessage]);
 const [sent, setSent] = useState(false);
 const initialSubject = defaultSubject;
 const { confirmAndClose } = useManagerInfrastructureUnsavedChangesGuard(message !== initialMessage || subject !== initialSubject);
 const dialogRef = useRef<HTMLDivElement>(null);
 const handleClose = () => {
  if (sending) return;
  void confirmAndClose(() => {
   setSent(false);
   setMessage(initialMessage);
   setSubject(initialSubject);
   onClose();
  });
 };
 useManagerInfrastructureDialogFocusTrap({ dialogRef, isOpen: Boolean(open), onClose: handleClose });

 if (!open) return null;

 const Icon = type === 'whatsapp' ? MessageCircle : Mail;
 const label = type === 'whatsapp' ? t('TEXT_CHANNEL_WHATSAPP') : t('TEXT_CHANNEL_EMAIL');
 const contactInfo = type === 'whatsapp' ? recipient.phone : recipient.email;

 const handleSend = async () => {
  setSending(true);
  try {
   if (type === 'whatsapp') {
    const phone = contactInfo?.replace(/\D/g, '') || '';
    const buildUrl = whatsappUrlBuilder ?? ((p: string, m: string) => {
      const cleanPhone = p.startsWith('91') && p.length === 12 ? p : p.length === 10 ? `91${p}` : p;
      return `${MANAGER_INQUIRIES_PIPELINE_API.INTEGRATIONS.WHATSAPP_WEB_BASE}/${cleanPhone}?text=${encodeURIComponent(m)}`;
    });
    const url = buildUrl(phone, message);
    if (!url) return;
    window.open(url, '_blank', 'noopener,noreferrer');
   } else {
    const url = `mailto:${contactInfo || ''}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    window.location.href = url;
   }
   setSent(true);
  } finally {
   setSending(false);
  }
 };

 return (
 <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-overlay-backdrop overflow-y-auto">
 <div
 ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-label={t("TEXT_MESSAGE_DIALOG_LABEL")} className="my-auto bg-overlay rounded-2xl shadow-dialog w-full max-w-lg relative overflow-hidden border border-border max-h-dialog-desktop flex flex-col"

 >
 <div
 className={`shrink-0 px-6 py-4 flex items-center justify-between ${type === 'whatsapp' ? 'bg-social-whatsapp' : 'bg-info-bg'}`}
 
 >
 <div className="flex flex-wrap items-center gap-3">
 <div className="w-9 h-9 rounded-full bg-primary-subtle flex items-center justify-center">
 <Icon size={18} className="text-text-primary" aria-hidden="true" />
 </div>
 <div>
 <p className="text-text-primary font-bold text-base leading-tight">{label}{t("COPY_MESSAGE_1")}</p>
 <p className="text-text-primary text-xs">{t("COPY_SENDING_3")}{recipient.name}</p>
 </div>
 </div>
 <button data-testid="manager_inquiries-manager-inquiries-message-modal-close-1"
 aria-label={t("COPY_CLOSE_MESSAGE_DIALOG_1")}
 onClick={handleClose}
 disabled={sending}
 className="min-w-11 min-h-11 rounded-full bg-primary-subtle hover:bg-surface-hover flex items-center justify-center motion-safe:transition-colors disabled:opacity-50 motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
  type="button">
 <X size={18} strokeWidth={2} className="text-primary-text" aria-hidden="true" />
 </button>
 </div>

 <div className="min-h-0 flex-1 overflow-y-auto custom-scrollbar">
 <div className="px-6 pt-4 pb-2">
 <div className="flex items-center gap-3 p-3 bg-input rounded-xl border border-border">
 <div
 className="w-10 h-10 rounded-full flex items-center justify-center text-primary-text font-bold text-sm shrink-0 bg-primary-subtle"
 >
 {recipient.name.charAt(0)}
 </div>
 <div className="flex-1 min-w-0">
 <p className="text-sm font-semibold text-text-primary truncate">{recipient.name}</p>
 <div className="flex items-center gap-1 mt-0.5">
 {type === 'whatsapp' ? (
 <Phone size={18} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true"/>
 ) : (
 <AtSign size={18} strokeWidth={2} className="text-text-secondary shrink-0" aria-hidden="true"/>
 )}
 <p className="text-xs text-text-secondary truncate">{contactInfo || t('COPY_N')}</p>
 </div>
 </div>
 </div>
 </div>

 {type === 'email' && (
 <div className="px-6 pt-2">
 <label htmlFor="manager-managerinquiriesmessagemodal-field-1" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">{t("COPY_SUBJECT_1")}</label>
 <input id="manager-managerinquiriesmessagemodal-field-1" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 w-full px-3 py-2.5 text-sm bg-input border border-border-input rounded-lg focus-visible:border-primary text-text-primary disabled:opacity-60" data-testid="manager_inquiries-manager-inquiries-message-modal-input-text"
 type="text"
 value={subject}
 onChange={(e) => setSubject(e.target.value)}
 disabled={sending || sent}
 
 placeholder={t("COPY_EMAIL_SUBJECT_1")}
 />
 </div>
 )}

 <div className="px-6 pt-3 pb-2">
 <label htmlFor="manager-managerinquiriesmessagemodal-field-2" className="block text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1.5">{t("COPY_MESSAGE_3")}</label>
 <textarea id="manager-managerinquiriesmessagemodal-field-2" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page w-full px-3 py-2.5 text-sm bg-input border border-border-input rounded-xl focus-visible:border-primary text-text-primary resize-none disabled:opacity-60" data-testid="manager_inquiries-manager-inquiries-message-modal-textarea-message-input"
 rows={5}
 value={message}
 onChange={(e) => setMessage(e.target.value)}
 disabled={sending || sent}
 
 placeholder={t("COPY_TYPE_MESSAGE")}
 />
 <p className="text-end text-xs text-text-secondary mt-1">{message.length}{t("COPY_CHARS")}</p>
 </div>
 </div>

 <div className="sticky bottom-0 bg-overlay border-t border-border pt-4 px-6 pb-5 flex gap-3 shrink-0">
 <button data-testid="manager_inquiries-manager-inquiries-message-modal-close-2"
 aria-label={t("COPY_CLOSE_MESSAGE_DIALOG_2")}
 onClick={handleClose}
 disabled={sending}
 className="min-h-11 min-w-32 flex-1 px-4 py-2.5 text-sm border border-border rounded-xl hover:bg-input text-text-primary font-medium motion-safe:transition-colors disabled:opacity-50 motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer"
  type="button">{t("COPY_CANCEL_4")}</button>
 <button data-testid="manager_inquiries-manager-inquiries-message-modal-send"
 onClick={handleSend}
 disabled={sending || sent || !message.trim()}
 className={`min-h-11 min-w-32 flex-1 px-4 py-2.5 text-sm font-semibold rounded-xl flex items-center justify-center gap-2 motion-safe:transition-colors disabled:opacity-50 ${(() => { if (sent) return 'bg-success text-on-success'; return (() => { if (type === 'whatsapp') return 'bg-social-whatsapp text-on-primary'; return 'bg-info text-on-info'; })(); })()} motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:outline-none cursor-pointer`}
 
  type="button">
 {(() => { if (sent) return (<>{t("COPY_OPENED_1")}</>); return (() => { if (sending) return (<>
 <Loader2 size={18} strokeWidth={2} className="text-on-primary motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />{t("COPY_SENDING_1")}</>); return (<>
 <Send size={18} strokeWidth={2} aria-hidden="true" />{t("COPY_OPEN")}{label}
 </>); })(); })()}
 </button>
 </div>
 </div>

 </div>
 );
}
