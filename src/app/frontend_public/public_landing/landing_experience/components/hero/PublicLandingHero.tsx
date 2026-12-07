// RESPONSIBILITY: Renders the public PublicLanding hero, CTA navigation, and focused member-facing calls to action.
import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { PublicLandingUrlConfig } from '@/app/frontend_public/public_landing/landing_experience/config/public_landing_experience.url_config';

export default async function PublicLandingHero() {
  const t = await getTranslations('LANDING');

  return (
    <section id="home" className="relative flex min-h-[80svh] items-center justify-center overflow-hidden bg-page">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 h-[28rem] w-[28rem] opacity-10 blur-[1px]" aria-hidden="true">
        <Image src={PublicLandingUrlConfig.ASSETS.LOGO} alt="" fill sizes="448px" className="object-contain" />
      </div>
      <div className="landing-hero-bottom-fade pointer-events-none absolute bottom-0 start-0 end-0 h-32" aria-hidden="true" />
      <div className="relative z-10 mx-auto max-w-5xl px-4 pb-16 pt-24 text-center sm:pt-28">
        <h1 className="mb-6 text-4xl font-black leading-[1.08] tracking-tight text-text-primary sm:text-6xl md:text-7xl">
          {t('hero.transformBody')}<br />
          <span className="landing-brand-text font-black">{t('hero.buildConfidence')}</span>
        </h1>
        <p className="mx-auto mb-10 max-w-2xl text-base leading-relaxed text-secondary sm:text-xl">{t('hero.description')}</p>
        <div className="mb-14 flex flex-col items-center justify-center gap-3.5 sm:flex-row sm:gap-4">
          <Link href={PublicLandingUrlConfig.ANCHORS.PLANS} data-testid="public_landing-hero-start-journey" className="landing-hero-primary-cta flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-8 py-3.5 text-base font-bold text-on-primary motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-lg">{t('hero.startJourney')} <ArrowRight size={18} strokeWidth={2} aria-hidden="true" /></Link>
          <Link href={PublicLandingUrlConfig.ANCHORS.BOOKING} data-testid="public_landing-hero-book-trial" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-8 py-3.5 text-base font-bold text-text-primary shadow-card backdrop-blur-md motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 hover:border-primary hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page sm:w-auto sm:text-lg">{t('hero.bookTrial')}</Link>
        </div>
      </div>
    </section>
  );
}
