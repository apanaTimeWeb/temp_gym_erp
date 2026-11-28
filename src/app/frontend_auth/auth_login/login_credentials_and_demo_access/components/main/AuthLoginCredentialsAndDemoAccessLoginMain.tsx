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
 * @description Split obsidian canvas with a full-width top bar (brand, Back to home, ThemeToggle), 54/46 hero and architectural login columns.
 * @dependencies ThemeToggle, AuthLoginErrorBoundary, AuthLoginHeroSection, AuthLoginMobileHeader, and AuthLoginForm.
 */
export default function AuthLoginMain() {
  const t = useTranslations('AUTH_LOGIN');

  return (
    <main className="auth-aurora-canvas relative flex min-h-screen flex-col overflow-x-clip bg-page font-sans text-text-primary">
      <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-6 sm:px-10 lg:px-14">
        <header className="relative z-20 flex min-h-[76px] items-center justify-between gap-4 border-b border-border/80 dark:border-[#303644]">
          <AuthLoginMobileHeader />

          <div className="flex items-center gap-5">
            <Link
              href={AuthUrlConfig.PAGES.LANDING}
              data-testid="auth_login-form-back_home"
              aria-label={t('BACK_TO_HOME_ARIA')}
              className="whitespace-nowrap text-[14px] font-medium text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-[#a8b0bf] dark:hover:text-[#f5f5f7]"
            >
              {t('BACK_TO_HOME')}
            </Link>
            <span aria-hidden="true" className="hidden h-6 w-px bg-border/80 dark:bg-[#303644] sm:block" />
            <div className="auth-top-theme-toggle">
              <ThemeToggle />
            </div>
          </div>
        </header>

        <div className="relative z-10 flex flex-1 flex-col py-8 xl:flex-row xl:items-stretch xl:py-10">
          <AuthLoginErrorBoundary>
            <AuthLoginHeroSection />
          </AuthLoginErrorBoundary>

          <AuthLoginErrorBoundary>
            <div className="flex w-full flex-1 items-center justify-center py-4 xl:w-[46%] xl:border-l xl:border-border/80 dark:xl:border-[#303644] xl:pl-12 2xl:pl-16">
              <AuthLoginForm showHeaderBackLink={false} />
            </div>
          </AuthLoginErrorBoundary>
        </div>
      </div>
    </main>
  );
}
