// RESPONSIBILITY: Orchestrates the Login route loading state from independently repairable hero and form skeleton regions.
'use client';

import { useTranslations } from 'next-intl';

import AuthLoginLoadingFormSkeleton from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/loading_skeleton/AuthLoginCredentialsAndDemoAccessLoginLoadingFormSkeleton';

import AuthLoginLoadingHeroSkeleton from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/loading_skeleton/AuthLoginCredentialsAndDemoAccessLoginLoadingHeroSkeleton';



/**
 * Renders the complete Login loading state from isolated visual-region skeletons.
 * @description Keeps each major skeleton region independently repairable while preserving the production 52/48 page geometry.
 * @dependencies AuthLoginLoadingHeroSkeleton and AuthLoginLoadingFormSkeleton.
 * @edge-case The root container remains full-height on mobile and switches to the two-column desktop composition at 821px.
 */
export default function AuthLoginLoadingSkeleton() {
  const t = useTranslations('AUTH_LOGIN');

  return (
    <div data-testid="auth_login-loading-root" className="mx-auto min-h-screen w-[calc(100%-32px)] max-w-[1200px] bg-page min-[821px]:w-[calc(100%-48px)]" role="status" aria-label={t('LOADING_SCREEN')}>
      <div aria-hidden="true" className="flex h-[64px] items-center justify-between border-b border-border">
        <div className="h-10 w-36 rounded-lg bg-skeleton-highlight motion-safe:animate-pulse" />
        <div className="h-11 w-11 rounded-lg bg-skeleton-highlight motion-safe:animate-pulse" />
      </div>
      <div className="grid min-h-[calc(100svh-64px)] min-[821px]:grid-cols-[52%_48%] items-center py-8">
        <AuthLoginLoadingHeroSkeleton />
        <AuthLoginLoadingFormSkeleton />
      </div>
    </div>
  );
}
