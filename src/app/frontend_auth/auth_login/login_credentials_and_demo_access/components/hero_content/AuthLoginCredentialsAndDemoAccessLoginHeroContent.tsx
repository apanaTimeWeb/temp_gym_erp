// RESPONSIBILITY: Renders the central Login hero display headline, 2x2 capability grid, ribbon artwork, and typographic stat strip.
'use client';

import { Calendar, Coins, Mail, Users } from 'lucide-react';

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
        <h2 className="text-[46px] font-extrabold leading-[1.02] tracking-[-0.055em] text-text-primary dark:text-[#f5f5f7] xl:text-[54px] 2xl:text-[64px]">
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
        <p className="max-w-[440px] text-[15px] leading-[1.68] text-secondary dark:text-[#a8b0bf] 2xl:text-[16.5px]">
          {t('HERO_DESCRIPTION')}
        </p>

        <ul className="grid max-w-[520px] grid-cols-1 gap-x-6 gap-y-4 pt-3 sm:grid-cols-2">
          {AuthLoginConstants.HERO_FEATURE_KEYS.map((featureKey, idx) => {
            const FeatureIcon = FEATURE_ICONS[idx % FEATURE_ICONS.length]!;
            return (
              <li key={featureKey} className="flex items-center gap-3.5 text-[14px] font-medium tracking-[-0.015em] text-text-primary dark:text-[#f5f5f7]">
                <FeatureIcon size={21} strokeWidth={1.65} aria-hidden="true" className="shrink-0 text-secondary dark:text-[#a8b0bf]" />
                <span>{t(featureKey)}</span>
              </li>
            );
          })}
        </ul>
      </div>

      {/* High-resolution translucent wave ribbon matching reference design */}
      <div aria-hidden="true" className="pointer-events-none relative -mx-10 my-2 min-h-[160px] flex-1 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/gymsmart-ribbon.png"
          width={2172}
          height={724}
          alt=""
          draggable={false}
          className="auth-ribbon-img pointer-events-none absolute left-[-4%] top-1/2 h-auto w-[110%] max-w-none -translate-y-[45%] -rotate-[4deg] select-none"
        />
      </div>

      <div className="relative z-10 grid max-w-[520px] grid-cols-3">
        {AuthLoginConstants.HERO_STATS.map((stat, statIndex) => (
          <div
            key={stat.labelKey}
            className={
              statIndex === 0
                ? 'pr-5'
                : 'border-l border-border/80 pl-6 pr-3 dark:border-[#626b79]'
            }
          >
            <p className="text-[28px] font-bold tabular-nums leading-[1.1] tracking-[-0.04em] text-text-primary dark:text-[#f5f5f7] 2xl:text-[32px]">
              {stat.value}
            </p>
            <p className="mt-1 text-[13.5px] font-normal text-secondary dark:text-[#a8b0bf]">
              {t(stat.labelKey)}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
