// RESPONSIBILITY: Renders Global Audit severity badge using semantic solid status tokens and Lucide icons.
'use client';
import { AlertTriangle, Info, ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SUPERADMIN_AUDIT_SEVERITY_BADGE_CLASSES } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/constants/superadmin_audit_compliance_global_audit_overview.constants';

import type { AuditSeverity } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview.types';
import type { SuperadminAuditComplianceGlobalAuditSeverityBadgeProps } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_global_audit_overview/types/superadmin_audit_compliance_global_audit_overview_severity_badge.types';

function renderSeverityIcon(severity: AuditSeverity) {
  if (severity === 'CRITICAL') return <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />;
  if (severity === 'WARNING') return <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />;
  return <Info size={18} strokeWidth={2} aria-hidden="true" />;
}

export function SuperadminAuditComplianceGlobalAuditOverviewSeverityBadge({
  severity,
}: SuperadminAuditComplianceGlobalAuditSeverityBadgeProps) {
  const t = useTranslations('superadmin_audit_compliance_global_audit');

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-bold tracking-wider ${SUPERADMIN_AUDIT_SEVERITY_BADGE_CLASSES[severity]}`}
      data-testid={`superadmin-global-audit-severity-${severity.toLowerCase()}`}
    >
      {renderSeverityIcon(severity)}
      {t(`ui.severity_${severity.toLowerCase()}`)}
    </span>
  );
}
