// RESPONSIBILITY: Orchestrates the public Login visual composition and route-level client error boundaries without owning authentication business logic.
'use client';

import { ThemeToggle } from '@/components/ThemeToggle';

import AuthLoginErrorBoundary from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/error_boundary/AuthLoginCredentialsAndDemoAccessLoginErrorBoundary';

import AuthLoginForm from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/form/AuthLoginCredentialsAndDemoAccessLoginForm';

import AuthLoginHeroSection from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_section/AuthLoginCredentialsAndDemoAccessLoginHeroSection';

import AuthLoginMobileHeader from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/mobile_header/AuthLoginCredentialsAndDemoAccessLoginMobileHeader';

import '../AuthLoginSurface.css';



/**
 * Composes the Login view after server-side route/session decisions have completed.
 * @description This is the feature's primary UI orchestration boundary; authentication API calls, validation, state calculations, and navigation remain in hooks/API layers.
 * @dependencies ThemeToggle, AuthLoginErrorBoundary, AuthLoginHeroSection, AuthLoginMobileHeader, and AuthLoginForm.
 * @edge-case Client render failures are isolated by region so a failure in one visual branch can be retried without exposing technical details.
 */
export default function AuthLoginMain() {
  return (
    <main className="auth-aurora-canvas relative flex min-h-screen items-center justify-center overflow-x-clip bg-page font-sans text-text-primary">
      <div aria-hidden="true" className="auth-grid-overlay pointer-events-none fixed inset-0 z-0" />

      <div className="absolute right-4 top-4 z-30 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>

      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-7xl flex-col xl:flex-row xl:items-center">
        <AuthLoginErrorBoundary>
          <AuthLoginHeroSection />
        </AuthLoginErrorBoundary>

        <AuthLoginErrorBoundary>
          <div className="relative flex w-full flex-1 items-center justify-center px-4 pb-10 pt-20 sm:px-8 sm:pt-24 xl:w-[46%] xl:px-8 xl:py-12">
            <AuthLoginMobileHeader />
            <AuthLoginForm />
          </div>
        </AuthLoginErrorBoundary>
      </div>
    </main>
  );
}
