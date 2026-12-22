// RESPONSIBILITY: Renders the Login form's optional back link and editorial welcome heading without owning form state.
'use client';

import { ChevronLeft } from 'lucide-react';

import Link from 'next/link';

import type { AuthLoginFormHeaderSectionProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';



/**
 * Renders the clean editorial Login welcome heading (`YOUR WORKSPACE AWAITS`, `Welcome back.`).
 * @description Keeps route-link fallback for isolated renders while desktop top-bar navigation lives in AuthLoginMain.
 */
export default function AuthLoginFormHeaderSection({ backToHomeLabel, backToHomeAriaLabel, landingRoute, title, subtitle, eyebrow, showBackLink = true }: AuthLoginFormHeaderSectionProps) {
  return (
    <div className="space-y-4">
      {showBackLink && (
        <div className="flex items-center">
          <Link
            href={landingRoute}
            data-testid="auth_login-form-back_home"
            className="group inline-flex min-h-11 cursor-pointer items-center gap-1 text-xs font-medium text-text-secondary motion-safe:transition-colors motion-safe:duration-base hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
            aria-label={backToHomeAriaLabel}
          >
            <ChevronLeft size={14} strokeWidth={2.2} aria-hidden="true" className="motion-safe:transition-transform motion-safe:duration-base group-hover:-translate-x-0.5" />
            <span>{backToHomeLabel}</span>
          </Link>
        </div>
      )}

      <div>
        {eyebrow && (
          <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-3 text-page-title font-extrabold tracking-tight text-text-primary sm:text-4xl">
          {title}
        </h1>
        <p className="mt-1.5 text-sm text-text-secondary sm:text-base">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
