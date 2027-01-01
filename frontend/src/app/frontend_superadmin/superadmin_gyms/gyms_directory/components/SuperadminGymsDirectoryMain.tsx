'use client';

// RESPONSIBILITY: Renders the Gyms & Tenants directory shell with semantic design tokens only.

import React from 'react';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';

import SuperadminGymsTable from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/components/SuperadminGymsDirectoryTable';
import { SUPERADMIN_GYMS_DIRECTORY_ROUTES as SUPERADMIN_GYMS_MANAGEMENT_ROUTES } from '@/app/frontend_superadmin/superadmin_gyms/gyms_directory/config/superadmin_gyms_directory.url_config';

/**
 * @description Root orchestrator for the Gyms & Tenants directory.
 * @dependencies Uses only module config routes, the local table, and semantic theme tokens.
 * @edge-case Preserves the existing list scroll container and onboarding link.
 */
export default function SuperadminGymsDirectoryMain() {
  const t = useTranslations('superadmin_gyms');

  return (
    <div
      className="min-h-96 lg:h-[calc(100dvh-11.5rem)] flex flex-col min-w-0 overflow-hidden space-y-4"
      data-testid="superadmin-gyms-main-page"
    >
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-4 sm:p-5 shadow-card flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shrink-0">
        <div className="min-w-0">
          <h1 className="text-lg sm:text-xl font-extrabold text-text-primary">
            {t('ui.gyms_and_tenants_title')}
          </h1>
          <p className="text-text-secondary text-xs sm:text-sm font-normal mt-0.5">
            {t('ui.gyms_and_tenants_subtitle')}
          </p>
        </div>
        <Link
          href={SUPERADMIN_GYMS_MANAGEMENT_ROUTES.VIEW('add')}
          className="inline-flex min-h-11 items-center gap-1.5 bg-primary hover:bg-primary-hover text-on-primary px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page shrink-0 cursor-pointer"
          data-testid="onboard-new-gym-button"
        >
          <Plus size={18} strokeWidth={2} aria-hidden="true" />
          <span>{t('ui.onboard_new_gym_01dd398f')}</span>
        </Link>
      </div>

      <div className="relative bg-card border border-border rounded-2xl flex-1 min-h-0 flex flex-col overflow-hidden shadow-card">
        <SuperadminGymsTable />
      </div>
    </div>
  );
}
