// RESPONSIBILITY: Renders/orchestrates SuperadminCommunicationMessagingCenterMessagesTab within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Bell, Mail, MessageSquare, Search, X } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import Pagination from '@/components/ui/Pagination';
import Tooltip from '@/components/ui/Tooltip';

import SuperadminCommunicationMessagingDateRangePicker from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_forms_and_filters/SuperadminCommunicationMessagingCenterDateRangePicker';
import { SuperadminCommunicationMessagingCenterEmptyState } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/components/messaging_center_tabs/SuperadminCommunicationMessagingCenterEmptyState';
import { SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES, SUPERADMIN_COMMUNICATION_MESSAGING_ALL_FILTER, CHANNEL_STYLES, MESSAGE_STATUS_STYLES } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/constants/superadmin_communication_messaging_center.constants';
import { formatDateTime, superadminMessagingDisplayValue } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/utils/SuperadminCommunicationMessagingCenterFormatters';

import type { SuperadminCommunicationMessagingMessagesTabProps } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/types/superadmin_communication_messaging_center_messages_tab.types';
import type { MessageChannel, MessageStatus } from '@/app/frontend_superadmin/superadmin_communication/communication_messaging_center/types/superadmin_communication_messaging_center.types';

const FILTER_CHANNEL_LABEL_KEYS: Record<string, string> = {
  [SUPERADMIN_COMMUNICATION_MESSAGING_ALL_FILTER]: 'ui.all',
  [SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.EMAIL]: 'ui.email',
  [SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.SMS]: 'ui.sms',
  [SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.WHATSAPP]: 'ui.whatsapp',
  [SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.IN_APP]: 'ui.in_app',
};

const ROW_CHANNEL_LABEL_KEYS: Record<MessageChannel, string> = {
  EMAIL: 'ui.channel_email',
  SMS: 'ui.channel_sms',
  WHATSAPP: 'ui.channel_whatsapp',
  IN_APP: 'ui.channel_in_app',
};

const MESSAGE_STATUS_LABEL_KEYS: Record<MessageStatus, string> = {
  SENT: 'ui.status_sent',
  DRAFT: 'ui.status_draft',
  FAILED: 'ui.status_failed',
  SCHEDULED: 'ui.status_scheduled',
  QUEUED: 'ui.status_queued',
};

/**
 * @description Renders the searchable, filterable, URL-backed Superadmin tenant message table.
 * @dependencies Consumes feature-local state/data through its declared props and hooks; it does not own unrelated business state.
 * @edge-case Must preserve the owning feature's loading, empty, error, disabled, keyboard, and repeated-action behavior where applicable.
 */

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-start border-collapse max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-lg max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

