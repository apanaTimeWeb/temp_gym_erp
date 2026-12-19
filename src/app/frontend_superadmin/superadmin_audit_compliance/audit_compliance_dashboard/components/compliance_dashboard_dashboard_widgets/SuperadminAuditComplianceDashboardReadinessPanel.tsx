// RESPONSIBILITY: Renders advisory auditability banner for tax configuration and compliance records.
'use client';
import { FileCheck2, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAuditComplianceSectionProps } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/types/superadmin_audit_compliance_dashboard.types';

export default function SuperadminAuditComplianceDashboardReadinessPanel({
  data,
}: SuperadminAuditComplianceSectionProps) {
  const t = useTranslations('superadmin_audit_compliance');
  void data;

  return (
    <div className="rounded-2xl border border-border bg-info-bg p-4 shadow-card sm:p-5">
      <div className="flex items-start gap-3 sm:items-center">
        <FileCheck2 size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-info sm:mt-0" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-medium text-text-primary">{t('ui.keep_compliance_records_auditable_c4f616be')}</p>
          <p className="mt-1 text-xs text-text-secondary">
            {t('ui.tax_configuration_and_registration_data_shou_3fbdbc7f')}
          </p>
        </div>
        <ShieldCheck size={18} strokeWidth={2} className="shrink-0 text-success-text" aria-hidden="true" />
      </div>
    </div>
  );
}
