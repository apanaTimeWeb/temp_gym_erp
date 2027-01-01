// RESPONSIBILITY: Blocks unauthenticated and unauthorized access to the Manager workspace, redirecting guests to sign-in.
// DATA FLOW: getVerifiedSessionUser() + session invalidation events -> auth/capability gate -> login redirect or Manager children.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { subscribeSessionInvalidated } from '@/lib/session_events';
import { getVerifiedSessionUser } from '@/lib/session_identity';
import { ManagerInfrastructureUrlConfig } from '@/app/frontend_manager/manager_infrastructure/config/manager_infrastructure.url_config';

import type { ManagerInfrastructurePermissionGateProps } from '@/app/frontend_manager/manager_infrastructure/types/ManagerInfrastructurePermissionGateTypes';

const PERMISSION_KEY_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/;

type GateState = 'checking' | 'allowed' | 'unauthenticated' | 'forbidden';

/**
 * Verifies a live session and exact DB-backed capability before mounting Manager workspace UI.
 * Redirects unauthenticated visitors to login and shows a recoverable denial card for wrong-role accounts.
 */
export default function ManagerInfrastructurePermissionGate({ capability, children }: ManagerInfrastructurePermissionGateProps) {
  const t = useTranslations('MANAGER_INFRASTRUCTURE');
  const router = useRouter();
  const [state, setState] = useState<GateState>('checking');

  // EFFECT INTENT: Resolve verified server session identity and react to invalidation, focus, and tab visibility.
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
          router.replace(ManagerInfrastructureUrlConfig.PAGES.LOGIN);
          return;
        }
        const allowed =
          PERMISSION_KEY_PATTERN.test(capability) &&
          Array.isArray(identity.permissions) &&
          identity.permissions.includes(capability);
        setState(allowed ? 'allowed' : 'forbidden');
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') verify();
    };

    const unsubscribe = subscribeSessionInvalidated(() => {
      active?.abort();
      setState('unauthenticated');
      router.replace(ManagerInfrastructureUrlConfig.PAGES.LOGIN);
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
  }, [capability, router]);

  if (state === 'checking' || state === 'unauthenticated') {
    return (
      <div
        className="min-h-screen bg-page text-text-secondary flex items-center justify-center p-6"
        aria-busy="true"
        data-testid="manager_infrastructure-permission_gate-loading"
      >
        <div
          className="h-8 w-8 rounded-full border-2 border-border border-t-primary motion-safe:animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        <span className="sr-only">{t('COPY_CHECKING_SESSION')}</span>
      </div>
    );
  }

  if (state === 'forbidden') {
    return (
      <main className="min-h-screen bg-page text-text-primary flex items-center justify-center p-6">
        <section
          role="alert"
          className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-card"
          aria-label={t('COPY_PERMISSION_DENIED_1')}
          data-testid="manager_infrastructure-permission_gate-denied"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg text-danger-text">
            <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="text-page-title font-bold text-text-primary">{t('COPY_PERMISSION_DENIED_2')}</h1>
          <p className="mt-2 text-sm text-text-secondary">{t('COPY_CURRENT_ROLE_DOES_NOT_HAVE_ACCESS_MANAGER_WORKSPACE')}</p>
          <Link
            href={ManagerInfrastructureUrlConfig.PAGES.LOGIN}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {t('COPY_BACK_TO_SIGN_IN')}
          </Link>
        </section>
      </main>
    );
  }

  return <>{children}</>;
}
