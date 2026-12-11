// RESPONSIBILITY: Renders the static Services and Programs grid from PublicLanding-owned configuration.
import { getTranslations } from 'next-intl/server';
import { LANDING_SERVICES } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingServicesConstants';

export default async function PublicLandingServices() {
  const t = await getTranslations('LANDING');
  return (
    <section id="services" className="bg-page/60 px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 text-center">
          <div className="mb-5 inline-block rounded-full border border-emerald-500/30 bg-success-bg px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-success-text">{t('services.eyebrow')}</div>
          <h2 className="mb-4 text-3xl font-black text-text-primary sm:text-5xl">{t('services.title')} <span className="landing-brand-text font-black">{t('services.titleHighlight')}</span></h2>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {LANDING_SERVICES.map((service) => {
            const Icon = service.icon;
            return (
              <article id={`service-${service.id}`} key={service.id} className="relative overflow-hidden scroll-mt-20 rounded-2xl border border-border bg-card/95 p-6 shadow-card backdrop-blur-xl motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 hover:border-primary/45">
                <div aria-hidden="true" className="landing-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-80" />
                <div className={`mb-5 flex h-12 w-12 items-center justify-center rounded-xl border border-border ${service.iconToneClass}`}><Icon size={20} strokeWidth={2} aria-hidden="true" /></div>
                <h3 className="mb-3 text-xl font-extrabold text-text-primary">{t(service.titleKey)}</h3>
                <p className="text-sm leading-relaxed text-secondary">{t(service.descriptionKey)}</p>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
