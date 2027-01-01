// RESPONSIBILITY: Renders ManagerBusinessSettingsMain's feature UI and orchestrates presentation through module-owned hooks and panels.
'use client';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useState, type KeyboardEvent } from 'react';

import { Loader2, Save, ShieldCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';

import ManagerBusinessSettingsGeneralTabs from '@/app/frontend_manager/manager_dashboard/business_settings/components/ManagerBusinessSettingsGeneralTabs';
import ManagerBusinessSettingsRulesAndTemplates from '@/app/frontend_manager/manager_dashboard/business_settings/components/ManagerBusinessSettingsRulesAndTemplates';
import ManagerBusinessSettingsSectionBoundary from '@/app/frontend_manager/manager_dashboard/business_settings/components/ManagerBusinessSettingsSectionBoundary';
import ManagerBusinessSettingsSubscriptionPanel from '@/app/frontend_manager/manager_dashboard/business_settings/components/ManagerBusinessSettingsSubscriptionPanel';
import { MANAGER_BUSINESS_SETTINGS_TABS } from '@/app/frontend_manager/manager_dashboard/business_settings/constants/manager_business_settings.constants';
import { useManagerBusinessSettingsForm } from '@/app/frontend_manager/manager_dashboard/business_settings/hooks/useManagerBusinessSettingsForm';
import type { SettingsTab } from '@/app/frontend_manager/manager_dashboard/business_settings/types/manager_business_settings.types';
import { getManagerBusinessSettingsErrorMessage } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/manager_business_settings.domain_error';
import { resolveManagerBusinessSettingsView } from '@/app/frontend_manager/manager_dashboard/business_settings/utils/ManagerBusinessSettingsResolveView';

/** @description Orchestrates Manager Business Settings tabs, loading/error states, and authoritative RHF+Zod persistence. @dependencies Module form hook, tab resolution helper, section boundary, and split tab panels. @edge-case Preserves error state, URL tab sync, keyboard arrow tabs, invalid-tab reveal, unsaved changes guard, and accessible 44x44px interactions. */
export default function ManagerBusinessSettingsMain() {
  const t = useTranslations('MANAGER_BUSINESS_SETTINGS');

  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const requestedView = searchParams.get('view') ?? searchParams.get('tab');
  const [localTab, setLocalTab] = useState<SettingsTab | null>(null);
  const activeTab: SettingsTab = localTab ?? resolveManagerBusinessSettingsView(requestedView);

  const handleTabSelect = useCallback((view: SettingsTab) => {
    setLocalTab(view);
    const params = new URLSearchParams(searchParams.toString());
    params.set('view', view);
    params.delete('tab');
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }, [pathname, router, searchParams, setLocalTab]);

  const handleTabKeyDown = useCallback((event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    const count = MANAGER_BUSINESS_SETTINGS_TABS.length;
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % count;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + count) % count;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = count - 1;
    if (nextIndex === null) return;
    const nextTab = MANAGER_BUSINESS_SETTINGS_TABS[nextIndex];
    if (!nextTab) return;
    event.preventDefault();
    handleTabSelect(nextTab.id);
    document.getElementById(`manager-settings-tab-${nextTab.id}`)?.focus();
  }, [handleTabSelect]);

  const { settings, isPending, isError, error, retry, saving, form, submit } = useManagerBusinessSettingsForm(handleTabSelect);

  const { control, register, formState: { errors, isSubmitting } } = form;

  if (isPending && !settings) {
    return (
      <div className="space-y-5 p-6 motion-safe:animate-pulse" role="status" aria-live="polite">
        <span className="sr-only">{t('COPY_LOADING_SETTINGS')}</span>
        <div className="h-8 w-48 rounded bg-skeleton-base" />
        <div className="h-12 w-96 max-w-full rounded bg-skeleton-base" />
        <div className="h-96 rounded-xl bg-skeleton-base" />
      </div>
    );
  }

  if (isError && !settings) {
    return (
      <div data-testid="manager_settings-manager-settings-main-status" role="alert" className="m-6 flex flex-col gap-3 rounded-xl border border-danger bg-danger-bg p-5 text-sm">
        <p className="font-semibold text-danger-text">{getManagerBusinessSettingsErrorMessage(error, t('TEXT_GENERIC_ERROR'))}</p>
        <button
          className="min-h-11 min-w-11 w-fit px-4 rounded-lg bg-primary text-on-primary hover:bg-primary-hover motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          data-testid="manager_settings-manager-settings-main-button-action"
          type="button"
          onClick={() => { void retry(); }}
        >
          {t('COPY_RETRY')}
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-6xl min-w-0 p-4 sm:p-6 space-y-6 text-text-primary">
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
        <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_APP_SETTINGS')}</h1>
        <p className="mt-1 text-sm text-text-secondary">{t('COPY_MANAGE_PREFERENCES_APP_BEHAVIOUR')}</p>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-info bg-info-bg p-4 text-sm text-text-primary shadow-card">
        <ShieldCheck size={18} strokeWidth={2} className="text-info-text shrink-0" aria-hidden="true" />
        <div>
          <span className="font-semibold text-info-text">{t('TEXT_BRANCH_CONFIG_NOTICE_TITLE')}</span>
          <p className="text-xs text-text-secondary mt-0.5">{t('TEXT_BRANCH_CONFIG_NOTICE_DESC')}</p>
        </div>
      </div>

      <div data-testid="manager_settings-managersettingsmain-tablist" className="flex max-w-full overflow-x-auto rounded-xl bg-input p-1" role="tablist" aria-label={t('COPY_MANAGER_BUSINESS_SETTINGS_SECTIONS')}>
        {MANAGER_BUSINESS_SETTINGS_TABS.map((tab, mapIndex) => (
          <button
            className={`min-h-11 min-w-11 shrink-0 whitespace-nowrap rounded-lg px-4 text-sm font-medium motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
              activeTab === tab.id ? 'bg-card text-primary-text shadow-card' : 'text-text-secondary hover:bg-surface-hover hover:text-primary-text'
            }`}
            data-testid={`manager_settings-settings-managersettingsmain-button-app-settings-${mapIndex}`}
            key={tab.id}
            id={`manager-settings-tab-${tab.id}`}
            type="button"
            role="tab"
            tabIndex={activeTab === tab.id ? 0 : -1}
            aria-selected={activeTab === tab.id}
            aria-controls={`manager-settings-panel-${tab.id}`}
            onClick={() => handleTabSelect(tab.id)}
            onKeyDown={(event) => handleTabKeyDown(event, mapIndex)}
          >
            {t(tab.labelKey)}
          </button>
        ))}
      </div>

      <form data-testid="manager_settings-managersettingsmain-form-1" noValidate onSubmit={submit} className="space-y-6">
        {errors.root?.message && (
          <div
            role="alert"
            data-testid="manager_settings-form-root-error"
            className="rounded-xl border border-danger bg-danger-bg px-4 py-3 text-sm font-medium text-danger-text"
          >
            {errors.root.message}
          </div>
        )}
        <ManagerBusinessSettingsSectionBoundary
          sectionName={activeTab}
          fallbackMessage={t('TEXT_GENERIC_ERROR')}
          retryLabel={t('COPY_RETRY')}
        >
          <ManagerBusinessSettingsGeneralTabs activeTab={activeTab} settings={settings} control={control} register={register} errors={errors} />
          <ManagerBusinessSettingsRulesAndTemplates activeTab={activeTab} settings={settings} control={control} register={register} errors={errors} />
          {activeTab === 'subscription' && <ManagerBusinessSettingsSubscriptionPanel />}
        </ManagerBusinessSettingsSectionBoundary>

        {activeTab !== 'subscription' && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-border">
            <p className="text-xs text-text-secondary">{t('TEXT_BRANCH_CONFIG_NOTICE_DESC')}</p>
            <div className="flex items-center gap-2">
              <button
                data-testid="manager_settings-manager-settings-main-button-submit"
                type="submit"
                disabled={isSubmitting || saving}
                aria-busy={isSubmitting || saving}
                className="flex min-h-11 min-w-32 shrink-0 whitespace-nowrap items-center justify-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-on-primary shadow-card hover:bg-primary-hover motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
              >
                {isSubmitting || saving ? <Loader2 size={18} strokeWidth={2} className="motion-safe:animate-spin" aria-hidden="true" /> : <Save size={18} strokeWidth={2} aria-hidden="true" />}
                {isSubmitting || saving ? t('TEXT_SAVING') : t('TEXT_SAVE_SETTINGS')}
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}
