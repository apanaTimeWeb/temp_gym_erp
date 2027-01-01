"use client";
// RESPONSIBILITY: Renders the immutable, server-paginated Audit Logs table and opens the detail drawer from row interaction.
// DATA FLOW: feature data/state and user input → AdminSecurityAuditLogsExplorerTable → accessible UI/events routed to owning hooks (admin_audit_logs/audit_logs_explorer/components/table/AdminSecurityAuditLogsExplorerTable.tsx)

/**
 * @description AdminSecurityAuditLogsExplorerTable: Renders the immutable, server-paginated Audit Logs table and opens the detail drawer from row interaction.
 * @dependencies Consumes AdminAuditLogsFormatters, AdminNavigationLayoutPagination, AdminNavigationLayoutTableSkeleton, AdminAuditLogsEmptyState, AdminAuditLogsDetailDrawer.
 * @edge-case Preserves the owning feature's documented loading, empty, error, permission, and recovery states without taking API ownership.
 */
import { useTranslations } from 'next-intl';
import { formatDateTime } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/utils/AdminSecurityAuditLogsExplorerFormatters';
import { useLocale } from 'next-intl';
import { AlertCircle, CreditCard, Edit3, LogIn, PlusCircle, Settings, Trash2, Users } from 'lucide-react';
import AdminNavigationLayoutPagination from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/AdminSecurityAuditLogsExplorerPagination';
import AdminNavigationLayoutTableSkeleton from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/AdminSecurityAuditLogsExplorerTableSkeleton';
import AdminAuditLogsEmptyState from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/empty_state/AdminSecurityAuditLogsExplorerEmptyState';
import AdminAuditLogsDetailDrawer from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/components/detail_drawer/AdminSecurityAuditLogsExplorerDetailDrawer';
import { useAdminAuditLogsLogic } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/hooks/useAdminSecurityAuditLogsExplorerLogic';
import { AUDIT_ITEMS_PER_PAGE, AUDIT_SEVERITY_STYLES } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/constants/AdminSecurityAuditLogsExplorerConstants';
import { redactAdminAuditText } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/utils/AdminSecurityAuditLogsExplorerRedactMetadata';
import type { AuditLog } from '@/app/frontend_admin/admin_security/security_audit_logs_explorer/types/AdminSecurityAuditLogsExplorerTypes';
import { CopyButton } from '@/components/ui/CopyButton';

const TABLE_COLUMN_COUNT = 6;

function getActionIcon(action: string) {
  if (action.includes('DELETE') || action.includes('REFUND')) return <Trash2 size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />;
  if (action.includes('UPDATE') || action.includes('SETTINGS') || action.includes('CHANGED')) return <Settings size={18} strokeWidth={2} className="text-warning-text" aria-hidden="true" />;
  if (action.includes('ADD') || action.includes('CREATE') || action.includes('IMPORT')) return <PlusCircle size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />;
  if (action.includes('FAIL')) return <AlertCircle size={18} strokeWidth={2} className="text-danger-text" aria-hidden="true" />;
  if (action.includes('LOGIN') || action.includes('AUTH')) return <LogIn size={18} strokeWidth={2} className="text-info-text" aria-hidden="true" />;
  if (action.includes('MEMBER') || action.includes('STAFF')) return <Users size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />;
  if (action.includes('PAYMENT') || action.includes('PAYROLL') || action.includes('EXPENSE')) return <CreditCard size={18} strokeWidth={2} className="text-success-text" aria-hidden="true" />;
  return <Edit3 size={18} strokeWidth={2} className="text-text-primary" aria-hidden="true" />;
}

/** Keeps row navigation and inline content together while leaving mutations out of this immutable feature.
 */
/**
 * @description Renders the / AuditLogs table and its documented loading, empty, error, and interaction states.
 * @dependencies Uses feature-owned hooks, props, and semantic global design tokens; API transport remains outside the view declaration.
 * @edge-case Preserves documented loading, empty, error, disabled, nullable, and retry behavior without inventing fallback business data.
 */
