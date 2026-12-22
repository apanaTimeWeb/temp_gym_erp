// RESPONSIBILITY: Renders regional tax registration completeness cards with safe status resolution.
'use client';
import { Landmark } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import Panel from '@/components/ui/Panel';
import ProgressBar from '@/components/ui/ProgressBar';
import { displayValue } from '@/lib/display_value';

import SuperadminAuditComplianceRegionalCoverageEmptyState from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/components/compliance_dashboard_states_and_feedback/SuperadminAuditComplianceDashboardRegionalCoverageEmptyState';
import {
  getSuperadminAuditComplianceStatusBadgeClasses,
  SUPERADMIN_AUDIT_COMPLIANCE_REGION_STATUS_CODES,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/constants/superadmin_audit_compliance_dashboard_status_badge_config.constants';
import {
  formatComplianceNumber,
  formatCompliancePercentage,
} from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/utils/SuperadminAuditComplianceDashboardFormatters';

import type { SuperadminAuditComplianceSectionProps } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/types/superadmin_audit_compliance_dashboard.types';

export default function SuperadminAuditComplianceDashboardRegionalCoveragePanel({
  data,
}: SuperadminAuditComplianceSectionProps) {
  const t = useTranslations('superadmin_audit_compliance');
  const locale = useLocale();

  const resolveStatusLabel = (status: string): string => {
    if (status === SUPERADMIN_AUDIT_COMPLIANCE_REGION_STATUS_CODES.READY) return t('ui.status_ready');
    if (status === SUPERADMIN_AUDIT_COMPLIANCE_REGION_STATUS_CODES.ATTENTION) return t('ui.status_attention');
    return displayValue(status);
  };

  return (
    <Panel
      title={t('ui.regional_coverage_5acf0835')}
      description={t('ui.compare_tax_registration_completeness_by_reg_511a72cd')}
    >
      <div className="space-y-4">
        {data.regions.length === 0 ? (
          <SuperadminAuditComplianceRegionalCoverageEmptyState />
        ) : (
          data.regions.map((region) => {
            const total = region.registered + region.missing;
            const percent = total > 0 ? Math.round((region.registered / total) * 100) : 0;
            const regionSlug = region.region.toLowerCase().replace(/[^a-z0-9]+/g, '-');

            return (
              <div key={region.region} className="rounded-xl border border-border bg-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Landmark size={18} strokeWidth={2} className="shrink-0 text-text-primary" aria-hidden="true" />
                    <span className="font-medium text-text-primary">{displayValue(region.region)}</span>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${getSuperadminAuditComplianceStatusBadgeClasses(region.status)}`}
                  >
                    {resolveStatusLabel(region.status)}
                  </span>
                </div>
                <div className="mt-3">
                  <ProgressBar
                    value={percent}
                    label={t('ui.progress_registered_missing', {
                      registered: formatComplianceNumber(region.registered, locale),
                      missing: formatComplianceNumber(region.missing, locale),
                    })}
                    data-testid={`superadmin-compliance-regional-coverage-${regionSlug}`}
                  />
                </div>
                <p className="mt-2 text-xs text-text-secondary tabular-nums">
                  {t('ui.configured_tax_rate_01aa5937')} {formatCompliancePercentage(region.taxRate, locale)}
                  {t('ui.text_0bcef9c4')}
                </p>
              </div>
            );
          })
        )}
      </div>
    </Panel>
  );
}
