// RESPONSIBILITY: Renders the central Login hero display headline, 2x2 capability grid, ribbon artwork, and typographic stat strip.
'use client';

import { Calendar, Coins, Mail, Users } from 'lucide-react';

import Image from 'next/image';

import { useTranslations } from 'next-intl';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';

const FEATURE_ICONS = [Users, Calendar, Coins, Mail] as const;



/**
 * Renders the left-column product story, translucent wave ribbon image, and bottom metrics strip matching the GymSmart split reference.
 * @description Presentation-only story elements.
 * @dependencies next-intl, Lucide icons, /images/gymsmart-ribbon.png, and AuthLoginConstants.
 */
export default function AuthLoginHeroContent() {
  const t = useTranslations('AUTH_LOGIN');
  const subtitle = t('SUBTITLE');
  const spaceIdx = subtitle.indexOf(' ');
  const firstWord = spaceIdx > 0 ? subtitle.slice(0, spaceIdx) : '';
  const restWords = spaceIdx > 0 ? subtitle.slice(spaceIdx + 1) : subtitle;

  return (
    <div className="relative z-10 mt-4 flex flex-1 flex-col justify-between">
      <div className="space-y-5">
        <h2 className="text-4xl font-extrabold leading-tight tracking-tight text-text-primary xl:text-5xl">
          <span>{t('TITLE')}</span>
          {firstWord ? (
            <span className="auth-brand-text mt-1 block w-fit pr-1 font-extrabold">
              {firstWord}
              <br />
              {restWords}
            </span>
          ) : (
            <span className="auth-brand-text mt-1 block w-fit pr-1 font-extrabold">{subtitle}</span>
          )}
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-text-secondary sm:text-base">
          {t('HERO_DESCRIPTION')}
        </p>

        <ul className="grid max-w-lg grid-cols-1 gap-x-6 gap-y-4 pt-3 sm:grid-cols-2">
          {AuthLoginConstants.HERO_FEATURE_KEYS.map((featureKey, idx) => {
            const FeatureIcon = FEATURE_ICONS[idx % FEATURE_ICONS.length]!;
            return (
              <li key={featureKey} className="flex items-center gap-3.5 text-sm font-medium tracking-tight text-text-primary">
                <FeatureIcon size={21} strokeWidth={1.65} aria-hidden="true" className="shrink-0 text-text-secondary" />
                <span>{t(featureKey)}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* High-resolution translucent wave ribbon */}
      <div aria-hidden="true" className="pointer-events-none relative -mx-10 my-2 flex min-h-40 flex-1 items-center overflow-hidden">
        <Image
          src="/images/gymsmart-ribbon.png"
          width={2172}
          height={724}
          alt=""
          draggable={false}
          className="auth-ribbon-img pointer-events-none h-auto w-full select-none object-contain"
        />
      </div>

      <div className="relative z-10 grid max-w-lg grid-cols-3">
        {AuthLoginConstants.HERO_STATS.map((stat, statIndex) => (
          <div
            key={stat.labelKey}
            className={
              statIndex === 0
                ? 'pr-5'
                : 'border-l border-border pl-6 pr-3'
            }
          >
            <p className="text-3xl font-bold tabular-nums leading-tight tracking-tight text-text-primary">
              {stat.value}
            </p>
            <p className="mt-1 text-xs font-normal text-text-secondary">
              {t(stat.labelKey)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
