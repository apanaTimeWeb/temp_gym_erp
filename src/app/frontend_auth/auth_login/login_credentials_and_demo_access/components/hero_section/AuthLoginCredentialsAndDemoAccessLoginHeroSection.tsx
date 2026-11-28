// RESPONSIBILITY: Composes the static desktop Login hero regions and owns only the open left-pane split container.
'use client';

import AuthLoginHeroBrand from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_brand/AuthLoginCredentialsAndDemoAccessLoginHeroBrand';

import AuthLoginHeroContent from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_content/AuthLoginCredentialsAndDemoAccessLoginHeroContent';

import AuthLoginHeroSecureStatus from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_secure_status/AuthLoginCredentialsAndDemoAccessLoginHeroSecureStatus';



/**
 * Renders the desktop-only Login hero column divided cleanly from the form pane by a hairline border.
 * @description Brand eyebrow, product story/metrics, and security status stay cleanly isolated with zero authentication logic.
 * @dependencies Login hero child components.
 * @edge-case Hidden below the xl desktop breakpoint so mobile devices focus cleanly on the login column below the shared top bar.
 */
export default function AuthLoginHeroSection() {
  return (
    <section className="relative z-10 hidden xl:flex xl:w-[53%] xl:flex-col xl:justify-between xl:border-r xl:border-border/70 dark:xl:border-white/[0.08] xl:px-12 xl:py-12 2xl:px-14 2xl:py-14">
      <div className="space-y-4">
        <AuthLoginHeroBrand />
        <AuthLoginHeroContent />
      </div>
      <AuthLoginHeroSecureStatus />
    </section>
  );
}
