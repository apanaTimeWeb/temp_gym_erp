// RESPONSIBILITY: Renders/orchestrates SuperadminCommunicationBroadcastsTable within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Edit2, Send, Trash2 } from 'lucide-react';
import { useLocale as useFormatterLocale, useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { useConfirm } from '@/components/ui/Feedback/ConfirmProvider';
import Pagination from '@/components/ui/Pagination';
import { displayValue } from '@/lib/display_value';

import SuperadminCommunicationBroadcastsBroadcastStatusBadge from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_broadcast_status_badge/SuperadminCommunicationBroadcastsCampaignsBroadcastStatusBadge';
import SuperadminCommunicationBroadcastsEmptyState from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_empty_state/SuperadminCommunicationBroadcastsCampaignsEmptyState';
import SuperadminCommunicationBroadcastsCampaignsMobileCards from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/components/broadcasts_campaigns_table/SuperadminCommunicationBroadcastsCampaignsMobileCards';
import { SUPERADMIN_BROADCAST_STATUS_CODES } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/constants/superadmin_communication_broadcasts_campaigns_broadcast.constants';
import { formatDateTime } from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/utils/SuperadminCommunicationBroadcastsCampaignsPresentationFormatters';

import type {
  Broadcast,
  SuperadminCommunicationBroadcastsTableProps,
} from '@/app/frontend_superadmin/superadmin_communication/communication_broadcasts_campaigns/types/superadmin_communication_broadcasts_campaigns.types';

const TABLE_COLUMN_COUNT = 6;

function renderScheduleCell(bc: Broadcast, locale: string): string {
  if (bc.status === SUPERADMIN_BROADCAST_STATUS_CODES.SCHEDULED && bc.scheduledDate) {
    return formatDateTime(bc.scheduledDate, locale);
  }
  if (bc.status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT && bc.sentDate) {
    return formatDateTime(bc.sentDate, locale);
  }
  return displayValue(null);
}

/**
 * @description Renders the Broadcasts data table on md+ viewports and the Mobile Card Stack on <768px viewports.
 * @dependencies BroadcastStatusBadge, EmptyState, MobileCards, useConfirm, Pagination.
 * @edge-cases Guarantees strict header/cell column parity, persistent mobile touch actions, and double-confirm delete.
 */
export default function SuperadminCommunicationBroadcastsCampaignsTable({
  broadcasts,
  onSend,
  onEdit,
  onDelete,
  onCreateClick,
  currentPage,
  totalPages,
  onPageChange,
}: SuperadminCommunicationBroadcastsTableProps) {
  const formatterLocale = useFormatterLocale();
  const t = useTranslations('superadmin_communication_broadcasts');
  const { confirm } = useConfirm();
  const numberFormatter = new Intl.NumberFormat(formatterLocale);

  const handleDeleteConfirm = async (bc: Broadcast) => {
    const ok = await confirm({
      title: t('ui.confirm_delete_broadcast_title_repair'),
      message: t('ui.confirm_delete_broadcast_message_repair', { title: bc.title }),
      type: 'danger',
      confirmText: t('ui.delete_action_repair'),
    });
    if (ok) {
      onDelete(bc.id);
    }
  };

  return (
    <div className="flex min-h-96 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card">
      {broadcasts.length === 0 ? (
        <div className="md:hidden">
          <SuperadminCommunicationBroadcastsEmptyState onCreateClick={onCreateClick} />
        </div>
      ) : (
        <SuperadminCommunicationBroadcastsCampaignsMobileCards
          broadcasts={broadcasts}
          onSend={onSend}
          onEdit={onEdit}
          onDeleteRequest={(bc) => {
            void handleDeleteConfirm(bc);
          }}
        />
      )}

      <div className="hidden flex-1 overflow-x-auto md:block">
        <table className="w-full border-collapse text-start">
          <thead className="sticky top-0 z-10 border-b border-border bg-surface-highlight">
            <tr className="border-b border-border">
              <th className="sticky start-0 z-10 border-b border-e border-border bg-surface-highlight px-6 py-3.5 text-start text-table-header font-semibold uppercase tracking-wider text-text-secondary">
                {t('ui.title_b78a3223')}
              </th>
              <th className="border-b border-border px-6 py-3.5 text-start text-table-header font-semibold uppercase tracking-wider text-text-secondary">
                {t('ui.audience_ef1e6887')}
              </th>
              <th className="w-28 border-b border-border px-6 py-3.5 text-start text-table-header font-semibold uppercase tracking-wider text-text-secondary">
                {t('ui.status_ec53a8c4')}
              </th>
              <th className="border-b border-border px-6 py-3.5 text-start text-table-header font-semibold uppercase tracking-wider text-text-secondary">
                {t('ui.delivery_rate_11895316')}
              </th>
              <th className="w-36 border-b border-border px-6 py-3.5 text-start text-table-header font-semibold uppercase tracking-wider text-text-secondary">
                {t('ui.scheduled_sent_date_d715318e')}
              </th>
              <th className="w-28 border-b border-border px-6 py-3.5 text-end text-table-header font-semibold uppercase tracking-wider text-text-secondary">
                {t('ui.actions_06df3300')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {broadcasts.length === 0 ? (
              <tr>
                <td colSpan={TABLE_COLUMN_COUNT}>
                  <SuperadminCommunicationBroadcastsEmptyState onCreateClick={onCreateClick} />
                </td>
              </tr>
            ) : (
              broadcasts.map((bc) => {
                const delivered = bc.deliveredCount ?? 0;
                return (
                  <tr
                    key={bc.id}
                    className="group hover:bg-surface-hover motion-safe:transition-colors"
                    data-testid={`superadmin-broadcast-row-${bc.id}`}
                  >
                    <td className="sticky start-0 z-10 border-b border-e border-border bg-card px-6 py-4 motion-safe:transition-colors group-hover:bg-surface-hover group-focus-within:bg-surface-hover">
                      <div className="flex flex-col">
                        <button
                          type="button"
                          className="min-h-11 min-w-11 text-start text-sm font-medium text-primary-text underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                          onClick={() => onEdit(bc)}
                          aria-label={t('ui.open_broadcast_aria', { title: bc.title })}
                        >
                          {displayValue(bc.title)}
                        </button>
                        <div className="mt-0.5 flex items-center gap-1.5">
                          <span className="max-w-28 truncate font-mono text-xs text-text-secondary">
                            {displayValue(bc.id)}
                          </span>
                          <CopyButton value={bc.id} label={t('ui.id_label')} />
                        </div>
                        <span className="max-w-xs truncate text-xs text-text-secondary">{displayValue(bc.content)}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap border-b border-border px-6 py-4">
                      <span className="inline-flex items-center rounded-full border border-border bg-primary-subtle px-2.5 py-1 text-badge font-semibold text-primary-text">
                        {bc.targetGymIds && bc.targetGymIds.length > 0
                          ? t('ui.gym_count_repair', { count: bc.targetGymIds.length })
                          : t('ui.all_gyms_repair')}
                      </span>
                    </td>
                    <td className="whitespace-nowrap border-b border-border px-6 py-4">
                      <SuperadminCommunicationBroadcastsBroadcastStatusBadge status={bc.status} />
                    </td>
                    <td className="whitespace-nowrap border-b border-border px-6 py-4 text-sm">
                      {bc.status === SUPERADMIN_BROADCAST_STATUS_CODES.SENT && bc.totalRecipients ? (
                        <div>
                          <span className="font-semibold text-success-text">
                            {numberFormatter.format(delivered)}
                            {t('ui.text_6666cd76')}
                            {numberFormatter.format(bc.totalRecipients)}
                          </span>
                          <span className="ms-1 text-xs text-text-secondary">
                            {t('ui.text_84c40473')}
                            {numberFormatter.format(Math.round((delivered / bc.totalRecipients) * 100))}
                            {t('ui.text_16379325')}
                          </span>
                        </div>
                      ) : (
                        <span className="text-text-disabled">{displayValue(null)}</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap border-b border-border px-6 py-4 text-sm text-text-secondary">
                      {renderScheduleCell(bc, formatterLocale)}
                    </td>
                    <td className="whitespace-nowrap border-b border-border px-6 py-4 text-end">
                      <div className="flex items-center justify-end gap-2 opacity-100 motion-safe:transition-opacity lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100">
                        {bc.status === SUPERADMIN_BROADCAST_STATUS_CODES.DRAFT ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSend(bc.id);
                            }}
                            className="min-h-11 min-w-11 rounded-lg p-1.5 text-text-secondary hover:bg-surface-hover hover:text-primary-text motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                            title={t('ui.send_now_db3c809c')}
                            aria-label={t('ui.send_broadcast_aria', { title: bc.title })}
                            data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-table-broadcasts-table-send-now"
                          >
                            <Send size={18} strokeWidth={2} aria-hidden="true" />
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEdit(bc);
                          }}
                          className="min-h-11 min-w-11 rounded-lg p-1.5 text-text-secondary hover:bg-surface-hover hover:text-primary-text motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                          title={t('ui.edit_broadcast_4a9ebd8b')}
                          aria-label={t('ui.edit_broadcast_aria', { title: bc.title })}
                          data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-table-broadcasts-table-edit-broadcast"
                        >
                          <Edit2 size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteConfirm(bc);
                          }}
                          className="min-h-11 min-w-11 rounded-lg p-1.5 text-text-secondary hover:bg-danger-bg hover:text-danger-text motion-safe:transition-all motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
                          title={t('ui.delete_broadcast_089acec5')}
                          aria-label={t('ui.delete_broadcast_aria', { title: bc.title })}
                          data-testid="superadmin_communication_broadcasts-superadmin-broadcasts-table-broadcasts-table-delete-broadcast"
                        >
                          <Trash2 size={18} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {totalPages !== undefined && onPageChange && totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card p-4">
          <Pagination currentPage={currentPage ?? 1} totalPages={totalPages} onPageChange={onPageChange} />
        </div>
      ) : null}
    </div>
  );
}
