// RESPONSIBILITY: Renders a mobile (<768px) card layout for a single Global Audit log entry.
'use client';
import { useTranslations } from 'next-intl';

import CopyButton from '@/components/ui/CopyButton';
import { displayValue } from '@/lib/display_value';

import { SuperadminAuditComplianceGlobalAuditOverviewSeverityBadge } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/components/global_audit_overview_states_and_feedback/SuperadminAuditComplianceGlobalAuditOverviewSeverityBadge';
import { formatSuperadminAuditComplianceGlobalAuditTimestamp } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/utils/SuperadminAuditComplianceGlobalAuditOverviewFormatters';

import type { AuditLog } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview.types';

interface SuperadminAuditComplianceGlobalAuditOverviewMobileCardProps {
  log: AuditLog;
  locale: string;
}

export function SuperadminAuditComplianceGlobalAuditOverviewMobileCard({
  log,
  locale,
}: SuperadminAuditComplianceGlobalAuditOverviewMobileCardProps) {
  const t = useTranslations('superadmin_audit_compliance_global_audit');

  return (
    <article className="space-y-3 rounded-xl border border-border bg-card p-4 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
        <span className="font-mono text-xs text-text-secondary">
          {formatSuperadminAuditComplianceGlobalAuditTimestamp(log.timestamp, locale)}
        </span>
        <SuperadminAuditComplianceGlobalAuditOverviewSeverityBadge severity={log.severity} />
      </div>

      <div>
        <h3 className="text-sm font-bold text-text-primary">{displayValue(log.action)}</h3>
        <div className="mt-1 flex items-center gap-1.5">
          <span className="break-all font-mono text-xs text-text-primary">{displayValue(log.resource)}</span>
          {log.resource && log.resource.trim() !== '—' ? (
            <CopyButton
              value={log.resource}
              label={t('ui.copy_resource_label', { resource: log.resource })}
            />
          ) : null}
        </div>
        <p className="mt-1.5 text-xs text-text-secondary">{displayValue(log.details)}</p>
      </div>

      <dl className="grid grid-cols-1 gap-2 border-t border-border pt-2.5 text-xs sm:grid-cols-2">
        <div>
          <dt className="text-text-secondary">{t('ui.actor_origin_ip_ba2d92b2')}</dt>
          <dd className="mt-0.5 flex flex-wrap items-center gap-1.5 font-medium text-text-primary">
            <span>{displayValue(log.actor)}</span>
            {log.actorType ? (
              <span className="rounded bg-input px-1.5 py-0.5 text-xs font-semibold text-text-secondary">
                {t(`ui.actor_type_${log.actorType.toLowerCase()}`)}
              </span>
            ) : null}
          </dd>
        </div>
        <div>
          <dt className="text-text-secondary">{t('ui.origin_ip_label')}</dt>
          <dd className="mt-0.5 flex items-center gap-1.5 font-mono text-text-secondary">
            <span>{displayValue(log.ipAddress)}</span>
            {log.ipAddress && log.ipAddress.trim() !== '—' ? (
              <CopyButton value={log.ipAddress} label={t('ui.copy_ip_label', { ip: log.ipAddress })} />
            ) : null}
          </dd>
        </div>
      </dl>
    </article>
  );
}
