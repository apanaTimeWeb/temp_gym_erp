// RESPONSIBILITY: Renders accessible empty state when no audit logs match active filters.
'use client';
import { ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

export function SuperadminAuditComplianceGlobalAuditOverviewEmptyState() {
  const t = useTranslations('superadmin_audit_compliance_global_audit');

  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center" role="status">
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-border bg-input text-text-secondary">
        <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-text-secondary">
        {t('ui.no_audit_logs_match_your_search_738cf1b6')}
      </p>
    </div>
  );
}
