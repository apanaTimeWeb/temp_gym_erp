// RESPONSIBILITY: Renders the About section, mission statement, feature highlights, and static KPI cards.
import { getTranslations } from 'next-intl/server';
import { CheckCircle } from 'lucide-react';
import { LANDING_ABOUT_FEATURE_KEYS, LANDING_ABOUT_STATS } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingAboutConstants';

export default async function PublicLandingAbout() {
  const t = await getTranslations('LANDING');
  return (
    <section id="about" className="relative bg-page/60 px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div>
            <div className="mb-5 inline-block rounded-full border border-orange-500/30 bg-primary-subtle px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-primary">{t('about.eyebrow')}</div>
            <h2 className="mb-6 text-3xl font-black leading-tight text-text-primary sm:text-5xl">
              {t('about.title')} <br />
              <span className="landing-brand-text font-black">{t('about.titleHighlight')}</span>
            </h2>
            <h3 className="mb-2 text-xl font-bold text-text-primary">{t('about.missionTitle')}</h3>
            <p className="mb-6 text-base leading-relaxed text-secondary sm:text-lg">{t('about.mission')}</p>
            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {LANDING_ABOUT_FEATURE_KEYS.map((featureKey) => (
                <div key={featureKey} className="flex items-center gap-2.5 rounded-xl border border-border bg-card/85 px-3.5 py-2.5 text-sm font-medium text-text-primary shadow-card backdrop-blur-md">
                  <CheckCircle size={18} strokeWidth={2} className="shrink-0 text-success" aria-hidden="true" />
                  {t(featureKey)}
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {LANDING_ABOUT_STATS.map(({ labelKey, valueKey, icon: Icon, iconToneClass }) => (
              <div key={labelKey} className="relative overflow-hidden rounded-2xl border border-border bg-card/95 p-6 shadow-card backdrop-blur-xl motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 hover:border-primary/40">
                <div aria-hidden="true" className="landing-accent-bar pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85" />
                <div className={`mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-border ${iconToneClass}`} aria-hidden="true"><Icon size={18} strokeWidth={2} /></div>
                <div className="mb-1 text-3xl font-black tabular-nums text-text-primary">{t(valueKey)}</div>
                <div className="text-sm text-secondary">{t(labelKey)}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
