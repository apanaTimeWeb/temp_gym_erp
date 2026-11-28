// RESPONSIBILITY: Orchestrates the public Login visual composition and route-level client error boundaries without owning authentication business logic.
'use client';

import Link from 'next/link';

import { useTranslations } from 'next-intl';

import { ThemeToggle } from '@/components/ThemeToggle';

import AuthLoginErrorBoundary from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/error_boundary/AuthLoginCredentialsAndDemoAccessLoginErrorBoundary';

import AuthLoginForm from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/form/AuthLoginCredentialsAndDemoAccessLoginForm';

import AuthLoginHeroSection from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_section/AuthLoginCredentialsAndDemoAccessLoginHeroSection';

import AuthLoginMobileHeader from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/mobile_header/AuthLoginCredentialsAndDemoAccessLoginMobileHeader';

import { AuthUrlConfig } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/config/auth_login_credentials_and_demo_access.url_config';

import '../AuthLoginSurface.css';



/**
 * Composes the Login view after server-side route/session decisions have completed.
 * @description Split obsidian canvas with a full-width top bar (brand, Back to home, ThemeToggle), open hero column, and architectural login column.
 * @dependencies ThemeToggle, AuthLoginErrorBoundary, AuthLoginHeroSection, AuthLoginMobileHeader, and AuthLoginForm.
 * @edge-case Client render failures are isolated by region so a failure in one visual branch can be retried without exposing technical details.
 */
export default function AuthLoginMain() {
  const t = useTranslations('AUTH_LOGIN');

  return (
    <main className="auth-aurora-canvas relative flex min-h-screen flex-col overflow-x-clip bg-page font-sans text-text-primary">
      <div className="relative z-20 w-full border-b border-border/70 dark:border-white/[0.08]">
        <header className="mx-auto flex w-full max-w-[1360px] items-center justify-between px-5 py-3.5 sm:px-8 lg:px-12">
          <AuthLoginMobileHeader />

          <div className="flex items-center gap-3.5">
            <Link
              href={AuthUrlConfig.PAGES.LANDING}
              data-testid="auth_login-form-back_home"
              aria-label={t('BACK_TO_HOME_ARIA')}
              className="text-xs font-medium text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-slate-300 dark:hover:text-white sm:text-sm"
            >
              {t('BACK_TO_HOME')}
            </Link>
            <span aria-hidden="true" className="h-4 w-px bg-border/80 dark:bg-white/15" />
            <div className="auth-top-theme-toggle">
              <ThemeToggle />
            </div>
          </div>
        </header>
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[1360px] flex-1 flex-col xl:flex-row xl:items-stretch">
        <AuthLoginErrorBoundary>
          <AuthLoginHeroSection />
        </AuthLoginErrorBoundary>

        <AuthLoginErrorBoundary>
          <div className="flex w-full flex-1 items-center justify-center px-5 py-10 sm:px-10 xl:w-[48%] xl:px-16 2xl:px-20">
            <AuthLoginForm showHeaderBackLink={false} />
          </div>
        </AuthLoginErrorBoundary>
      </div>
    </main>
  );
}
