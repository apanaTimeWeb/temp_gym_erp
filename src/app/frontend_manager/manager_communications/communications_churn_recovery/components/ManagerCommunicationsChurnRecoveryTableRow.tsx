// RESPONSIBILITY: Renders ManagerCommunicationsChurnRecoveryTableRow's feature UI and orchestrates presentation through module-owned props; it does not own API transport or business rules.
'use client';
import { Send, CheckCircle } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import { CANCELLATIONS_REASON_LABEL_KEYS } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_shared.constants';
import { MANAGER_CHURN_RECOVERY_TABLE_HEADER_KEYS } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/constants/manager_communications_campaigns_table.constants';
import { ManagerInfrastructureTableRowActionMenu } from '@/app/frontend_manager/manager_infrastructure/components/ManagerInfrastructureTableContextMenu';
import {
  ManagerCommunicationsCampaignsDisplayValue,
  ManagerCommunicationsCampaignsFormatDate,
  ManagerCommunicationsCampaignsFormatNumber,
} from '@/app/frontend_manager/manager_communications/communications_churn_recovery/utils/ManagerCommunicationsChurnRecoveryFormatters';
import type { ManagerCommunicationsCampaignsChurnRecoveryTableRowProps } from '@/app/frontend_manager/manager_communications/communications_churn_recovery/types/manager_communications_campaigns_churn_recovery_table_row.types';
import CopyButton from '@/components/ui/CopyButton';

const INTERACTIVE_ROW_TARGETS = 'a, button, input, select, textarea, [role="combobox"], [role="listbox"], [role="option"], [contenteditable="true"]';

function isInteractiveRowTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(INTERACTIVE_ROW_TARGETS) !== null;
}

function getDaysBadgeStyle(days: number): { bg: string; text: string } {
  if (days <= 7) return { bg: 'bg-danger-bg', text: 'text-danger-text' };
  if (days <= 30) return { bg: 'bg-warning-bg', text: 'text-warning-text' };
  return { bg: 'bg-info-bg', text: 'text-info-text' };
}

