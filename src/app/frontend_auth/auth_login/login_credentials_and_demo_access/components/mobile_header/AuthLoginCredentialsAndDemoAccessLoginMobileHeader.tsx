// RESPONSIBILITY: Renders the mobile-only Login brand header without authentication or navigation logic.
'use client';

import { useTranslations } from 'next-intl';

import Image from 'next/image';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';



/**
 * Renders the mobile-only Login product header.
 * @description Contains no authentication or navigation business logic.
 * @dependencies next/image, next-intl, AuthLoginConstants.
 */
export default function AuthLoginMobileHeader() {
  const t = useTranslations('AUTH_LOGIN');
  const brandText = t('BRAND');

  return (
    <div className="absolute left-4 top-4 z-10 flex max-w-[calc(100%-5rem)] items-center gap-2.5 sm:left-6 sm:top-6 xl:hidden">
      <div className="auth-logo-glow h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-card shadow-card">
        <Image src={AuthLoginConstants.ASSETS.LOGO} alt={brandText} width={40} height={40} sizes="40px" className="h-full w-full object-cover" priority />
      </div>
      <h2 className="truncate text-lg font-extrabold tracking-tight text-text-primary sm:text-xl">
        {brandText === 'GymSmart' ? (
          <>Gym<span className="auth-brand-text font-black">Smart</span></>
        ) : (
          brandText
        )}
      </h2>
    </div>
  );
}
