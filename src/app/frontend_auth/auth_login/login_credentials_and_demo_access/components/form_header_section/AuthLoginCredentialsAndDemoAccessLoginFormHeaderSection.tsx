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
            className="group inline-flex min-h-8 items-center gap-1 text-xs font-medium text-secondary transition-colors hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label={backToHomeAriaLabel}
          >
            <ChevronLeft size={14} strokeWidth={2.2} aria-hidden="true" className="transition-transform group-hover:-translate-x-0.5" />
            <span>{backToHomeLabel}</span>
          </Link>
        </div>
      )}

      <div>
        {eyebrow && (
          <p className="text-[12px] font-bold uppercase tracking-[0.09em] text-secondary dark:text-[#a8b0bf]">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-3 text-[34px] font-extrabold leading-[1.13] tracking-[-0.045em] text-text-primary dark:text-[#f5f5f7] sm:text-[40px] 2xl:text-[44px]">
          {title}
        </h1>
        <p className="mt-1.5 text-[15px] text-secondary dark:text-[#a8b0bf] 2xl:text-[16px]">
          {subtitle}
        </p>
      </div>
    </div>
  );
}
