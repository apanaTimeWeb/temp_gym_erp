// RESPONSIBILITY: Renders communication automation trigger cards with layout-matching skeleton, retry error state, validation, and unsaved-changes guard.
'use client';
import { useState } from 'react';

import { Zap, AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerCommunicationsAutomationsCard from '@/app/frontend_manager/manager_communications/communications_automations/components/ManagerCommunicationsAutomationsCard';
import ManagerCommunicationsAutomationsEmptyState from '@/app/frontend_manager/manager_communications/communications_automations/components/ManagerCommunicationsAutomationsEmptyState';
import { useManagerCommunicationsCampaignsLogic } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsLogic';
import { useManagerCommunicationsAutomationsUnsavedGuard } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsUnsavedGuard';
import { getManagerCommunicationsAutomationsErrorMessage } from '@/app/frontend_manager/manager_communications/communications_automations/utils/manager_communications_automations.domain_error';
import type { CommAutomation } from '@/app/frontend_manager/manager_communications/communications_automations/types/manager_communications_communications_automations.types';

const TIME_FORMAT_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

export interface AutomationDraftErrors {
  sendTime?: string;
  messageTemplate?: string;
}

export default function ManagerCommunicationsCampaignsAutomations() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  const {
    automations,
    automationsLoading,
    automationsError,
    automationsErrorValue,
    retryAutomations,
    updateAutomation,
    isUpdatingAutomation,
    updatingId,
  } = useManagerCommunicationsCampaignsLogic();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [draftTime, setDraftTime] = useState('');
  const [draftErrors, setDraftErrors] = useState<AutomationDraftErrors>({});

  const editingAuto = editingId ? automations.find((item) => item.id === editingId) : undefined;
  const isDirty = Boolean(
    editingAuto && (draftMessage !== editingAuto.messageTemplate || draftTime !== editingAuto.sendTime),
  );
  const { confirmAndClose } = useManagerCommunicationsAutomationsUnsavedGuard(isDirty);

  if (automationsLoading) {
    return (
      <div className="space-y-6" role="status" aria-live="polite" aria-busy="true">
        <span className="sr-only">{t('COPY_LOADING_AUTOMATIONS')}</span>
        <div className="h-24 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2].map((idx) => (
            <div key={`auto-skeleton-${idx}`} className="h-64 rounded-xl bg-skeleton-base motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (automationsError) {
    return (
      <div className="rounded-xl border border-danger bg-card p-6 text-center space-y-3" role="alert">
        <AlertTriangle size={18} strokeWidth={2} className="text-danger-text mx-auto" aria-hidden="true" />
        <p className="text-sm font-semibold text-danger-text">
          {getManagerCommunicationsAutomationsErrorMessage(automationsErrorValue, t('TEXT_GENERIC_ERROR'))}
        </p>
        <button
          type="button"
          onClick={() => { void retryAutomations(); }}
          className="min-h-11 min-w-28 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        >
          {t('COPY_RETRY')}
        </button>
      </div>
    );
  }

  const handleToggle = (auto: CommAutomation) => {
    void updateAutomation(auto.id, { enabled: !auto.enabled });
  };

  const startEditing = (auto: CommAutomation) => {
    setEditingId(auto.id);
    setDraftMessage(auto.messageTemplate);
    setDraftTime(auto.sendTime);
    setDraftErrors({});
  };

  const handleCancelEditing = () => {
    void confirmAndClose(() => {
      setEditingId(null);
      setDraftErrors({});
    });
  };

  const saveEditing = async (id: string) => {
    const nextErrors: AutomationDraftErrors = {};
    if (!TIME_FORMAT_REGEX.test(draftTime.trim())) {
      nextErrors.sendTime = t('VALIDATION_SEND_TIME_REQUIRED');
    }
    if (!draftMessage.trim()) {
      nextErrors.messageTemplate = t('VALIDATION_TEMPLATE_REQUIRED');
    }
    if (nextErrors.sendTime || nextErrors.messageTemplate) {
      setDraftErrors(nextErrors);
      const targetId = nextErrors.sendTime ? `manager-automation-send-time-${id}` : `manager-automation-template-${id}`;
      const el = document.getElementById(targetId);
      if (el) {
        if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el.focus();
      }
      return;
    }
    setDraftErrors({});
    const ok = await updateAutomation(id, { messageTemplate: draftMessage.trim(), sendTime: draftTime.trim() });
    if (ok) setEditingId(null);
  };

  return (
    <div className="space-y-6 motion-safe:animate-in motion-safe:fade-in motion-safe:duration-slow">
      <div className="bg-card border border-border rounded-xl p-5 md:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-text-primary flex items-center gap-2">
            <Zap size={18} strokeWidth={2} className="text-warning-text fill-warning-bg" aria-hidden="true" />
            {t('COPY_AUTOMATED_TRIGGERS')}
          </h2>
          <p className="text-sm text-text-secondary mt-1">{t('COPY_SET_UP_AUTOMATED_WHATSAPP_MESSAGES_RECURRING_MEMBER_EVENTS_LIKE')}</p>
        </div>
      </div>

      {automations.length === 0 ? (
        <ManagerCommunicationsAutomationsEmptyState />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {automations.map((auto, mapIndex) => (
            <ManagerCommunicationsAutomationsCard
              key={auto.id}
              auto={auto}
              mapIndex={mapIndex}
              isEditing={editingId === auto.id}
              draftTime={draftTime}
              draftMessage={draftMessage}
              draftErrors={editingId === auto.id ? draftErrors : undefined}
              isUpdatingAutomation={isUpdatingAutomation && updatingId === auto.id}
              onToggle={handleToggle}
              onStartEditing={startEditing}
              onCancelEditing={handleCancelEditing}
              onSaveEditing={(id) => { void saveEditing(id); }}
              onDraftTimeChange={(value) => {
                setDraftTime(value);
                if (draftErrors.sendTime) setDraftErrors((prev) => ({ ...prev, sendTime: undefined }));
              }}
              onDraftMessageChange={(value) => {
                setDraftMessage(value);
                if (draftErrors.messageTemplate) setDraftErrors((prev) => ({ ...prev, messageTemplate: undefined }));
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
