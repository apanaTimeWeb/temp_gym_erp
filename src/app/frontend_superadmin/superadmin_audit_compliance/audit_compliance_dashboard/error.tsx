// RESPONSIBILITY: Route-level error boundary with non-PII telemetry logging and accessible Retry recovery.
'use client';
import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { logger } from '@/lib/logger';

import type { SuperadminAuditComplianceRouteErrorProps } from '@/app/frontend_superadmin/superadmin_audit_compliance/audit_compliance_dashboard/types/superadmin_audit_compliance_dashboard_route_error.types';

export default function Error({ error, reset }: SuperadminAuditComplianceRouteErrorProps) {
  const t = useTranslations('superadmin_audit_compliance');

  // EFFECT INTENT: Emit non-PII boundary error metadata once per failure.
  useEffect(() => {
    logger.error('Audit & Compliance Dashboard error boundary triggered', {
      digest: error.digest,
      name: error.name,
    });
  }, [error]);

  return (
    <div
      role="alert"
      className="flex min-h-80 items-center justify-center p-4"
      data-testid="superadmin_audit_compliance-error-compliance-error-error"
    >
      <div className="max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-card sm:p-8">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger-bg text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
        </div>
        <h1 className="text-lg font-semibold text-text-primary">
          {t('ui.this_superadmin_page_needs_another_try_f215438a')}
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          {t('ui.the_platform_could_not_load_this_section_saf_ae631285')}
        </p>
        <button
          type="button"
          onClick={reset}
          className="mt-5 inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="superadmin_audit_compliance-error-compliance-error-try-again"
        >
          <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.try_again_d876a9fe')}
        </button>
      </div>
    </div>
  );
}
