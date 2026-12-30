// RESPONSIBILITY: Renders/orchestrates SuperadminSystemOpsBackupsTable within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { Download, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

import SuperadminSystemOpsBackupsEmptyState from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/components/SuperadminSystemOpsBackupsEmptyState';
import { SUPERADMIN_BACKUPS_STATUS_CODES, SUPERADMIN_BACKUPS_STATUS_COLORS } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/constants/superadmin_system_ops_backups.constants';
import { formatDateTime, formatDecimal } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/utils/SuperadminSystemOpsBackupsFormatters';

import type { BackupRecord } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/types/superadmin_system_ops_backups.types';
import type { SuperadminBackupsTableProps } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_backups/types/superadmin_system_ops_backups_table.types';

const TABLE_COLUMN_COUNT = 7;

const MOBILE_CARD_TABLE_CLASSES = [
  'w-full text-start border-collapse max-md:block max-md:min-w-0',
  'max-md:[&_thead]:sr-only max-md:[&_tbody]:block',
  'max-md:[&_tbody_tr]:mb-3 max-md:[&_tbody_tr]:grid max-md:[&_tbody_tr]:grid-cols-1 max-md:[&_tbody_tr]:w-full',
  'max-md:[&_tbody_tr]:rounded-lg max-md:[&_tbody_tr]:border max-md:[&_tbody_tr]:border-border max-md:[&_tbody_tr]:bg-card',
  'max-md:[&_tbody_td]:grid max-md:[&_tbody_td]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] max-md:[&_tbody_td]:items-center max-md:[&_tbody_td]:gap-3',
  'max-md:[&_tbody_td]:w-full max-md:[&_tbody_td]:border-0 max-md:[&_tbody_td]:p-3',
  'max-md:[&_tbody_td::before]:content-[attr(data-mobile-label)] max-md:[&_tbody_td::before]:text-start max-md:[&_tbody_td::before]:text-text-secondary',
  'max-md:[&_tbody_td::before]:text-xs max-md:[&_tbody_td::before]:font-semibold max-md:[&_tbody_td::before]:uppercase',
].join(' ');

