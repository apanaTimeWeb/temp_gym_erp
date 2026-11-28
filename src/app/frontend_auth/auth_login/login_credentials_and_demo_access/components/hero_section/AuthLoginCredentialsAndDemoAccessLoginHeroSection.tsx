// RESPONSIBILITY: Composes the static desktop Login hero regions and owns only the hero container/background treatment.
'use client';

import Image from 'next/image';

import AuthLoginHeroBrand from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_brand/AuthLoginCredentialsAndDemoAccessLoginHeroBrand';

import AuthLoginHeroContent from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_content/AuthLoginCredentialsAndDemoAccessLoginHeroContent';

import AuthLoginHeroSecureStatus from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/components/hero_secure_status/AuthLoginCredentialsAndDemoAccessLoginHeroSecureStatus';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';



/**
 * Renders the desktop-only Login hero shell and composes its three major visual regions.
 * @description Brand, central product story, and secure status are isolated child responsibilities; no authentication logic enters this component.
 * @dependencies next/image and Login hero child components.
 * @edge-case Hidden below the desktop breakpoint so mobile branding remains owned by AuthLoginMobileHeader.
 */
export default function AuthLoginHeroSection() {
  return (
    <section className="auth-hero-surface relative z-10 hidden min-h-screen w-3/5 overflow-hidden border-r border-border p-10 xl:flex xl:flex-col xl:justify-between 2xl:p-12">
      <div aria-hidden="true" className="auth-grid-overlay pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-96 w-96 opacity-10 blur-[1px]" aria-hidden="true">
        <Image src={AuthLoginConstants.ASSETS.HERO_IMAGE} alt="" fill sizes="384px" className="object-contain" />
      </div>
      <AuthLoginHeroBrand />
      <AuthLoginHeroContent />
      <AuthLoginHeroSecureStatus />
    </section>
  );
}
