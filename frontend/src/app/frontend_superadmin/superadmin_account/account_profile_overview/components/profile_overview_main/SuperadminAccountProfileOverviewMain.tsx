// RESPONSIBILITY: Root client orchestrator for account_profile_overview; composes header, avatar card, personal form, and data export card.
'use client';

import { useEffect } from 'react';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';

import SuperadminAccountProfileOverviewSectionErrorBoundary from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/SuperadminAccountProfileOverviewSectionErrorBoundary';
import SuperadminAccountProfileOverviewAvatarCard from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_avatar_card/SuperadminAccountProfileOverviewAvatarCard';
import SuperadminAccountProfileOverviewDataExportCard from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_data_export_card/SuperadminAccountProfileOverviewDataExportCard';
import SuperadminAccountProfileOverviewPersonalForm from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/components/profile_overview_personal_form/SuperadminAccountProfileOverviewPersonalForm';
import { SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_ROUTES } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/config/superadmin_account_profile_overview.url_config';
import { useSuperadminAccountProfileOverviewPage } from '@/app/frontend_superadmin/superadmin_account/account_profile_overview/hooks/useSuperadminAccountProfileOverviewPage';

/**
 * @description Orchestrates the Superadmin profile overview layout, loading/error states, and section boundaries.
 * @dependencies Uses useSuperadminAccountProfileOverviewPage, centralized routes config, and section error boundaries.
 * @edge-case Preserves the legacy `?tab=security` query redirect to the independent account_security route.
 */
export default function SuperadminAccountProfileOverviewMain() {
  const t = useTranslations('superadmin_account_profile_overview');
  const router = useRouter();
  const searchParams = useSearchParams();

  // EFFECT INTENT: Redirect legacy ?tab=security deep-links to the dedicated account_security sub-module.
  useEffect(() => {
    if (searchParams.get('tab') === 'security') {
      router.replace(SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_ROUTES.SECURITY);
    }
  }, [router, searchParams]);

  const {
    profile,
    profileLoading,
    profileError,
    refetchProfile,
    isSavingPersonal,
    updatePersonalProfile,
    requestFullDataExport,
    isRequestingDataExport,
    dataExportCompletionState,
  } = useSuperadminAccountProfileOverviewPage();

  if (profileLoading && !profile) {
    return (
      <div
        data-testid="superadmin_account_profile-loading-state"
        className="min-h-64 h-64 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
        role="status"
        aria-busy="true"
        aria-label={t('ui.route_loading')}
      />
    );
  }

  if (profileError || !profile) {
    return (
      <div
        data-testid="superadmin_account_profile-error-state"
        className="rounded-2xl border border-danger-text bg-danger-bg p-6 flex flex-col items-start gap-4"
        role="alert"
      >
        <div className="flex items-center gap-2 text-danger-text">
          <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
          <p className="text-sm font-medium">{t('ui.profile_could_not_be_loaded')}</p>
        </div>
        <button
          type="button"
          data-testid="superadmin_account_profile-retry"
          className="min-h-11 inline-flex items-center justify-center gap-2 rounded-lg border border-danger-text bg-card px-4 py-2 text-sm font-medium text-danger-text hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page cursor-pointer"
          onClick={() => void refetchProfile()}
        >
          <RefreshCcw size={18} strokeWidth={2} aria-hidden="true" />
          {t('ui.retry_profile')}
        </button>
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-5" data-testid="superadmin_account_profile-superadmin-profile-main-page-ready">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary break-words">{t('ui.my_profile_3615e58')}</h1>
          <p className="mt-1 text-sm text-text-secondary break-words">
            {t('ui.manage_your_personal_information_and_account_sec_fd8f0e8')}
          </p>
        </div>
        <Link
          href={SUPERADMIN_ACCOUNT_PROFILE_OVERVIEW_ROUTES.SECURITY}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-xs sm:text-sm font-semibold text-primary-text hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page shrink-0"
        >
          {t('ui.security')}
        </Link>
      </header>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-4">
        <div className="min-w-0 lg:col-span-1">
          <SuperadminAccountProfileOverviewSectionErrorBoundary sectionName="avatar_card">
            <SuperadminAccountProfileOverviewAvatarCard profile={profile} />
          </SuperadminAccountProfileOverviewSectionErrorBoundary>
        </div>
        <div className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card lg:col-span-3">
          <SuperadminAccountProfileOverviewSectionErrorBoundary sectionName="personal_form">
            <SuperadminAccountProfileOverviewPersonalForm
              profile={profile}
              isSaving={isSavingPersonal}
              onSave={updatePersonalProfile}
            />
          </SuperadminAccountProfileOverviewSectionErrorBoundary>
        </div>
      </div>

      <SuperadminAccountProfileOverviewSectionErrorBoundary sectionName="data_export_card">
        <SuperadminAccountProfileOverviewDataExportCard
          onRequestExport={requestFullDataExport}
          isRequesting={isRequestingDataExport}
          completionState={dataExportCompletionState}
        />
      </SuperadminAccountProfileOverviewSectionErrorBoundary>
    </div>
  );
}
