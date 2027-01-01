// RESPONSIBILITY: Renders/orchestrates not-found within its owning Superadmin feature module; no direct backend implementation.
'use client';

import { SearchX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import { SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_ROUTES } from '@/app/frontend_superadmin/superadmin_system_ops/system_ops_infrastructure/config/superadmin_system_ops_infrastructure.url_config';

/** @description Branded localized not-found route boundary for system_ops_infrastructure. */
export default function SystemOpsInfrastructureNotFound() {
  const t = useTranslations('superadmin_system_ops_infrastructure');
  return (
    <section className="flex min-h-80 flex-col items-center justify-center gap-4 rounded-xl border border-border bg-card p-8 text-center shadow-card">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-floating border border-border" aria-hidden="true">
        <SearchX size={18} strokeWidth={2} className="text-text-secondary" />
      </div>
      <h1 className="text-xl font-bold text-text-primary">{t('ui.not_found_title')}</h1>
      <p className="max-w-md text-sm text-text-secondary">{t('ui.not_found_description')}</p>
      <Link
        className="mt-2 inline-flex min-h-11 min-w-11 items-center justify-center rounded-md bg-primary px-5 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring motion-safe:transition-colors"
        href={SUPERADMIN_SYSTEM_OPS_INFRASTRUCTURE_ROUTES.MAIN}
      >
        {t('ui.back_to_module')}
      </Link>
    </section>
  );
}
