// RESPONSIBILITY: Renders Tax & Compliance page header using semantic design tokens.
'use client';
import { Shield } from 'lucide-react';
import { useTranslations } from 'next-intl';

import type { SuperadminAuditComplianceSectionProps } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/types/superadmin_audit_compliance_dashboard.types';

export default function SuperadminAuditComplianceDashboardPageHeader({
  data,
}: SuperadminAuditComplianceSectionProps) {
  const t = useTranslations('superadmin_audit_compliance');
  void data;

  return (
    <section className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-card p-5 shadow-card sm:flex-row sm:items-center sm:p-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
          {t('ui.tax_compliance_541ea2ab')}
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          {t('ui.registration_coverage_tax_configuration_and__734eabe4')}
        </p>
      </div>
      <span
        className="shrink-0 self-start rounded-xl border border-border bg-purple-bg p-3 text-purple-text sm:self-auto"
        aria-hidden="true"
      >
        <Shield size={18} strokeWidth={2} />
      </span>
    </section>
  );
}
