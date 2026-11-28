// RESPONSIBILITY: Renders development-only Login demo role actions and their pending state.
'use client';

import { Crown, Building2, Briefcase, Dumbbell, Loader2 } from 'lucide-react';

import { useTranslations } from 'next-intl';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';

import type { AuthLoginDemoActionsProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';

const DEMO_ROLE_META: Record<string, { icon: typeof Crown; roleClass: string }> = {
  SUPERADMIN: { icon: Crown, roleClass: 'auth-role-superadmin' },
  ADMIN: { icon: Building2, roleClass: 'auth-role-admin' },
  MANAGER: { icon: Briefcase, roleClass: 'auth-role-manager' },
  TRAINER: { icon: Dumbbell, roleClass: 'auth-role-trainer' },
};

/**
 * Renders the four documented role-only demo actions when public demo mode is enabled.
 * @description Credentials remain server-only; this component renders only role metadata.
 * @dependencies Login constants, next-intl, and the demo action callback.
 * @edge-case All demo actions are disabled during any active submission or when browser connectivity is unavailable.
 */
export default function AuthLoginDemoActions({ isSubmitting, isOffline, isDemoLoginAvailable, pendingDemoRole, onDemoLogin, quickDemosLabel, loadingLabel }: AuthLoginDemoActionsProps) {
  const t = useTranslations('AUTH_LOGIN');
  if (!isDemoLoginAvailable) return null;
  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex items-center gap-3">
        <div className="h-0 flex-1 border-t border-border" />
        <span className="text-[11px] font-bold uppercase tracking-wider text-secondary">{quickDemosLabel}</span>
        <div className="h-0 flex-1 border-t border-border" />
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {AuthLoginConstants.DEMO_BUTTONS.map((demo) => {
          const meta = DEMO_ROLE_META[demo.role] || DEMO_ROLE_META.TRAINER!;
          const RoleIcon = meta.icon;
          return (
            <button
              key={demo.role}
              type="button"
              data-testid={`auth_login-demo-${demo.role.toLowerCase()}`}
              disabled={isSubmitting || isOffline}
              aria-busy={pendingDemoRole === demo.role}
              onClick={() => { void onDemoLogin(demo.role); }}
              className={`${meta.roleClass} flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-bold motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {pendingDemoRole === demo.role ? (
                <><Loader2 size={18} strokeWidth={2} aria-hidden="true" className="motion-safe:animate-spin" /><span>{loadingLabel}</span></>
              ) : (
                <><RoleIcon size={16} strokeWidth={2} aria-hidden="true" /><span>{t(demo.labelKey)}</span></>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
