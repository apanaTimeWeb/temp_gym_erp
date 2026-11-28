// RESPONSIBILITY: Renders the central Login hero product message, feature list, and stat cards.
'use client';

import { CheckCircle2 } from 'lucide-react';

import { useTranslations } from 'next-intl';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';



/**
 * Renders the central product story for the desktop Login hero.
 * @description Keeps the hero's content structure together while presentation data remains centralized in Login constants.
 * @dependencies next-intl, Lucide icons, and AuthLoginConstants.
 * @edge-case Each stat carries its own stable icon so adding/reordering statistics cannot change icon identity.
 */
export default function AuthLoginHeroContent() {
  const t = useTranslations('AUTH_LOGIN');
  return (
    <div className="relative z-10 space-y-6 my-8">
      <div>
        <h2 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-text-primary 2xl:text-5xl">
          {t('TITLE')}{' '}
          <span className="auth-brand-text block font-black">{t('SUBTITLE')}</span>
        </h2>
        <p className="mt-3.5 max-w-lg text-base leading-relaxed text-secondary">{t('HERO_DESCRIPTION')}</p>
      </div>

      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {AuthLoginConstants.HERO_FEATURE_KEYS.map((featureKey) => (
          <li key={featureKey} className="flex items-center gap-2.5 rounded-xl border border-border bg-card/80 px-3.5 py-2.5 shadow-card backdrop-blur-md">
            <CheckCircle2 size={17} strokeWidth={2.2} aria-hidden="true" className="shrink-0 text-success" />
            <span className="text-xs font-semibold text-text-primary sm:text-sm">{t(featureKey)}</span>
          </li>
        ))}
      </ul>

      <div className="grid grid-cols-3 gap-3.5 pt-1">
        {AuthLoginConstants.HERO_STATS.map((stat, statIndex) => {
          const Icon = stat.icon;
          const kpiVariant = `auth-kpi-${statIndex % 3}`;
          return (
            <div key={stat.labelKey} className={`${kpiVariant} relative overflow-hidden rounded-2xl border bg-card/90 p-3.5 shadow-card backdrop-blur-md motion-safe:transition-all motion-safe:duration-base ease-in-out motion-safe:hover:-translate-y-1`}>
              <div aria-hidden="true" className="auth-kpi-bar pointer-events-none absolute inset-x-0 top-0 h-[2px]" />
              <span className="auth-kpi-icon flex h-8 w-8 items-center justify-center rounded-xl border border-border">
                <Icon size={16} strokeWidth={2} aria-hidden="true" />
              </span>
              <p className="mt-2.5 text-2xl font-extrabold tabular-nums leading-none text-text-primary">{stat.value}</p>
              <p className="mt-1.5 text-[11px] font-bold uppercase tracking-wider text-secondary">{t(stat.labelKey)}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
