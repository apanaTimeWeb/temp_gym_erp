// RESPONSIBILITY: Renders the mobile (<768px) Card-Stack view for Broadcasts & Campaigns with always-visible actions.
'use client';

import { Edit2, Send, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

import SuperadminCommunicationBroadcastsBroadcastStatusBadge from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_broadcast_status_badge/SuperadminCommunicationBroadcastsCampaignsBroadcastStatusBadge';
import { SUPERADMIN_BROADCAST_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/constants/superadmin_communication_broadcasts_campaigns_broadcast.constants';
import { formatDateTime } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsPresentationFormatters';

import type { Broadcast } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns.types';

interface SuperadminCommunicationBroadcastsCampaignsMobileCardsProps {
  broadcasts: Broadcast[];
  onSend: (id: string) => void;
  onEdit: (broadcast: Broadcast) => void;
  onDeleteRequest: (broadcast: Broadcast) => void;
}

function formatScheduleText(bc: Broadcast, locale: string): string {
  if (bc.status === SUPERADMIN_BROADCAST_STATUS_CODES.SCHEDULED && bc.scheduledDate) {
    return formatDateTime(bc.scheduledDate, locale);
  }
  if (bc.status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT && bc.sentDate) {
    return formatDateTime(bc.sentDate, locale);
  }
  return displayValue(null);
}

/** Accessible mobile card-stack table pattern (<768px) for Broadcasts & Campaigns. */
export default function SuperadminCommunicationBroadcastsCampaignsMobileCards({
  broadcasts,
  onSend,
  onEdit,
  onDeleteRequest,
}: SuperadminCommunicationBroadcastsCampaignsMobileCardsProps) {
  const t = useTranslations('superadmin_communication_broadcasts');
  const locale = useLocale();
  const numberFormatter = new Intl.NumberFormat(locale);

  return (
    <div className="space-y-3 p-4 md:hidden" data-testid="superadmin_communication_broadcasts-mobile-card-list">
      {broadcasts.map((bc) => {
        const audienceLabel =
          bc.targetGymIds && bc.targetGymIds.length > 0
            ? t('ui.gym_count_repair', { count: bc.targetGymIds.length })
            : t('ui.all_gyms_repair');
        const delivered = bc.deliveredCount ?? 0;
        const deliveryRate =
          bc.status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT && bc.totalRecipients
            ? `${numberFormatter.format(delivered)}${t('ui.text_6666cd76')}${numberFormatter.format(bc.totalRecipients)} (${numberFormatter.format(Math.round((delivered / bc.totalRecipients) * 100))}%)`
            : displayValue(null);

        return (
          <article key={bc.id} className="space-y-3 rounded-xl border border-border bg-floating p-4 shadow-card">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <button
                  type="button"
                  onClick={() => onEdit(bc)}
                  aria-label={t('ui.open_broadcast_aria', { title: bc.title })}
                  className="inline-flex min-h-11 items-center text-start text-sm font-semibold text-primary-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                >
                  {displayValue(bc.title)}
                </button>
                <div className="mt-0.5 flex items-center gap-1.5">
                  <span className="max-w-28 truncate font-mono text-xs text-text-secondary">
                    {displayValue(bc.id)}
                  </span>
                  <CopyButton value={bc.id} label={t('ui.id_label')} />
                </div>
              </div>
              <SuperadminCommunicationBroadcastsBroadcastStatusBadge status={bc.status} />
            </div>

            <p className="line-clamp-2 text-xs text-text-secondary">{displayValue(bc.content)}</p>

            <dl className="grid grid-cols-1 gap-2 border-t border-border pt-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-text-secondary">{t('ui.audience_ef1e6887')}</dt>
                <dd className="font-medium text-text-primary">{audienceLabel}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-text-secondary">{t('ui.delivery_rate_11895316')}</dt>
                <dd className="font-medium text-text-primary">{deliveryRate}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-text-secondary">{t('ui.scheduled_sent_date_d715318e')}</dt>
                <dd className="font-medium text-text-primary">{formatScheduleText(bc, locale)}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2">
              {bc.status === SUPERADMIN_BROADCAST_STATUS_CODES.DRAFT ? (
                <button
                  type="button"
                  onClick={() => onSend(bc.id)}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-text-secondary hover:bg-surface-hover hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                  aria-label={t('ui.send_broadcast_aria', { title: bc.title })}
                >
                  <Send size={18} strokeWidth={2} aria-hidden="true" />
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => onEdit(bc)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-text-secondary hover:bg-surface-hover hover:text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                aria-label={t('ui.edit_broadcast_aria', { title: bc.title })}
              >
                <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteRequest(bc)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-text-secondary hover:bg-danger-bg hover:text-danger-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                aria-label={t('ui.delete_broadcast_aria', { title: bc.title })}
              >
                <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}
