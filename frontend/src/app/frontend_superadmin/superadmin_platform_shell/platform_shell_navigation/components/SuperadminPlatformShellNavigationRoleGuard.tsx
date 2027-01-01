'use client';
// RESPONSIBILITY: Blocks unauthenticated and wrong-role access to the Superadmin shell before rendering navigation or dashboard views.
// DATA FLOW: getVerifiedSessionUser() + session invalidation events -> role gate -> redirect to login or Superadmin shell children.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { subscribeSessionInvalidated } from '@/lib/session_events';
import { getVerifiedSessionUser } from '@/lib/session_identity';
import { SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES } from '@/app/frontend_superadmin/superadmin_platform_shell/platform_shell_navigation/config/superadmin_platform_shell_navigation.url_config';

import type { ReactNode } from 'react';

type GuardState = 'checking' | 'allowed' | 'unauthenticated' | 'forbidden';

/** Props for the Superadmin shell authentication and role guard. */
export interface SuperadminPlatformShellNavigationRoleGuardProps {
  children: ReactNode;
}

/**
 * Verifies a live SUPERADMIN session before mounting the Superadmin shell.
 * Redirects unauthenticated visitors to login and shows a safe denial card for other roles.
 */
export default function SuperadminPlatformShellNavigationRoleGuard({
  children,
}: SuperadminPlatformShellNavigationRoleGuardProps) {
  const t = useTranslations('SuperadminPlatformShellLayoutStyles.ui');
  const router = useRouter();
  const [state, setState] = useState<GuardState>('checking');

  // EFFECT INTENT: Resolve verified server session identity and react to session invalidation, focus, and tab visibility.
  useEffect(() => {
    let active: AbortController | undefined;
    let disposed = false;

    const verify = () => {
      active?.abort();
      const controller = new AbortController();
      active = controller;
      void getVerifiedSessionUser(controller.signal).then((identity) => {
        if (disposed || controller.signal.aborted) return;
        if (!identity) {
          setState('unauthenticated');
          router.replace(SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.LOGIN);
          return;
        }
        setState(identity.role === 'SUPERADMIN' ? 'allowed' : 'forbidden');
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') verify();
    };

    const unsubscribe = subscribeSessionInvalidated(() => {
      active?.abort();
      setState('unauthenticated');
      router.replace(SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.LOGIN);
    });

    verify();
    window.addEventListener('focus', verify);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      disposed = true;
      unsubscribe();
      active?.abort();
      window.removeEventListener('focus', verify);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [router]);

  if (state === 'checking' || state === 'unauthenticated') {
    return (
      <div
        className="min-h-screen bg-page text-text-secondary flex items-center justify-center p-6"
        aria-busy="true"
        data-testid="superadmin_platform_shell-role_guard-loading"
      >
        <div className="h-8 w-8 rounded-full border-2 border-border border-t-primary motion-safe:animate-spin motion-reduce:animate-none" aria-hidden="true" />
        <span className="sr-only">{t('role_guard_loading')}</span>
      </div>
    );
  }

  if (state === 'forbidden') {
    return (
      <main className="min-h-screen bg-page text-text-primary flex items-center justify-center p-6">
        <div
          role="alert"
          className="max-w-md w-full rounded-2xl border border-border bg-card p-6 text-center shadow-card"
          data-testid="superadmin_platform_shell-role_guard-denied"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg text-danger-text">
            <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="text-page-title font-bold text-text-primary">{t('role_guard_access_denied')}</h1>
          <p className="mt-2 text-sm text-text-secondary">
            {t('role_guard_no_permission')}
          </p>
          <Link
            href={SUPERADMIN_PLATFORM_SHELL_NAVIGATION_ROUTES.LOGIN}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {t('role_guard_back_to_sign_in')}
          </Link>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
