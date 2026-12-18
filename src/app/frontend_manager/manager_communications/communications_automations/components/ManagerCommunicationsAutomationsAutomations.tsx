// RESPONSIBILITY: Renders ManagerCommunicationsCampaignsAutomations's feature UI and orchestrates presentation through module-owned hooks.
'use client';
import { useState } from 'react';

import { Loader2, Zap, AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import ManagerCommunicationsAutomationsCard from '@/app/frontend_manager/manager_communications/communications_automations/components/ManagerCommunicationsAutomationsCard';
import ManagerCommunicationsAutomationsEmptyState from '@/app/frontend_manager/manager_communications/communications_automations/components/ManagerCommunicationsAutomationsEmptyState';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';
import { useManagerCommunicationsCampaignsLogic } from '@/app/frontend_manager/manager_communications/communications_automations/hooks/useManagerCommunicationsAutomationsLogic';
import type { CommAutomation } from '@/app/frontend_manager/manager_communications/communications_automations/types/manager_communications_communications_automations.types';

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
  } = useManagerCommunicationsCampaignsLogic();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftMessage, setDraftMessage] = useState('');
  const [draftTime, setDraftTime] = useState('');

  if (automationsLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-text-secondary" role="status" aria-live="polite">
        <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin mb-4 text-primary" aria-hidden="true" />
        <p className="text-sm font-medium">{t('COPY_LOADING_AUTOMATIONS')}</p>
      </div>
    );
  }

  if (automationsError) {
    return (
      <div className="rounded-xl border border-danger bg-card p-6 text-center space-y-3" role="alert">
        <AlertTriangle size={20} strokeWidth={2} className="text-danger-text mx-auto" aria-hidden="true" />
        <p className="text-sm font-semibold text-danger-text">
          {ManagerInfrastructureGetErrorMessage(automationsErrorValue, t('TEXT_GENERIC_ERROR'))}
        </p>
        <button
          type="button"
          onClick={() => { void retryAutomations(); }}
          className="min-h-11 min-w-11 px-4 py-2 rounded-xl bg-primary text-on-primary text-sm font-semibold hover:bg-primary-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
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
  };

  const saveEditing = async (id: string) => {
    const ok = await updateAutomation(id, { messageTemplate: draftMessage, sendTime: draftTime });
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
              isUpdatingAutomation={isUpdatingAutomation}
              onToggle={handleToggle}
              onStartEditing={startEditing}
              onCancelEditing={() => setEditingId(null)}
              onSaveEditing={(id) => { void saveEditing(id); }}
              onDraftTimeChange={setDraftTime}
              onDraftMessageChange={setDraftMessage}
            />
          ))}
        </div>
      )}
    </div>
  );
}
