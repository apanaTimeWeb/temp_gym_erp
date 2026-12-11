// RESPONSIBILITY: Renders transformation success-story cards using static PublicLanding content; no client state or API data.
import { getTranslations } from 'next-intl/server';
import { ArrowRight } from 'lucide-react';
import { LANDING_TRANSFORMATIONS } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingTransformationConstants';

export default async function PublicLandingTransformations() {
  const t = await getTranslations('LANDING');
  return (
    <section id="transformations" className="bg-page/60 px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 text-center">
          <div className="mb-5 inline-block rounded-full border border-emerald-500/30 bg-success-bg px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-success-text">{t('transformations.eyebrow')}</div>
          <h2 className="mb-4 text-3xl font-black text-text-primary sm:text-5xl">{t('transformations.title')} <span className="landing-brand-text font-black">{t('transformations.titleHighlight')}</span></h2>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {LANDING_TRANSFORMATIONS.map((transformation) => (
            <article key={transformation.nameKey} className="relative overflow-hidden rounded-2xl border border-border bg-card/95 shadow-card backdrop-blur-xl motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 hover:border-primary/45">
              <div aria-hidden="true" className="landing-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-80" />
              <div className="p-6 pb-4">
                <div className="mb-4 flex items-center gap-4">
                  <div className="landing-hero-primary-cta flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl text-xl font-black text-on-primary">{transformation.initials}</div>
                  <div>
                    <h3 className="font-extrabold text-text-primary">{t(transformation.nameKey)}</h3>
                    <span className="rounded-full border border-orange-500/25 bg-primary-subtle px-2.5 py-0.5 text-xs font-bold text-primary">{t(transformation.typeKey)}</span>
                  </div>
                </div>
                <div className="mb-4 grid grid-cols-3 gap-3">
                  <div className="rounded-xl border border-rose-500/25 bg-danger-bg p-3 text-center"><p className="mb-1 text-xs font-semibold uppercase text-danger-text">{t('transformations.before')}</p><p className="text-lg font-black tabular-nums text-danger-text">{t('transformations.weightValue', { value: transformation.beforeKg })}</p></div>
                  <div className="flex items-center justify-center rounded-xl border border-border bg-page/80 p-3" aria-hidden="true"><ArrowRight size={18} strokeWidth={2} className="text-primary" /></div>
                  <div className="rounded-xl border border-emerald-500/25 bg-success-bg p-3 text-center"><p className="mb-1 text-xs font-semibold uppercase text-success-text">{t('transformations.after')}</p><p className="text-lg font-black tabular-nums text-success-text">{t('transformations.weightValue', { value: transformation.afterKg })}</p></div>
                </div>
                <div className="mb-3 text-center text-xs text-secondary">{t('transformations.achievedIn', { value: transformation.durationMonths })}</div>
              </div>
              <div className="px-6 pb-6"><div className="rounded-xl border border-border bg-page/80 p-4"><p className="text-sm italic leading-relaxed text-secondary">&quot;{t(transformation.reviewKey)}&quot;</p></div></div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
