// RESPONSIBILITY: Orchestrates the Login route loading state from independently repairable hero and form skeleton regions.
'use client';

import { useTranslations } from 'next-intl';

import AuthLoginLoadingFormSkeleton from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/loading_skeleton/AuthLoginCredentialsAndDemoAccessLoginLoadingFormSkeleton';

import AuthLoginLoadingHeroSkeleton from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/loading_skeleton/AuthLoginCredentialsAndDemoAccessLoginLoadingHeroSkeleton';



/**
 * Renders the complete Login loading state from isolated visual-region skeletons.
 * @description Keeps each major skeleton region independently repairable while preserving the production 54/46 page geometry.
 * @dependencies AuthLoginLoadingHeroSkeleton and AuthLoginLoadingFormSkeleton.
 * @edge-case The root container remains full-height on mobile and switches to the two-column desktop composition at 821px.
 */
export default function AuthLoginLoadingSkeleton() {
  const t = useTranslations('AUTH_LOGIN');

  return (
    <div data-testid="auth_login-loading-root" className="mx-auto min-h-screen max-w-[1320px] bg-page px-4 sm:px-7" role="status" aria-label={t('LOADING_SCREEN')}>
      <div aria-hidden="true" className="flex h-[76px] items-center justify-between border-b border-border">
        <div className="h-10 w-36 rounded-lg bg-skeleton-highlight motion-safe:animate-pulse" />
        <div className="h-11 w-11 rounded-lg bg-skeleton-highlight motion-safe:animate-pulse" />
      </div>
      <div className="grid min-h-[calc(100svh-76px)] min-[821px]:grid-cols-[54%_46%]">
        <AuthLoginLoadingHeroSkeleton />
        <AuthLoginLoadingFormSkeleton />
      </div>
    </div>
  );
}