/** @description Renders a single churned member row or responsive mobile card with accessible win-back trigger and keyboard row navigation. @dependencies Module header keys, reason keys, formatters, and row action menu. @edge-case Handles nullable contact dates, unrecovered/recovered state, and localized date formatting cleanly. */
export default function ManagerCommunicationsCampaignsChurnRecoveryTableRow({
  member,
  onOpenComposer,
  maskPhone,
}: ManagerCommunicationsCampaignsChurnRecoveryTableRowProps) {
  const t = useTranslations('MANAGER_COMMUNICATIONS_CAMPAIGNS');
  const locale = useLocale();
  const headers = MANAGER_CHURN_RECOVERY_TABLE_HEADER_KEYS.map((key) => t(key));

  const badge = getDaysBadgeStyle(member.daysSinceExit);
  const rowCardClass = 'cardStackRow max-md:mb-3 max-md:rounded-xl max-md:border max-md:border-border max-md:bg-card max-md:p-2 max-md:shadow-card md:table-row md:mb-0 md:rounded-none md:border-0 md:bg-transparent md:p-0 md:shadow-none';
  const cellBaseClass = 'cardStackCell max-md:flex max-md:items-start max-md:justify-between max-md:gap-4 max-md:border-b max-md:border-border max-md:px-3 max-md:py-2 max-md:text-end max-md:last:border-b-0 md:table-cell md:align-middle md:border-0 md:px-4 md:py-3.5 md:text-start';

  const renderStatus = () => {
    if (member.recovered) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-success text-on-success" data-testid={`manager_communications-managerchurnrecoverytablerow-status-badge-${member.memberId}`}>
          <CheckCircle size={18} strokeWidth={2} aria-hidden="true" />
          {t('COPY_RECOVERED')}
        </span>
      );
    }
    if (member.lastContactedAt) {
      return (
        <span className="text-xs text-text-secondary">
          {t('COPY_CONTACTED')} {ManagerCommunicationsCampaignsFormatDate(member.lastContactedAt, locale)}
        </span>
      );
    }
    return <span className="text-xs text-text-disabled">{t('COPY_NOT_CONTACTED')}</span>;
  };

  return (
    <tr
      onContextMenu={(event) => {
        const trigger = event.currentTarget.querySelector<HTMLButtonElement>('[data-row-action-menu-trigger="true"]');
        if (trigger) { event.preventDefault(); trigger.click(); }
      }}
      data-testid={`manager_communications-communications-managerchurnrecoverytablerow-row-${member.memberId}`}
      className={`${rowCardClass} motion-safe:transition-colors hover:bg-primary-subtle cursor-pointer motion-safe:duration-base ease-in-out`}
      tabIndex={0}
      onClick={(event) => { if (!isInteractiveRowTarget(event.target)) onOpenComposer(member.memberId); }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpenComposer(member.memberId);
        }
      }}
    >
      <td className={`px-4 py-3 md:sticky md:start-0 md:z-10 md:bg-card md:border-e md:border-border ${cellBaseClass}`} data-label={headers[0]} data-mobile-primary="true">
        <span className="sr-only md:hidden">{headers[0]}</span>
        <div className="flex items-center gap-2">
          <div className="flex flex-col">
            <span className="text-sm font-medium text-text-primary truncate max-w-40">{ManagerCommunicationsCampaignsDisplayValue(member.name)}</span>
            <span className="text-xs text-text-secondary truncate max-w-40">{ManagerCommunicationsCampaignsDisplayValue(member.plan)}</span>
          </div>
          <CopyButton value={member.name} label={t('COPY_COPY_MEMBER_NAME')} />
        </div>
      </td>

      <td className={`px-4 py-3 text-sm text-text-primary font-mono ${cellBaseClass}`} data-label={headers[1]}>
        <span className="sr-only md:hidden">{headers[1]}</span>
        {maskPhone(member.phone)}
      </td>

      <td className={`px-4 py-3 text-sm text-text-secondary whitespace-nowrap ${cellBaseClass}`} data-label={headers[2]}>
        <span className="sr-only md:hidden">{headers[2]}</span>
        {ManagerCommunicationsCampaignsFormatDate(member.exitDate, locale)}
      </td>

      <td className={`px-4 py-3 ${cellBaseClass}`} data-label={headers[3]}>
        <span className="sr-only md:hidden">{headers[3]}</span>
        <span data-testid={`manager_communications-managerchurnrecoverytablerow-age-badge-${member.memberId}`} className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.bg} ${badge.text}`}>
          {t('COPY_DAYS_AGO', { days: ManagerCommunicationsCampaignsFormatNumber(member.daysSinceExit, locale) })}
        </span>
      </td>

      <td className={`px-4 py-3 text-sm text-text-secondary ${cellBaseClass}`} data-label={headers[4]}>
        <span className="sr-only md:hidden">{headers[4]}</span>
        {t(CANCELLATIONS_REASON_LABEL_KEYS[member.reason])}
      </td>

      <td className={`px-4 py-3 ${cellBaseClass}`} data-label={headers[5]} data-mobile-status="true">
        <span className="sr-only md:hidden">{headers[5]}</span>
        {renderStatus()}
      </td>

      <td className={`px-4 py-3 text-end ${cellBaseClass}`} data-testid="manager_communications-managercommunicationschurnrecoverytablerow-interactive" data-label={headers[6]} data-mobile-actions="true">
        <span className="sr-only md:hidden">{headers[6]}</span>
        <ManagerInfrastructureTableRowActionMenu label={headers[6] ?? ''} testId={`manager_communications-communications-managerchurnrecoverytablerow-row-${member.memberId}-actions-menu`}>
          {!member.recovered && (
            <button
              className="min-h-11 min-w-11 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-primary-subtle text-primary-text hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              data-testid="manager_communications-manager-churn-recovery-button-close"
              type="button"
              aria-label={t('TEXT_SEND_WINBACK_MESSAGE', { value: member.name })}
              onClick={(e) => { e.stopPropagation(); onOpenComposer(member.memberId); }}
            >
              <Send size={18} strokeWidth={2} aria-hidden="true" />
              {t('COPY_WIN_BACK_1')}
            </button>
          )}
        </ManagerInfrastructureTableRowActionMenu>
      </td>
    </tr>
  );
}
