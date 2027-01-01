// RESPONSIBILITY: Renders branded 404 recovery view using centralized route config constants.
'use client';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/config/superadmin_audit_compliance_dashboard.url_config';

export default function SuperadminAuditComplianceNotFound() {
  const t = useTranslations('superadmin_audit_compliance');

  return (
    <div
      className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-6 text-center shadow-card sm:p-8"
      data-testid="superadmin_audit_compliance-not-found-state"
    >
      <div
        className="flex h-16 w-16 items-center justify-center rounded-full border border-border bg-floating text-text-secondary"
        aria-hidden="true"
      >
        <span className="text-lg font-bold text-text-secondary tabular-nums">404</span>
      </div>
      <div>
        <h1 className="text-lg font-semibold text-text-primary">{t('ui.page_not_found_title')}</h1>
        <p className="mt-1 max-w-md text-sm text-text-secondary">{t('ui.page_not_found_message')}</p>
      </div>
      <Link
        href={SUPERADMIN_AUDIT_COMPLIANCE_DASHBOARD_ROUTES.MAIN}
        data-testid="superadmin_audit_compliance-not-found-back"
        className="inline-flex min-h-11 min-w-11 items-center rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
      >
        {t('ui.back_to_module')}
      </Link>
    </div>
  );
}
