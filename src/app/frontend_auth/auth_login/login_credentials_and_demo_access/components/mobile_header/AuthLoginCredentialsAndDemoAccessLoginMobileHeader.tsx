// RESPONSIBILITY: Renders the top-bar brand crest for the Login split surface without authentication or navigation logic.
'use client';

import { useTranslations } from 'next-intl';

import Image from 'next/image';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';



/**
 * Renders the unified top-bar GymSmart logo and wordmark.
 * @description Contains no authentication or navigation business logic.
 * @dependencies next/image, next-intl, AuthLoginConstants.
 */
export default function AuthLoginMobileHeader() {
  const t = useTranslations('AUTH_LOGIN');
  const brandText = t('BRAND');

  return (
    <div className="flex items-center gap-2.5">
      <div className="auth-logo-glow h-8 w-8 shrink-0 overflow-hidden rounded-lg bg-card">
        <Image src={AuthLoginConstants.ASSETS.LOGO} alt={brandText} width={32} height={32} sizes="32px" className="h-full w-full object-cover" priority />
      </div>
      <span className="text-base font-bold tracking-tight text-text-primary sm:text-[17px]">
        {brandText}
      </span>
    </div>
  );
}
