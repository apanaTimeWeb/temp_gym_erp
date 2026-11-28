// RESPONSIBILITY: Renders development-only segmented Login demo role actions and their pending state.
'use client';

import { Crown, Building2, Briefcase, Dumbbell, Loader2 } from 'lucide-react';

import { useTranslations } from 'next-intl';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';

import type { AuthLoginDemoActionsProps } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/types/AuthLoginCredentialsAndDemoAccessLoginTypes';

const DEMO_ROLE_META: Record<string, { icon: typeof Crown; iconClass: string; highlightClass: string }> = {
  SUPERADMIN: { icon: Crown, iconClass: 'text-purple-400', highlightClass: 'hover:border-purple-400/50 hover:bg-purple-500/10' },
  ADMIN: { icon: Building2, iconClass: 'text-sky-400', highlightClass: 'auth-demo-segment-admin rounded-lg border border-[#FF6B35]/60' },
  MANAGER: { icon: Briefcase, iconClass: 'text-emerald-400', highlightClass: 'hover:border-emerald-400/50 hover:bg-emerald-500/10' },
  TRAINER: { icon: Dumbbell, iconClass: 'text-orange-400', highlightClass: 'hover:border-orange-400/50 hover:bg-orange-500/10' },
};

/**
 * Renders the four documented role demo controls inside a unified segmented switcher matching the architectural login layout.
 * @description Credentials remain server-only; this component renders only role metadata.
 * @dependencies Login constants, next-intl, and the demo action callback.
 */
export default function AuthLoginDemoActions({ isSubmitting, isOffline, isDemoLoginAvailable, pendingDemoRole, onDemoLogin, quickDemosLabel, loadingLabel, demoCaption }: AuthLoginDemoActionsProps) {
  const t = useTranslations('AUTH_LOGIN');
  if (!isDemoLoginAvailable) return null;
  return (
    <div className="space-y-3 pt-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-secondary dark:text-slate-400">
        {quickDemosLabel}
      </p>
      <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-border/80 bg-card/70 dark:border-white/12 dark:bg-[#0C0E17]/90 sm:grid-cols-4">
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
              className={`auth-demo-segment ${meta.highlightClass} flex min-h-14 flex-col items-center justify-center gap-1.5 border border-transparent px-2 py-2.5 text-xs font-medium text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-200`}
            >
              {isPending ? (
                <>
                  <Loader2 size={15} strokeWidth={2} aria-hidden="true" className="motion-safe:animate-spin text-primary" />
                  <span className="truncate text-[11px]">{loadingLabel}</span>
                </>
              ) : (
                <>
                  <RoleIcon size={16} strokeWidth={1.8} aria-hidden="true" className={meta.iconClass} />
                  <span>{t(demo.labelKey)}</span>
                </>
              )}
            </button>
          );
        })}
      </div>
      {demoCaption && (
        <p className="text-xs text-secondary dark:text-slate-400">{demoCaption}</p>
      )}
    </div>
  );
}
