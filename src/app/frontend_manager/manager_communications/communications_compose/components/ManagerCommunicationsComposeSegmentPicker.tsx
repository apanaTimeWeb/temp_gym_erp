// RESPONSIBILITY: Renders ManagerCommunicationsCampaignsSegmentPicker's feature UI and orchestrates presentation through module-owned hooks; it does not own API transport or business rules.
'use client';
import { Users, Loader2, AlertTriangle } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { COMM_SEGMENT_OPTIONS } from '@/app/frontend_manager/manager_communications/communications_compose/constants/manager_communications_campaigns_shared.constants';
import { useManagerCommunicationsCampaignsLogic } from '@/app/frontend_manager/manager_communications/communications_compose/hooks/useManagerCommunicationsComposeLogic';
import { ManagerInfrastructureGetErrorMessage } from '@/app/frontend_manager/manager_infrastructure/utils/ManagerInfrastructureGetErrorMessage';

/** @description Renders audience segment selector cards with recipient loading, backend error recovery, and accessible radiogroup keyboard navigation. @dependencies Module segment constants, compose logic hook, and classified domain error helper. @edge-case Displays Retry action when recipient query fails rather than showing misleading zero count. */
export default function ManagerCommunicationsCampaignsSegmentPicker() {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');

  const {
    selectedSegment,
    handleSegmentChange,
    segmentRecipients,
    loadingRecipients,
    recipientsError,
    recipientsErrorValue,
    retryRecipients,
  } = useManagerCommunicationsCampaignsLogic();

  const renderRecipientSummary = () => {
    if (loadingRecipients) {
      return (
        <>
          <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin text-primary" aria-hidden="true" />
          <span className="text-xs font-semibold text-text-primary">{t('COPY_LOADING')}</span>
        </>
      );
    }
    if (recipientsError) {
      return (
        <>
          <AlertTriangle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />
          <span className="text-xs font-semibold text-danger-text">
            {ManagerInfrastructureGetErrorMessage(recipientsErrorValue, t('COPY_COMPOSE_RECIPIENTS_ERROR'))}
          </span>
        </>
      );
    }
    return (
      <>
        <Users size={18} strokeWidth={2} className="text-primary" aria-hidden="true" />
        <span className="text-xs font-semibold text-text-primary">
          {t(segmentRecipients.length === 1 ? 'TEXT_RECIPIENT_SINGULAR' : 'TEXT_RECIPIENT_PLURAL', { count: segmentRecipients.length })}
        </span>
      </>
    );
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div id="manager-communications-compose-segment-label" className="block text-sm font-semibold text-text-secondary uppercase tracking-wider">
          {t('COPY_1_CHOOSE_AUDIENCE_SEGMENT')}
        </div>
        {recipientsError && selectedSegment !== 'custom' && (
          <button
            type="button"
            onClick={() => { void retryRecipients(); }}
            className="min-h-11 min-w-11 px-3 py-1.5 rounded-lg border border-danger bg-danger-bg text-danger-text text-xs font-semibold hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          >
            {t('COPY_RETRY')}
          </button>
        )}
      </div>

      <div role="radiogroup" aria-labelledby="manager-communications-compose-segment-label" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {COMM_SEGMENT_OPTIONS.map((opt, mapIndex) => {
          const isActive = selectedSegment === opt.value;
          return (
            <button
              className={`min-h-11 min-w-32 text-start p-4 rounded-xl border motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                isActive
                  ? 'bg-primary-subtle border-primary text-primary-text'
                  : 'bg-card border-border text-text-secondary hover:border-border-focus hover:text-primary-text'
              }`}
              data-testid={`manager_communications-communications-managercommunicationssegmentpicker-button-primary-${mapIndex}`}
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={isActive}
              tabIndex={isActive ? 0 : -1}
              onKeyDown={(event) => {
                if (!['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
                event.preventDefault();
                const buttons = Array.from(event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]') ?? []);
                const currentIndex = buttons.indexOf(event.currentTarget);
                const nextIndex = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : (currentIndex + (event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
                const nextButton = buttons[nextIndex];
                nextButton?.focus();
                nextButton?.click();
              }}
              onClick={() => handleSegmentChange(opt.value)}
            >
              <p className={`text-sm font-semibold ${isActive ? 'text-text-primary' : ''}`}>{opt.label}</p>
              <p className="text-xs mt-0.5 text-text-secondary">{opt.description}</p>
              {isActive && opt.value !== 'custom' && (
                <div className="flex items-center gap-1.5 mt-2">
                  {renderRecipientSummary()}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
