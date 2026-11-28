// RESPONSIBILITY: Orchestrates the Login form view; field rendering and action controls are isolated into child components while state remains hook-owned.
'use client';

import { useTranslations } from 'next-intl';

import { AuthUrlConfig } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/config/auth_login_credentials_and_demo_access.url_config';

import AuthLoginCredentialFields from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/credential_fields/AuthLoginCredentialsAndDemoAccessLoginCredentialFields';

import AuthLoginDemoActions from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/demo_actions/AuthLoginCredentialsAndDemoAccessLoginDemoActions';

import AuthLoginFormError from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/form_error/AuthLoginCredentialsAndDemoAccessLoginFormError';

import AuthLoginFormFooter from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/form_footer/AuthLoginCredentialsAndDemoAccessLoginFormFooter';

import AuthLoginFormHeaderSection from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/form_header_section/AuthLoginCredentialsAndDemoAccessLoginFormHeaderSection';

import AuthLoginSubmitButton from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/submit_button/AuthLoginCredentialsAndDemoAccessLoginSubmitButton';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';

import { useAuthLoginForm } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/hooks/useAuthLoginCredentialsAndDemoAccessLoginForm';



/**
 * Renders the complete Login form surface using hook-owned state and module-local child views.
 * @description Open architectural column matching the split canvas layout; validation, mutation, idempotency, connectivity, and navigation remain hook-owned.
 * @dependencies useAuthLoginForm, Login child views, AuthLoginConstants, and AuthUrlConfig.
 * @edge-case Offline state disables all authentication actions without fabricating a local success state.
 */
export default function AuthLoginForm({ showHeaderBackLink = true }: { showHeaderBackLink?: boolean } = {}) {
  const t = useTranslations('AUTH_LOGIN');
  const state = useAuthLoginForm();
  const { form } = state;
  const formError = form.formState.errors.root?.message;
  return (
    <div className="flex w-full max-w-[420px] flex-col gap-6">
      <div className="space-y-6">
        <AuthLoginFormHeaderSection
          backToHomeLabel={t('BACK_TO_HOME')}
          backToHomeAriaLabel={t('BACK_TO_HOME_ARIA')}
          landingRoute={AuthUrlConfig.PAGES.LANDING}
          brand={t('BRAND')}
          logoSource={AuthLoginConstants.ASSETS.LOGO}
          eyebrow={t('FORM_EYEBROW')}
          title={t('FORM_TITLE')}
          subtitle={t('FORM_SUBTITLE')}
          showBackLink={showHeaderBackLink}
        />

        <form data-testid="auth_login-form-root" aria-describedby={formError ? 'login-form-error' : undefined} onSubmit={form.handleSubmit(state.handleLoginSubmit)} className="space-y-5" noValidate>
          {state.isOffline && <div data-testid="auth_login-form-offline" className="rounded-xl border border-warning/30 bg-warning-bg p-3 text-sm text-warning-text" role="status" aria-live="polite">{t('OFFLINE')}</div>}
          <AuthLoginCredentialFields form={form} isSubmitting={state.isSubmitting} showPassword={state.showPassword} onTogglePassword={state.handleTogglePassword} />
          <AuthLoginFormError message={formError} />
          <div className="pt-1">
            <AuthLoginSubmitButton isSubmitting={state.isSubmitting} isDisabled={state.isSubmitting || state.isOffline} label={t('FORM_SUBMIT')} submittingLabel={t('FORM_SUBMITTING')} />
          </div>
          <AuthLoginDemoActions
            isSubmitting={state.isSubmitting}
            isOffline={state.isOffline}
            isDemoLoginAvailable={state.isDemoLoginAvailable}
            pendingDemoRole={state.pendingDemoRole}
            onDemoLogin={(role) => state.handleDemoLogin(role)}
            quickDemosLabel={t('QUICK_DEMOS')}
            loadingLabel={t('DEMO_LOADING')}
            demoCaption={t('DEMO_CAPTION')}
          />
        </form>
      </div>

      <AuthLoginFormFooter label={t('FOOTER')} />
    </div>
  );
}
