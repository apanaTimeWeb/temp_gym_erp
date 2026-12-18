// RESPONSIBILITY: Renders the recipient dispatch queue inside the bulk-message modal with masked contact display.
'use client';

import { ArrowRight, AtSign, CheckCircle, Phone, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { ManagerCommunicationsCampaignsMaskSensitiveData } from '@/app/frontend_manager/manager_communications/communications_compose/utils/ManagerCommunicationsComposeFormatters';
import type { CommChannel } from '@/app/frontend_manager/manager_communications/communications_compose/types/manager_communications_communications_compose.types';

export interface BulkQueueRecipient {
  name: string;
  phone?: string;
  email?: string;
}

interface ManagerCommunicationsComposeRecipientQueueProps {
  recipients: BulkQueueRecipient[];
  validCount: number;
  sentCount: number;
  nextPendingIndex: number;
  type: CommChannel;
  hasMessage: boolean;
  openedRecipientKeys: Set<string>;
  getRecipientKey: (rec: BulkQueueRecipient) => string;
  hasValidContact: (rec: BulkQueueRecipient) => boolean;
  onSendWhatsApp: (index: number) => void;
}

export default function ManagerCommunicationsComposeRecipientQueue({
  recipients,
  validCount,
  sentCount,
  nextPendingIndex,
  type,
  hasMessage,
  openedRecipientKeys,
  getRecipientKey,
  hasValidContact,
  onSendWhatsApp,
}: ManagerCommunicationsComposeRecipientQueueProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  return (
    <div className="px-6 pb-2 pt-2 flex-1 flex flex-col min-h-0">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <span className="block text-xs font-semibold text-text-secondary uppercase tracking-wider">{t('COPY_RECIPIENTS_QUEUE')}</span>
        {type === 'whatsapp' && (
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-input border border-border text-text-secondary">
              {sentCount} / {validCount} {t('COPY_OPENED_2')}
            </span>
            {nextPendingIndex >= 0 && (
              <button
                type="button"
                disabled={!hasMessage}
                onClick={() => onSendWhatsApp(nextPendingIndex)}
                className="min-h-11 min-w-11 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-social-whatsapp text-on-primary text-xs font-semibold hover:brightness-110 disabled:opacity-50 motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
              >
                {t('COPY_COMPOSE_SEND_NEXT')} <ArrowRight size={18} strokeWidth={2} className="rtl:rotate-180" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {type === 'whatsapp' && validCount > 0 && (
        <progress
          value={sentCount}
          max={validCount}
          className="w-full h-1.5 mb-2 overflow-hidden rounded-full accent-success"
          aria-label={t('COPY_RECIPIENTS_QUEUE')}
        />
      )}

      <div className="flex-1 overflow-y-auto bg-input rounded-xl border border-border p-2 space-y-1.5">
        {recipients.map((rec, idx) => {
          const recipientKey = getRecipientKey(rec);
          const isSent = openedRecipientKeys.has(recipientKey);
          const hasContactInfo = hasValidContact(rec);
          const stableKey = `${recipientKey}-${idx}`;
          const maskedContact = type === 'whatsapp'
            ? ManagerCommunicationsCampaignsMaskSensitiveData(rec.phone, 'phone')
            : ManagerCommunicationsCampaignsMaskSensitiveData(rec.email, 'email');

          return (
            <div key={stableKey} className="flex items-center justify-between gap-2 p-2.5 bg-overlay rounded-lg border border-border">
              <div className="flex items-center gap-3 min-w-0">
                <div className="min-w-11 min-h-11 w-11 h-11 rounded-full flex items-center justify-center text-primary-text font-bold text-xs shrink-0 bg-primary-subtle">
                  {(rec.name.trim().charAt(0) || '?').toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-text-primary truncate">{rec.name}</p>
                  <div className="flex items-center gap-1 mt-0.5 text-xs text-text-secondary">
                    {type === 'whatsapp' ? <Phone size={18} strokeWidth={2} aria-hidden="true" /> : <AtSign size={18} strokeWidth={2} aria-hidden="true" />}
                    <span className="truncate font-mono">{hasContactInfo ? maskedContact : t('COPY_COMPOSE_NOT_PROVIDED')}</span>
                  </div>
                </div>
              </div>

              {type === 'whatsapp' && (
                hasContactInfo ? (
                  <button
                    className={`shrink-0 min-h-11 min-w-11 px-3 py-1.5 text-xs font-semibold rounded-lg flex items-center gap-1.5 motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                      isSent
                        ? 'bg-success-bg text-success-text border border-success'
                        : 'bg-social-whatsapp text-on-primary disabled:opacity-50'
                    }`}
                    data-testid={`manager_communications-communications-managercommunicationsbulkmessagemodal-button-secondary-${idx}`}
                    onClick={() => onSendWhatsApp(idx)}
                    disabled={!hasMessage}
                    type="button"
                  >
                    {isSent ? (
                      <><CheckCircle size={18} strokeWidth={2} aria-hidden="true" />{t('COPY_OPENED_1')}</>
                    ) : (
                      <><Send size={18} strokeWidth={2} aria-hidden="true" />{t('COPY_SEND')}</>
                    )}
                  </button>
                ) : (
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-warning-bg text-warning-text font-medium shrink-0">
                    {t('COPY_COMPOSE_NO_PHONE')}
                  </span>
                )
              )}
            </div>
          );
        })}
      </div>

      {type === 'whatsapp' && (
        <p className="text-xs text-text-secondary mt-2 italic text-center">{t('COPY_WHATSAPP_PREVENTS_AUTOMATED_BULK_SENDING_CLICK_QUOT_OPEN_QUOT')}</p>
      )}
    </div>
  );
}
