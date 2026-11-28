// RESPONSIBILITY: Renders the public PublicLanding hero, CTA navigation, and static social-proof metrics.
import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowRight, ChevronDown, Play } from 'lucide-react';
import { PublicLandingUrlConfig } from '@/app/frontend_public/public_landing/landing_experience/config/public_landing_experience.url_config';
import { LANDING_HERO_STATS } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingHeroConstants';

export default async function PublicLandingHero() {
  const t = await getTranslations('LANDING');
  const statStyles = [
    { border: 'border-orange-500/35', bar: 'from-[#FF5A1F] to-[#EC4899]', value: 'text-text-primary' },
    { border: 'border-sky-500/35', bar: 'from-sky-400 to-indigo-500', value: 'text-info-text' },
    { border: 'border-emerald-500/35', bar: 'from-emerald-400 to-teal-500', value: 'text-success-text' },
    { border: 'border-purple-500/35', bar: 'from-purple-400 to-fuchsia-500', value: 'text-purple-text' },
  ];

  return (
    <section id="home" className="landing-aurora-canvas relative flex min-h-screen items-center justify-center overflow-hidden bg-page">
      <div aria-hidden="true" className="landing-grid-overlay pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-[28rem] w-[28rem] opacity-10 blur-[1px]" aria-hidden="true">
        <Image src={PublicLandingUrlConfig.ASSETS.LOGO} alt="" fill sizes="448px" className="object-contain" />
      </div>
      <div className="landing-hero-bottom-fade pointer-events-none absolute bottom-0 start-0 end-0 h-32" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-5xl px-4 pb-16 pt-24 text-center sm:pt-28">
        <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-card/90 px-4 py-2 text-xs font-semibold text-success-text shadow-card backdrop-blur-md sm:text-sm">
          <span className="h-2 w-2 rounded-full bg-success motion-safe:animate-pulse" aria-hidden="true" />
          {t('brand.welcome')}
        </div>
        <h1 className="mb-6 text-4xl font-black leading-[1.08] tracking-tight text-text-primary sm:text-6xl md:text-7xl">
          {t('hero.transformBody')}<br />
          <span className="landing-brand-text font-black">{t('hero.buildConfidence')}</span>
        </h1>
        <p className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-secondary sm:text-xl">{t('hero.description')}</p>
        <div className="mb-14 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:gap-4">
          <Link href={PublicLandingUrlConfig.ANCHORS.PLANS} data-testid="public_landing-hero-start-journey" className="landing-hero-primary-cta flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-base font-bold text-on-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-lg">{t('hero.startJourney')} <ArrowRight size={18} strokeWidth={2} aria-hidden="true" /></Link>
          <Link href={PublicLandingUrlConfig.ANCHORS.BOOKING} data-testid="public_landing-hero-book-trial" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-sky-500/35 bg-card/90 px-8 py-3.5 text-base font-bold text-text-primary shadow-card backdrop-blur-md motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 hover:border-sky-400 hover:bg-info-bg hover:text-info-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-lg"><Play size={18} strokeWidth={2} className="text-primary" fill="currentColor" aria-hidden="true" />{t('hero.bookTrial')}</Link>
          <Link href={PublicLandingUrlConfig.ANCHORS.CONTACT} data-testid="public_landing-hero-contact" className="flex min-h-12 w-full items-center justify-center rounded-xl border border-border bg-card/80 px-8 py-3.5 text-base font-bold text-secondary backdrop-blur-md motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 hover:border-primary/50 hover:bg-surface-hover hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-lg">{t('hero.contactUs')}</Link>
        </div>
        <div className="mx-auto mb-6 grid max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {LANDING_HERO_STATS.map((stat, idx) => {
            const st = statStyles[idx % statStyles.length]!;
            return (
              <div key={stat.labelKey} className={`relative overflow-hidden rounded-2xl border ${st.border} bg-card/90 p-4 text-center shadow-card backdrop-blur-md motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-0.5`}>
                <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${st.bar}`} />
                <div className={`text-2xl font-black tabular-nums sm:text-3xl ${st.value}`}>{t(stat.valueKey)}</div>
                <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-secondary">{t(stat.labelKey)}</div>
              </div>
            );
          })}
        </div>
      </div>
      <Link href={PublicLandingUrlConfig.ANCHORS.ABOUT} aria-label={t('navigation.scrollToAbout')} data-testid="public_landing-hero-scroll-about" className="absolute bottom-8 start-1/2 z-10 flex min-h-11 min-w-11 -translate-x-1/2 items-center justify-center rounded-full text-secondary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page motion-safe:animate-bounce motion-safe:transition-all motion-safe:duration-base"><ChevronDown size={18} strokeWidth={2} aria-hidden="true" /></Link>
    </section>
  );
}
