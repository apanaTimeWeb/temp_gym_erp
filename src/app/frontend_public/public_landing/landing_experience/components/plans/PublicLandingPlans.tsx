'use client';
// RESPONSIBILITY: Renders the static membership plan cards and locale-aware minor-unit pricing.
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { CheckCircle } from 'lucide-react';
import { PublicLandingUrlConfig } from '@/app/frontend_public/public_landing/landing_experience/config/public_landing_experience.url_config';
import { LANDING_CURRENCY_CODE, LANDING_PLANS } from '@/app/frontend_public/public_landing/landing_experience/constants/PublicLandingPlansConstants';
import { formatPublicLandingCurrency } from '@/app/frontend_public/public_landing/landing_experience/utils/PublicLandingFormattingUtils';

/**
 * Renders documented membership plans with locale-aware minor-unit INR pricing and booking CTAs.
 * @dependencies PublicLanding plan constants, PublicLanding URL config, module currency formatter, next-intl.
 * @edge-case Prices remain raw minor units until the render-time locale-aware formatter is applied.
 */
/**
 * PublicLandingPlans owns the presentation for its documented PublicLanding section and consumes only module-owned configuration or approved infrastructure.
 * @dependencies PublicLanding translations/configuration and approved global UI primitives where imported.
 * @edge-case The section must remain usable with localized text, narrow viewports, and reduced-motion preferences.
 */
export default function PublicLandingPlans() {
  const locale = useLocale();
  const t = useTranslations('LANDING');
  return (
    <section id="plans" className="bg-page/60 px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-14 text-center"><div className="mb-5 inline-block rounded-full border border-orange-500/30 bg-primary-subtle px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-primary">{t('plans.eyebrow')}</div><h2 className="mb-4 text-3xl font-black text-text-primary sm:text-5xl">{t('plans.title')} <span className="landing-brand-text font-black">{t('plans.titleHighlight')}</span></h2><p className="mx-auto max-w-xl text-secondary">{t('plans.description')}</p></div>
        <div className="grid grid-cols-1 items-stretch gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {LANDING_PLANS.map((plan) => <article key={plan.key} className={`relative flex flex-col overflow-hidden rounded-2xl border bg-card/95 p-6 backdrop-blur-xl motion-safe:transition-all motion-safe:duration-base motion-safe:hover:-translate-y-1 ${plan.featured ? 'border-orange-500/60 shadow-card lg:-translate-y-2' : 'border-border hover:border-primary/40'}`}>
            <div aria-hidden="true" className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] ${plan.featured ? 'landing-accent-bar' : 'bg-gradient-to-r from-sky-400/70 to-indigo-500/70'}`} />
            {plan.badgeKey && <div className="mb-3 inline-flex w-fit self-center whitespace-nowrap rounded-full border border-amber-500/35 bg-warning-bg px-3 py-1 text-xs font-bold text-warning-text">{t(plan.badgeKey)}</div>}
            <h3 className="mb-2 text-lg font-extrabold text-text-primary">{t(plan.nameKey)}</h3>
            <div className="mb-4"><div className="mb-1 text-3xl font-black tabular-nums text-text-primary">{formatPublicLandingCurrency(plan.priceMinor, LANDING_CURRENCY_CODE, locale)}</div><span className="block text-sm text-secondary line-through">{formatPublicLandingCurrency(plan.oldPriceMinor, LANDING_CURRENCY_CODE, locale)}</span><span className="text-sm text-secondary">{t(plan.durationKey)}</span>{plan.includeEmiNote && <span className="mt-1 block text-xs font-semibold text-success-text">{t('plans.emi')}</span>}</div>
            <div className="mb-6 flex-1 space-y-3">{plan.featureKeys.map((featureKey) => <div key={featureKey} className="flex items-start gap-2.5 text-xs text-secondary"><CheckCircle size={18} strokeWidth={2} className="mt-0.5 shrink-0 text-success" aria-hidden="true" />{t(featureKey)}</div>)}</div>
            <Link href={PublicLandingUrlConfig.ANCHORS.BOOKING} data-testid={`public_landing-plan-${plan.key}-book`} className={`block min-h-11 rounded-xl py-3 text-center text-sm font-bold motion-safe:transition-all motion-safe:duration-base motion-safe:active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-page ${plan.featured ? 'landing-hero-primary-cta text-on-primary' : 'border border-border bg-page/80 text-text-primary hover:border-primary/50 hover:bg-primary-subtle hover:text-primary'}`}>{t('plans.buyMembership')}</Link>
          </article>)}
        </div>
      </div>
    </section>
  );
}
