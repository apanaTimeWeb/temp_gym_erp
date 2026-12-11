// RESPONSIBILITY: Composes the static desktop Login hero regions and owns only the open left-pane split container.
'use client';

import AuthLoginHeroBrand from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_brand/AuthLoginCredentialsAndDemoAccessLoginHeroBrand';

import AuthLoginHeroContent from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_content/AuthLoginCredentialsAndDemoAccessLoginHeroContent';

import AuthLoginHeroSecureStatus from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_secure_status/AuthLoginCredentialsAndDemoAccessLoginHeroSecureStatus';



/**
 * Renders the desktop-only 54% Login hero column.
 * @description Brand eyebrow, product story/ribbon/metrics, and screen-reader security status stay isolated with zero authentication logic.
 */
export default function AuthLoginHeroSection() {
  return (
    <section className="relative z-10 hidden xl:flex xl:w-[54%] xl:flex-col xl:justify-between xl:pr-10 xl:pt-2 2xl:pr-14">
      <div className="flex flex-1 flex-col">
        <AuthLoginHeroBrand />
        <AuthLoginHeroContent />
      </div>
      <AuthLoginHeroSecureStatus />
    </section>
  );
}
