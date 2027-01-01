// RESPONSIBILITY: Renders ManagerProfileAndSecurityMain's feature UI and orchestrates presentation through module-owned state/hooks; it does not own API transport or business rules.
'use client';
import type { KeyboardEvent } from 'react';

import { RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ManagerProfileAndSecuritySectionBoundary } from '@/app/frontend_manager/manager_dashboard/profile_and_security/components/ManagerProfileAndSecuritySectionBoundary';
import { ManagerProfilePersonalForm } from '@/app/frontend_manager/manager_dashboard/profile_and_security/components/ManagerProfilePersonalForm';
import { ManagerProfileSecurityForm } from '@/app/frontend_manager/manager_dashboard/profile_and_security/components/ManagerProfileSecurityForm';
import { MANAGER_PROFILE_AND_SECURITY_TABS } from '@/app/frontend_manager/manager_dashboard/profile_and_security/constants/manager_profile_and_security_tab.constants';
import { useManagerProfileAndSecurityForms } from '@/app/frontend_manager/manager_dashboard/profile_and_security/hooks/useManagerProfileAndSecurityForms';
import type { ManagerProfileAndSecurityTab } from '@/app/frontend_manager/manager_dashboard/profile_and_security/types/manager_profile_and_security.types';
import { getManagerProfileAndSecurityErrorMessage } from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/manager_profile_and_security.domain_error';
import { ManagerProfileAndSecurityDisplayValue } from '@/app/frontend_manager/manager_dashboard/profile_and_security/utils/ManagerProfileAndSecurityFormatters';

/** @description Renders the ManagerProfileAndSecurityMain component for its owning Manager frontend boundary. @dependencies Local dependencies are owned by this feature module (hooks, constants, formatters, child panels). @edge-case Preserves loading, error with retry, personal profile form, and security form states. */
export default function ManagerProfileAndSecurityMain() {
  const t = useTranslations('MANAGER_PROFILE_AND_SECURITY');
  const {
    activeTab,
    handleTabChange,
    user,
    displayInitial,
    profileQuery,
    profileForm,
    passwordForm,
    submitProfile,
    submitPassword,
  } = useManagerProfileAndSecurityForms();

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, tabId: ManagerProfileAndSecurityTab) => {
    const currentIndex = MANAGER_PROFILE_AND_SECURITY_TABS.findIndex((tab) => tab.id === tabId);
    const total = MANAGER_PROFILE_AND_SECURITY_TABS.length;
    const isRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
    const nextArrow = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevArrow = isRtl ? 'ArrowRight' : 'ArrowLeft';
    const nextIndex =
      event.key === nextArrow
        ? (currentIndex + 1) % total
        : event.key === prevArrow
          ? (currentIndex - 1 + total) % total
          : event.key === 'Home'
            ? 0
            : event.key === 'End'
              ? total - 1
              : currentIndex;

    if (nextIndex !== currentIndex) {
      event.preventDefault();
      const nextTab = MANAGER_PROFILE_AND_SECURITY_TABS[nextIndex];
      handleTabChange(nextTab.id);
      document.getElementById(`manager-profile-tab-${nextTab.id}`)?.focus();
    }
  };

  return (
    <div className="w-full max-w-5xl min-w-0 p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-page-title font-extrabold text-text-primary">{t('COPY_MY_PROFILE')}</h1>
        <p className="text-text-secondary mt-1 text-sm">{t('COPY_MANAGE_ACCOUNT_DETAILS_PASSWORD')}</p>
      </div>

      {profileQuery.isPending && (
        <div
          role="status"
          aria-busy="true"
          className="h-28 bg-card rounded-2xl motion-safe:animate-pulse border border-border"
          aria-label={t('COPY_LOADING_PROFILE')}
        />
      )}

      {!profileQuery.isPending && profileQuery.isError && (
        <div
          data-testid="manager_profile-manager-profile-main-status"
          role="alert"
          className="bg-danger-bg text-danger-text border border-danger rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        >
          <span>{getManagerProfileAndSecurityErrorMessage(profileQuery.error, t('TEXT_GENERIC_ERROR'))}</span>
          <button
            type="button"
            data-testid="manager_profile-manager-profile-main-retry"
            onClick={() => {
              void profileQuery.refetch();
            }}
            className="min-h-11 min-w-11 inline-flex items-center justify-center gap-2 px-4 py-2 bg-primary text-on-primary text-sm font-semibold rounded-lg hover:bg-primary-hover motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page shrink-0"
          >
            <RotateCcw size={18} strokeWidth={2} aria-hidden="true" />
            {t('COPY_TRY_AGAIN')}
          </button>
        </div>
      )}

      {!profileQuery.isPending && !profileQuery.isError && (
        <>
          <div className="relative overflow-hidden bg-card border border-border rounded-2xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5 shadow-card">
            <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-primary" />
            <div className="w-16 h-16 rounded-2xl bg-primary flex items-center justify-center text-2xl font-bold text-on-primary shrink-0 shadow-card">
              {displayInitial}
            </div>
            <div className="min-w-0">
              <p className="text-lg font-bold text-text-primary truncate">{ManagerProfileAndSecurityDisplayValue(user?.name)}</p>
              <p className="text-sm text-text-secondary truncate">{ManagerProfileAndSecurityDisplayValue(user?.email)}</p>
              <span
                className="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success-bg border border-success text-success-text text-xs font-semibold"
                data-testid="manager_profile-managerprofilemain-status-badge-1"
              >
                {t('COPY_ACTIVE')}
              </span>
            </div>
          </div>

          <div
            role="tablist"
            aria-label={t('COPY_MY_PROFILE')}
            className="flex gap-1 bg-input border border-border rounded-xl p-1 w-full sm:w-fit overflow-x-auto"
          >
            {MANAGER_PROFILE_AND_SECURITY_TABS.map(({ id, labelKey, icon: Icon }, mapIndex) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`manager-profile-tab-${id}`}
                data-testid={`manager_profile-profile-managerprofilemain-button-active-${mapIndex}`}
                aria-controls="manager-profile-tabpanel"
                aria-selected={activeTab === id}
                tabIndex={activeTab === id ? 0 : -1}
                onClick={() => handleTabChange(id)}
                onKeyDown={(event) => handleTabKeyDown(event, id)}
                className={`flex min-h-11 min-w-11 whitespace-nowrap items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium motion-safe:transition-[background-color,color,transform] motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page ${
                  activeTab === id ? 'bg-card text-primary-text shadow-card' : 'text-text-secondary hover:text-primary-text'
                }`}
              >
                <Icon size={18} strokeWidth={2} aria-hidden="true" />
                {t(labelKey)}
              </button>
            ))}
          </div>

          <ManagerProfileAndSecuritySectionBoundary
            sectionName={activeTab}
            fallbackMessage={t('TEXT_SECTION_ERROR')}
            retryLabel={t('COPY_TRY_AGAIN')}
          >
            {activeTab === 'personal' && (
              <ManagerProfilePersonalForm user={user} profileForm={profileForm} onSubmit={submitProfile} />
            )}

            {activeTab === 'security' && (
              <ManagerProfileSecurityForm passwordForm={passwordForm} onSubmit={submitPassword} />
            )}
          </ManagerProfileAndSecuritySectionBoundary>
        </>
      )}
    </div>
  );
}
