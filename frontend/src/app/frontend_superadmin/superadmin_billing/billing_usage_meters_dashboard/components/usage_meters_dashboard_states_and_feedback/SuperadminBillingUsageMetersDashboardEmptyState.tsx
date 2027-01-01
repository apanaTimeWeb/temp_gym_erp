// RESPONSIBILITY: Renders the dedicated localized empty state when no usage meter records match the active filter.
'use client';

import { BarChart3 } from 'lucide-react';
import { useTranslations } from 'next-intl';

/** Empty-state panel for the Usage Meters Dashboard when the backend returns zero records. */
export default function SuperadminBillingUsageMetersDashboardEmptyState() {
  const t = useTranslations('superadmin_billing_usage_meters');

  return (
    <div
      className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-border bg-card p-6 sm:p-8 text-center shadow-card"
      role="status"
    >
      <div
        className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-floating text-text-secondary"
        aria-hidden="true"
      >
        <BarChart3 size={18} strokeWidth={2} />
      </div>
      <p className="max-w-md text-sm text-text-secondary">{t('ui.no_usage_meters_found')}</p>
    </div>
  );
}
