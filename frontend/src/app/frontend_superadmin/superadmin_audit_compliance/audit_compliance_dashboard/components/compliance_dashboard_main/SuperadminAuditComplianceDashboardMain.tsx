// RESPONSIBILITY: Orchestrates Tax & Compliance dashboard loading, layered error recovery, and child sections.
'use client';
import { RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import SuperadminAuditComplianceDocumentsPanel from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_dashboard_widgets/SuperadminAuditComplianceDashboardDocumentsPanel';
import SuperadminAuditCompliancePageHeader from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_dashboard_widgets/SuperadminAuditComplianceDashboardPageHeader';
import SuperadminAuditComplianceReadinessPanel from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_dashboard_widgets/SuperadminAuditComplianceDashboardReadinessPanel';
import SuperadminAuditComplianceRegionalCoveragePanel from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_dashboard_widgets/SuperadminAuditComplianceDashboardRegionalCoveragePanel';
import SuperadminAuditComplianceSummaryCards from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_dashboard_widgets/SuperadminAuditComplianceDashboardSummaryCards';
import SuperadminAuditComplianceDashboardSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_states_and_feedback/SuperadminAuditComplianceDashboardSectionErrorBoundary';
import { useSuperadminAuditComplianceDashboardPage } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/hooks/useSuperadminAuditComplianceDashboardPage';
import { resolveSuperadminAuditComplianceDashboardFeedback } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFeedback';

export default function SuperadminAuditComplianceDashboardMain() {
  const t = useTranslations('superadmin_audit_compliance');
  const { data, isPending, isError, error, refetch } = useSuperadminAuditComplianceDashboardPage();

  if (isPending) {
    return (
      <div
        className="space-y-4"
        role="status"
        aria-busy="true"
        aria-label={t('ui.loading_compliance_dashboard')}
        data-testid="superadmin_audit_compliance-superadmin-compliance-main-page"
      >
        <div aria-hidden="true" className="h-32 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
        <div aria-hidden="true" className="h-96 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse" />
      </div>
    );
  }

  if (isError || !data) {
    const errorMessage = resolveSuperadminAuditComplianceDashboardFeedback(
      error,
      t('ui.compliance_data_could_not_be_loaded_3c341c06'),
    );

    return (
      <div
        className="rounded-2xl border border-border bg-danger-bg p-6 shadow-card"
        role="alert"
        data-testid="superadmin_audit_compliance-main-error-state"
      >
        <p className="font-semibold text-danger-text">{errorMessage}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-text-primary hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
          data-testid="superadmin_audit_compliance-superadmin-compliance-main-superadmin-compliance-main-retry"
        >
          <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.retry_6327b4e5')}
        </button>
      </div>
    );
  }

  return (
    <div
      className="space-y-6"
      data-testid="superadmin_audit_compliance-superadmin-compliance-main-page-ready"
    >
      <SuperadminAuditCompliancePageHeader data={data} />
      <SuperadminAuditComplianceDashboardSectionErrorBoundary onReset={() => void refetch()}>
        <div className="space-y-6">
          <SuperadminAuditComplianceSummaryCards data={data} />
          <SuperadminAuditComplianceRegionalCoveragePanel data={data} />
          <SuperadminAuditComplianceDocumentsPanel data={data} />
          <SuperadminAuditComplianceReadinessPanel data={data} />
        </div>
      </SuperadminAuditComplianceDashboardSectionErrorBoundary>
    </div>
  );
}
