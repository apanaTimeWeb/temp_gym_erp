// RESPONSIBILITY: Renders the desktop Login hero brand identity eyebrow while keeping accessible brand logo metadata intact.
'use client';

import { useTranslations } from 'next-intl';

import Image from 'next/image';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';



/**
 * Renders the hero section's warm-orange ambition eyebrow matching the split canvas layout, while retaining accessible logo/brand semantics.
 * @description Presentation-only hero eyebrow with no authentication or navigation behavior.
 * @dependencies next-intl, next/image, and AuthLoginConstants.
 */
export default function AuthLoginHeroBrand() {
  const t = useTranslations('AUTH_LOGIN');
  const brandText = t('BRAND');
  return (
    <div className="relative z-10">
      <div className="sr-only">
        <Image src={AuthLoginConstants.ASSETS.LOGO} alt={brandText} width={32} height={32} sizes="32px" />
        <span>{brandText}</span>
      </div>
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#FF6B35]">{t('BRAND_TAGLINE')}</p>
    </div>
  );
}
