// RESPONSIBILITY: Renders the header for the owner-owned churn-recovery composer drawer.
'use client';

import { X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { ManagerCommunicationsCampaignsFormatNumber } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/ManagerCommunicationsChurnRecoveryFormatters';
import type { ManagerCommunicationsCampaignsChurnRecoveryComposerProps } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_campaigns_churn_recovery_composer.types';

type Props = Pick<ManagerCommunicationsCampaignsChurnRecoveryComposerProps, 'member'> & { onClose: () => void };

export default function ManagerCommunicationsCampaignsChurnRecoveryComposerHeader({ member, onClose }: Props) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const locale = useLocale();

  return (
    <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-border shrink-0">
      <div className="min-w-0">
        <h2 id="churn-composer-title" className="text-base font-bold text-text-primary">{t('COPY_WIN_BACK_MESSAGE')}</h2>
        {member && (
          <p className="text-xs text-text-secondary mt-0.5 truncate">
            {t('COPY_SENDING_1')} <span className="text-text-primary font-medium">{member.name}</span>
            <span className="ms-2 text-warning-text">
              {t('COPY_DAYS_SINCE_EXIT_META', { days: ManagerCommunicationsCampaignsFormatNumber(member.daysSinceExit, locale) })}
            </span>
          </p>
        )}
      </div>
      <button
        data-testid="manager_communications-manager-churn-recovery-close-1"
        type="button"
        onClick={onClose}
        aria-label={t('COPY_CLOSE_COMPOSER')}
        className="min-h-11 min-w-11 shrink-0 inline-flex items-center justify-center p-2 rounded-lg text-text-secondary hover:text-primary-text hover:bg-input motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        <X size={18} strokeWidth={2} aria-hidden="true" />
      </button>
    </div>
  );
}
