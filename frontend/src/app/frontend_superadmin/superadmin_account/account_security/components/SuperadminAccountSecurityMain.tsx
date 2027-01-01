// RESPONSIBILITY: Root client orchestrator for account_security; composes header, loading/error states, and security form inside a section error boundary.
'use client';

import { AlertTriangle, RefreshCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import Link from 'next/link';

import SuperadminAccountSecuritySectionErrorBoundary from '@/app/frontend_superadmin/superadmin_account/account_security/components/SuperadminAccountSecuritySectionErrorBoundary';
import SuperadminAccountSecurityForm from '@/app/frontend_superadmin/superadmin_account/account_security/components/security_form/SuperadminAccountSecurityForm';
import { SUPERADMIN_ACCOUNT_SECURITY_ROUTES } from '@/app/frontend_superadmin/superadmin_account/account_security/config/superadmin_account_security.url_config';
import { useSuperadminAccountSecurityPage } from '@/app/frontend_superadmin/superadmin_account/account_security/hooks/useSuperadminAccountSecurityPage';

/**
 * @description Orchestrates account security header navigation, profile status loading/error fallback, and password/2FA form.
 * @dependencies Uses useSuperadminAccountSecurityPage, centralized route constants, and section error boundaries.
 * @edge-case Never passes raw TanStack mutation objects or hardcoded colors/gradients to child components.
 */
export function SuperadminAccountSecurityMain() {
  const t = useTranslations('superadmin_account_security');
  const {
    profile,
    profileLoading,
    profileError,
    refetchProfile,
    isSavingPassword,
    isTogglingTwoFA,
    mutatePassword,
    mutateFactor,
  } = useSuperadminAccountSecurityPage();

  const renderBody = () => {
    if (profileLoading && !profile) {
      return (
        <div
          data-testid="superadmin_account_security-loading-state"
          className="min-h-64 h-64 rounded-2xl border border-border bg-skeleton-base motion-safe:animate-pulse"
          aria-busy="true"
          aria-label={t('ui.route_loading')}
          role="status"
        />
      );
    }

    if (profileError || !profile) {
      return (
        <div
          role="alert"
          data-testid="superadmin_account_security-error-state"
          className="rounded-2xl border border-danger-text bg-danger-bg p-6 flex flex-col items-start gap-4"
        >
          <div className="flex items-center gap-2 text-danger-text">
            <AlertTriangle size={18} strokeWidth={2} aria-hidden="true" />
            <p className="text-sm font-medium">{t('ui.profile_could_not_be_loaded')}</p>
          </div>
          <button
            type="button"
            data-testid="superadmin_account_security-retry"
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
      <div className="min-w-0 rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card">
        <SuperadminAccountSecuritySectionErrorBoundary sectionName="security_form">
          <SuperadminAccountSecurityForm
            profile={profile}
            isSavingPassword={isSavingPassword}
            isTogglingTwoFA={isTogglingTwoFA}
            onSavePassword={mutatePassword}
            onToggle2FA={mutateFactor}
          />
        </SuperadminAccountSecuritySectionErrorBoundary>
      </div>
    );
  };

  return (
    <section className="min-w-0 space-y-5" data-testid="superadmin_account_security-main-ready">
      <header className="rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-page-title font-bold text-text-primary break-words">{t('ui.security')}</h1>
        </div>
        <Link
          href={SUPERADMIN_ACCOUNT_SECURITY_ROUTES.PROFILE_OVERVIEW}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-border bg-card px-4 py-2 text-xs sm:text-sm font-semibold text-primary-text hover:bg-surface-hover motion-safe:transition-colors motion-safe:duration-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page shrink-0"
        >
          {t('ui.personal_information')}
        </Link>
      </header>
      {renderBody()}
    </section>
  );
}
