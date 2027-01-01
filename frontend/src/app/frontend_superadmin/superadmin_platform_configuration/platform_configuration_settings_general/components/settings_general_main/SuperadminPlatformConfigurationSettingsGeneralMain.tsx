// RESPONSIBILITY: Renders platform settings from useSuperadminPlatformConfigurationSettingsGeneralMain. Draft/state and save orchestration stay in the adjacent hook.
'use client';

import { useState } from 'react';

import { Eye, EyeOff, FileText, Loader2, Save, Settings } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { SearchableDropdown } from '@/components/ui/SearchableDropdown';

import { SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/components/SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary';
import { useSuperadminPlatformConfigurationSettingsGeneralMain } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/hooks/useSuperadminPlatformConfigurationSettingsGeneralMain';
import { isSensitivePlatformSettingKey } from '@/app/frontend_superadmin/superadmin_platform_configuration/platform_configuration_settings_general/schemas/superadmin_platform_configuration_settings_general_contract.schemas';

const CATEGORY_KEY_MAP: Record<string, string> = {
  system: 'ui.category_system',
  limits: 'ui.category_limits',
  integrations: 'ui.category_integrations',
  business: 'ui.category_business',
  billing: 'ui.category_billing',
  security: 'ui.category_security',
  data: 'ui.category_data',
  communication: 'ui.category_communication',
  notifications: 'ui.category_notifications',
};

function resolveSettingInputType(dataType: 'string' | 'number' | 'boolean', isSensitive: boolean, isRevealed: boolean): string {
  if (isSensitive) return isRevealed ? 'text' : 'password';
  if (dataType === 'number') return 'number';
  return 'text';
}

/** Renders grouped platform settings with write-only secret handling and changelog history. */
export default function SuperadminPlatformConfigurationSettingsGeneralMain() {
  const t = useTranslations('superadmin_platform_configuration_settings');
  const { query, isUpdating, variables, groupedSettings, editedValues, setEditedValues, handleSave } = useSuperadminPlatformConfigurationSettingsGeneralMain();
  const [revealedSecrets, setRevealedSecrets] = useState<Record<string, boolean>>({});

  if (query.isPending) {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={t('ui.loading_platform_settings_056ed69b')}
        className="min-w-0 max-w-full space-y-6 overflow-x-hidden"
        data-testid="superadmin_platform_configuration_settings-superadmin-settings-main-page"
      >
        <div>
          <div aria-hidden="true" className="h-8 w-48 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
          <div aria-hidden="true" className="mt-2 h-4 w-96 max-w-full rounded bg-skeleton-base motion-safe:animate-pulse" />
        </div>
        <div className="max-w-4xl space-y-6">
          {[1, 2].map((item) => (
            <div key={`settings-skeleton-${item}`} aria-hidden="true" className="h-48 rounded-xl border border-border bg-skeleton-base p-6 motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  if (query.isError) {
    return (
      <div className="flex min-h-80 flex-col items-center justify-center gap-3 rounded-xl border border-border bg-danger-bg p-6 text-center shadow-card" role="alert" data-testid="superadmin_platform_configuration_settings-main-error-state">
        <p className="font-medium text-danger-text">{t('ui.platform_settings_could_not_be_loaded_00f9abd2')}</p>
        <button
          type="button"
          onClick={() => void query.refetch()}
          className="min-h-11 rounded-md border border-border px-4 py-2 text-sm text-text-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95"
          data-testid="superadmin_platform_configuration_settings-superadmin-settings-main-superadmin-settings-main-retry"
        >
          {t('ui.retry_6327b4e5')}
        </button>
      </div>
    );
  }

  const toggleSecretVisibility = (id: string) => {
    setRevealedSecrets((previous) => ({ ...previous, [id]: !previous[id] }));
  };

  return (
    <div className="space-y-6" data-testid="superadmin_platform_configuration_settings-superadmin-settings-main-page-ready">
      <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <h1 className="text-page-title font-bold text-text-primary">{t('ui.platform_settings_bc7aef6e')}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t('ui.configure_global_saas_limits_master_credenti_246230e0')}</p>
      </section>

      <SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary onRetry={() => void query.refetch()}>
        <div className="max-w-5xl space-y-5">
          {Object.entries(groupedSettings).map(([category, items]) => (
            <section key={category} className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
              <div className="mb-4 flex items-center gap-2.5 border-b border-border pb-4">
                <span className="rounded-xl border border-border bg-primary-subtle p-2 text-primary-text" aria-hidden="true">
                  <Settings size={18} strokeWidth={2} />
                </span>
                <h2 className="text-base sm:text-lg font-bold uppercase text-text-primary">
                  {t(CATEGORY_KEY_MAP[category.toLowerCase()] ?? 'ui.category_general')}
                </h2>
              </div>
              <div className="space-y-4 text-sm">
                {items.map((setting) => {
                  const isSensitive = isSensitivePlatformSettingKey(setting.key);
                  const isRevealed = Boolean(revealedSecrets[setting.id]);
                  const hasChanges = editedValues[setting.id] !== undefined && editedValues[setting.id] !== setting.value;
                  const currentValue = editedValues[setting.id] ?? setting.value;
                  const isSavingThis = isUpdating && variables?.id === setting.id;
                  return (
                    <div key={setting.id} className="flex flex-col justify-between gap-4 border-b border-border py-2.5 last:border-0 md:flex-row md:items-center">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate font-semibold text-text-primary" title={setting.key}>{setting.key}</h3>
                        <p className="mt-1 text-xs text-text-secondary">{setting.description}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {setting.dataType === 'boolean' && !isSensitive ? (
                          <SearchableDropdown
                            aria-label={setting.key}
                            data-testid={`superadmin_platform_configuration_settings-superadmin-settings-main-${setting.id}-value`}
                            value={String(currentValue)}
                            onChange={(value) => setEditedValues((previous) => ({ ...previous, [setting.id]: String(value) }))}
                            className="w-36"
                            options={[
                              { label: t('ui.enabled'), value: 'true' },
                              { label: t('ui.disabled'), value: 'false' },
                            ]}
                          />
                        ) : (
                          <div className="relative flex w-full items-center sm:w-auto">
                            <input
                              aria-label={setting.key}
                              type={resolveSettingInputType(setting.dataType, isSensitive, isRevealed)}
                              autoComplete={isSensitive ? 'new-password' : undefined}
                              placeholder={isSensitive ? t('ui.secret_write_only_placeholder') : undefined}
                              value={isSensitive ? (editedValues[setting.id] ?? '') : currentValue}
                              onChange={(event) => setEditedValues((previous) => ({ ...previous, [setting.id]: event.target.value }))}
                              className={`min-h-11 w-full rounded-xl border border-border-input bg-input py-1.5 ps-3 text-text-primary focus:border-border-focus focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring sm:w-auto ${isSensitive ? 'pe-11' : 'pe-3'}`}
                              data-testid={`superadmin_platform_configuration_settings-setting-${setting.id}-value`}
                            />
                            {isSensitive ? (
                              <button
                                type="button"
                                onClick={() => toggleSecretVisibility(setting.id)}
                                aria-label={t(isRevealed ? 'ui.hide_secret_aria' : 'ui.show_secret_aria', { key: setting.key })}
                                aria-pressed={isRevealed}
                                className="absolute end-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
                                data-testid={`superadmin_platform_configuration_settings-toggle-secret-${setting.id}`}
                              >
                                {isRevealed ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
                              </button>
                            ) : null}
                          </div>
                        )}
                        {hasChanges ? (
                          <button
                            type="button"
                            onClick={() => void handleSave(setting.id)}
                            disabled={isSavingThis}
                            aria-label={t('ui.save_setting_aria', { key: setting.key })}
                            className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center rounded-xl border border-border-focus bg-primary-subtle p-2 text-primary-text hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-60 motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95"
                            data-testid="superadmin_platform_configuration_settings-superadmin-settings-main-superadmin-settings-main-button"
                          >
                            {isSavingThis ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Save size={18} strokeWidth={2} aria-hidden="true" />}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {Object.keys(groupedSettings).length === 0 ? (
            <div className="rounded-2xl border border-border bg-card p-10 text-center text-text-secondary shadow-card" data-testid="superadmin_platform_configuration_settings-empty-state">
              {t('ui.no_platform_settings')}
            </div>
          ) : null}

          <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
            <div className="mb-4 flex items-center gap-2.5 border-b border-border pb-4">
              <span className="rounded-xl border border-border bg-info-bg p-2 text-info-text" aria-hidden="true">
                <FileText size={18} strokeWidth={2} />
              </span>
              <h2 className="text-base sm:text-lg font-bold uppercase text-text-primary">{t('ui.changelog_c49182dc')}</h2>
            </div>
            <div className="space-y-6 text-sm">
              <div className="relative border-s-2 border-border pb-2 ps-6">
                <div className="absolute -start-2 top-1 h-3 w-3 rounded-full bg-primary text-on-primary" />
                <h3 className="mb-1 text-base font-semibold text-text-primary">{t('ui.v2_4_1_current_6b444d2d')}</h3>
                <p className="mb-2 text-xs text-text-secondary">{t('ui.released_on_sept_09_2026_bb49ecfc')}</p>
                <ul className="list-disc space-y-1 ps-4 text-text-secondary">
                  <li>{t('ui.added_support_for_trialgyms_count_in_dashboa_66b93a0a')}</li>
                  <li>{t('ui.fixed_overdue_invoices_kpi_aggregation_bug_ba59f236')}</li>
                  <li>{t('ui.added_quot_revenue_by_plan_tier_quot_donut_c_a5d1f407')}</li>
                </ul>
              </div>
              <div className="relative border-s-2 border-border pb-2 ps-6">
                <div className="absolute -start-2 top-1 h-3 w-3 rounded-full bg-surface-highlight" />
                <h3 className="mb-1 text-base font-semibold text-text-primary">{t('ui.v2_4_0_fd7b4c8a')}</h3>
                <p className="mb-2 text-xs text-text-secondary">{t('ui.released_on_aug_21_2026_113677d0')}</p>
                <ul className="list-disc space-y-1 ps-4 text-text-secondary">
                  <li>{t('ui.introduced_superadmin_module_a7ce793b')}</li>
                  <li>{t('ui.added_global_audit_logs_7b2a40b5')}</li>
                  <li>{t('ui.basic_gym_management_and_uptime_tracker_d3d15603')}</li>
                </ul>
              </div>
            </div>
          </section>
        </div>
      </SuperadminPlatformConfigurationSettingsGeneralSectionErrorBoundary>
    </div>
  );
}
