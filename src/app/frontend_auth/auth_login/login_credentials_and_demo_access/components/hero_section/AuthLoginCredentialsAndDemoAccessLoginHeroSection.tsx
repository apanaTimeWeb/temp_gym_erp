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
    <section className="auth-hero-surface relative z-10 hidden min-h-[680px] w-[54%] overflow-hidden rounded-3xl border border-border/70 p-10 shadow-card backdrop-blur-sm xl:flex xl:flex-col xl:justify-between 2xl:p-12">
      <div aria-hidden="true" className="auth-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-80" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 opacity-10 blur-[1px]" aria-hidden="true">
        <Image src={AuthLoginConstants.ASSETS.HERO_IMAGE} alt="" fill sizes="320px" className="object-contain" />
      </div>
      <AuthLoginHeroBrand />
      <AuthLoginHeroContent />
      <AuthLoginHeroSecureStatus />
    </section>
  );
}
