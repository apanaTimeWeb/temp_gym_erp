// RESPONSIBILITY: Renders a screen-reader accessible Login security status indicator cleanly.
'use client';

import { useTranslations } from 'next-intl';



/**
 * Provides screen-reader accessible security status metadata while keeping the split canvas metrics bar visually uncluttered.
 * @description Exposes the documented security status cleanly without visual card chrome.
 * @dependencies next-intl for localized status copy.
 */
export default function AuthLoginHeroSecureStatus() {
  const t = useTranslations('AUTH_LOGIN');
  return (
    <div data-testid="auth_login-hero_secure-status" className="sr-only">
      <span>{t('SECURE_BADGE')}</span>
    </div>
  );
}
