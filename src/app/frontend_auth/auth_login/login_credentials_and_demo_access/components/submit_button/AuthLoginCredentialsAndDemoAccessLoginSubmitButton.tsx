// RESPONSIBILITY: Renders the Login form submit control and its asynchronous loading state.
'use client';

import { Loader2 } from 'lucide-react';

import type { AuthLoginSubmitButtonProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';



/**
 * Renders the primary Sign in button with warm orange-to-magenta gradient and async loading indicator.
 * @description Contains no authentication logic; state is supplied by the form hook.
 * @dependencies Lucide icons and semantic button tokens.
 */
export default function AuthLoginSubmitButton({ isSubmitting, isDisabled, label, submittingLabel }: AuthLoginSubmitButtonProps) {
  return (
    <button
      type="submit"
      data-testid="auth_login-form-submit"
      disabled={isDisabled}
      aria-busy={isSubmitting}
      className="auth-primary-glow flex h-11 min-h-11 w-full items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold text-white motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isSubmitting ? (
        <><Loader2 size={17} strokeWidth={2} aria-hidden="true" className="motion-safe:animate-spin" /><span>{submittingLabel}</span></>
      ) : (
        <span>{label}</span>
      )}
    </button>
  );
}
