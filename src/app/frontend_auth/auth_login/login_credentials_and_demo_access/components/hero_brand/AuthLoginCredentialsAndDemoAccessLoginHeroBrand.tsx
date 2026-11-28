// RESPONSIBILITY: Renders the desktop Login hero brand identity only.
'use client';

import { useTranslations } from 'next-intl';

import Image from 'next/image';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';



/**
 * Renders the desktop Login brand identity with the optimized public logo and localized tagline.
 * @description Presentation-only hero branding with no authentication or navigation behavior.
 * @dependencies next-intl, next/image, and AuthLoginConstants for the approved Login logo asset.
 * @edge-case The component is rendered only in the desktop hero branch; the mobile header owns its own compact brand treatment.
 */
export default function AuthLoginHeroBrand() {
  const t = useTranslations('AUTH_LOGIN');
  const brandText = t('BRAND');
  return (
    <div className="relative z-10 flex items-center gap-3.5">
      <div className="auth-logo-glow h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-card shadow-card">
        <Image src={AuthLoginConstants.ASSETS.LOGO} alt={brandText} width={44} height={44} sizes="44px" className="h-full w-full object-cover" priority />
      </div>
      <div>
        <p className="text-xl font-extrabold leading-none tracking-tight text-text-primary">
          {brandText === 'GymSmart' ? (
            <>Gym<span className="auth-brand-text font-black">Smart</span></>
          ) : (
            brandText
          )}
        </p>
        <p className="mt-1.5 text-xs font-semibold uppercase tracking-widest text-primary">{t('BRAND_TAGLINE')}</p>
      </div>
    </div>
  );
}
