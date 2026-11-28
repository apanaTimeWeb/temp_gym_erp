// RESPONSIBILITY: Renders the top-bar brand crest for the Login split surface without authentication or navigation logic.
'use client';

import { useTranslations } from 'next-intl';

import Image from 'next/image';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';



/**
 * Renders the unified top-bar GymSmart octagonal brand crest and wordmark.
 * @description Contains no authentication or navigation business logic.
 * @dependencies next/image, next-intl, AuthLoginConstants.
 */
export default function AuthLoginMobileHeader() {
  const t = useTranslations('AUTH_LOGIN');
  const brandText = t('BRAND');

  return (
    <div className="flex items-center gap-3">
      <Image src={AuthLoginConstants.ASSETS.LOGO} alt={brandText} width={32} height={32} sizes="32px" className="sr-only" priority />
      <span className="auth-brand-mark h-9 w-9 shrink-0" aria-hidden="true">
        <svg viewBox="0 0 48 48" fill="none" className="h-7 w-7">
          <path d="M16 6h16l10 10v16L32 42H16L6 32V16L16 6Z" stroke="currentColor" strokeWidth="2.8" />
          <path d="M12 19v10m5-14v18m14-18v18m5-14v10M17 24h4l3-7 4 14 3-7" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="text-[22px] font-bold tracking-[-0.04em] text-text-primary dark:text-[#f5f5f7] sm:text-[24px]">
        {brandText}
      </span>
    </div>
  );
}
