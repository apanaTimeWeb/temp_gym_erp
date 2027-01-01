'use client';
// RESPONSIBILITY: Blocks unauthenticated and wrong-role access to the Admin shell before rendering navigation or operational views.
// DATA FLOW: getVerifiedSessionUser() + session invalidation events -> role gate -> redirect to login or Admin shell children.

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

import { ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { subscribeSessionInvalidated } from '@/lib/session_events';
import { getVerifiedSessionUser } from '@/lib/session_identity';
import { ADMIN_NAVIGATION_ROUTES } from '@/app/frontend_admin/admin_navigation/config/admin_navigation_shell.url_config';

import type { ReactNode } from 'react';

const ALLOWED_ROLES = new Set(['ADMIN', 'SUPERADMIN']);

type GuardState = 'checking' | 'allowed' | 'unauthenticated' | 'forbidden';

/** Props for the Admin shell authentication and role guard. */
export interface AdminNavigationLayoutRoleGuardProps {
  children: ReactNode;
}

/**
 * Verifies a live ADMIN (or ghost-login SUPERADMIN) session before mounting the Admin shell.
 * Redirects unauthenticated visitors to login and shows a safe denial card for other roles.
 */
export default function AdminNavigationLayoutRoleGuard({
  children,
}: AdminNavigationLayoutRoleGuardProps) {
  const t = useTranslations('AdminRoleGuard');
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
          router.replace(ADMIN_NAVIGATION_ROUTES.login);
          return;
        }
        setState(identity.role && ALLOWED_ROLES.has(identity.role) ? 'allowed' : 'forbidden');
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') verify();
    };

    const unsubscribe = subscribeSessionInvalidated(() => {
      active?.abort();
      setState('unauthenticated');
      router.replace(ADMIN_NAVIGATION_ROUTES.login);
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
        data-testid="admin_navigation-role_guard-loading"
      >
        <div className="h-8 w-8 rounded-full border-2 border-border border-t-primary motion-safe:animate-spin motion-reduce:animate-none" aria-hidden="true" />
        <span className="sr-only">{t('loading')}</span>
      </div>
    );
  }

  if (state === 'forbidden') {
    return (
      <main className="min-h-screen bg-page text-text-primary flex items-center justify-center p-6">
        <div
          role="alert"
          className="max-w-md w-full rounded-2xl border border-border bg-card p-6 text-center shadow-card"
          data-testid="admin_navigation-role_guard-denied"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg text-danger-text">
            <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="text-page-title font-bold text-text-primary">{t('accessDenied')}</h1>
          <p className="mt-2 text-sm text-text-secondary">
            {t('noPermission')}
          </p>
          <Link
            href={ADMIN_NAVIGATION_ROUTES.login}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {t('backToSignIn')}
          </Link>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
