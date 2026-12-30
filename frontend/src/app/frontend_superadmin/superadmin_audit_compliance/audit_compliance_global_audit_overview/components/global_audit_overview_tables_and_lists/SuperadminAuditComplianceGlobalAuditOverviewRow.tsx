// RESPONSIBILITY: Renders one desktop Global Audit ledger table row with localized copy buttons and displayValue.
'use client';
import { useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

import { SuperadminAuditComplianceGlobalAuditOverviewSeverityBadge } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_states_and_feedback/SuperadminAuditComplianceGlobalAuditOverviewSeverityBadge';
import { formatSuperadminAuditComplianceGlobalAuditTimestamp } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/utils/SuperadminAuditComplianceGlobalAuditOverviewFormatters';

import type { AuditLog } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview.types';

interface SuperadminAuditComplianceGlobalAuditOverviewRowProps {
  log: AuditLog;
  locale: string;
}

export function SuperadminAuditComplianceGlobalAuditOverviewRow({
  log,
  locale,
}: SuperadminAuditComplianceGlobalAuditOverviewRowProps) {
  const t = useTranslations('superadmin_audit_compliance_global_audit');

  return (
    <tr
      tabIndex={0}
      className="group hover:bg-surface-hover focus-visible:bg-surface-hover focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-focus-ring motion-safe:transition-colors"
    >
      <th
        scope="row"
        className="sticky start-0 z-10 border-b border-e border-border bg-card px-6 py-4 text-start font-normal whitespace-nowrap group-hover:bg-surface-hover group-focus-within:bg-surface-hover motion-safe:transition-colors"
      >
        <span className="font-mono text-sm text-text-secondary">
          {formatSuperadminAuditComplianceGlobalAuditTimestamp(log.timestamp, locale)}
        </span>
      </th>
      <td className="border-b border-border px-6 py-4 whitespace-nowrap">
        <SuperadminAuditComplianceGlobalAuditOverviewSeverityBadge severity={log.severity} />
      </td>
      <td className="border-b border-border px-6 py-4">
        <p className="text-sm font-bold text-text-primary">{displayValue(log.action)}</p>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="font-mono text-xs text-text-primary">{displayValue(log.resource)}</span>
          {log.resource && log.resource.trim() !== '—' ? (
            <CopyButton
              value={log.resource}
              label={t('ui.copy_resource_label', { resource: log.resource })}
            />
          ) : null}
        </div>
        <p className="mt-1 text-sm text-text-secondary">{displayValue(log.details)}</p>
      </td>
      <td className="border-b border-border px-6 py-4 whitespace-nowrap">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-text-primary">{displayValue(log.actor)}</p>
          {log.actorType ? (
            <span className="rounded bg-input px-2 py-0.5 text-xs font-bold tracking-wider text-text-secondary">
              {t(`ui.actor_type_${log.actorType.toLowerCase()}`)}
            </span>
          ) : null}
        </div>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="font-mono text-xs text-text-secondary">{displayValue(log.ipAddress)}</span>
          {log.ipAddress && log.ipAddress.trim() !== '—' ? (
            <CopyButton value={log.ipAddress} label={t('ui.copy_ip_label', { ip: log.ipAddress })} />
          ) : null}
        </div>
      </td>
    </tr>
  );
}
