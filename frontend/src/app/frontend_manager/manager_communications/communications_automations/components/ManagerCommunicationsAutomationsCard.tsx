// RESPONSIBILITY: Renders an individual communication automation trigger card with accessible toggle and validated inline editor.
'use client';

import { Loader2, Zap, Settings, MessageSquare, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { CommAutomation } from '@/app/frontend_manager/manager_communications/communications_automations/types/manager_communications_communications_automations.types';

const MAX_TEMPLATE_LENGTH = 2000;

interface AutomationDraftErrors {
  sendTime?: string;
  messageTemplate?: string;
}

interface ManagerCommunicationsAutomationsCardProps {
  auto: CommAutomation;
  mapIndex: number;
  isEditing: boolean;
  draftTime: string;
  draftMessage: string;
  draftErrors?: AutomationDraftErrors;
  isUpdatingAutomation: boolean;
  onToggle: (auto: CommAutomation) => void;
  onStartEditing: (auto: CommAutomation) => void;
  onCancelEditing: () => void;
  onSaveEditing: (id: string) => void;
  onDraftTimeChange: (value: string) => void;
  onDraftMessageChange: (value: string) => void;
}

export default function ManagerCommunicationsAutomationsCard({
  auto,
  mapIndex,
  isEditing,
  draftTime,
  draftMessage,
  draftErrors,
  isUpdatingAutomation,
  onToggle,
  onStartEditing,
  onCancelEditing,
  onSaveEditing,
  onDraftTimeChange,
  onDraftMessageChange,
}: ManagerCommunicationsAutomationsCardProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const sendTimeId = `manager-automation-send-time-${auto.id}`;
  const sendTimeErrorId = `${sendTimeId}-error`;
  const templateId = `manager-automation-template-${auto.id}`;
  const templateErrorId = `${templateId}-error`;
  const isEmailChannel = auto.channel === 'email';
  const channelLabel = isEmailChannel ? t('TEXT_CHANNEL_EMAIL') : t('TEXT_CHANNEL_WHATSAPP');
  const templateEditLabel = isEmailChannel ? t('COPY_EMAIL_TEMPLATE') : t('COPY_WHATSAPP_TEMPLATE_2');
  const templateViewLabel = isEmailChannel ? t('COPY_EMAIL_TEMPLATE') : t('COPY_WHATSAPP_TEMPLATE_1');

  return (
    <div
      className={`bg-card border rounded-xl overflow-hidden motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:hover:-translate-y-1 ${
        auto.enabled ? 'border-border-focus' : 'border-border'
      }`}
    >
      <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3 bg-input">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`p-2 rounded-lg shrink-0 ${auto.enabled ? 'bg-primary-subtle text-primary-text' : 'bg-card text-text-secondary border border-border'}`}>
            <Zap size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-text-primary truncate">{auto.title}</h3>
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded-full text-badge font-semibold ${
                  isEmailChannel ? 'bg-info-bg text-info-text' : 'bg-success-bg text-success-text'
                }`}
              >
                {channelLabel}
              </span>
            </div>
            <p className="text-xs text-text-secondary mt-0.5">{auto.description}</p>
          </div>
        </div>

        <button
          className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-transform motion-safe:duration-base ease-in-out motion-safe:active:scale-95 disabled:opacity-50"
          data-testid={`manager_communications-communications-managercommunicationsautomations-button-primary-${mapIndex}`}
          onClick={() => onToggle(auto)}
          disabled={isUpdatingAutomation}
          aria-label={auto.title}
          aria-pressed={auto.enabled}
          type="button"
        >
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full motion-safe:transition-colors motion-safe:duration-base ${
              auto.enabled ? 'bg-primary' : 'bg-card border border-border-input'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 rounded-full shadow-card motion-safe:transition-transform motion-safe:duration-base ${
                auto.enabled
                  ? 'bg-on-primary ltr:translate-x-6 rtl:-translate-x-6'
                  : 'bg-text-secondary ltr:translate-x-1 rtl:-translate-x-1'
              }`}
            />
          </span>
        </button>
      </div>

      <div className="p-5 space-y-4">
        {isEditing ? (
          <div className="space-y-4">
            <div>
              <label htmlFor={sendTimeId} className="flex items-center gap-2 text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                <Clock size={18} strokeWidth={2} aria-hidden="true" />
                {t('COPY_SEND_TIME_2')}
              </label>
              <input
                id={sendTimeId}
                aria-invalid={Boolean(draftErrors?.sendTime) || undefined}
                aria-describedby={draftErrors?.sendTime ? sendTimeErrorId : undefined}
                className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 w-full bg-input border rounded-lg px-3 py-2 text-sm text-text-primary ${
                  draftErrors?.sendTime ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
                }`}
                data-testid={`manager_communications-communications-managercommunicationsautomations-input-send-time-${mapIndex}`}
                type="time"
                value={draftTime}
                onChange={(e) => onDraftTimeChange(e.target.value)}
              />
              {draftErrors?.sendTime && (
                <p id={sendTimeErrorId} role="alert" className="text-xs text-danger-text mt-1">
                  {draftErrors.sendTime}
                </p>
              )}
            </div>
            <div>
              <label htmlFor={templateId} className="flex items-center gap-2 text-xs font-semibold text-text-secondary uppercase tracking-wider mb-2">
                <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
                {templateEditLabel}
              </label>
              <textarea
                id={templateId}
                maxLength={MAX_TEMPLATE_LENGTH}
                aria-invalid={Boolean(draftErrors?.messageTemplate) || undefined}
                aria-describedby={draftErrors?.messageTemplate ? templateErrorId : undefined}
                className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-page w-full bg-input border rounded-lg px-3 py-2 text-sm text-text-primary resize-none ${
                  draftErrors?.messageTemplate ? 'border-danger focus-visible:ring-danger' : 'border-border-input focus-visible:ring-focus-ring'
                }`}
                data-testid={`manager_communications-communications-communicationsautomations-textarea-whatsapp-template-${mapIndex}`}
                value={draftMessage}
                onChange={(e) => onDraftMessageChange(e.target.value)}
                rows={4}
              />
              {draftErrors?.messageTemplate && (
                <p id={templateErrorId} role="alert" className="text-xs text-danger-text mt-1">
                  {draftErrors.messageTemplate}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary mt-1">
                <span>
                  {t('COPY_USE_1')} <code className="text-text-primary font-mono">{'{name}'}</code> {t('COPY_PERSONALIZE')}
                </span>
                <span className="tabular-nums">{t('COPY_TEMPLATE_CHARS', { count: draftMessage.length, max: MAX_TEMPLATE_LENGTH })}</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 px-4 py-2 text-sm font-semibold text-text-secondary hover:text-primary-text motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
                data-testid={`manager_communications-communications-managercommunicationsautomations-button-cancel-${mapIndex}`}
                onClick={onCancelEditing}
                type="button"
              >
                {t('COPY_CANCEL_2')}
              </button>
              <button
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-32 flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary rounded-lg text-sm font-bold hover:bg-primary-hover motion-safe:transition-colors disabled:opacity-50 motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
                data-testid={`manager_communications-communications-managercommunicationsautomations-button-save-${mapIndex}`}
                onClick={() => onSaveEditing(auto.id)}
                disabled={isUpdatingAutomation}
                type="button"
              >
                {isUpdatingAutomation && <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin motion-reduce:hidden" aria-hidden="true" />}
                <span>{t('COPY_SAVE_CHANGES')}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <span className="flex items-center gap-2 text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                <Clock size={18} strokeWidth={2} aria-hidden="true" />
                {t('COPY_SEND_TIME_1')}
              </span>
              <p className="text-sm font-medium text-text-primary">{auto.sendTime}</p>
            </div>
            <div>
              <span className="flex items-center gap-2 text-xs font-semibold text-text-secondary uppercase tracking-wider mb-1">
                <MessageSquare size={18} strokeWidth={2} aria-hidden="true" />
                {templateViewLabel}
              </span>
              <div className="bg-input border border-border rounded-lg p-3 text-sm text-text-secondary italic break-words">
                &ldquo;{auto.messageTemplate}&rdquo;
              </div>
            </div>
            <div className="pt-2">
              <button
                className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page min-h-11 min-w-11 px-2 flex items-center gap-2 text-xs font-semibold text-primary-text hover:bg-surface-hover rounded-lg motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95"
                data-testid={`manager_communications-communications-managercommunicationsautomations-button-edit-configuration-${mapIndex}`}
                onClick={() => onStartEditing(auto)}
                type="button"
              >
                <Settings size={18} strokeWidth={2} aria-hidden="true" />
                {t('COPY_EDIT_CONFIGURATION')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
