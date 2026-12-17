// RESPONSIBILITY: Renders Global Audit logs with responsive mobile cards (<768px), desktop table, and empty state.
'use client';
import { useLocale, useTranslations } from 'next-intl';

import { SuperadminAuditComplianceGlobalAuditOverviewEmptyState } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_states_and_feedback/SuperadminAuditComplianceGlobalAuditOverviewEmptyState';
import { SuperadminAuditComplianceGlobalAuditOverviewMobileCard } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_tables_and_lists/SuperadminAuditComplianceGlobalAuditOverviewMobileCard';
import { SuperadminAuditComplianceGlobalAuditOverviewRow } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_tables_and_lists/SuperadminAuditComplianceGlobalAuditOverviewRow';

import type { AuditLog } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview.types';

export default function SuperadminAuditComplianceGlobalAuditOverviewTable({
  logs,
}: {
  logs: AuditLog[];
}) {
  const t = useTranslations('superadmin_audit_compliance_global_audit');
  const locale = useLocale();

  if (logs.length === 0) {
    return <SuperadminAuditComplianceGlobalAuditOverviewEmptyState />;
  }

  return (
    <>
      <div className="space-y-3 p-4 md:hidden">
        {logs.map((log) => (
          <SuperadminAuditComplianceGlobalAuditOverviewMobileCard key={log.id} log={log} locale={locale} />
        ))}
      </div>

      <div className="hidden flex-1 overflow-x-auto md:block">
        <table className="w-full border-collapse text-start">
          <caption className="sr-only">{t('ui.audit_table_caption')}</caption>
          <thead className="sticky top-0 z-10 border-b border-border bg-surface-zebra">
            <tr className="border-b border-border">
              <th
                scope="col"
                className="sticky start-0 z-10 border-b border-e border-border bg-surface-zebra px-6 py-3.5 text-start text-xs font-bold uppercase tracking-wider whitespace-nowrap text-text-secondary"
              >
                {t('ui.timestamp_a3d5de3e')}
              </th>
              <th
                scope="col"
                className="border-b border-border px-6 py-3.5 text-start text-xs font-bold uppercase tracking-wider text-text-secondary"
              >
                {t('ui.severity_007cc954')}
              </th>
              <th
                scope="col"
                className="border-b border-border px-6 py-3.5 text-start text-xs font-bold uppercase tracking-wider text-text-secondary"
              >
                {t('ui.action_amp_resource_7092f2db')}
              </th>
              <th
                scope="col"
                className="border-b border-border px-6 py-3.5 text-start text-xs font-bold uppercase tracking-wider text-text-secondary"
              >
                {t('ui.actor_origin_ip_ba2d92b2')}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {logs.map((log) => (
              <SuperadminAuditComplianceGlobalAuditOverviewRow key={log.id} log={log} locale={locale} />
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
