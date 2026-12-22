// Public introduction: editorial copy only; no unverified numerical claims.
import { getTranslations } from 'next-intl/server';

export default async function PublicLandingAbout() {
  const t = await getTranslations('LANDING');
  return (
    <section id="about" className="border-y border-border bg-card px-4 py-10 sm:py-14">
      <div className="mx-auto grid max-w-7xl gap-4 md:grid-cols-2 md:items-center md:gap-12">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary-text">{t('about.eyebrow')}</p>
          <h2 className="text-2xl font-bold leading-tight tracking-tight text-text-primary sm:text-3xl">{t('about.title')} <span className="landing-brand-text">{t('about.titleHighlight')}</span></h2>
        </div>
        <p className="max-w-xl text-sm leading-relaxed text-text-secondary sm:text-base">{t('about.mission')}</p>
      </div>
    </section>
  );
}
