// Member-facing hero: existing facility artwork, concise copy, and two real destinations.
import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { PUBLIC_LANDING_EXPERIENCE_ROUTES } from '@/app/frontend_public/public_landing/landing_experience/config/public_landing_experience.url_config';
import { LANDING_HERO_IMAGE_ASSET } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingHeroConstants';

export default async function PublicLandingHero() {
  const t = await getTranslations('LANDING');

  return (
    <section id="home" className="landing-member-hero">
      <div className="landing-member-hero-inner">
        <div className="landing-member-hero-copy">
          <p className="landing-member-kicker">{t('brand.welcome')}</p>
          <h1>{t('hero.transformBody')} <span>{t('hero.buildConfidence')}</span></h1>
          <p className="landing-member-description">{t('hero.description')}</p>
          <div className="landing-member-actions">
            <Link href={PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.PLANS} data-testid="public_landing-hero-start-journey" className="landing-member-primary">{t('hero.startJourney')} <ArrowRight size={17} aria-hidden="true" /></Link>
            <Link href={PUBLIC_LANDING_EXPERIENCE_ROUTES.ANCHORS.BOOKING} data-testid="public_landing-hero-book-trial" className="landing-member-secondary">{t('hero.bookTrial')}</Link>
          </div>
        </div>
        <div className="landing-member-visual" aria-hidden="true">
          <Image src={LANDING_HERO_IMAGE_ASSET} alt="" fill priority sizes="(max-width: 900px) 100vw, 50vw" className="object-cover" />
        </div>
      </div>
    </section>
  );
}