export function SuperadminCommunicationMessagingCenterMessagesTab({ search, setSearch, channelFilter, setChannelFilter, setRange, messages, currentPage, totalPages, totalItems, onPageChange, isFetching }: SuperadminCommunicationMessagingMessagesTabProps) {
  const t = useTranslations('superadmin_communication_messaging');
  const locale = useLocale();

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <label className="relative block w-full max-w-xs">
          <span className="sr-only">{t('ui.search_tenant_messages_41b6f66')}</span>
          <Search size={18} className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-secondary" strokeWidth={2} aria-hidden="true"/>
          <input
            id="superadmin_communication_messaging-messages-search"
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('ui.search_tenant_subject_or_message_502b55e')}
            className="min-h-11 w-full rounded-lg border border-border-input bg-input py-2 ps-10 pe-12 text-sm text-text-primary focus:border-border-focus focus:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-all motion-safe:duration-base ease-in-out"
            data-testid="superadmin_communication_messaging-superadmin-messaging-messages-tab-messaging-messages-tab-control"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute end-0.5 top-1/2 -translate-y-1/2 min-h-11 min-w-11 inline-flex items-center justify-center rounded-md p-1.5 text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
              aria-label={t('ui.clear_search')}
            >
              <X size={18} strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </label>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap gap-2 xl:flex-nowrap">
            {([SUPERADMIN_COMMUNICATION_MESSAGING_ALL_FILTER, SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.EMAIL, SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.SMS, SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.WHATSAPP, SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.IN_APP] as const).map((channel, index) => (
              <button
                key={channel}
                type="button"
                onClick={() => setChannelFilter(channel)}
                aria-pressed={channelFilter === channel}
                className={`min-h-11 rounded-lg border px-3 py-2 text-xs font-medium motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${channelFilter === channel ? 'border-border-focus bg-primary-subtle text-primary-text' : 'border-border bg-card text-text-secondary hover:text-text-primary'} motion-safe:active:scale-95`}
                data-testid={`superadmin_communication_messaging-messaging-messaging-messages-tab-action1-${index}`}
              >
                {t(FILTER_CHANNEL_LABEL_KEYS[channel] ?? 'ui.in_app')}
              </button>
            ))}
          </div>
          <SuperadminCommunicationMessagingDateRangePicker onRangeChange={setRange} />
        </div>
      </div>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-card flex flex-col">
        <div className="overflow-x-auto flex-1">
          <table className={`w-full text-sm ${MOBILE_CARD_TABLE_CLASSES}`}>
            <caption className="sr-only">{t('ui.superadmin_tenant_messages_eb44d48')}</caption>
            <thead>
              <tr className="border-b border-border bg-floating" data-testid="superadmin_communication_messaging-superadmin-messaging-messages-tab-messages-tab-action-1">
                <th scope="col" className="sticky start-0 z-20 bg-floating border-e border-border px-4 py-3 text-start text-table-header font-bold uppercase tracking-wider text-text-secondary">{t('ui.tenant_67c84ad')}</th>
                <th scope="col" className="px-4 py-3 text-start text-table-header font-bold uppercase tracking-wider text-text-secondary">{t('ui.channel_eaf60de')}</th>
                <th scope="col" className="px-4 py-3 text-start text-table-header font-bold uppercase tracking-wider text-text-secondary">{t('ui.subject_0a48a61')}</th>
                <th scope="col" className="px-4 py-3 text-start text-table-header font-bold uppercase tracking-wider text-text-secondary">{t('ui.status_523019d')}</th>
                <th scope="col" className="px-4 py-3 text-start text-table-header font-bold uppercase tracking-wider text-text-secondary">{t('ui.sent_at_a04f131')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {messages.length === 0 ? (
                <SuperadminCommunicationMessagingCenterEmptyState />
              ) : (
                messages.map((message) => (
                  <tr key={message.id} className="motion-safe:transition-colors hover:bg-surface-hover group" data-testid={`superadmin_communication_messaging-messaging-messages-tab-item-message-id-2-${String(message.id)}`}>
                    <td className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover border-e border-border px-4 py-3 font-medium text-text-primary transition-colors" data-mobile-label={t('ui.mobile_tenant')}>{superadminMessagingDisplayValue(message.tenantName)}</td>
                    <td className="px-4 py-3" data-mobile-label={t('ui.mobile_channel')}>
                      <span className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${CHANNEL_STYLES[message.channel]}`}>
                        {message.channel === SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.EMAIL && <Mail size={18} strokeWidth={2} aria-hidden="true"/>}
                        {(message.channel === SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.SMS || message.channel === SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.WHATSAPP) && <MessageSquare size={18} strokeWidth={2} aria-hidden="true"/>}
                        {message.channel === SUPERADMIN_COMMUNICATION_MESSAGING_CHANNEL_CODES.IN_APP && <Bell size={18} strokeWidth={2} aria-hidden="true"/>}
                        {t(ROW_CHANNEL_LABEL_KEYS[message.channel])}
                      </span>
                    </td>
                    <td className="max-w-xs px-4 py-3 text-text-secondary" data-mobile-label={t('ui.mobile_subject')}><Tooltip content={superadminMessagingDisplayValue(message.subject)}><span className="block max-w-full truncate max-md:whitespace-normal max-md:break-words">{superadminMessagingDisplayValue(message.subject)}</span></Tooltip></td>
                    <td className="px-4 py-3" data-mobile-label={t('ui.mobile_status')}><span data-testid={`superadmin_communication_messaging-message-status-${message.id}`} className={`inline-flex w-fit rounded-full px-2 py-0.5 text-xs font-semibold ${MESSAGE_STATUS_STYLES[message.status]}`}>{t(MESSAGE_STATUS_LABEL_KEYS[message.status])}</span></td>
                    <td className="px-4 py-3 text-xs text-text-secondary tabular-nums" data-mobile-label={t('ui.mobile_sent_at')}>{message.sentAt ? formatDateTime(message.sentAt, locale) : superadminMessagingDisplayValue(null)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {isFetching && <div className="border-t border-border px-5 py-2 text-xs text-text-secondary">{t('ui.refreshing_message_results_b3e8951')}</div>}
        <div className="p-4 border-t border-border flex flex-wrap items-center justify-between gap-3 bg-card">
          <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={onPageChange} totalItems={totalItems} itemsPerPage={10} data-testid="superadmin_communication_messaging-superadmin-messaging-messages-tab-messaging-messages-tab-pagination"/>
        </div>
      </div>
    </div>
  );
}
export default SuperadminCommunicationMessagingCenterMessagesTab;
