// RESPONSIBILITY: Blocks unauthenticated and unauthorized access to the Trainer shell, redirecting guests to sign-in.
// DATA FLOW: getVerifiedSessionUser() + session invalidation events -> auth/capability gate -> login redirect or Trainer children.
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ShieldAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { subscribeSessionInvalidated } from '@/lib/session_events';
import { getVerifiedSessionUser } from '@/lib/session_identity';
import { TRAINER_NAVIGATION_URL_CONFIG } from '@/app/frontend_trainer/trainer_navigation/config/trainer_navigation.url_config';

import type { TrainerNavigationRoleGuardProps } from '@/app/frontend_trainer/trainer_navigation/types/TrainerNavigationRoleGuardTypes';

type GuardState = 'checking' | 'allowed' | 'unauthenticated' | 'forbidden';

/**
 * Verifies a live session with the exact DB-backed `trainer.view` capability before mounting the Trainer shell.
 * Redirects unauthenticated visitors to login and shows a recoverable denial card for wrong-role accounts.
 */
export default function TrainerNavigationRoleGuard({ children }: TrainerNavigationRoleGuardProps) {
  const t = useTranslations('TRAINER_SHELL');
  const router = useRouter();
  const [state, setState] = useState<GuardState>('checking');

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
          router.replace(TRAINER_NAVIGATION_URL_CONFIG.ROUTES.LOGIN);
          return;
        }
        const allowed = Array.isArray(identity.permissions) && identity.permissions.includes('trainer.view');
        setState(allowed ? 'allowed' : 'forbidden');
      });
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') verify();
    };

    const unsubscribe = subscribeSessionInvalidated(() => {
      active?.abort();
      setState('unauthenticated');
      router.replace(TRAINER_NAVIGATION_URL_CONFIG.ROUTES.LOGIN);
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
        data-testid="trainer_navigation-infrastructure-role_guard_loading"
      >
        <div
          className="h-8 w-8 rounded-full border-2 border-border border-t-primary motion-safe:animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        <span className="sr-only">{t('TEXT_CHECKING_SESSION')}</span>
      </div>
    );
  }

  if (state === 'forbidden') {
    return (
      <main className="min-h-screen bg-page text-text-primary flex items-center justify-center p-6">
        <div
          role="alert"
          className="max-w-md w-full bg-card border border-border rounded-2xl p-6 text-center shadow-card"
          data-testid="trainer_navigation-infrastructure-role_guard_access_denied"
        >
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-danger-bg text-danger-text">
            <ShieldAlert size={18} strokeWidth={2} aria-hidden="true" />
          </div>
          <h1 className="text-page-title font-bold text-text-primary">{t('TEXT_ACCESS_DENIED')}</h1>
          <p className="mt-2 text-sm text-text-secondary">{t('TEXT_YOUR_ACCOUNT_DOES_NOT_HAVE_PERMISSION_TO_0555D1E8')}</p>
          <Link
            href={TRAINER_NAVIGATION_URL_CONFIG.ROUTES.LOGIN}
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-on-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring focus-visible:ring-offset-2 focus-visible:ring-offset-page"
          >
            {t('TEXT_BACK_TO_SIGN_IN')}
          </Link>
        </div>
      </main>
    );
  }

  return <>{children}</>;
}
