// RESPONSIBILITY: Renders a minimal Login security status indicator using semantic status tokens.
'use client';

import { useTranslations } from 'next-intl';



/**
 * Renders a minimal inline security status line beneath the hero metrics.
 * @description Communicates the documented security state discreetly without distracting card chrome.
 * @dependencies next-intl for localized status copy and semantic status tokens.
 */
export default function AuthLoginHeroSecureStatus() {
  const t = useTranslations('AUTH_LOGIN');
  return (
    <div data-testid="auth_login-hero_secure-status" className="relative z-10 mt-6 inline-flex w-fit items-center gap-2 text-[11px] font-medium text-secondary dark:text-slate-400">
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-emerald-400 motion-safe:animate-pulse" />
      <span>{t('SECURE_BADGE')}</span>
    </div>
  );
}
