// RESPONSIBILITY: Renders the central Login hero display headline, borderless 2x2 capability grid, wave accent, and typographic stat strip.
'use client';

import { Calendar, Coins, Mail, Users } from 'lucide-react';

import { useTranslations } from 'next-intl';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';

const FEATURE_ICONS = [Users, Calendar, Coins, Mail] as const;



/**
 * Renders the left-column product story, glowing wave motif, and bottom metrics strip.
 * @description Presentation-only story elements matching the clean obsidian split layout.
 * @dependencies next-intl, Lucide icons, and AuthLoginConstants.
 */
export default function AuthLoginHeroContent() {
  const t = useTranslations('AUTH_LOGIN');
  return (
    <div className="relative z-10 flex flex-col justify-between space-y-8">
      <div className="space-y-4">
        <h2 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-text-primary xl:text-[50px] 2xl:text-[54px]">
          {t('TITLE')}
          <span className="auth-brand-text mt-1 block font-extrabold">{t('SUBTITLE')}</span>
        </h2>
        <p className="max-w-md text-[15px] leading-relaxed text-secondary dark:text-slate-400">{t('HERO_DESCRIPTION')}</p>
      </div>

      <ul className="grid max-w-lg grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">
        {AuthLoginConstants.HERO_FEATURE_KEYS.map((featureKey, idx) => {
          const FeatureIcon = FEATURE_ICONS[idx % FEATURE_ICONS.length]!;
          return (
            <li key={featureKey} className="flex items-center gap-3 text-[13.5px] font-medium text-text-primary/90">
              <FeatureIcon size={17} strokeWidth={1.8} aria-hidden="true" className="shrink-0 text-secondary dark:text-slate-400" />
              <span>{t(featureKey)}</span>
            </li>
          );
        })}
      </ul>

      {/* Translucent luminous wave ribbon matching reference visual */}
      <div aria-hidden="true" className="pointer-events-none relative -mx-4 my-1 h-28 overflow-hidden opacity-90">
        <svg viewBox="0 0 620 130" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="authWaveStroke" x1="0%" y1="60%" x2="100%" y2="30%">
              <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.9" />
              <stop offset="42%" stopColor="#F43F5E" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.5" />
            </linearGradient>
            <linearGradient id="authWaveFill" x1="15%" y1="10%" x2="90%" y2="90%">
              <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.18" />
              <stop offset="50%" stopColor="#8B5CF6" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0.02" />
            </linearGradient>
          </defs>
          <path
            d="M-20 96 C 110 112, 220 22, 340 42 C 445 60, 505 118, 640 88 L 640 130 L -20 130 Z"
            fill="url(#authWaveFill)"
          />
          <path
            d="M-20 96 C 115 112, 225 20, 345 40 C 452 58, 515 116, 640 88"
            stroke="url(#authWaveStroke)"
            strokeWidth="2"
          />
          <path
            d="M-20 112 C 130 92, 240 52, 375 72 C 480 88, 550 56, 640 105"
            stroke="url(#authWaveStroke)"
            strokeOpacity="0.35"
            strokeWidth="1.25"
          />
        </svg>
      </div>

      <div className="grid max-w-lg grid-cols-3 divide-x divide-border/70 dark:divide-white/10">
        {AuthLoginConstants.HERO_STATS.map((stat, statIndex) => (
          <div key={stat.labelKey} className={statIndex === 0 ? 'pr-5' : statIndex === 1 ? 'px-6' : 'pl-6'}>
            <p className="text-2xl font-bold tabular-nums leading-none text-text-primary 2xl:text-[28px]">{stat.value}</p>
            <p className="mt-1.5 text-xs font-medium text-secondary dark:text-slate-400">{t(stat.labelKey)}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
