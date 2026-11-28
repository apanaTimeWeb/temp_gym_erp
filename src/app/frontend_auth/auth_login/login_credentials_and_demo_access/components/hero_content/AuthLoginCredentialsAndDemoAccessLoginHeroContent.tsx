// RESPONSIBILITY: Renders the central Login hero display headline, borderless 2x2 capability grid, wave accent, and typographic stat strip.
'use client';

import { Calendar, Coins, Mail, Users } from 'lucide-react';

import { useTranslations } from 'next-intl';

import { AuthLoginConstants } from '@/app/frontend_auth/auth_login/login_credentials_and_demo_access/constants/AuthLoginCredentialsAndDemoAccessLoginConstants';

const FEATURE_ICONS = [Users, Calendar, Coins, Mail] as const;



/**
 * Renders the left-column product story, glowing wave motif, and bottom metrics strip matching the obsidian split canvas.
 * @description Presentation-only story elements.
 * @dependencies next-intl, Lucide icons, and AuthLoginConstants.
 */
export default function AuthLoginHeroContent() {
  const t = useTranslations('AUTH_LOGIN');
  const subtitle = t('SUBTITLE');
  const spaceIdx = subtitle.indexOf(' ');
  const firstWord = spaceIdx > 0 ? subtitle.slice(0, spaceIdx) : '';
  const restWords = spaceIdx > 0 ? subtitle.slice(spaceIdx + 1) : subtitle;

  return (
    <div className="relative z-10 flex flex-col justify-between space-y-7">
      <div className="space-y-4">
        <h2 className="text-[44px] font-extrabold leading-[1.03] tracking-tight text-text-primary xl:text-[50px] 2xl:text-[56px]">
          {t('TITLE')}
          {firstWord ? (
            <>
              <span className="mt-1 block font-extrabold text-[#FF5A1F]">{firstWord}</span>
              <span className="auth-brand-text block font-extrabold">{restWords}</span>
            </>
          ) : (
            <span className="auth-brand-text mt-1 block font-extrabold">{subtitle}</span>
          )}
        </h2>
        <p className="max-w-md text-[15px] leading-relaxed text-secondary dark:text-slate-400">{t('HERO_DESCRIPTION')}</p>
      </div>

      <ul className="grid max-w-lg grid-cols-1 gap-x-8 gap-y-3.5 sm:grid-cols-2">
        {AuthLoginConstants.HERO_FEATURE_KEYS.map((featureKey, idx) => {
          const FeatureIcon = FEATURE_ICONS[idx % FEATURE_ICONS.length]!;
          return (
            <li key={featureKey} className="flex items-center gap-3 text-[13.5px] font-medium text-text-primary/90 dark:text-slate-200">
              <FeatureIcon size={17} strokeWidth={1.75} aria-hidden="true" className="shrink-0 text-secondary dark:text-slate-400" />
              <span>{t(featureKey)}</span>
            </li>
          );
        })}
      </ul>

      {/* Translucent luminous 3D-feel wave ribbon matching reference artwork */}
      <div aria-hidden="true" className="pointer-events-none relative -mx-12 h-32 overflow-hidden">
        <svg viewBox="0 0 680 150" fill="none" xmlns="http://www.w3.org/2000/svg" className="h-full w-full" preserveAspectRatio="none">
          <defs>
            <linearGradient id="authWaveGlowEdge" x1="0%" y1="70%" x2="100%" y2="25%">
              <stop offset="0%" stopColor="#FF7A2F" stopOpacity="0.95" />
              <stop offset="32%" stopColor="#FF4F40" stopOpacity="0.85" />
              <stop offset="68%" stopColor="#A855F7" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#6366F1" stopOpacity="0.1" />
            </linearGradient>
            <linearGradient id="authWaveMeshMain" x1="10%" y1="15%" x2="88%" y2="85%">
              <stop offset="0%" stopColor="#FF5A1F" stopOpacity="0.24" />
              <stop offset="45%" stopColor="#7C3AED" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#1E1B4B" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="authWaveMeshSecond" x1="20%" y1="80%" x2="95%" y2="20%">
              <stop offset="0%" stopColor="#FB7185" stopOpacity="0.16" />
              <stop offset="55%" stopColor="#8B5CF6" stopOpacity="0.14" />
              <stop offset="100%" stopColor="#4338CA" stopOpacity="0.01" />
            </linearGradient>
          </defs>
          <path
            d="M-30 112 C 110 128, 250 18, 375 34 C 485 48, 565 112, 700 132 L 700 150 L -30 150 Z"
            fill="url(#authWaveMeshMain)"
          />
          <path
            d="M-30 122 C 130 96, 260 44, 410 66 C 530 84, 600 42, 700 105 L 700 150 L -30 150 Z"
            fill="url(#authWaveMeshSecond)"
          />
          <path
            d="M-30 112 C 110 128, 250 18, 375 34 C 485 48, 565 112, 700 132"
            stroke="url(#authWaveGlowEdge)"
            strokeWidth="2.2"
          />
          <path
            d="M-30 122 C 130 96, 260 44, 410 66 C 530 84, 600 42, 700 105"
            stroke="url(#authWaveGlowEdge)"
            strokeOpacity="0.38"
            strokeWidth="1.2"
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
