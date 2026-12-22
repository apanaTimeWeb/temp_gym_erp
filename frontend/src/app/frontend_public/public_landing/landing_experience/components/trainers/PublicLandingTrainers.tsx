// RESPONSIBILITY: Renders the static trainer team cards from PublicLanding-owned configuration.
import { getTranslations } from 'next-intl/server';
import { LANDING_TRAINERS } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingTrainerConstants';

export default async function PublicLandingTrainers() {
  const t = await getTranslations('LANDING');
  return (
    <section id="trainers" className="bg-page px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 text-center">
          <div className="mb-5 inline-block rounded-full border border-border bg-purple-bg px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-purple-text">{t('trainers.eyebrow')}</div>
          <h2 className="mb-4 text-3xl font-black text-text-primary sm:text-5xl">{t('trainers.title')} <span className="landing-brand-text font-black">{t('trainers.titleHighlight')}</span></h2>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {LANDING_TRAINERS.map((trainer) => (
            <article key={trainer.nameKey} className="relative overflow-hidden rounded-2xl border border-border bg-card p-6 text-center shadow-card backdrop-blur-xl motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 hover:border-border-focus">
              <div aria-hidden="true" className="landing-accent-bar pointer-events-none absolute inset-x-0 top-0 h-0.5 opacity-80" />
              <div className={`mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl border border-border text-2xl font-black ${trainer.avatarClass}`}>{trainer.initials}</div>
              <h3 className="mb-1 text-lg font-extrabold text-text-primary">{t(trainer.nameKey)}</h3>
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-primary-text">{t(trainer.roleKey)}</p>
              <div className="mb-3 flex flex-wrap justify-center gap-2 text-xs text-text-secondary">
                <span className="rounded-full border border-border bg-page px-3 py-1">{t('trainers.experience', { value: trainer.experienceYears })}</span>
                <span className="rounded-full border border-border bg-page px-3 py-1">{t(trainer.certificationKey)}</span>
              </div>
              <p className="mt-2 text-xs text-text-secondary">{t('trainers.specialization', { value: t(trainer.specializationKey) })}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