export default function AdminSecurityAuditLogsExplorerTable() {
  const t = useTranslations();
  const locale = useLocale();

  const { logs, status, currentPage, setCurrentPage, totalPages, totalItems, openDetail, selectedLogId, closeDetail, detail, retryList } = useAdminAuditLogsLogic();
  if (status === 'pending') return <AdminNavigationLayoutTableSkeleton rows={8} cols={TABLE_COLUMN_COUNT} />;
  if (status === 'error') {
    return (
      <div role="alert" className="rounded-xl border border-border bg-danger-bg p-6 text-sm text-danger-text">
        <p>{t('audit_logs.admin_audit_logs_table.text_8631a11f58')}</p>
        <button
          type="button"
          onClick={() => void retryList()}
          className="mt-3 min-h-11 min-w-11 rounded-lg border border-border bg-card hover:bg-surface-hover px-4 text-text-primary motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="audit-logs-explorer-audit-logs-explorer-table-retry-list"
        >
          {t('audit_logs.AdminAuditRepair.retry')}
        </button>
      </div>
    );
  }
  return (
    <>
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-card">
        <div className="md:max-h-160 md:overflow-auto">
          <table data-admin-responsive-table className="w-full md:min-w-200 text-start text-sm">
            <thead className="sticky top-0 z-10 bg-floating border-b border-border">
              <tr>
                {['audit_logs.admin_audit_logs_table.auto_timestamp', 'audit_logs.admin_audit_logs_table.auto_action', 'audit_logs.admin_audit_logs_table.auto_actor', 'audit_logs.admin_audit_logs_table.auto_entity', 'audit_logs.admin_audit_logs_table.auto_details', 'audit_logs.admin_audit_logs_table.auto_severity'].map((heading, idx) => (
                  <th key={heading} scope="col" className={`px-3 py-3 text-xs font-semibold uppercase tracking-wider text-secondary whitespace-nowrap ${idx === 0 ? 'max-md:static md:sticky md:start-0 z-10 bg-floating md:border-e md:border-border' : ''}`}>{t(heading)}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {logs.length === 0 ? <tr><td colSpan={TABLE_COLUMN_COUNT}><AdminAuditLogsEmptyState /></td></tr> : logs.map((log: AuditLog) => (
                <tr
                  key={log.id}
                  className="hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base group"
                  data-testid={`admin_audit_logs-admin_audit_logs-table-row-${log.id}`}
                >
                  <td data-label={t('audit_logs.admin_audit_logs_table.auto_timestamp')} className="px-3 py-3 text-xs text-secondary md:whitespace-nowrap max-md:static md:sticky md:start-0 bg-card md:border-e md:border-border">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openDetail(log.id)}
                        className="min-h-11 inline-flex items-center underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page font-medium text-primary-text hover:opacity-80 motion-safe:transition-opacity motion-safe:duration-fast tabular-nums"
                        aria-label={`${t('audit_logs.admin_audit_logs_table.auto_timestamp')}: ${formatDateTime(log.timestamp, locale)}`}
                        data-testid="audit-logs-explorer-audit-logs-explorer-table-open-detail"
                      >
                        {formatDateTime(log.timestamp, locale)}
                      </button>
                      <CopyButton text={log.id} label={t('security_audit_logs_explorer.copyLogId')} />
                    </div>
                  </td>
                  <td data-label={t('audit_logs.admin_audit_logs_table.auto_action')} className="px-3 py-3 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg border border-border bg-input shrink-0">{getActionIcon(log.action)}</span>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary break-words">{redactAdminAuditText(log.action.replace(/_/g, ' '))}</p>
                        <p className="text-xs text-secondary break-words">{redactAdminAuditText(log.entityType)}</p>
                      </div>
                    </div>
                  </td>
                  <td data-label={t('audit_logs.admin_audit_logs_table.auto_actor')} className="px-3 py-3 text-xs text-text-primary font-mono break-all min-w-0 md:max-w-44">{redactAdminAuditText(log.actor)}</td>
                  <td data-label={t('audit_logs.admin_audit_logs_table.auto_entity')} className="px-3 py-3 text-xs text-secondary break-all min-w-0 md:max-w-44">{redactAdminAuditText(`${log.entityType}${log.entityId ? ` · ${log.entityId}` : ''}`)}</td>
                  <td data-label={t('audit_logs.admin_audit_logs_table.auto_details')} className="px-3 py-3 text-xs text-secondary break-words min-w-0 md:max-w-52 md:truncate" title={redactAdminAuditText(log.details)}>{redactAdminAuditText(log.details)}</td>
                  <td data-label={t('audit_logs.admin_audit_logs_table.auto_severity')} className="px-3 py-3">
                    <span className={`inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold uppercase whitespace-nowrap ${AUDIT_SEVERITY_STYLES[log.severity]}`} data-testid="audit-logs-explorer-audit-logs-explorer-table-status-badge">{log.severity}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <AdminNavigationLayoutPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} totalItems={totalItems} itemsPerPage={AUDIT_ITEMS_PER_PAGE} />
      </div>
      {selectedLogId && <AdminAuditLogsDetailDrawer log={detail} isOpen={Boolean(selectedLogId)} onClose={closeDetail} />}
    </>
  );
}
