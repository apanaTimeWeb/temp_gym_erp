// RESPONSIBILITY: Renders the Login form's navigational back link and identity heading without owning form state.
'use client';

import { ChevronLeft } from 'lucide-react';

import Image from 'next/image';

import Link from 'next/link';

import type { AuthLoginFormHeaderSectionProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';



/**
 * Renders the Login form header and landing-page return action.
 * @description Keeps branding and route-link presentation separate from interactive authentication controls.
 * @dependencies next/image, next/link, and the landing-route prop supplied by AuthLoginForm.
 * @edge-case The back action always uses the module URL configuration passed by AuthLoginForm.
 */
export default function AuthLoginFormHeaderSection({ backToHomeLabel, backToHomeAriaLabel, landingRoute, brand, logoSource, title, subtitle }: AuthLoginFormHeaderSectionProps) {
  return (
    <div className="space-y-5">
      {/* Top Modal Header Bar: Clean Back-to-Home Navigation & Mini Brand Crest */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
        <Link
          href={landingRoute}
          data-testid="auth_login-form-back_home"
          className="group inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-border bg-page/70 px-3 py-1.5 text-xs font-semibold text-secondary motion-safe:transition-all motion-safe:duration-base ease-in-out hover:border-primary/50 hover:bg-primary-subtle hover:text-primary motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          aria-label={backToHomeAriaLabel}
        >
          <ChevronLeft size={15} strokeWidth={2.2} aria-hidden="true" className="text-secondary motion-safe:transition-colors motion-safe:duration-base ease-in-out group-hover:text-primary" />
          <span>{backToHomeLabel}</span>
        </Link>

        <div className="flex items-center gap-2">
          <div className="auth-logo-glow h-7 w-7 shrink-0 overflow-hidden rounded-lg bg-card">
            <Image src={logoSource} alt={brand} width={28} height={28} sizes="28px" className="h-full w-full object-cover" priority />
          </div>
          <span className="text-xs font-extrabold tracking-tight text-text-primary">{brand}</span>
        </div>
      </div>

      {/* Modal Welcome Heading */}
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-text-primary sm:text-3xl">{title}</h1>
        <p className="text-sm text-secondary">{subtitle}</p>
      </div>
    </div>
  );
}
