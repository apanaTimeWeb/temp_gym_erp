// RESPONSIBILITY: Renders the Login form's optional back link and editorial welcome heading without owning form state.
'use client';

import { ChevronLeft } from 'lucide-react';

import Link from 'next/link';

import type { AuthLoginFormHeaderSectionProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';



/**
 * Renders the clean editorial Login welcome heading (`YOUR WORKSPACE AWAITS`, `Welcome back.`).
 * @description Keeps route-link fallback for isolated renders while desktop top-bar navigation lives in AuthLoginMain.
 * @dependencies next/link and the landing-route prop supplied by AuthLoginForm.
 */
export default function AuthLoginFormHeaderSection({ backToHomeLabel, backToHomeAriaLabel, landingRoute, title, subtitle, eyebrow, showBackLink = true }: AuthLoginFormHeaderSectionProps) {
  return (
    <div className="space-y-4">
      {showBackLink && (
        <div className="flex items-center">
          <Link
            href={landingRoute}
            data-testid="auth_login-form-back_home"
            className="group inline-flex min-h-8 items-center gap-1 text-xs font-medium text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={backToHomeAriaLabel}
          >
            <ChevronLeft size={14} strokeWidth={2.2} aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5" />
            <span>{backToHomeLabel}</span>
          </Link>
        </div>
      )}

      <div className="space-y-1.5">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-secondary dark:text-slate-400">
            {eyebrow}
          </p>
        )}
        <h1 className="text-3xl font-bold tracking-tight text-text-primary sm:text-[34px]">{title}</h1>
        <p className="text-sm text-secondary dark:text-slate-400">{subtitle}</p>
      </div>
    </div>
  );
}
