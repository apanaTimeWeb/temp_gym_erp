// RESPONSIBILITY: Renders development-only segmented Login demo role actions and their pending state.
'use client';

import { Crown, Building2, Briefcase, Dumbbell, Loader2 } from 'lucide-react';

import { useTranslations } from 'next-intl';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';

import type { AuthLoginDemoActionsProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';

const DEMO_ROLE_META: Record<string, { icon: typeof Crown; iconColor: string; surfaceClass: string }> = {
  SUPERADMIN: { icon: Crown, iconColor: 'text-purple-text', surfaceClass: '' },
  ADMIN: { icon: Building2, iconColor: 'text-info-text', surfaceClass: 'auth-demo-segment-admin rounded-2xl border-2 -m-px' },
  MANAGER: { icon: Briefcase, iconColor: 'text-success-text', surfaceClass: '' },
  TRAINER: { icon: Dumbbell, iconColor: 'text-primary-text', surfaceClass: '' },
};

/**
 * Renders the four documented role demo controls inside the segmented bordered bar with hairline separator above.
 * @description Credentials remain server-only; clicking any role triggers instant demo login for that portal.
 */
export default function AuthLoginDemoActions({ isSubmitting, isOffline, isDemoLoginAvailable, pendingDemoRole, onDemoLogin, quickDemosLabel, loadingLabel, demoCaption }: AuthLoginDemoActionsProps) {
  const t = useTranslations('AUTH_LOGIN');
  if (!isDemoLoginAvailable) return null;
  return (
    <div className="mt-2 space-y-3 border-t border-border pt-6">
      <p className="text-xs font-bold uppercase tracking-wider text-text-secondary">
        {quickDemosLabel}
      </p>
      <div className="grid grid-cols-2 divide-y divide-border rounded-2xl border border-border bg-card sm:grid-cols-4 sm:divide-x sm:divide-y-0">
        {AuthLoginConstants.DEMO_BUTTONS.map((demo) => {
          const meta = DEMO_ROLE_META[demo.role] || DEMO_ROLE_META.TRAINER!;
          const RoleIcon = meta.icon;
          const isPending = pendingDemoRole === demo.role;
          return (
            <button
              key={demo.role}
              type="button"
              data-testid={`auth_login-demo-${demo.role.toLowerCase()}`}
              disabled={isSubmitting || isOffline}
              aria-busy={isPending}
              onClick={() => { void onDemoLogin(demo.role); }}
              className={`auth-demo-segment ${meta.surfaceClass} relative flex min-h-18 cursor-pointer flex-col items-center justify-center gap-1.5 border border-transparent px-1 py-2.5 text-xs font-semibold text-text-primary focus-visible:z-10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring disabled:cursor-not-allowed disabled:opacity-50`}
            >
              {isPending ? (
                <>
                  <Loader2 size={18} strokeWidth={2} aria-hidden="true" className="motion-safe:animate-spin motion-reduce:hidden text-primary-text" />
                  <span className="truncate text-xs">{loadingLabel}</span>
                </>
              ) : (
                <>
                  <RoleIcon size={21} strokeWidth={1.7} aria-hidden="true" className={meta.iconColor} />
                  <span>{t(demo.labelKey)}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      {demoCaption && (
        <p className="text-xs text-text-secondary">{demoCaption}</p>
      )}
    </div>
  );
}
