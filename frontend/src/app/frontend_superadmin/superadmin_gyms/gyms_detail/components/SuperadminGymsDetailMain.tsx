// RESPONSIBILITY: Renders and orchestrates the gym detail view with semantic theme tokens only.
'use client';
import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { displayValue } from '@/lib/display_value';

import SuperadminGymsGymDetailBranchesSection from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/components/SuperadminGymsDetailBranchesSection';
import { SuperadminGymsDetailErrorBoundary } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/components/SuperadminGymsDetailErrorBoundary';
import SuperadminGymsGymDetailLifecycleSection from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/components/SuperadminGymsDetailLifecycleSection';
import SuperadminGymsGymDetailOverviewSection from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/components/SuperadminGymsDetailOverviewSection';
import SuperadminGymsGymDetailSkeleton from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/components/SuperadminGymsDetailSkeleton';
import SuperadminGymsGymDetailWhiteLabelSection from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/components/SuperadminGymsDetailWhiteLabelSection';
import { GYMS_STATUS_TRANSLATION_KEYS, SUPERADMIN_GYM_DETAIL_MAIN_TABS, getSuperadminGymStatusBadgeClasses } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/constants/superadmin_gyms_detail.constants';
import { useSuperadminGymsDetailMain } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/hooks/useSuperadminGymsDetailMain';

import type { SuperadminGymsGymDetailViewProps } from '@/app/frontend_superadmin/superadmin_gyms/gyms_detail/types/superadmin_gyms_detail_main.types';

/**
 * @description Main detail view: error state, header, tab bar and the active section.
 * @dependencies Uses the owning detail hook and module constants only.
 * @edge-case Keeps the pending skeleton, retry action and tab selection behavior.
 */
export default function SuperadminGymsDetailMain({ gymId }: SuperadminGymsGymDetailViewProps) {
  const t = useTranslations('superadmin_gyms');
  const vm = useSuperadminGymsDetailMain(gymId);
  if (vm.query.isPending) return <SuperadminGymsGymDetailSkeleton />;
  if (vm.query.isError || !vm.gym) {
    return (
      <section className="rounded-2xl border border-border bg-danger-bg p-8 text-center" role="alert" data-testid="superadmin_gyms-gym-detail-error-state">
        <p className="mb-4 font-medium text-danger-text">{t('ui.failed_to_load_gym_details_2969c6c4')}</p>
        <button
          type="button"
          onClick={() => void vm.query.refetch()}
          className="min-h-11 rounded-xl border border-border px-4 py-2 text-sm text-primary-text motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          data-testid="superadmin_gyms-superadmin-gyms-gym-detail-main-gym-detail-main-retry"
        >
          {t('ui.retry_6327b4e5')}
        </button>
      </section>
    );
  }

  const gym = vm.gym;
  return (
    <section className="space-y-5" aria-labelledby="superadmin-gym-detail-title" data-testid="superadmin_gyms-superadmin-gyms-gym-detail-main-page-ready">
      <button
        type="button"
        onClick={vm.goBackToGyms}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-border bg-card px-3.5 py-2 text-sm font-medium text-text-secondary hover:text-primary-text hover:bg-surface-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer"
        data-testid="superadmin_gyms-superadmin-gyms-gym-detail-main-main-back-to-gyms"
      >
        <ArrowLeft size={18} strokeWidth={2} aria-hidden="true" />
        <span>{t('ui.back_to_gyms_014ddcb9')}</span>
      </button>

      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0">
          <h1 id="superadmin-gym-detail-title" className="truncate text-page-title font-bold text-text-primary" title={gym.gymName}>{displayValue(gym.gymName)}</h1>
          <p className="mt-1 break-all text-sm text-text-secondary">{t('ui.gym_id_338c46b9')} {displayValue(gym.gymId)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => void vm.handleGhostLogin()}
            disabled={vm.isStartingGhostLogin}
            aria-busy={vm.isStartingGhostLogin}
            className="min-h-11 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            data-testid="superadmin_gyms-superadmin-gyms-gym-detail-main-gym-detail-main-button"
          >
            {vm.isStartingGhostLogin ? t('ui.opening_admin_2d3f7a1b') : t('ui.ghost_login_impersonate_7c1e9d2a')}
          </button>
          <span className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${getSuperadminGymStatusBadgeClasses(gym.status)}`}>
            {t(GYMS_STATUS_TRANSLATION_KEYS[gym.status])}
          </span>
        </div>
      </div>

      <nav className="flex w-full items-center gap-1.5 overflow-x-auto hide-scrollbar rounded-2xl border border-border bg-card p-1.5" aria-label={t('ui.gym_detail_sections_d2cf0fdc')}>
        {SUPERADMIN_GYM_DETAIL_MAIN_TABS.map((tab) => {
          const active = vm.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => vm.setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-11 whitespace-nowrap rounded-xl border px-4 py-2 text-xs sm:text-sm font-medium motion-safe:transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${
                active
                  ? 'border-primary bg-primary-subtle text-primary-text font-semibold'
                  : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-primary-text'
              }`}
              data-testid="superadmin_gyms-gym-detail-tab"
            >
              {t(tab.labelKey)}
            </button>
          );
        })}
      </nav>

      <SuperadminGymsDetailErrorBoundary variant="inline">
        {vm.activeTab === 'overview' ? <SuperadminGymsGymDetailOverviewSection gym={gym} locale={vm.locale} /> : null}
        {vm.activeTab === 'branches' ? <SuperadminGymsGymDetailBranchesSection /> : null}
        {vm.activeTab === 'lifecycle' ? <SuperadminGymsGymDetailLifecycleSection gym={gym} billingRoute={vm.billingRoute} /> : null}
        {vm.activeTab === 'whitelabel' ? <SuperadminGymsGymDetailWhiteLabelSection gym={gym} /> : null}
      </SuperadminGymsDetailErrorBoundary>
    </section>
  );
}