/** @description Responsive data table for database backup snapshots using semantic theme tokens. */
export default function SuperadminSystemOpsBackupsTable({
  paginatedBackups,
  filteredLength,
  handleDownload,
  handleRestoreClick,
}: SuperadminBackupsTableProps) {
  const t = useTranslations('superadmin_system_ops_backups');

  return (
    <div className="flex flex-col flex-1">
      <div className="overflow-x-auto flex-1">
        <table className={`w-full text-start border-collapse min-w-full ${MOBILE_CARD_TABLE_CLASSES}`}>
          <thead className="sticky top-0 z-10 bg-header border-b border-border shadow-card">
            <tr className="border-b border-border text-sm" data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-table-backups-table-action-1">
              <th className="sticky start-0 z-10 bg-header border-b border-e border-border px-4 py-3.5 font-bold text-text-secondary text-xs uppercase tracking-wider text-start w-36">
                {t('ui.backup_id_f321e1e')}
              </th>
              <th className="border-b border-border px-4 py-3.5 font-bold text-text-secondary text-xs uppercase tracking-wider text-start">{t('ui.gym_7af44a9')}</th>
              <th className="border-b border-border px-4 py-3.5 font-bold text-text-secondary text-xs uppercase tracking-wider text-start">{t('ui.database_name_9627a1b')}</th>
              <th className="border-b border-border px-4 py-3.5 font-bold text-text-secondary text-xs uppercase tracking-wider text-end w-28">{t('ui.size_mb_1e94325')}</th>
              <th className="border-b border-border px-4 py-3.5 font-bold text-text-secondary text-xs uppercase tracking-wider text-start w-28">{t('ui.status_b2c5243')}</th>
              <th className="border-b border-border px-4 py-3.5 font-bold text-text-secondary text-xs uppercase tracking-wider text-start w-36">{t('ui.timestamp_4442a67')}</th>
              <th className="border-b border-border px-4 py-3.5 font-bold text-text-secondary text-xs uppercase tracking-wider text-end w-28">{t('ui.actions_1e45db1')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {paginatedBackups.map((backup: BackupRecord, index) => (
              <tr
                key={backup.id}
                tabIndex={0}
                className="hover:bg-surface-hover motion-safe:transition-colors group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-inset"
                data-testid={`superadmin_system_ops_backups-system-ops-backups-table-item-backup-id-2-${String(backup.id)}`}
              >
                <td
                  className="sticky start-0 z-10 bg-card group-hover:bg-surface-hover group-focus-within:bg-surface-hover border-b border-e border-border px-4 py-3.5 text-xs font-mono text-text-secondary motion-safe:transition-colors"
                  data-mobile-label={t('ui.mobile_backup_id')}
                >
                  <div className="flex items-center gap-1.5" onClick={(event) => event.stopPropagation()}>
                    <span className="max-w-36 truncate" title={backup.id}>{backup.id}</span>
                    <CopyButton value={backup.id} label={t('ui.a11y_copy_backup_id', { id: backup.id })} />
                  </div>
                </td>
                <td className="border-b border-border p-4 text-sm font-medium text-text-primary" data-mobile-label={t('ui.mobile_gym')}>
                  {displayValue(backup.tenantName)}
                </td>
                <td className="border-b border-border p-4 text-sm font-mono text-text-primary" data-mobile-label={t('ui.mobile_database_name')}>
                  {displayValue(backup.databaseName)}
                </td>
                <td className="border-b border-border p-4 text-sm text-text-secondary font-mono text-end tabular-nums" data-mobile-label={t('ui.mobile_size_mb')}>
                  {formatDecimal(Math.round(backup.sizeMB * 10) / 10, 1)}
                </td>
                <td className="border-b border-border p-4" data-mobile-label={t('ui.mobile_status')}>
                  <span
                    data-testid={`superadmin_system_ops_backups-status-${backup.id}`}
                    className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-md text-xs font-bold ${SUPERADMIN_BACKUPS_STATUS_COLORS[backup.status as keyof typeof SUPERADMIN_BACKUPS_STATUS_COLORS]}`}
                  >
                    {t(`ui.status_${backup.status.toLowerCase()}`)}
                  </span>
                </td>
                <td className="border-b border-border p-4 text-sm text-text-secondary" data-mobile-label={t('ui.mobile_timestamp')}>
                  {formatDateTime(backup.timestamp)}
                </td>
                <td className="border-b border-border p-4 text-end" data-mobile-label={t('ui.mobile_actions')}>
                  <div className="flex items-center justify-end gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100 motion-safe:transition-opacity">
                    <button
                      type="button"
                      aria-label={t('ui.a11y_download_backup', { id: backup.id })}
                      onClick={() => void handleDownload(backup.id)}
                      className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-text-secondary hover:text-primary-text hover:bg-surface-hover rounded-lg motion-safe:transition-colors disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                      title={t('ui.download_pg_dump_bc330ff')}
                      disabled={backup.status !== SUPERADMIN_BACKUPS_STATUS_CODES.SUCCESS}
                      data-testid={`superadmin_system_ops_backups-backups-table-download-${index}`}
                    >
                      <Download size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={t('ui.a11y_restore_backup', { id: backup.id })}
                      onClick={() => handleRestoreClick(backup)}
                      className="min-w-11 min-h-11 inline-flex items-center justify-center p-2 text-text-secondary hover:text-danger-text hover:bg-danger-bg rounded-lg motion-safe:transition-colors disabled:opacity-30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:active:scale-95 cursor-pointer"
                      title={t('ui.restore_snapshot_9d96d4a')}
                      disabled={backup.status !== SUPERADMIN_BACKUPS_STATUS_CODES.SUCCESS}
                      data-testid={`superadmin_system_ops_backups-backups-table-restore-${index}`}
                    >
                      <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredLength === 0 ? (
              <tr data-testid="superadmin_system_ops_backups-superadmin-system-ops-backups-table-backups-table-action-3">
                <td colSpan={TABLE_COLUMN_COUNT} className="p-8 text-center text-text-disabled" data-mobile-label={t('ui.mobile_backup_id')}>
                  <SuperadminSystemOpsBackupsEmptyState />
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
