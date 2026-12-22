// RESPONSIBILITY: Renders/orchestrates SuperadminPlatformConfigurationFeaturesHeader within its owning Superadmin feature module; no direct backend implementation.
'use client';
import { useTranslations } from 'next-intl';

import type { SuperadminPlatformConfigurationFeaturesHeaderProps } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_header.types';
import type { FeaturesTab } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_features_management/types/superadmin_platform_configuration_features_management_ui.types';

export default function SuperadminPlatformConfigurationFeaturesManagementHeader({ activeTab, onTabChange }: SuperadminPlatformConfigurationFeaturesHeaderProps) {
  const t = useTranslations('superadmin_platform_configuration_features');
  const tabs: Array<{ id: FeaturesTab; label: string; testId: string }> = [
    { id: 'FLAGS', label: t('ui.feature_flags_5ba305a'), testId: 'superadmin_platform_configuration_features-header-tab-flags' },
    { id: 'NOTES', label: t('ui.release_notes_6cba0c4'), testId: 'superadmin_platform_configuration_features-header-tab-notes' },
    { id: 'TIERS', label: t('ui.saas_tiers_c300e32'), testId: 'superadmin_platform_configuration_features-header-tab-tiers' },
  ];

  return (
    <header className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
      <div className="min-w-0">
        <h1 className="text-page-title font-bold text-text-primary">{t('ui.product_management_75a497f')}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t('ui.control_feature_rollout_and_publish_release_note_13d44bd')}</p>
      </div>
      <nav className="flex w-full max-w-xl gap-1.5 overflow-x-auto hide-scrollbar rounded-2xl border border-border bg-input p-1.5 lg:w-auto shrink-0" aria-label={t('ui.product_management_75a497f')}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-11 shrink-0 rounded-xl border px-4 py-2 text-xs sm:text-sm font-medium motion-safe:transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer ${
                isActive
                  ? 'border-border-focus bg-primary-subtle text-primary-text font-semibold shadow-card'
                  : 'border-transparent text-text-secondary hover:bg-surface-hover hover:text-text-primary'
              }`}
              data-testid={tab.testId}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
