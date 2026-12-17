// RESPONSIBILITY: Renders summary metric cards with centralized URL config route navigation.
'use client';
import { useLocale, useTranslations } from 'next-intl';

import MetricCard from '@/components/ui/MetricCard';

import { SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/config/superadmin_audit_compliance_dashboard.url_config';
import { formatComplianceNumber } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFormatters';

import type { SuperadminAuditComplianceSectionProps } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/types/superadmin_audit_compliance_dashboard.types';

export default function SuperadminAuditComplianceDashboardSummaryCards({
  data,
}: SuperadminAuditComplianceSectionProps) {
  const t = useTranslations('superadmin_audit_compliance');
  const locale = useLocale();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <MetricCard
        label={t('ui.registered_tenants_90a68246')}
        value={formatComplianceNumber(data.summary.registeredTenants, locale)}
        helper={t('ui.registered_tenants_90a68246')}
        tone="success"
        href={SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES.GYMS_DIRECTORY}
        data-testid="superadmin-compliance-registered-tenants"
      />
      <MetricCard
        label={t('ui.missing_tax_details_9a1779f3')}
        value={formatComplianceNumber(data.summary.missingTaxDetails, locale)}
        helper={t('ui.need_review_16dc4e12')}
        tone="warning"
        href={SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES.GYMS_DIRECTORY}
        data-testid="superadmin-compliance-missing-tax-details"
      />
      <MetricCard
        label={t('ui.documents_expiring_17fbd246')}
        value={formatComplianceNumber(data.summary.documentsExpiring, locale)}
        helper={t('ui.near_term_renewals_7804ac74')}
        tone="warning"
        data-testid="superadmin-compliance-documents-expiring"
      />
      <MetricCard
        label={t('ui.open_tasks_69190445')}
        value={formatComplianceNumber(data.summary.openComplianceTasks, locale)}
        helper={t('ui.compliance_work_dc69d074')}
        tone="danger"
        href={SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES.GLOBAL_AUDIT_OVERVIEW}
        data-testid="superadmin-compliance-open-tasks"
      />
    </div>
  );
}
